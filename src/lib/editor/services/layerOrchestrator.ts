import { ANALYSIS_LAYERS, DUMP_SECTION_ORDER, layerToBufferKey } from '../config/layers';
import { assemblePrompt } from '../prompts/assembler';
import { callEditorAI } from './aiClientRouter';
import { parseEditorResponse } from './responseParser';
import * as sm from './sessionManager';
import type {
  AnalysisLayerName,
  LayerResult,
  FullAnalysisResult,
  DumpResult,
  CriticalFinding,
  BufferLayerKey,
  AIModelChoice,
} from '../types';

// --- Mod A: Tam Otomatik ---

export async function runFullAnalysis(sessionId: string): Promise<FullAnalysisResult> {
  const session = await sm.getSession(sessionId);
  if (!session) throw new Error('Session bulunamadı');
  if (!session.pageLocked) throw new Error('Sayfa kilitlenmemiş');

  const results: Record<string, LayerResult> = {};
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (const layer of ANALYSIS_LAYERS) {
    const layerResult = await runLayer(sessionId, layer);
    results[layer] = layerResult.result;
    totalInputTokens += layerResult.inputTokens;
    totalOutputTokens += layerResult.outputTokens;
    // Kritik bulgu olsa bile devam et (Düzeltme notu #5)
  }

  const hasCriticalFindings = Object.values(results).some(r => (r.summary?.critical ?? 0) > 0);

  // Visible results (reportMode gate)
  const visibleStart = sm.getVisibleLayerStart(session.reportMode);
  const startIndex = ANALYSIS_LAYERS.indexOf(visibleStart as AnalysisLayerName);
  const visibleResults: Record<string, LayerResult> = {};
  for (const layer of ANALYSIS_LAYERS) {
    const idx = ANALYSIS_LAYERS.indexOf(layer);
    if (idx >= startIndex) {
      visibleResults[layer] = results[layer];
    }
  }

  return {
    status: hasCriticalFindings ? 'ERROR' : 'OK',
    results,
    visibleResults,
    hasCriticalFindings,
    tokenUsage: { totalInputTokens, totalOutputTokens },
  };
}

// --- Mod B: Tek Katman ---

export async function runSingleLayer(
  sessionId: string,
  layer: string
): Promise<{ result: LayerResult; inputTokens: number; outputTokens: number }> {
  return runLayer(sessionId, layer);
}

// --- Mod C: Seçmeli ---

export async function runSelectedLayers(
  sessionId: string,
  layers: AnalysisLayerName[]
): Promise<FullAnalysisResult> {
  const session = await sm.getSession(sessionId);
  if (!session) throw new Error('Session bulunamadı');
  if (!session.pageLocked) throw new Error('Sayfa kilitlenmemiş');

  // Sırayı koru
  const orderedLayers = ANALYSIS_LAYERS.filter(l => layers.includes(l));

  const results: Record<string, LayerResult> = {};
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (const layer of orderedLayers) {
    const layerResult = await runLayer(sessionId, layer);
    results[layer] = layerResult.result;
    totalInputTokens += layerResult.inputTokens;
    totalOutputTokens += layerResult.outputTokens;
  }

  const hasCriticalFindings = Object.values(results).some(r => (r.summary?.critical ?? 0) > 0);

  return {
    status: hasCriticalFindings ? 'ERROR' : 'OK',
    results,
    visibleResults: results,
    hasCriticalFindings,
    tokenUsage: { totalInputTokens, totalOutputTokens },
  };
}

// --- Core Layer Runner ---

