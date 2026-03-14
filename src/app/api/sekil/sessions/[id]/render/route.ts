import { NextResponse } from "next/server";
import {
  getSession,
  saveInternalPrompt,
  saveRender,
  completePhase,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";
import {
  compileInternalPrompt,
  buildDefaultComposition,
  buildImageGenerationOptions,
} from "@/lib/sekil/services/renderPipeline";
import { generateSekilImage } from "@/lib/sekil/services/geminiImageClient";
import { getCharacter } from "@/lib/sekil/services/characterManager";
import { getStyleProfile } from "@/lib/sekil/services/styleProfileManager";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import type { FazReadData, SekilCharacterData } from "@/lib/sekil/types";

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

    if (!isPhaseCompleted(session, 'ANALYZE')) {
      return NextResponse.json(
        { error: "Render için önce ANALYZE fazı tamamlanmalı." },
        { status: 400 }
      );
    }

    if (!session.analysisData) {
      return NextResponse.json(
        { error: "Analiz verisi bulunamadı." },
        { status: 400 }
      );
    }

    // Parse request body for character IDs (sent from client)
    let bodyCharacterIds: string[] = [];
    try {
      const body = await request.json();
      bodyCharacterIds = body.characterIds || [];
    } catch {
      // Body may be empty — that's ok
    }

    // Analiz verisini parse et
    let analysisData: FazReadData;
    try {
      analysisData = JSON.parse(session.analysisData) as FazReadData;
    } catch {
      return NextResponse.json(
        { error: "Analiz verisi parse edilemedi." },
        { status: 500 }
      );
    }

    // Load characters if any
    const characterIds = bodyCharacterIds.length > 0
      ? bodyCharacterIds
      : safeJsonParse<string[]>(session.characterIds) || [];

    const characters: SekilCharacterData[] = [];
    for (const charId of characterIds.slice(0, 4)) {
      const char = await getCharacter(charId);
      if (char) characters.push(char);
    }

    // Load style profile if any
    const styleProfile = session.styleProfileId
      ? await getStyleProfile(session.styleProfileId)
      : null;

    // Kompozisyon: CVP seçildiyse lockedComposition, yoksa default oluştur
    let composition = session.lockedComposition;
    if (!composition && !session.cvpData) {
      composition = buildDefaultComposition(analysisData);
    }

    // Internal prompt derle (deterministik — Gemini çağırmaz)
    // v2: Katmanlı prompt mimarisi + karakter + stil profili
    const internalPrompt = compileInternalPrompt(
      session,
      analysisData,
      composition,
      characters.length > 0 ? characters : undefined,
      styleProfile,
    );

    // Kaydet
    await saveInternalPrompt(id, internalPrompt);

    // Image generation options (character refs + style ref + negative prompt)
    const imageOptions = buildImageGenerationOptions(
      characters.length > 0 ? characters : undefined,
      styleProfile,
      session.aspectRatio,
    );

    // Gemini Image API — görsel üret
    const imageResult = await generateSekilImage(internalPrompt, imageOptions);

    // Görseli kaydet
    const imageId = await saveRender(
      id,
      imageResult.imageBase64,
      imageResult.mimeType,
      internalPrompt
    );

    await completePhase(id, 'RENDER');

    void trackTokenUsage({
      userId: access.userId!,
      module: "SEKIL",
      operation: "render",
      model: "gemini-3.1-flash-image-preview",
      inputTokens: imageResult.inputTokens,
      outputTokens: imageResult.outputTokens,
      sessionId: id,
    });

    return NextResponse.json({
      imageId,
      internalPrompt,
      characterCount: characters.length,
      hasStyleProfile: !!styleProfile,
      tokenUsage: {
        inputTokens: imageResult.inputTokens,
        outputTokens: imageResult.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Render başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function safeJsonParse<T>(str: string | null | undefined): T | null {
  if (!str) return null;
  try {
    return JSON.parse(str) as T;
  } catch {
    return null;
  }
}
