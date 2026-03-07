import { NextResponse } from "next/server";
import * as sm from "@/lib/editor/services/sessionManager";
import { assembleDocMapPrompt } from "@/lib/editor/prompts/assembler";
import { callEditorAI } from "@/lib/editor/services/aiClientRouter";
import { parseEditorResponse } from "@/lib/editor/services/responseParser";
import type { UploadRequest, PageMapEntry, AIModelChoice } from "@/lib/editor/types";

export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

    // 3. Run DOC_MAP analysis for each page
    const pageMap: PageMapEntry[] = [];
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    // Refresh session for assembler
    const updatedSession = await sm.getSession(id);
    if (!updatedSession) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 500 });
    }

    for (const page of pages) {
      const { systemPrompt, userMessage } = await assembleDocMapPrompt(
        updatedSession,
        page.pageIndex
      );

      try {
        const aiModel = (updatedSession.aiModel || 'gemini') as AIModelChoice;
        const result = await callEditorAI(
          aiModel,
          'DOC_MAP',
          systemPrompt,
          userMessage,
          { base64: page.imageData, mimeType: page.mimeType }
        );

        totalInputTokens += result.inputTokens;
        totalOutputTokens += result.outputTokens;

        const parsed = parseEditorResponse(result.text, 'DOC_MAP');

        // DOC_MAP response'undan pageMap entry çıkar
        if (parsed.status !== 'ERROR') {
          const rawData = JSON.parse(result.text);
          if (rawData.pageMap && Array.isArray(rawData.pageMap)) {
            pageMap.push(...rawData.pageMap);
          } else {
            // Tek sayfa dönüşü
            pageMap.push({
              pdfPage: page.pageIndex + 1,
              bookPage: rawData.bookPage || 'TANIMSIZ',
              questions: rawData.questions || [],
              firstQuestionPreview: rawData.firstQuestionPreview || 'OKUNAMADI',
              pageType: rawData.pageType || 'DİĞER',
            });
          }
        } else {
          // Parse error — fallback entry
          pageMap.push({
            pdfPage: page.pageIndex + 1,
            bookPage: 'TANIMSIZ',
            questions: [],
            firstQuestionPreview: 'OKUNAMADI',
            pageType: 'DİĞER',
          });
        }
      } catch {
        // Gemini error — fallback entry
        pageMap.push({
          pdfPage: page.pageIndex + 1,
          bookPage: 'TANIMSIZ',
          questions: [],
          firstQuestionPreview: 'OKUNAMADI',
          pageType: 'DİĞER',
        });
      }

      // Rate limit koruması: 500ms delay (Düzeltme notu #4)
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // 4. Save docMap
    await sm.updateDocument(id, {
      docMapData: JSON.stringify(pageMap),
    });

    // 5. Update layer
    await sm.updateProgress(id, 'DOC_MAP', 'COMPLETED');

    return NextResponse.json({
      totalPages,
      docMap: pageMap,
      tokenUsage: { totalInputTokens, totalOutputTokens },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
