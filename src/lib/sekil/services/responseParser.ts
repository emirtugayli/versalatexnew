import type { FazReadResult, FazHWResult, CVPResult, EvalResult, GroaResult } from '../types';

/**
 * Gemini'den donen ham metni parse edip tipli sonuca donustur.
 * 4 seviye fallback: direkt parse → code block → regex → truncated repair
 */

// --- FAZ-READ ---

export function parseFazReadResponse(rawText: string): FazReadResult {
  const parsed = parseJsonResponse(rawText);
  if (!parsed) {
    return makeErrorResult('FAZ_READ', 'JSON parse başarısız', rawText) as FazReadResult;
  }

  return normalizeFazRead(parsed);
}

function normalizeFazRead(data: Record<string, unknown>): FazReadResult {
  const dataField = (data.data as Record<string, unknown>) || data;

  return {
    status: (data.status as FazReadResult['status']) || 'OK',
    phase: (data.phase as string) || 'FAZ_READ',
    data: {
      sceneType: (dataField.sceneType as string) || 'OTHER',
      systemType: (dataField.systemType as string) || 'N/A',
      compositionType: (dataField.compositionType as FazReadResult['data']['compositionType']) || 'TYPE_SCHEMA',
      objects: Array.isArray(dataField.objects) ? dataField.objects : [],
      relations: Array.isArray(dataField.relations) ? dataField.relations : [],
      orientation: (dataField.orientation as FazReadResult['data']['orientation']) || undefined,
      scaleRules: Array.isArray(dataField.scaleRules) ? dataField.scaleRules : undefined,
      backgroundPolicy: dataField.backgroundPolicy as string | undefined,
      answerLeakCheck: dataField.answerLeakCheck as string | undefined,
      notes: dataField.notes as string | undefined,
    },
    nextAction: data.nextAction as string | undefined,
    error: data.error as string | undefined,
  };
}

// --- FAZ-HW ---

export function parseFazHWResponse(rawText: string): FazHWResult {
  const parsed = parseJsonResponse(rawText);
  if (!parsed) {
    return makeErrorResult('FAZ_HW', 'JSON parse başarısız', rawText) as FazHWResult;
  }

  const dataField = (parsed.data as Record<string, unknown>) || parsed;

  return {
    status: (parsed.status as FazHWResult['status']) || 'OK',
    phase: (parsed.phase as string) || 'FAZ_HW',
    data: {
      readingConfidence: (dataField.readingConfidence as FazHWResult['data']['readingConfidence']) || 'MEDIUM',
      objects: Array.isArray(dataField.objects) ? dataField.objects : [],
      relations: Array.isArray(dataField.relations) ? dataField.relations : [],
      orientation: dataField.orientation as FazHWResult['data']['orientation'],
      unreadableElements: Array.isArray(dataField.unreadableElements) ? dataField.unreadableElements : undefined,
      canonicalComposition: dataField.canonicalComposition as string | undefined,
      systemCleanupNotes: dataField.systemCleanupNotes as string | undefined,
    },
    nextAction: parsed.nextAction as string | undefined,
    error: parsed.error as string | undefined,
  };
}

// --- CVP ---

export function parseCvpResponse(rawText: string): CVPResult {
  const parsed = parseJsonResponse(rawText);
  if (!parsed) {
    return makeErrorResult('CVP', 'JSON parse başarısız', rawText) as unknown as CVPResult;
  }

  const dataField = (parsed.data as Record<string, unknown>) || parsed;

  return {
    status: (parsed.status as CVPResult['status']) || 'OK',
    phase: (parsed.phase as string) || 'CVP',
    data: {
      cvpMode: (dataField.cvpMode as CVPResult['data']['cvpMode']) || 'DENSITY',
      variants: (dataField.variants as CVPResult['data']['variants']) || {
        A: { label: 'A', description: '' },
        B: { label: 'B', description: '' },
        C: { label: 'C', description: '' },
      },
    },
    nextAction: parsed.nextAction as string | undefined,
    error: parsed.error as string | undefined,
  };
}

// --- EVAL ---

