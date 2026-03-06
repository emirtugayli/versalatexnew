import { NextResponse } from "next/server";
import {
  getSession,
  resetRender,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";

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

    if (!isPhaseCompleted(session, 'RENDER')) {
      return NextResponse.json(
        { error: "Yeni üretim için önce en az bir render tamamlanmış olmalı." },
        { status: 400 }
      );
    }

    // Render verilerini sifirla, analysis ve composition kalir
    await resetRender(id);

    return NextResponse.json({
      ok: true,
      currentPhase: 'RENDER',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Yeni üretim hazırlığı başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
