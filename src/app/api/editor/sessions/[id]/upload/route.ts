import { NextResponse } from "next/server";
import * as sm from "@/lib/editor/services/sessionManager";
import { assembleDocMapPrompt } from "@/lib/editor/prompts/assembler";
import { callEditorAI } from "@/lib/editor/services/aiClientRouter";
import { parseEditorResponse } from "@/lib/editor/services/responseParser";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import type { UploadRequest, PageMapEntry, AIModelChoice } from "@/lib/editor/types";

export const maxDuration = 600;

const CONCURRENCY = 3; // Rate limit koruması: max 3 eşzamanlı Gemini çağrısı

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const access = await checkEditorSessionAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

  try {
    const session = await sm.getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    const body: UploadRequest = await request.json();
    const { pages, totalPages, fileName } = body;

    if (!pages || !Array.isArray(pages) || pages.length === 0) {
      return NextResponse.json({ error: "Sayfa görselleri gerekli." }, { status: 400 });
    }

    // 1. Save page images
    for (const page of pages) {
      await sm.savePage(id, page.pageIndex, page.imageData, page.mimeType);
    }

    // 2. Update document info
    await sm.updateDocument(id, { totalPages, fileName });

    // 3. Run DOC_MAP analysis — paralel batch + retry sweep
    const pageMap: PageMapEntry[] = new Array(pages.length);
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    const updatedSession = await sm.getSession(id);
    if (!updatedSession) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 500 });
    }

    const aiModel = (updatedSession.aiModel || 'gemini') as AIModelChoice;
    const totalStart = Date.now();

    // Helper: tek sayfa AI çağrısı
    async function processPage(page: UploadRequest['pages'][number]) {
      const { systemPrompt, userMessage } = await assembleDocMapPrompt(
        updatedSession!,
        page.pageIndex
      );
      return callEditorAI(
        aiModel,
        'DOC_MAP',
        systemPrompt,
        userMessage,
        { base64: page.imageData, mimeType: page.mimeType }
      );
    }

    // Helper: questions alanını her zaman number[] olarak normalleştir
    function normalizeQuestions(raw: unknown): number[] {
      if (Array.isArray(raw)) return raw.map(Number).filter(n => !isNaN(n));
      if (typeof raw === 'string') {
        return raw.split(/[,\s]+/).map(Number).filter(n => !isNaN(n));
      }
      if (typeof raw === 'number') return [raw];
      return [];
    }

    // Helper: sonucu pageMap'e yaz, başarılıysa true döner
    function applyResult(
      page: UploadRequest['pages'][number],
      result: { text: string; inputTokens: number; outputTokens: number }
    ): boolean {
      totalInputTokens += result.inputTokens;
      totalOutputTokens += result.outputTokens;

      const parsed = parseEditorResponse(result.text, 'DOC_MAP');

      if (parsed.status !== 'ERROR') {
        try {
          const rawData = JSON.parse(result.text);
          if (rawData.pageMap && Array.isArray(rawData.pageMap)) {
            const entry = rawData.pageMap[0] ?? makeFallback(page.pageIndex);
            entry.questions = normalizeQuestions(entry.questions);
            pageMap[page.pageIndex] = entry;
          } else {
            pageMap[page.pageIndex] = {
              pdfPage: page.pageIndex + 1,
              bookPage: rawData.bookPage || 'TANIMSIZ',
              questions: normalizeQuestions(rawData.questions),
              firstQuestionPreview: rawData.firstQuestionPreview || 'OKUNAMADI',
              pageType: rawData.pageType || 'DİĞER',
            };
          }
          return pageMap[page.pageIndex].bookPage !== 'TANIMSIZ';
        } catch {
          console.warn(`[DOC_MAP] Sayfa ${page.pageIndex + 1}: JSON parse hatası. Ham: ${result.text.slice(0, 300)}`);
          pageMap[page.pageIndex] = makeFallback(page.pageIndex);
          return false;
        }
      } else {
        console.warn(`[DOC_MAP] Sayfa ${page.pageIndex + 1}: parse ERROR. Ham: ${result.text.slice(0, 300)}`);
        pageMap[page.pageIndex] = makeFallback(page.pageIndex);
        return false;
      }
    }

    function makeFallback(pageIndex: number): PageMapEntry {
      return {
        pdfPage: pageIndex + 1,
        bookPage: 'TANIMSIZ',
        questions: [],
        firstQuestionPreview: 'OKUNAMADI',
        pageType: 'DİĞER',
      };
    }

    // ── PASS 1: Paralel batch processing ──
    for (let batchStart = 0; batchStart < pages.length; batchStart += CONCURRENCY) {
      const batch = pages.slice(batchStart, batchStart + CONCURRENCY);
      const batchNum = Math.floor(batchStart / CONCURRENCY) + 1;
      const totalBatches = Math.ceil(pages.length / CONCURRENCY);
      console.log(`[DOC_MAP] Batch ${batchNum}/${totalBatches} (sayfa ${batchStart + 1}-${batchStart + batch.length})`);

      const results = await Promise.allSettled(
        batch.map(async (page) => {
          const pageStart = Date.now();
          const result = await processPage(page);
          console.log(`[DOC_MAP] Sayfa ${page.pageIndex + 1} OK (${Date.now() - pageStart}ms)`);
          return { page, result };
        })
      );

      for (const settled of results) {
        if (settled.status === 'fulfilled') {
          applyResult(settled.value.page, settled.value.result);
        } else {
          const failedPage = batch[results.indexOf(settled)];
          pageMap[failedPage.pageIndex] = makeFallback(failedPage.pageIndex);
          console.error(`[DOC_MAP] Sayfa ${failedPage.pageIndex + 1} API HATA:`,
            settled.reason instanceof Error ? settled.reason.message : settled.reason);
        }
      }

      // Batch'ler arası rate limit koruması (1s)
      if (batchStart + CONCURRENCY < pages.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // ── PASS 2: Retry sweep — başarısız sayfaları tek tek yeniden dene ──
    const failedPages = pages.filter((_, i) => !pageMap[i] || pageMap[i].bookPage === 'TANIMSIZ');
    if (failedPages.length > 0) {
      console.log(`[DOC_MAP] Retry sweep: ${failedPages.length} başarısız sayfa tekrar deneniyor...`);
      for (const page of failedPages) {
        await new Promise(resolve => setTimeout(resolve, 1500)); // Rate limit koruması
        try {
          const retryStart = Date.now();
          const result = await processPage(page);
          const ok = applyResult(page, result);
          console.log(`[DOC_MAP] Retry sayfa ${page.pageIndex + 1}: ${ok ? 'BAŞARILI' : 'hâlâ TANIMSIZ'} (${Date.now() - retryStart}ms)`);
        } catch (err) {
          console.error(`[DOC_MAP] Retry sayfa ${page.pageIndex + 1} HATA:`,
            err instanceof Error ? err.message : err);
        }
      }
    }

    console.log(`[DOC_MAP] Tamamlandı: ${pages.length} sayfa, ${Date.now() - totalStart}ms`);

    // 4. Save docMap
    const finalPageMap = pageMap.filter(Boolean);
    await sm.updateDocument(id, {
      docMapData: JSON.stringify(finalPageMap),
    });

    // 5. Update layer
    await sm.updateProgress(id, 'DOC_MAP', 'COMPLETED');

    if (totalInputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "EDITOR",
        operation: "upload",
        model: "gemini-2.5-flash",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        sessionId: id,
      });
    }

    return NextResponse.json({
      totalPages,
      docMap: finalPageMap,
      tokenUsage: { totalInputTokens, totalOutputTokens },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
