import { NextResponse } from "next/server";
import { getSession, nextPage } from "@/lib/editor/services/sessionManager";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";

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

    await nextPage(id);

    const updated = await getSession(id);
    return NextResponse.json(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sonraki sayfaya geçilemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
