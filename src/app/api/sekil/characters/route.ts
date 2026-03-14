import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { createCharacter, getCharactersByProject } from "@/lib/sekil/services/characterManager";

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

    const character = await createCharacter({
      projectId,
      name,
      ageRange: body.ageRange,
      gender: body.gender,
      physicalTraits: body.physicalTraits,
      clothing: body.clothing,
      accessories: body.accessories,
      personality: body.personality,
      colorPalette: body.colorPalette,
    });

    return NextResponse.json(character, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakter oluşturulamadı.";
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

    const characters = await getCharactersByProject(projectId);
    return NextResponse.json(characters);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakterler listelenemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
