import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { updatePage, deletePage } from "@/lib/sekil/services/bookManager";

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

    const page = await updatePage(id, {
      prompt: body.prompt,
      characterIds: body.characterIds,
      status: body.status,
      notes: body.notes,
      pageNumber: body.pageNumber,
    });

    return NextResponse.json(page);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sayfa güncellenemedi.";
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
    await deletePage(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sayfa silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
