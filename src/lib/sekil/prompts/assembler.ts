import fs from 'fs';
import path from 'path';
import type { SekilSessionState, AssembledPrompt, SekilBufferPhase } from '../types';

const moduleCache = new Map<string, string>();

const MODULES_DIR = path.join(process.cwd(), 'src/lib/sekil/prompts/modules');

async function loadModule(moduleName: string): Promise<string> {
  const cached = moduleCache.get(moduleName);
  if (cached) return cached;

  const filePath = path.join(MODULES_DIR, `${moduleName}.md`);
  const content = await fs.promises.readFile(filePath, 'utf-8');
  moduleCache.set(moduleName, content);
  return content;
}

// Faz → Modul eslestirmesi
const PHASE_MODULE_MAP: Record<string, string> = {
  'ANALYZE': '01_FAZ_READ',
  'ANALYZE_HW': '08_FAZ_HW',
  'CVP': '02_CVP_COMPOSER',
  'EVALUATE': '06_PEDAGOGY_EVAL',
  'GROA': '07_GROA',
};

/**
 * Prompt birlestirme: BASE + aktif modul + session context
 */
export async function assemblePrompt(
  session: SekilSessionState,
  phase: string,
  buffers?: Record<string, string>
): Promise<AssembledPrompt> {
  // 1. Base identity (her zaman)
  const base = await loadModule('00_BASE_IDENTITY');

  // 2. Aktif faz modulu
  const activeModuleName = PHASE_MODULE_MAP[phase];
  const moduleContent = activeModuleName
    ? await loadModule(activeModuleName)
    : '';

  // 3. Session context (faza gore minimal)
  const context = buildContext(session, phase, buffers);

  // 4. Faz-ozel komut
  const command = getPhaseCommand(phase);

  const systemPrompt = `${base}\n\n${moduleContent}`;
  const userMessage = `## OTURUM BAĞLAMI\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n\n${command}`;

  return { systemPrompt, userMessage };
}

function buildContext(
  session: SekilSessionState,
  phase: string,
  buffers?: Record<string, string>
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    config: {
      level: session.level,
      subject: session.subjectLabel,
      textPolicy: session.textPolicy,
      compositionInput: session.compositionInput,
      aspectRatio: session.aspectRatio,
      selectedStyleId: session.selectedStyleId,
      selectedStyleTokenSet: session.selectedStyleTokenSet,
    },
    currentPhase: phase,
  };

  if (!buffers) return base;

  // CVP → analiz sonucunu ekle
  if (phase === 'CVP' && buffers['faz_read']) {
    base.analysisData = safeParseBuffer(buffers['faz_read']);
  }
  if (phase === 'CVP' && buffers['faz_hw']) {
    base.analysisData = safeParseBuffer(buffers['faz_hw']);
  }

  // EVALUATE → analiz + render bilgisi
  if (phase === 'EVALUATE') {
    const analysisBuffer = buffers['faz_read'] || buffers['faz_hw'];
    if (analysisBuffer) base.analysisData = safeParseBuffer(analysisBuffer);
    if (session.internalPrompt) base.renderPrompt = session.internalPrompt;
    if (session.compositionType) base.compositionType = session.compositionType;
  }

  // GROA → analiz + render bilgisi
  if (phase === 'GROA') {
    const analysisBuffer = buffers['faz_read'] || buffers['faz_hw'];
    if (analysisBuffer) base.analysisData = safeParseBuffer(analysisBuffer);
    if (session.internalPrompt) base.renderPrompt = session.internalPrompt;
    if (session.compositionType) base.compositionType = session.compositionType;
  }

  return base;
}

function safeParseBuffer(bufferData: string): Record<string, unknown> | null {
  try {
    return JSON.parse(bufferData) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function getPhaseCommand(phase: string): string {
  switch (phase) {
    case 'ANALYZE':
      return 'Bu soru metnini / görseli analiz et. Sahne, nesneler ve ilişkileri çıkar.';
    case 'ANALYZE_HW':
      return 'Bu el yazısı/taslağı oku. Nesneleri, ilişkileri ve kanonik kompozisyonu belirle.';
    case 'CVP':
      return 'Analiz sonucuna dayanarak 3 kompozisyon varyantı (A/B/C) üret.';
    case 'EVALUATE':
      return 'Üretilen görselin pedagojik uygunluğunu değerlendir.';
    case 'GROA':
      return 'Üretilen görseli referansla karşılaştır ve doğrulama raporu üret.';
    default:
      return '';
  }
}

/**
 * Faz icin hangi buffer dependency'leri gerekli
 */
export function getPhaseBufferDependencies(phase: string): SekilBufferPhase[] {
  switch (phase) {
    case 'CVP': return ['faz_read'];
    case 'EVALUATE': return ['faz_read'];
    case 'GROA': return ['faz_read'];
    default: return [];
  }
}
