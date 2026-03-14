import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { createPage } from "@/lib/sekil/services/bookManager";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id: chapterId } = await params;
    const body = await request.json();

    const page = await createPage({
      chapterId,
      pageNumber: body.pageNumber,
      prompt: body.prompt,
      characterIds: body.characterIds,
    });

    return NextResponse.json(page, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sayfa oluşturulamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
