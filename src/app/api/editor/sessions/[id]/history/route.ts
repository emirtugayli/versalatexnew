import { NextResponse } from "next/server";
import { getSession, getPageHistory } from "@/lib/editor/services/sessionManager";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";

export async function GET(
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

    const history = await getPageHistory(id);
    return NextResponse.json(history);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Geçmiş yüklenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
