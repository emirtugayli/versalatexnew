import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { validateSetup, getDefaultSecenekSayisi } from "@/lib/validation";
import { checkProjectAccess } from "@/lib/auth-helpers";

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      projectId?: string;
      egitimKademesi?: string;
      icerikTuru?: string;
      sinifDuzeyi?: number;
      mebKazanimYili?: string;
      mebKaynak?: string;
      projeKodu?: string;
      magentaOtomatik?: boolean;
      imlaDuzeltme?: boolean;
      acikUcluOtomatikCevap?: boolean;
      sirkumfleksDuzeltme?: boolean;
      sirkumfleksWhitelist?: string | null;
      secenekSayisi?: number | null;
      dereceOtomatikEkle?: boolean;
      greekFontmap?: boolean;
    };

    if (!body.projectId) {
      return NextResponse.json(
        { error: "projectId zorunludur." },
        { status: 400 }
      );
    }

    const access = await checkProjectAccess(body.projectId);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    const validation = validateSetup({
      egitimKademesi: body.egitimKademesi,
      icerikTuru: body.icerikTuru,
      sinifDuzeyi: body.sinifDuzeyi,
      mebKazanimYili: body.mebKazanimYili,
      mebKaynak: body.mebKaynak,
      secenekSayisi: body.secenekSayisi,
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    // secenekSayisi belirtilmemişse varsayılanı hesapla
    let secenekSayisi = body.secenekSayisi ?? null;
    if (
      secenekSayisi == null &&
      body.icerikTuru !== "KONU_ANLATIM" &&
      body.egitimKademesi
    ) {
      secenekSayisi = getDefaultSecenekSayisi(body.egitimKademesi);
    }

    const job = await prisma.job.create({
      data: {
        projectId: body.projectId,
        egitimKademesi: body.egitimKademesi!,
        icerikTuru: body.icerikTuru!,
        sinifDuzeyi: body.sinifDuzeyi!,
        mebKazanimYili: body.mebKazanimYili!,
        mebKaynak: body.mebKaynak!,
        projeKodu: body.projeKodu ?? "SORU",
        magentaOtomatik: body.magentaOtomatik ?? false,
        imlaDuzeltme: body.imlaDuzeltme ?? false,
        acikUcluOtomatikCevap: body.acikUcluOtomatikCevap ?? false,
        sirkumfleksDuzeltme: body.sirkumfleksDuzeltme ?? false,
        sirkumfleksWhitelist: body.sirkumfleksWhitelist ?? null,
        secenekSayisi,
        dereceOtomatikEkle: body.dereceOtomatikEkle ?? false,
        greekFontmap: body.greekFontmap ?? false,
      },
    });

    return NextResponse.json(job, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "İş oluşturulamadı." },
      { status: 500 }
    );
  }
}
