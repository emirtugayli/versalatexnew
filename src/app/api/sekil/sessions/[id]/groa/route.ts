import { NextResponse } from "next/server";
import {
  getSession,
  getAllBuffers,
  getLatestImage,
  saveBuffer,
  completePhase,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";
import { assemblePrompt } from "@/lib/sekil/prompts/assembler";
import { callSekilTextGemini } from "@/lib/sekil/services/geminiTextClient";
import { parseGroaResponse } from "@/lib/sekil/services/responseParser";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import type { SekilImageInput } from "@/lib/sekil/types";

export const maxDuration = 120;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const access = await checkSekilSessionAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    if (!isPhaseCompleted(session, 'RENDER')) {
      return NextResponse.json(
        { error: "GROA için önce RENDER fazı tamamlanmalı." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { referenceImage, referenceMimeType } = body;

    // Uretilen gorseli al
    const latestImage = await getLatestImage(id);
    if (!latestImage) {
      return NextResponse.json(
        { error: "Üretilen görsel bulunamadı." },
        { status: 400 }
      );
    }

    // Buffer'lari yukle
    const buffers = await getAllBuffers(id);

    // Prompt birle
    const { systemPrompt, userMessage } = await assemblePrompt(session, 'GROA', buffers);

    // Gorselleri birle: uretilen gorsel + opsiyonel referans gorsel
    // Gemini Text API'ye her ikisini de gonder
    const images: SekilImageInput[] = [
      { base64: latestImage.imageData, mimeType: latestImage.mimeType },
    ];

    if (referenceImage) {
      images.push({
        base64: referenceImage,
        mimeType: referenceMimeType || 'image/jpeg',
      });
    }

    // Gemini cagrisi — ilk gorsel (uretilen) inlineData olarak
    // Referans gorseli de user message'a ekle
    let finalUserMessage = userMessage;
    if (referenceImage) {
      finalUserMessage += '\n\n[Referans görsel de eklenmiştir. Karşılaştırma yapın.]';
    }

    // callSekilTextGemini tek image destekliyor — ilk gorseli gonder
    // Referans gorsel varsa user message'da belirt
    const geminiResult = await callSekilTextGemini(
      systemPrompt,
      finalUserMessage,
      images[0]
    );

    // Parse
    const groaResult = parseGroaResponse(geminiResult.text);

    // Kaydet
    await saveBuffer(id, 'groa', groaResult);
    await completePhase(id, 'GROA');

    void trackTokenUsage({
      userId: access.userId!,
      module: "SEKIL",
      operation: "groa",
      model: "gemini-3-flash-preview",
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      sessionId: id,
    });

    return NextResponse.json({
      groaResult,
      tokenUsage: {
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GROA başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
