import { NextResponse } from "next/server";
import { getSession, deleteSession } from "@/lib/sekil/services/sessionManager";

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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session alınamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