export function parseEvalResponse(rawText: string): EvalResult {
  const parsed = parseJsonResponse(rawText);
  if (!parsed) {
    return makeErrorResult('EVAL', 'JSON parse başarısız', rawText) as unknown as EvalResult;
  }

  const dataField = (parsed.data as Record<string, unknown>) || parsed;

  return {
    status: (parsed.status as EvalResult['status']) || 'OK',
    phase: (parsed.phase as string) || 'EVAL',
    data: {
      overallScore: (dataField.overallScore as string) || 'KOŞULLU',
      perceptionClarity: (dataField.perceptionClarity as EvalResult['data']['perceptionClarity']) || { score: 'ORTA', note: '' },
      ageAppropriateness: (dataField.ageAppropriateness as EvalResult['data']['ageAppropriateness']) || { score: 'ORTA', note: '' },
      misconceptionRisk: (dataField.misconceptionRisk as EvalResult['data']['misconceptionRisk']) || { score: 'ORTA', note: '' },
      answerLeak: (dataField.answerLeak as EvalResult['data']['answerLeak']) || { detected: false, note: '' },
      technicalAccuracy: (dataField.technicalAccuracy as EvalResult['data']['technicalAccuracy']) || { score: 'ORTA', note: '' },
      recommendation: (dataField.recommendation as string) || '',
    },
    error: parsed.error as string | undefined,
  };
}

// --- GROA ---

export function parseGroaResponse(rawText: string): GroaResult {
  const parsed = parseJsonResponse(rawText);
  if (!parsed) {
    return makeErrorResult('GROA', 'JSON parse başarısız', rawText) as unknown as GroaResult;
  }

  const dataField = (parsed.data as Record<string, unknown>) || parsed;

  return {
    status: (parsed.status as GroaResult['status']) || 'OK',
    phase: (parsed.phase as string) || 'GROA',
    data: {
      overallMatch: (dataField.overallMatch as GroaResult['data']['overallMatch']) || 'PARTIAL',
      checks: Array.isArray(dataField.checks) ? dataField.checks : [],
      recommendation: (dataField.recommendation as string) || '',
    },
    error: parsed.error as string | undefined,
  };
}

// ============================================================
// JSON Parse Engine (4-level fallback)
// ============================================================

function parseJsonResponse(rawText: string): Record<string, unknown> | null {
  // 1. Direkt JSON parse
  const directParsed = tryDirectParse(rawText);
  if (directParsed) return directParsed;

  // 2. Markdown code block
  const codeBlockContent = extractCodeBlock(rawText);
  if (codeBlockContent) {
    const parsed = tryDirectParse(codeBlockContent);
    if (parsed) return parsed;
  }

  // 3. Regex ile JSON objesi bul
  const regexExtracted = extractJsonObject(rawText);
  if (regexExtracted) {
    const parsed = tryDirectParse(regexExtracted);
    if (parsed) return parsed;
  }

  // 4. Kesilmis JSON onarimi
  const repaired = tryRepairTruncatedJson(rawText);
  if (repaired) {
    console.warn('[Sekil] JSON onarım ile parse edildi (truncated output olabilir)');
    return repaired;
  }

  return null;
}

function tryDirectParse(text: string): Record<string, unknown> | null {
  try {
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return { status: 'OK', data: parsed };
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractCodeBlock(text: string): string | null {
  const match = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  return match?.[1]?.trim() ?? null;
}

function extractJsonObject(text: string): string | null {
  const startObj = text.indexOf('{');
  const startArr = text.indexOf('[');

  let start: number;
  if (startObj === -1 && startArr === -1) return null;
  if (startObj === -1) start = startArr;
  else if (startArr === -1) start = startObj;
  else start = Math.min(startObj, startArr);

  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{' || text[i] === '[') depth++;
    else if (text[i] === '}' || text[i] === ']') depth--;
    if (depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

function tryRepairTruncatedJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  if (start === -1) return null;

  let jsonStr = text.slice(start);

  const quoteCount = (jsonStr.match(/(?<!\\)"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    jsonStr += '"';
  }

  jsonStr = jsonStr.replace(/,\s*$/, '');

  const stack: string[] = [];
  let inString = false;
  let escape = false;

  for (let i = 0; i < jsonStr.length; i++) {
    const ch = jsonStr[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;

    if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if (ch === '}' || ch === ']') {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }

  if (stack.length === 0) return null;

  jsonStr += stack.reverse().join('');

  try {
    const parsed = JSON.parse(jsonStr);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function makeErrorResult(phase: string, error: string, rawText: string) {
  return {
    status: 'ERROR' as const,
    phase,
    data: {},
    error,
    raw: rawText.slice(0, 500),
  };
}
