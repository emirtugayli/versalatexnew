import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { processPage } from "@/lib/gemini/processor";
import { validateBatch } from "@/lib/validation";
import { checkJobAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";

export const maxDuration = 300;

interface BatchItem {
  sayfaIndex: number;
  imageBase64: string;
  imageMimeType: string;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      jobId?: string;
      items?: BatchItem[];
    };

    if (!body.jobId || !body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: "jobId ve items zorunludur." },
        { status: 400 }
      );
    }

    const access = await checkJobAccess(body.jobId);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    // Mevcut sayfa bilgilerini çek (önizleme ve soru sayısı için)
    const existingPages = await prisma.page.findMany({
      where: {
        jobId: body.jobId,
        sayfaIndex: { in: body.items.map((i) => i.sayfaIndex) },
      },
    });

    const pagesForValidation = body.items.map((item) => {
      const existing = existingPages.find(
        (p) => p.sayfaIndex === item.sayfaIndex
      );
      return {
        sayfaIndex: item.sayfaIndex,
        onizlemeDurumu: existing?.onizlemeDurumu ?? "BEKLIYOR",
        soruSayisi: existing?.soruSayisi ?? null,
      };
    });

    const validation = validateBatch(pagesForValidation);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    // Sayfaları sıralı işle (rate limit için)
    const results: Array<{
      sayfaIndex: number;
      status: "ok" | "error";
      inputTokens?: number;
      outputTokens?: number;
      error?: string;
    }> = [];

    for (const item of body.items) {
      try {
        const result = await processPage(
          body.jobId,
          item.sayfaIndex,
          item.imageBase64,
          item.imageMimeType
        );
        results.push({
          sayfaIndex: item.sayfaIndex,
          status: "ok",
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
        });
      } catch (err: unknown) {
        results.push({
          sayfaIndex: item.sayfaIndex,
          status: "error",
          error: err instanceof Error ? err.message : "İşleme hatası",
        });
      }
    }

    const totalInputTokens = results.reduce(
      (sum, r) => sum + (r.inputTokens ?? 0),
      0
    );
    const totalOutputTokens = results.reduce(
      (sum, r) => sum + (r.outputTokens ?? 0),
      0
    );

    if (totalInputTokens > 0 || totalOutputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "YAZI",
        operation: "batch-process",
        model: "gemini-2.5-flash",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        jobId: body.jobId,
      });
    }

    return NextResponse.json({
      results,
      totalInputTokens,
      totalOutputTokens,
    });
  } catch {
    return NextResponse.json(
      { error: "Toplu işleme başlatılamadı." },
      { status: 500 }
    );
  }
}
