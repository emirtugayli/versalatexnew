import { ANALYSIS_LAYERS, DUMP_SECTION_ORDER, layerToBufferKey } from '../config/layers';
import { assemblePrompt } from '../prompts/assembler';
import { callEditorAI } from './aiClientRouter';
import { parseEditorResponse } from './responseParser';
import * as sm from './sessionManager';
import type {
  AnalysisLayerName,
  LayerResult,
  Finding,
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

// --- K1 Multi-Pass Config ---

const K1_PASSES = [
  { subFocus: 'K1_IMLA', label: 'K1 Pass 1/2 (İmla)' },
  { subFocus: 'K1_DIZGI', label: 'K1 Pass 2/2 (Dizgi+Sembol)' },
] as const;

// --- Core Layer Runner ---

async function runLayer(
  sessionId: string,
  layer: string
): Promise<{ result: LayerResult; inputTokens: number; outputTokens: number }> {
  // K1 multi-pass routing
  if (layer === 'K1') {
    return runK1MultiPass(sessionId);
  }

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

// --- K1 Multi-Pass ---

async function runK1MultiPass(
  sessionId: string
): Promise<{ result: LayerResult; inputTokens: number; outputTokens: number }> {
  const layer = 'K1';
  await sm.updateProgress(sessionId, layer, 'RUNNING');

  try {
    const session = await sm.getSession(sessionId);
    if (!session) throw new Error('Session bulunamadı');

    const buffers = await sm.getAllBuffers(sessionId);

    // Page image — bir kez al, her iki geçişte paylaş
    const pageImage = session.currentPageIndex != null
      ? await sm.getPageImage(sessionId, session.currentPageIndex)
      : null;
    const imageInput = pageImage
      ? { base64: pageImage.imageData, mimeType: pageImage.mimeType }
      : undefined;

    const aiModel = (session.aiModel || 'gemini') as AIModelChoice;

    const passResults: LayerResult[] = [];
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    for (const pass of K1_PASSES) {
      await sm.updateProgress(sessionId, layer, pass.label);

      const { systemPrompt, userMessage } = await assemblePrompt(
        session, layer, buffers, pass.subFocus
      );

      const aiResult = await callEditorAI(
        aiModel, layer, systemPrompt, userMessage, imageInput
      );

      const parsed = parseEditorResponse(aiResult.text, layer);

      if (aiResult.finishReason === 'MAX_TOKENS') {
        console.warn(
          `[Editor] ${pass.label}: Yanıt MAX_TOKENS ile kesildi (outputTokens: ${aiResult.outputTokens})`
        );
      }
      if (parsed.status === 'ERROR') {
        console.error(`[Editor] ${pass.label}: Parse başarısız — ${parsed.error}`);
      }

      passResults.push(parsed);
      totalInputTokens += aiResult.inputTokens;
      totalOutputTokens += aiResult.outputTokens;
    }

    const merged = mergeK1Results(passResults);

    const bufferKey = layerToBufferKey(layer);
    await sm.saveBuffer(sessionId, bufferKey, merged);
    await sm.updateProgress(sessionId, layer, 'COMPLETED');

    return {
      result: merged,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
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

    const bufferKey = layerToBufferKey(layer);
    await sm.saveBuffer(sessionId, bufferKey, errorResult);
    await sm.updateProgress(sessionId, layer, 'COMPLETED');

    return { result: errorResult, inputTokens: 0, outputTokens: 0 };
  }
}

function mergeK1Results(passResults: LayerResult[]): LayerResult {
  const allFindings: Finding[] = [];
  const errors: string[] = [];

  for (const result of passResults) {
    if (result.status === 'ERROR' && result.findings.length === 0) {
      errors.push(result.error || 'Bilinmeyen hata');
      continue;
    }
    allFindings.push(...result.findings);
  }

  const deduped = deduplicateFindings(allFindings);

  const renumbered = deduped.map((finding, index) => ({
    ...finding,
    id: `K1-${String(index + 1).padStart(3, '0')}`,
  }));

  const critical = renumbered.filter(f => f.severity === 'KRİTİK').length;
  const total = renumbered.length;

  const typeCounts = new Map<string, number>();
  for (const f of renumbered) {
    typeCounts.set(f.type, (typeCounts.get(f.type) || 0) + 1);
  }
  let mostFrequent: string | undefined;
  let maxCount = 0;
  for (const [type, count] of typeCounts) {
    if (count > maxCount) {
      maxCount = count;
      mostFrequent = type;
    }
  }

  const status: LayerResult['status'] = errors.length === passResults.length ? 'ERROR' : 'OK';

  const merged: LayerResult = {
    status,
    layer: 'K1',
    findings: renumbered,
    summary: { critical, total, mostFrequent },
  };

  if (errors.length > 0 && errors.length < passResults.length) {
    merged.error = `Kısmi sonuç: ${errors.length} geçiş başarısız (${errors.join('; ')})`;
  } else if (errors.length === passResults.length) {
    merged.error = errors.join('; ');
  }

  return merged;
}

function deduplicateFindings(findings: Finding[]): Finding[] {
  const result: Finding[] = [];

  for (const candidate of findings) {
    const dupeIndex = result.findIndex(existing =>
      areDuplicateFindings(existing, candidate)
    );

    if (dupeIndex === -1) {
      result.push(candidate);
    } else {
      const existing = result[dupeIndex];
      if (getFindingDetailScore(candidate) > getFindingDetailScore(existing)) {
        result[dupeIndex] = candidate;
      }
    }
  }

  return result;
}

function areDuplicateFindings(a: Finding, b: Finding): boolean {
  if (!a.quote || !b.quote) return false;
  if (a.quote === b.quote) return true;

  const normA = a.quote.trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = b.quote.trim().toLowerCase().replace(/\s+/g, ' ');
  if (normA === normB) return true;

  return diceCoefficient(normA, normB) >= 0.85;
}

function diceCoefficient(a: string, b: string): number {
  if (a === b) return 1.0;
  if (a.length < 2 || b.length < 2) return 0.0;

  const bigramsA = new Set<string>();
  for (let i = 0; i < a.length - 1; i++) {
    bigramsA.add(a.slice(i, i + 2));
  }

  const bigramsB = new Set<string>();
  for (let i = 0; i < b.length - 1; i++) {
    bigramsB.add(b.slice(i, i + 2));
  }

  let intersection = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) intersection++;
  }

  return (2 * intersection) / (bigramsA.size + bigramsB.size);
}

function getFindingDetailScore(f: Finding): number {
  let score = 0;
  if (f.issue) score += f.issue.length;
  if (f.suggestion) score += f.suggestion.length;
  if (f.evidence) score += f.evidence.length;
  if (f.quote) score += f.quote.length;
  if (f.location) score += 10;
  return score;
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
