import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { runSingleLayer } from "@/lib/editor/services/layerOrchestrator";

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
