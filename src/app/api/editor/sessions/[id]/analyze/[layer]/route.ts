import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { runSingleLayer } from "@/lib/editor/services/layerOrchestrator";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import { ANALYSIS_LAYERS } from "@/lib/editor/config/layers";
import type { AnalysisLayerName } from "@/lib/editor/types";

export const maxDuration = 120;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; layer: string }> }
) {
  const { id, layer } = await params;

  const access = await checkEditorSessionAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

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

    const model = session.aiModel === 'gpt'
      ? 'gpt-4.1'
      : session.aiModel === 'hybrid'
        ? 'mixed'
        : 'gemini-3-flash-preview';

    if (result.inputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "EDITOR",
        operation: `analyze-${upperLayer}`,
        model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        sessionId: id,
      });
    }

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
