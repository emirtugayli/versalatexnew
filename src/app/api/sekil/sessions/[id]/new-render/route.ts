import { NextResponse } from "next/server";
import {
  getSession,
  resetRender,
  isPhaseCompleted,
} from "@/lib/sekil/services/sessionManager";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const access = await checkSekilSessionAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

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
