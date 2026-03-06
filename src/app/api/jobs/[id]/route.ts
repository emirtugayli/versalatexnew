import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        pages: {
          orderBy: { sayfaIndex: "asc" },
        },
      },
    });
    if (!job) {
      return NextResponse.json(
        { error: "İş bulunamadı." },
        { status: 404 }
      );
    }
    return NextResponse.json(job);
  } catch {
    return NextResponse.json(
      { error: "İş yüklenemedi." },
      { status: 500 }
    );
  }
}
