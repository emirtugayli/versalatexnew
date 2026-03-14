import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { createChapter } from "@/lib/sekil/services/bookManager";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id: bookId } = await params;
    const body = await request.json();

    if (!body.title) {
      return NextResponse.json(
        { error: "title zorunludur." },
        { status: 400 }
      );
    }

    const chapter = await createChapter({
      bookId,
      title: body.title,
      order: body.order,
    });

    return NextResponse.json(chapter, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bölüm oluşturulamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
