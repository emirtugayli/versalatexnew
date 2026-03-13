import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkJobAccess } from "@/lib/auth-helpers";

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      jobId?: string;
      sayfaIndex?: number;
      basiliSayfaNo?: string | null;
    };

    if (!body.jobId || body.sayfaIndex == null) {
      return NextResponse.json(
        { error: "jobId ve sayfaIndex zorunludur." },
        { status: 400 }
      );
    }

    const access = await checkJobAccess(body.jobId);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    // Page upsert — yoksa oluştur, varsa güncelle
    const page = await prisma.page.upsert({
      where: {
        jobId_sayfaIndex: {
          jobId: body.jobId,
          sayfaIndex: body.sayfaIndex,
        },
      },
      update: {
        onizlemeDurumu: "TAMAMLANDI",
        basiliSayfaNo: body.basiliSayfaNo ?? null,
      },
      create: {
        jobId: body.jobId,
        sayfaIndex: body.sayfaIndex,
        onizlemeDurumu: "TAMAMLANDI",
        islemeDurumu: "BEKLIYOR",
        basiliSayfaNo: body.basiliSayfaNo ?? null,
      },
    });

    return NextResponse.json(page);
  } catch (error) {
    console.error("Preview error:", error);
    return NextResponse.json(
      { error: "Önizleme onaylanamadı." },
      { status: 500 }
    );
  }
}
