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

    const result = await runSingleLayer(id, 'GROA');

    const model = session.aiModel === 'gpt'
      ? 'gpt-4.1'
      : session.aiModel === 'hybrid'
        ? 'mixed'
        : 'gemini-3-flash-preview';

    if (result.inputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "EDITOR",
        operation: "groa",
        model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        sessionId: id,
      });
    }

    return NextResponse.json({
      layer: 'GROA',
      result: result.result,
      tokenUsage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GROA başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
