import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkEditorProjectAccess } from "@/lib/auth-helpers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const access = await checkEditorProjectAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

  try {
    const project = await prisma.editorProject.findUnique({
      where: { id },
      include: {
        sessions: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!project) {
      return NextResponse.json({ error: "Proje bulunamadı." }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch {
    return NextResponse.json(
      { error: "Proje yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const access = await checkEditorProjectAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

  try {
    await prisma.editorProject.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Proje silinemedi." },
      { status: 500 }
    );
  }
}
