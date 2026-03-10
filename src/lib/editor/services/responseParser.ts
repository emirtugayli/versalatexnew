import type { LayerResult, Finding, LayerSummary, ComparisonResult } from '../types';

/**
 * Gemini'den dönen ham metni parse edip LayerResult'a dönüştür.
 *
 * Strateji:
 * 1. Direkt JSON.parse
 * 2. Markdown ```json``` bloğu çıkar
 * 3. Regex ile JSON objesi bul
 * 4. Hepsi başarısızsa ERROR döndür
 */
export function parseEditorResponse(rawText: string, expectedLayer: string): LayerResult {
  // 0. Boş/null response kontrolü
  if (!rawText || rawText.trim() === '') {
    console.error(`[Editor] ${expectedLayer}: AI modelinden boş yanıt alındı`);
    return {
      status: 'ERROR',
      layer: expectedLayer,
      findings: [],
      summary: { critical: 0, total: 0 },
      error: 'AI modelinden boş yanıt',
    };
  }

  // 1. Direkt JSON parse
  const directParsed = tryDirectParse(rawText);
  if (directParsed) return validateAndNormalize(directParsed, expectedLayer);

  // 2. Markdown code block
  const codeBlockContent = extractCodeBlock(rawText);
  if (codeBlockContent) {
    const parsed = tryDirectParse(codeBlockContent);
    if (parsed) return validateAndNormalize(parsed, expectedLayer);
  }

  // 3. Regex ile JSON objesi bul
  const regexExtracted = extractJsonObject(rawText);
  if (regexExtracted) {
    const parsed = tryDirectParse(regexExtracted);
    if (parsed) return validateAndNormalize(parsed, expectedLayer);
  }

  // 4. Kesilmiş JSON onarımı
  const repaired = tryRepairTruncatedJson(rawText);
  if (repaired) {
    console.warn(`[Editor] ${expectedLayer}: JSON onarım ile parse edildi (truncated output olabilir)`);
    const result = validateAndNormalize(repaired, expectedLayer);
    result.error = 'Gemini yanıtı kesilmiş olabilir — kısmi sonuç';
    result.raw = rawText.slice(0, 500);
    return result;
  }

  // 5. Parse başarısız
  console.error(
    `[Editor] ${expectedLayer}: JSON parse başarısız. Ham yanıt (ilk 300 karakter):`,
    rawText.slice(0, 300)
  );
  return {
    status: 'ERROR',
    layer: expectedLayer,
    findings: [],
    summary: { critical: 0, total: 0 },
    error: 'JSON parse başarısız',
    raw: rawText.slice(0, 500),
  };
}

