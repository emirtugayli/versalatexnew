import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { runFullAnalysis, runSelectedLayers } from "@/lib/editor/services/layerOrchestrator";
import type { AnalyzeRequest, AnalysisLayerName } from "@/lib/editor/types";
import { ANALYSIS_LAYERS } from "@/lib/editor/config/layers";

export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    if (!session.pageLocked) {
      return NextResponse.json(
        { error: "Sayfa kilitlenmemiş. Önce set-page çağrılmalı." },
        { status: 400 }
      );
    }

    const body: AnalyzeRequest = await request.json();
    const { mode, layers } = body;

    if (mode === 'full') {
      const result = await runFullAnalysis(id);
      return NextResponse.json(result);
    }

    if (mode === 'selected') {
      if (!layers || !Array.isArray(layers) || layers.length === 0) {
        return NextResponse.json(
          { error: "selected modunda layers zorunludur." },
          { status: 400 }
        );
      }

      // Validate layers
      const validLayers = layers.filter(l =>
        ANALYSIS_LAYERS.includes(l as AnalysisLayerName)
      ) as AnalysisLayerName[];

      if (validLayers.length === 0) {
        return NextResponse.json(
          { error: "Geçerli katman bulunamadı." },
          { status: 400 }
        );
      }

      const result = await runSelectedLayers(id, validLayers);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: "mode 'full' veya 'selected' olmalı." },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analiz başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
