import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkProjectAccess } from "@/lib/auth-helpers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const access = await checkProjectAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        jobs: {
          orderBy: { createdAt: "desc" },
          include: {
            _count: { select: { pages: true } },
          },
        },
      },
    });
    if (!project) {
      return NextResponse.json(
        { error: "Proje bulunamadı." },
        { status: 404 }
      );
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
  try {
    const access = await checkProjectAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Proje silinemedi." },
      { status: 500 }
    );
  }
}
