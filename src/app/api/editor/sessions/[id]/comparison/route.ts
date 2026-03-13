import { NextResponse } from "next/server";
import {
  getSession,
  getAllBuffers,
  saveBuffer,
  updateProgress,
} from "@/lib/editor/services/sessionManager";
import { assemblePrompt } from "@/lib/editor/prompts/assembler";
import { callEditorAI } from "@/lib/editor/services/aiClientRouter";
import { parseEditorResponse } from "@/lib/editor/services/responseParser";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import type { AIModelChoice } from "@/lib/editor/types";

export const maxDuration = 120;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const access = await checkEditorSessionAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

  try {
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    if (!session.pageLocked) {
      return NextResponse.json({ error: "Sayfa kilitlenmemiş." }, { status: 400 });
    }

    // pdfType === 'C' kontrolü
    if (session.pdfType !== 'C') {
      return NextResponse.json(
        { error: "Kıyas yalnız deneme sınavları için kullanılabilir" },
        { status: 400 }
      );
    }

    // K4 + K5 prerequisite
    const completed: string[] = JSON.parse(session.completedLayers || '[]');
    if (!completed.includes('K4') || !completed.includes('K5')) {
      return NextResponse.json(
        { error: "K4 ve K5 analizi tamamlanmadan kıyas yapılamaz" },
        { status: 400 }
      );
    }

    await updateProgress(id, 'COMPARISON', 'RUNNING');

    const buffers = await getAllBuffers(id);
    const { systemPrompt, userMessage } = await assemblePrompt(
      session,
      'COMPARISON',
      buffers
    );

    const aiModel = (session.aiModel || 'gemini') as AIModelChoice;

    // Görsel GÖNDERİLMEZ — metin tabanlı analiz
    const geminiResult = await callEditorAI(
      aiModel,
      'COMPARISON',
      systemPrompt,
      userMessage
    );

    const parsed = parseEditorResponse(geminiResult.text, 'COMPARISON');
    await saveBuffer(id, 'comparison', parsed);
    await updateProgress(id, 'COMPARISON', 'COMPLETED');

    const model = session.aiModel === 'gpt'
      ? 'gpt-4.1'
      : session.aiModel === 'hybrid'
        ? 'mixed'
        : 'gemini-3-flash-preview';

    if (geminiResult.inputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "EDITOR",
        operation: "comparison",
        model,
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
        sessionId: id,
      });
    }

    return NextResponse.json({
      layer: 'COMPARISON',
      result: parsed,
      tokenUsage: {
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "COMPARISON başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
