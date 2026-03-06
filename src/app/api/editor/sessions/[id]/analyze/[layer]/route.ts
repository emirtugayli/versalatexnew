import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { runSingleLayer } from "@/lib/editor/services/layerOrchestrator";
import { ANALYSIS_LAYERS } from "@/lib/editor/config/layers";
import type { AnalysisLayerName } from "@/lib/editor/types";

export const maxDuration = 120;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; layer: string }> }
) {
  const { id, layer } = await params;

  try {
    const upperLayer = layer.toUpperCase();

    if (!ANALYSIS_LAYERS.includes(upperLayer as AnalysisLayerName)) {
      return NextResponse.json(
        { error: `Geçersiz katman: ${layer}. Geçerli: K1, K2, K3, K4, K5` },
        { status: 400 }
      );
    }

    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    if (!session.pageLocked) {
      return NextResponse.json(
        { error: "Sayfa kilitlenmemiş." },
        { status: 400 }
      );
    }

    const result = await runSingleLayer(id, upperLayer);

    return NextResponse.json({
      layer: upperLayer,
      result: result.result,
      tokenUsage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Katman analizi başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
