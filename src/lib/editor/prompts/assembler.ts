import fs from 'fs';
import path from 'path';
import { LAYER_MODULE_MAP, getLayerContextDependencies } from '../config/layers';
import type { AssembledPrompt, EditorSessionState, LayerResult, BufferLayerKey } from '../types';

const moduleCache = new Map<string, string>();

const MODULES_DIR = path.join(process.cwd(), 'src/lib/editor/prompts/modules');

async function loadModule(moduleName: string): Promise<string> {
  const cached = moduleCache.get(moduleName);
  if (cached) return cached;

  const filePath = path.join(MODULES_DIR, `${moduleName}.md`);
  const content = await fs.promises.readFile(filePath, 'utf-8');
  moduleCache.set(moduleName, content);
  return content;
}

/**
 * Prompt birleştirme: BASE + aktif modül + session context
 * Hedef: ~1300-1400 token per call
 */
export async function assemblePrompt(
  session: EditorSessionState,
  layer: string,
  buffers?: Record<string, string>
): Promise<AssembledPrompt> {
  // 1. Base identity (her zaman)
  const base = await loadModule('00_BASE_IDENTITY');

  // 2. Aktif katman modülü
  const activeModuleName = LAYER_MODULE_MAP[layer];
  const moduleContent = activeModuleName
    ? await loadModule(activeModuleName)
    : '';

  // 3. Session context (katmana göre minimal)
  const context = buildContext(session, layer, buffers);

  const systemPrompt = `${base}\n\n${moduleContent}`;
  const userMessage = `## OTURUM BAĞLAMI\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n\nBu sayfayı analiz et.`;

  return { systemPrompt, userMessage };
}

function buildContext(
  session: EditorSessionState,
  layer: string,
  buffers?: Record<string, string>
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    config: {
      level: session.level,
      grade: session.grade,
      subject: session.subjectLabel,
      pdfType: session.pdfType,
      pdfTypeLabel: session.pdfTypeLabel,
      testMode: session.testMode,
      reportMode: session.reportMode,
    },
    currentPage: {
      pageId: session.currentPageId,
      pageIndex: session.currentPageIndex,
      fingerprint: session.currentFingerprint,
      mebYear: session.mebYear,
      answerType: session.answerType,
    },
    currentLayer: layer,
  };

  if (!buffers) return base;

  const deps = getLayerContextDependencies(layer);
  if (deps.length === 0) return base;

  // K4 → K1 summary
  if (layer === 'K4' && buffers['k1']) {
    const k1Summary = safeParseSummary(buffers['k1']);
    if (k1Summary) base.k1Summary = k1Summary;
  }

  // K5 → K4 summary
  if (layer === 'K5' && buffers['k4']) {
    const k4Summary = safeParseSummary(buffers['k4']);
    if (k4Summary) base.k4Summary = k4Summary;
  }

  // SOLVE → K4 summary
  if (layer === 'SOLVE' && buffers['k4']) {
    const k4Summary = safeParseSummary(buffers['k4']);
    if (k4Summary) base.k4Summary = k4Summary;
  }

  // COMPARISON → K4 spreadsheet + K5 summary/findings + targetExam
  if (layer === 'COMPARISON') {
    if (buffers['k4']) {
      try {
        const k4Parsed = JSON.parse(buffers['k4']) as LayerResult;
        if (k4Parsed.spreadsheet) base.k4Spreadsheet = k4Parsed.spreadsheet;
      } catch { /* skip */ }
    }
    if (buffers['k5']) {
      base.k5Summary = safeParseSummary(buffers['k5']);
      try {
        const k5Parsed = JSON.parse(buffers['k5']) as LayerResult;
        if (k5Parsed.findings) base.k5Findings = k5Parsed.findings;
      } catch { /* skip */ }
    }
    base.targetExam = deriveTargetExam(session);
  }

  // HITL → all summaries
  if (layer === 'HITL') {
    base.allSummaries = getAllSummaries(buffers);
  }

  // DUMP → all buffers (DUMP is backend-only, but context might be needed)
  if (layer === 'DUMP') {
    base.allBuffers = buffers;
  }

  return base;
}

function safeParseSummary(bufferData: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(bufferData) as LayerResult;
    return (parsed.summary as unknown as Record<string, unknown>) || null;
  } catch {
    return null;
  }
}

function getAllSummaries(buffers: Record<string, string>): Record<string, unknown> {
  const summaries: Record<string, unknown> = {};
  const keys: BufferLayerKey[] = ['k1', 'k2', 'k3', 'k4', 'k5'];
  for (const key of keys) {
    if (buffers[key]) {
      summaries[key] = safeParseSummary(buffers[key]);
    }
  }
  return summaries;
}

/** DOC_MAP için özel prompt: sayfa bazlı haritalama */
export async function assembleDocMapPrompt(
  session: EditorSessionState,
  pageIndex: number
): Promise<AssembledPrompt> {
  const base = await loadModule('00_BASE_IDENTITY');
  const docMapModule = await loadModule('10_DOC_MAP');

  const context = {
    config: {
      level: session.level,
      grade: session.grade,
      subject: session.subjectLabel,
      pdfType: session.pdfType,
    },
    pageIndex,
    totalPages: session.totalPages,
  };

  const systemPrompt = `${base}\n\n${docMapModule}`;
  const userMessage = `## OTURUM BAĞLAMI\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n\nBu sayfayı haritala. PDF sayfa numarası: ${pageIndex + 1}`;

  return { systemPrompt, userMessage };
}

/** COMPARISON katmanı için hedef sınav türünü belirle */
function deriveTargetExam(session: EditorSessionState): string {
  if (session.grade === '8' || session.level === 'SINAV_HAZIRLIK') {
    if (session.grade === '8' || session.grade === 'LGS') return 'LGS';
    if (['TYT', '12'].includes(session.grade)) return 'TYT';
  }
  return 'KONU_TARAMA';
}