async function runLayer(
  sessionId: string,
  layer: string
): Promise<{ result: LayerResult; inputTokens: number; outputTokens: number }> {
  // 1. Progress: RUNNING
  await sm.updateProgress(sessionId, layer, 'RUNNING');

  try {
    // 2. Session & buffers
    const session = await sm.getSession(sessionId);
    if (!session) throw new Error('Session bulunamadı');

    const buffers = await sm.getAllBuffers(sessionId);

    // 3. Prompt assembly
    const { systemPrompt, userMessage } = await assemblePrompt(session, layer, buffers);

    // 4. Page image
    const pageImage = session.currentPageIndex != null
      ? await sm.getPageImage(sessionId, session.currentPageIndex)
      : null;

    // 5. AI API call (Gemini / GPT / Hybrid routing)
    const aiModel = (session.aiModel || 'gemini') as AIModelChoice;
    const geminiResult = await callEditorAI(
      aiModel,
      layer,
      systemPrompt,
      userMessage,
      pageImage ? { base64: pageImage.imageData, mimeType: pageImage.mimeType } : undefined
    );

    // 6. Parse response
    const parsed = parseEditorResponse(geminiResult.text, layer);

    // 6b. Kesilme ve parse hatası logları
    if (geminiResult.finishReason === 'MAX_TOKENS') {
      console.warn(
        `[Editor] ${layer}: Gemini yanıtı MAX_TOKENS ile kesildi (outputTokens: ${geminiResult.outputTokens})`
      );
    }
    if (parsed.status === 'ERROR') {
      console.error(`[Editor] ${layer}: Parse başarısız — ${parsed.error}`);
    }

    // 7. Save buffer
    const bufferKey = layerToBufferKey(layer);
    await sm.saveBuffer(sessionId, bufferKey, parsed);

    // 8. Progress: COMPLETED
    await sm.updateProgress(sessionId, layer, 'COMPLETED');

    return {
      result: parsed,
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    const errorResult: LayerResult = {
      status: 'ERROR',
      layer,
      findings: [],
      summary: { critical: 0, total: 0 },
      error: errorMessage,
    };

    // Save error as buffer so it's visible in dump
    const bufferKey = layerToBufferKey(layer);
    await sm.saveBuffer(sessionId, bufferKey, errorResult);
    await sm.updateProgress(sessionId, layer, 'COMPLETED');

    return { result: errorResult, inputTokens: 0, outputTokens: 0 };
  }
}

// --- DUMP (backend-only, Gemini API çağrısı yok) ---

export async function generateDump(sessionId: string): Promise<DumpResult> {
  const session = await sm.getSession(sessionId);
  if (!session) throw new Error('Session bulunamadı');

  const allBuffers = await sm.getAllBuffers(sessionId);

  // Header
  const now = new Date();
  const timestamp = now.toISOString().replace('T', ' ').slice(0, 19);
  const header = {
    pageId: session.currentPageId || '',
    fingerprint: session.currentFingerprint || '',
    mebYear: session.mebYear || '',
    pdfType: session.pdfType,
    timestamp,
    version: 'VERSALATEX_EDITOR_v1.0',
  };

  // Sections — GROA dahil (Düzeltme notu #3)
  const sections: Record<string, LayerResult | string> = {};
  for (const { key, bufferKey } of DUMP_SECTION_ORDER) {
    if (allBuffers[bufferKey]) {
      try {
        sections[key] = JSON.parse(allBuffers[bufferKey]) as LayerResult;
      } catch {
        sections[key] = allBuffers[bufferKey];
      }
    } else {
      sections[key] = 'YOK/ÜRETİLMEDİ';
    }
  }

  // Critical findings
  const criticalFindings: CriticalFinding[] = [];
  for (const { key, bufferKey } of DUMP_SECTION_ORDER) {
    if (!allBuffers[bufferKey]) continue;
    try {
      const parsed = JSON.parse(allBuffers[bufferKey]) as LayerResult;
      if (parsed.findings) {
        for (const f of parsed.findings) {
          if (f.severity === 'KRİTİK') {
            criticalFindings.push({
              source: key.replace(/^[A-H]_/, ''),
              id: f.id,
              issue: f.issue,
            });
          }
        }
      }
    } catch { /* skip unparseable buffers */ }
  }

  // Overall assessment
  const totalFindings = Object.values(allBuffers).reduce((sum, data) => {
    try {
      const p = JSON.parse(data) as LayerResult;
      return sum + (p.summary?.total ?? 0);
    } catch { return sum; }
  }, 0);

  const overallAssessment = criticalFindings.length > 0
    ? `Sayfa ${session.currentPageId || ''}: ${criticalFindings.length} kritik bulgu tespit edildi. Toplam ${totalFindings} bulgu. Revizyon önerilir.`
    : `Sayfa ${session.currentPageId || ''}: Kritik bulgu yok. Toplam ${totalFindings} bulgu.`;

  // CSV satırı
  const docMap = session.docMapData ? JSON.parse(session.docMapData) : [];
  const pageEntry = docMap.find((e: { pdfPage: number }) => e.pdfPage === (session.currentPageIndex ?? 0) + 1);
  const bookPage = pageEntry?.bookPage || 'TANIMSIZ';

  const score = Math.max(0, 100 - criticalFindings.length * 20 - (totalFindings - criticalFindings.length) * 5);
  const csv = [
    timestamp.slice(0, 16),
    bookPage,
    session.id.slice(0, 8),
    session.subjectLabel,
    score,
    criticalFindings.length > 0 ? 'EVET' : 'HAYIR',
    criticalFindings.length > 0 ? 'REVİZYON' : 'ONAY',
    overallAssessment.slice(0, 60),
  ].join(';');

  const seal = `DENETİM TAMAMLANDI: ${timestamp} | VERSALATEX_EDITOR_v1.0`;

  // Save to history
  const hasCritical = criticalFindings.length > 0;
  const decision = hasCritical ? 'REVİZYON' : 'ONAY';
  const summaryNote = overallAssessment.slice(0, 60);

  const dump: DumpResult = {
    layer: 'DUMP',
    header,
    criticalFindings,
    sections: sections as DumpResult['sections'],
    overallAssessment,
    csv,
    seal,
  };

  await sm.savePageToHistory(
    sessionId,
    session.currentPageId || '',
    session.currentPageIndex ?? 0,
    score,
    hasCritical,
    decision,
    summaryNote,
    JSON.stringify(dump)
  );

  // Update progress
  await sm.updateProgress(sessionId, 'DUMP', 'COMPLETED');

  return dump;
}
