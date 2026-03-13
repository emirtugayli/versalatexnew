import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthSession } from "@/lib/auth-helpers";

export async function GET() {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const projects = await prisma.sekilProject.findMany({
      where: auth.isAdmin ? {} : { userId: auth.userId! },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { sessions: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json(projects);
  } catch {
    return NextResponse.json(
      { error: "Projeler yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const body = (await request.json()) as { name?: string };
    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "Proje adı zorunludur." },
        { status: 400 }
      );
    }
    const project = await prisma.sekilProject.create({
      data: { name: body.name.trim(), userId: auth.userId! },
    });
    return NextResponse.json(project, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Proje oluşturulamadı." },
      { status: 500 }
    );
  }
}
