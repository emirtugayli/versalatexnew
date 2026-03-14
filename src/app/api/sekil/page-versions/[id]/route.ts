import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { selectPageVersion } from "@/lib/sekil/services/bookManager";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    if (body.selected) {
      await selectPageVersion(id);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Versiyon güncellenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
