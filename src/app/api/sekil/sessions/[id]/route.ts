import { NextResponse } from "next/server";
import { getSession, deleteSession } from "@/lib/sekil/services/sessionManager";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";

export async function GET(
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
    return NextResponse.json(session);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session alınamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const access = await checkSekilSessionAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    await deleteSession(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
