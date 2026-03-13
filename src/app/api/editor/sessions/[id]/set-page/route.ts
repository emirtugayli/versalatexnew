import { NextResponse } from "next/server";
import { getSession, lockPage } from "@/lib/editor/services/sessionManager";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";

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

    if (!session.docMapLocked) {
      return NextResponse.json(
        { error: "Önce doküman haritası onaylanmalı." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { pageIndex, mebYear, answerType } = body;

    if (pageIndex == null || typeof pageIndex !== 'number') {
      return NextResponse.json({ error: "pageIndex zorunludur." }, { status: 400 });
    }

    // mebYear format: YYYY-YYYY
    if (mebYear && !/^\d{4}-\d{4}$/.test(mebYear)) {
      return NextResponse.json(
        { error: "mebYear formatı YYYY-YYYY olmalı." },
        { status: 400 }
      );
    }

    // answerType enum
    const validAnswerTypes = ['ACIK', 'KAPALI', 'MEVCUT'];
    if (answerType && !validAnswerTypes.includes(answerType)) {
      return NextResponse.json(
        { error: "answerType ACIK, KAPALI veya MEVCUT olmalı." },
        { status: 400 }
      );
    }

    await lockPage(id, pageIndex, mebYear || '', answerType || 'KAPALI');

    const updated = await getSession(id);
    return NextResponse.json(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sayfa kilitlenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