function tryDirectParse(text: string): Record<string, unknown> | null {
  try {
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return { status: 'OK', layer: '', findings: parsed, summary: {} };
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
  // En dıştaki { } veya [ ] çiftini bul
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

function validateAndNormalize(data: Record<string, unknown>, expectedLayer: string): LayerResult {
  const result: LayerResult = {
    status: (data.status as LayerResult['status']) || 'OK',
    layer: (data.layer as string) || expectedLayer,
    findings: [],
    summary: { critical: 0, total: 0 },
  };

  // Findings
  if (Array.isArray(data.findings)) {
    result.findings = data.findings.map(normalizeFinding);
  }

  // Summary
  if (data.summary && typeof data.summary === 'object') {
    const sum = data.summary as Record<string, unknown>;
    result.summary = {
      critical: typeof sum.critical === 'number' ? sum.critical : countCritical(result.findings),
      total: typeof sum.total === 'number' ? sum.total : result.findings.length,
      mostFrequent: sum.mostFrequent as string | undefined,
      g01Status: sum.g01Status as string | undefined,
      answerMismatches: sum.answerMismatches as number | undefined,
      outcomeMismatches: sum.outcomeMismatches as number | undefined,
      gradeDriftCount: sum.gradeDriftCount as number | undefined,
      testBalanceIssues: sum.testBalanceIssues as number | undefined,
    };
  } else {
    result.summary.critical = countCritical(result.findings);
    result.summary.total = result.findings.length;
  }

  // Optional fields
  if (data.phase) result.phase = data.phase as string;
  if (data.nextAction) result.nextAction = data.nextAction as string;
  if (data.spreadsheet) result.spreadsheet = data.spreadsheet as LayerResult['spreadsheet'];
  if (data.hitlCandidates) result.hitlCandidates = data.hitlCandidates as LayerResult['hitlCandidates'];
  if (data.pageMatch) result.pageMatch = data.pageMatch as LayerResult['pageMatch'];
  if (data.analysisSummary) result.analysisSummary = data.analysisSummary as LayerResult['analysisSummary'];
  if (data.overallStatus) result.overallStatus = data.overallStatus as string;
  if (data.items) result.items = data.items as LayerResult['items'];

  // ANK items (can be in "items" or "findings" key)
  if (expectedLayer === 'ANK') {
    if (Array.isArray(data.items) && data.items.length > 0) {
      result.ankItems = data.items as LayerResult['ankItems'];
    } else if (Array.isArray(data.findings) && data.findings.length > 0) {
      // AI model sometimes returns ANK data in findings array
      result.ankItems = (data.findings as Record<string, unknown>[]).map(f => ({
        questionNo: (f.questionNo as string) ?? (f.id as string) ?? '',
        location: (f.location as string) ?? '',
        quote: (f.quote as string) ?? '',
        risk: (f.risk as string) ?? (f.issue as string) ?? '',
        alternative: (f.alternative as string) ?? (f.suggestion as string) ?? null,
        severity: ((f.severity as string)?.toUpperCase() ?? 'ORTA') as 'YÜKSEK' | 'ORTA' | 'DÜŞÜK',
      }));
    }
  }

  // K1 editorial extras — fallback defaults
  if (expectedLayer === 'K1' && result.findings) {
    result.findings = result.findings.map((f) => ({
      ...f,
      editorReference: f.editorReference || f.location || undefined,
      errorGrouping: f.errorGrouping || 'TEKIL',
      repeatCount: f.repeatCount || 1,
    }));
  }

  // Soru İyileştirme extras
  if (expectedLayer === 'SORU_IYILESTIRME') {
    result.soruIyilestirmeItems = (data.items as LayerResult['soruIyilestirmeItems']) || [];
  }

  // SOLVE extras
  if (Array.isArray(data.solutions)) {
    result.solutions = data.solutions as LayerResult['solutions'];
  }

  // COMPARISON extras
  if (expectedLayer === 'COMPARISON') {
    result.comparisonData = {
      layer: 'COMPARISON',
      applicable: (data.applicable as boolean) ?? true,
      targetExam: (data.targetExam as string) ?? '',
      dataAdequacy: (data.dataAdequacy as 'YETERLI' | 'YETERSIZ') ?? 'YETERSIZ',
      totalQuestionsAnalyzed: (data.totalQuestionsAnalyzed as number) ?? 0,
      difficultyDistribution: data.difficultyDistribution as ComparisonResult['difficultyDistribution'],
      topicCoverage: data.topicCoverage as ComparisonResult['topicCoverage'],
      questionTypeDistribution: data.questionTypeDistribution as ComparisonResult['questionTypeDistribution'],
      strategicAssessment: data.strategicAssessment as ComparisonResult['strategicAssessment'],
    };
  }

  return result;
}

function normalizeFinding(raw: unknown): Finding {
  const f = raw as Record<string, unknown>;
  return {
    id: (f.id as string) || 'UNKNOWN',
    phase: (f.phase as string) || '',
    location: f.location as string | undefined,
    questionNo: f.questionNo as number | undefined,
    type: (f.type as string) || 'UNKNOWN',
    severity: normalizeSeverity(f.severity as string),
    quote: f.quote as string | undefined,
    issue: (f.issue as string) || '',
    suggestion: (f.suggestion as string) || '',
    evidence: f.evidence as string | undefined,
    visualTag: f.visualTag as string | undefined,
    bloomLevel: f.bloomLevel as string | undefined,
    bloomVerb: f.bloomVerb as string | undefined,
    d13Level: f.d13Level as string | undefined,
    overflowType: f.overflowType as string | undefined,
    measurement: f.measurement as string | undefined,
    threshold: f.threshold as string | undefined,
    magentaCode: f.magentaCode as string | undefined,
    expectedAnswer: f.expectedAnswer as string | undefined,
    givenAnswer: f.givenAnswer as string | undefined,
    trace: f.trace as string | undefined,
    // K1 editorial extras
    editorReference: f.editorReference as string | undefined,
    decisionLabel: f.decisionLabel as Finding['decisionLabel'],
    correctionType: f.correctionType as Finding['correctionType'],
    responsibleUnit: f.responsibleUnit as Finding['responsibleUnit'],
    errorGrouping: f.errorGrouping as Finding['errorGrouping'],
    repeatCount: f.repeatCount as number | undefined,
  };
}

function normalizeSeverity(severity: string | undefined): Finding['severity'] {
  const normalized = severity?.toUpperCase() ?? 'ORTA';
  const valid = ['KRİTİK', 'YÜKSEK', 'ORTA', 'DÜŞÜK'];
  return (valid.includes(normalized) ? normalized : 'ORTA') as Finding['severity'];
}

function countCritical(findings: Finding[]): number {
  return findings.filter(f => f.severity === 'KRİTİK').length;
}

/**
 * Kesilmiş JSON'u onarmayı dene.
 * Açık kalan bracket/brace'leri kapatarak parse etmeye çalışır.
 */
function tryRepairTruncatedJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  if (start === -1) return null;

  let jsonStr = text.slice(start);

  // Sondaki tamamlanmamış string literal'i kapat
  const quoteCount = (jsonStr.match(/(?<!\\)"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    jsonStr += '"';
  }

  // Sondaki virgülü temizle
  jsonStr = jsonStr.replace(/,\s*$/, '');

  // Açık bracket/brace'leri say ve kapat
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

  // Stack boşsa zaten kapalı — normal parse denemesi başarısız olduğu için null dön
  if (stack.length === 0) return null;

  // Ters sırada kapat
  jsonStr += stack.reverse().join('');

  try {
    const parsed = JSON.parse(jsonStr);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    if (Array.isArray(parsed)) {
      return { findings: parsed, status: 'OK', layer: '', summary: {} };
    }
    return null;
  } catch {
    return null;
  }
}
