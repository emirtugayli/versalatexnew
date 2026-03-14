import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import {
  getBook,
  updateBook,
  deleteBook,
  addCharacterToBook,
  removeCharacterFromBook,
} from "@/lib/sekil/services/bookManager";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id } = await params;
    const book = await getBook(id);
    if (!book) {
      return NextResponse.json({ error: "Kitap bulunamadı." }, { status: 404 });
    }

    return NextResponse.json(book);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitap getirilemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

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

    // Handle character additions/removals
    if (body.addCharacterId) {
      await addCharacterToBook(id, body.addCharacterId);
      const book = await getBook(id);
      return NextResponse.json(book);
    }
    if (body.removeCharacterId) {
      await removeCharacterFromBook(id, body.removeCharacterId);
      const book = await getBook(id);
      return NextResponse.json(book);
    }

    const book = await updateBook(id, {
      title: body.title,
      description: body.description,
      styleProfileId: body.styleProfileId,
      printConfig: body.printConfig ? JSON.stringify(body.printConfig) : undefined,
      status: body.status,
    });

    return NextResponse.json(book);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitap güncellenemedi.";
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
    await deleteBook(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitap silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
