import { prisma } from "@/lib/db";
import { buildFullPrompt, SetupConfig, PageContext } from "@/lib/prompts/builder";
import { callGemini } from "./client";
import { parseGeminiResponse } from "./parser";
import type { Job, Page } from "@/generated/prisma/client";

function jobToSetupConfig(job: Job): SetupConfig {
  return {
    egitimKademesi: job.egitimKademesi,
    icerikTuru: job.icerikTuru,
    sinifDuzeyi: job.sinifDuzeyi,
    mebKazanimYili: job.mebKazanimYili,
    mebKaynak: job.mebKaynak,
    projeKodu: job.projeKodu,
    magentaOtomatik: job.magentaOtomatik,
    imlaDuzeltme: job.imlaDuzeltme,
    acikUcluOtomatikCevap: job.acikUcluOtomatikCevap,
    sirkumfleksDuzeltme: job.sirkumfleksDuzeltme,
    sirkumfleksWhitelist: job.sirkumfleksWhitelist,
    secenekSayisi: job.secenekSayisi,
    dereceOtomatikEkle: job.dereceOtomatikEkle,
    greekFontmap: job.greekFontmap,
    pdfToplamSayfa: job.pdfToplamSayfa,
  };
}

function pageToPageContext(page: Page): PageContext {
  return {
    sayfaIndex: page.sayfaIndex,
    basiliSayfaNo: page.basiliSayfaNo,
    onizlemeDurumu: page.onizlemeDurumu,
    batchAralik: null,
  };
}

export interface ProcessResult {
  page: Page;
  inputTokens: number;
  outputTokens: number;
}

export async function processPage(
  jobId: string,
  sayfaIndex: number,
  imageBase64: string,
  imageMimeType: string
): Promise<ProcessResult> {
  // 1. Job'ı çek
  const job = await prisma.job.findUniqueOrThrow({
    where: { id: jobId },
  });

  // 2. Page'i bul veya oluştur
  let page = await prisma.page.findFirst({
    where: { jobId, sayfaIndex },
  });

  if (!page) {
    page = await prisma.page.create({
      data: {
        jobId,
        sayfaIndex,
        onizlemeDurumu: "BEKLIYOR",
        islemeDurumu: "BEKLIYOR",
      },
    });
  }

  // 3. Önizleme kontrol
  if (page.onizlemeDurumu !== "TAMAMLANDI") {
    throw new Error("ONIZLEME_GEREKLI: Sayfa önizlemesi onaylanmamış.");
  }

  // 4. İşleme durumunu güncelle
  page = await prisma.page.update({
    where: { id: page.id },
    data: {
      islemeDurumu: "ISLENIYOR",
      errorCode: null,
      errorDetails: null,
      output: null,
    },
  });

  try {
    // 5. Prompt oluştur
    const setup = jobToSetupConfig(job);
    const pageCtx = pageToPageContext(page);
    const { systemPrompt, runtimeContext } = buildFullPrompt(
      setup,
      pageCtx,
      "Bu sayfayı işle ve veri bloğuna dönüştür."
    );

    // 6. Gemini çağrısı
    const geminiResult = await callGemini(systemPrompt, runtimeContext, {
      base64: imageBase64,
      mimeType: imageMimeType,
    });

    // 7. Response parse
    const parsed = parseGeminiResponse(geminiResult.text);

    // 8. Sonucu kaydet
    if (parsed.type === "success") {
      page = await prisma.page.update({
        where: { id: page.id },
        data: {
          islemeDurumu: "TAMAMLANDI",
          output: parsed.output,
          soruSayisi: parsed.soruSayisi,
          tipDagilimi: parsed.tipDagilimi
            ? JSON.stringify(parsed.tipDagilimi)
            : null,
          errorCode: null,
          errorDetails: null,
        },
      });
    } else if (parsed.type === "error") {
      page = await prisma.page.update({
        where: { id: page.id },
        data: {
          islemeDurumu: "HATA",
          errorCode: parsed.code,
          errorDetails: JSON.stringify({
            category: parsed.category,
            severity: parsed.severity,
            message: parsed.message,
            details: parsed.details,
          }),
          output: null,
        },
      });
    } else {
      // Beklenmeyen format
      page = await prisma.page.update({
        where: { id: page.id },
        data: {
          islemeDurumu: "HATA",
          errorCode: "UNEXPECTED_FORMAT",
          errorDetails: JSON.stringify({ raw: geminiResult.text.substring(0, 500) }),
        },
      });
    }

    return {
      page,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    const errorCode = errorMessage.startsWith("ONIZLEME_GEREKLI")
      ? "ONIZLEME_GEREKLI"
      : "GEMINI_ERROR";

    page = await prisma.page.update({
      where: { id: page.id },
      data: {
        islemeDurumu: "HATA",
        errorCode,
        errorDetails: JSON.stringify({ message: errorMessage }),
      },
    });

    throw error;
  }
}
