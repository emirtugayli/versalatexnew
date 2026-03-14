import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import {
  createStyleProfile,
  getStyleProfilesByProject,
} from "@/lib/sekil/services/styleProfileManager";

export async function POST(request: Request) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, name } = body;

    if (!projectId || !name) {
      return NextResponse.json(
        { error: "projectId ve name zorunludur." },
        { status: 400 }
      );
    }

    const profile = await createStyleProfile({
      projectId,
      name,
      baseStyleId: body.baseStyleId,
      colorPalette: body.colorPalette,
      lineWeight: body.lineWeight,
      shadingStyle: body.shadingStyle,
      backgroundStyle: body.backgroundStyle,
      texture: body.texture,
      styleTokens: body.styleTokens,
      negativeTokens: body.negativeTokens,
    });

    return NextResponse.json(profile, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stil profili oluşturulamadı.";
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

    const profiles = await getStyleProfilesByProject(projectId);
    return NextResponse.json(profiles);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stil profilleri listelenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
