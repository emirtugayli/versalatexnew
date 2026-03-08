import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const projects = await prisma.editorProject.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { sessions: true } },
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
    const body = (await request.json()) as { name?: string };
    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "Proje adı zorunludur." },
        { status: 400 }
      );
    }
    const project = await prisma.editorProject.create({
      data: { name: body.name.trim() },
    });
    return NextResponse.json(project, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Proje oluşturulamadı." },
      { status: 500 }
    );
  }
}
