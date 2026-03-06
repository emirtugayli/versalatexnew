import { NextResponse } from "next/server";
import {
  getSession,
  getAllBuffers,
  saveBuffer,
  saveCvpData,
  completePhase,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";
import { assemblePrompt } from "@/lib/sekil/prompts/assembler";
import { callSekilTextGemini } from "@/lib/sekil/services/geminiTextClient";
import { parseCvpResponse } from "@/lib/sekil/services/responseParser";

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
        { error: "CVP için önce ANALYZE fazı tamamlanmalı." },
        { status: 400 }
      );
    }

    // Buffer'lari yukle
    const buffers = await getAllBuffers(id);

    // Prompt birle
    const { systemPrompt, userMessage } = await assemblePrompt(session, 'CVP', buffers);

    // Gemini cagrisi
    const geminiResult = await callSekilTextGemini(systemPrompt, userMessage);

    // Parse
    const cvpResult = parseCvpResponse(geminiResult.text);

    // Kaydet
    await saveCvpData(id, JSON.stringify(cvpResult.data));
    await saveBuffer(id, 'cvp', cvpResult);
    await completePhase(id, 'CVP');

    return NextResponse.json({
      cvpResult,
      tokenUsage: {
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "CVP başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
