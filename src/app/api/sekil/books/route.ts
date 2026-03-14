import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { createBook, getBooksByProject } from "@/lib/sekil/services/bookManager";

export async function POST(request: Request) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, title } = body;

    if (!projectId || !title) {
      return NextResponse.json(
        { error: "projectId ve title zorunludur." },
        { status: 400 }
      );
    }

    const book = await createBook({
      projectId,
      title,
      description: body.description,
      styleProfileId: body.styleProfileId,
      printConfig: body.printConfig ? JSON.stringify(body.printConfig) : undefined,
    });

    return NextResponse.json(book, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitap oluşturulamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId parametresi zorunludur." },
        { status: 400 }
      );
    }

    const books = await getBooksByProject(projectId);
    return NextResponse.json(books);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kitaplar listelenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
