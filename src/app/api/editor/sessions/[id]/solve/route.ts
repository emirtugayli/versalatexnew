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

    // K4 prerequisite
    const completed: string[] = JSON.parse(session.completedLayers || '[]');
    if (!completed.includes('K4')) {
      return NextResponse.json(
        { error: "K4 analizi tamamlanmadan çözüm yazılamaz" },
        { status: 400 }
      );
    }

    const result = await runSingleLayer(id, 'SOLVE');

    return NextResponse.json({
      layer: 'SOLVE',
      result: result.result,
      tokenUsage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "SOLVE başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
