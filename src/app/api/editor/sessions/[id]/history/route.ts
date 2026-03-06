import { NextResponse } from "next/server";
import { getSession, getPageHistory } from "@/lib/editor/services/sessionManager";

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

    const history = await getPageHistory(id);
    return NextResponse.json(history);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Geçmiş yüklenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
