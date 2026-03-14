import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import {
  getCharacter,
  updateCharacter,
  deleteCharacter,
} from "@/lib/sekil/services/characterManager";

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
    const character = await getCharacter(id);

    if (!character) {
      return NextResponse.json({ error: "Karakter bulunamadı." }, { status: 404 });
    }

    return NextResponse.json(character);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakter getirilemedi.";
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

    const character = await updateCharacter(id, body);
    return NextResponse.json(character);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakter güncellenemedi.";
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
    await deleteCharacter(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakter silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
