import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { updateChapter, deleteChapter } from "@/lib/sekil/services/bookManager";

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

    const chapter = await updateChapter(id, {
      title: body.title,
      order: body.order,
    });

    return NextResponse.json(chapter);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bölüm güncellenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id } = await params;
    await deleteChapter(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bölüm silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
