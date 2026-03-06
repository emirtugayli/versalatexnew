import { NextResponse } from "next/server";
import { getSession, deleteSession } from "@/lib/editor/services/sessionManager";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }
    return NextResponse.json(session);
  } catch {
    return NextResponse.json({ error: "Session yüklenemedi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await deleteSession(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Session silinemedi." }, { status: 500 });
  }
}
