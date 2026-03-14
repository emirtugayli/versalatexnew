import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import {
  getStyleProfile,
  updateStyleProfile,
  deleteStyleProfile,
} from "@/lib/sekil/services/styleProfileManager";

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
    const profile = await getStyleProfile(id);
    if (!profile) {
      return NextResponse.json({ error: "Stil profili bulunamadı." }, { status: 404 });
    }

    return NextResponse.json(profile);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stil profili getirilemedi.";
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

    const profile = await updateStyleProfile(id, body);
    return NextResponse.json(profile);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stil profili güncellenemedi.";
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
    await deleteStyleProfile(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stil profili silinemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
