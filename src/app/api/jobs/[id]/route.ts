import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkJobAccess } from "@/lib/auth-helpers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const access = await checkJobAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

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
