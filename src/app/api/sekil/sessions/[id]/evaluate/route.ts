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
import { parseEvalResponse } from "@/lib/sekil/services/responseParser";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";

export const maxDuration = 120;

export async function POST(
  _request: Request,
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
        { error: "Değerlendirme için önce RENDER fazı tamamlanmalı." },
        { status: 400 }
      );
    }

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
    const { systemPrompt, userMessage } = await assemblePrompt(session, 'EVALUATE', buffers);

    // Gemini cagrisi — gorseli inlineData olarak gonder
    const geminiResult = await callSekilTextGemini(
      systemPrompt,
      userMessage,
      { base64: latestImage.imageData, mimeType: latestImage.mimeType }
    );

    // Parse
    const evalResult = parseEvalResponse(geminiResult.text);

    // Kaydet
    await saveBuffer(id, 'eval', evalResult);
    await completePhase(id, 'EVALUATE');

    void trackTokenUsage({
      userId: access.userId!,
      module: "SEKIL",
      operation: "evaluate",
      model: "gemini-3-flash-preview",
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      sessionId: id,
    });

    return NextResponse.json({
      evalResult,
      tokenUsage: {
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Değerlendirme başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
