import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { runSingleLayer } from "@/lib/editor/services/layerOrchestrator";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";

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

    const completed: string[] = JSON.parse(session.completedLayers || '[]');
    if (!completed.includes('K4') || !completed.includes('K5')) {
      return NextResponse.json(
        { error: "K4 ve K5 analizi tamamlanmadan soru iyileştirme yapılamaz." },
        { status: 400 }
      );
    }

    const result = await runSingleLayer(id, 'SORU_IYILESTIRME');

    const model = session.aiModel === 'gpt'
      ? 'gpt-4.1'
      : session.aiModel === 'hybrid'
        ? 'mixed'
        : 'gemini-3-flash-preview';

    if (result.inputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "EDITOR",
        operation: "soru-iyilestirme",
        model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        sessionId: id,
      });
    }

    return NextResponse.json({
      layer: 'SORU_IYILESTIRME',
      result: result.result,
      tokenUsage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Soru İyileştirme başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
