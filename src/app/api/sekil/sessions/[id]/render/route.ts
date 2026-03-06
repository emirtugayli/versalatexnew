import { NextResponse } from "next/server";
import {
  getSession,
  saveInternalPrompt,
  saveRender,
  completePhase,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";
import { compileInternalPrompt, buildDefaultComposition } from "@/lib/sekil/services/renderPipeline";
import { generateSekilImage } from "@/lib/sekil/services/geminiImageClient";
import type { FazReadData } from "@/lib/sekil/types";

export const maxDuration = 120;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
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

    // Kompozisyon: CVP secildiyse lockedComposition, yoksa default olustur
    let composition = session.lockedComposition;
    if (!composition && !session.cvpData) {
      // CVP atlanmis — FAZ-READ'den default kompozisyon tur
      composition = buildDefaultComposition(analysisData);
    }

    // Internal prompt derle (deterministik — Gemini cagirmaz)
    const internalPrompt = compileInternalPrompt(session, analysisData, composition);

    // Kaydet
    await saveInternalPrompt(id, internalPrompt);

    // Gemini Image API — gorsel uret
    const imageResult = await generateSekilImage(internalPrompt, session.aspectRatio);

    // Gorseli kaydet
    const imageId = await saveRender(
      id,
      imageResult.imageBase64,
      imageResult.mimeType,
      internalPrompt
    );

    await completePhase(id, 'RENDER');

    return NextResponse.json({
      imageId,
      internalPrompt,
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
