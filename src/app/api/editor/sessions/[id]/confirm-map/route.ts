import { NextResponse } from "next/server";
import { getSession, confirmMap } from "@/lib/editor/services/sessionManager";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";
import type { PageMapEntry } from "@/lib/editor/types";

export async function POST(
  request: Request,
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

    const body = await request.json();
    const docMap: PageMapEntry[] = body.docMap;

    if (!docMap || !Array.isArray(docMap)) {
      return NextResponse.json({ error: "docMap zorunludur." }, { status: 400 });
    }

    await confirmMap(id, docMap);

    const updated = await getSession(id);
    return NextResponse.json(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Harita onaylanamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
