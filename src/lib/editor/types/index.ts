// ============================================================
// VersaLatex Editor Engine — Type Definitions
// ============================================================

// --- Layer Names ---

export type AnalysisLayerName = 'K1' | 'K2' | 'K3' | 'K4' | 'K5';
export type PostAnalysisLayerName = 'GROA' | 'ANK' | 'SORU_IYILESTIRME' | 'HITL';
export type SpecialLayerName = 'DOC_MAP' | 'DUMP';
export type LayerName = AnalysisLayerName | PostAnalysisLayerName | SpecialLayerName;

export type BufferLayerKey = 'k1' | 'k2' | 'k3' | 'k4' | 'k5' | 'groa' | 'ank' | 'hitl' | 'solve' | 'comparison' | 'soru_iyilestirme';

// --- K1 Editöryal Güçlendirme Tipleri ---

export type K1DecisionLabel =
  | 'KESIN_HATA'
  | 'STIL_IHLALI'
  | 'EDITORYAL_TERCIH_UYARISI'
  | 'OKUNAMADI_D5'
  | 'YAYINCI_KARARI_ALANI';

export type K1CorrectionType =
  | 'METIN'
  | 'STIL'
  | 'DIZGI'
  | 'SEMBOL'
  | 'GRAFIK'
  | 'HITL'
  | 'BRANS_EDITORU';

export type K1ResponsibleUnit =
  | 'EDITOR'
  | 'DIZGICI'
  | 'GRAFIK'
  | 'HITL'
  | 'BRANS_EDITORU'
  | 'BELIRSIZ_D5';

export type K1ErrorGrouping = 'TEKIL' | 'TEKRARLI' | 'SISTEMSEL';

// --- Soru İyileştirme Tipleri ---

export type SoruIyilestirmeLabel =
  | 'IYILESTIRME_GEREKMIYOR'
  | 'EKSIK_BILGI'
  | 'EKSIK_SABIT'
  | 'EKSIK_KOSUL'
  | 'MUGLAKLIK_RISKI'
  | 'TEKILLIK_RISKI'
  | 'GEREKSIZ_VERI'
  | 'KAZANIM_OLCME_ZAYIF'
  | 'SINAV_DUZEYI_UYUMSUZ'
  | 'ZORLUK_DENGESI_NOTU'
  | 'OGRETMEN_KURULU_KARARI_GEREKIR'
  | 'DERLENEMEDI';

export interface SoruIyilestirmeItem {
  questionNo: number;
  inspectionTitle: string;
  currentStatus: string;
  minimalImprovement: string;
  rationale: string;
  label: SoruIyilestirmeLabel;
  finalDecision: 'ÖĞRETMEN / KURUL';
}

export interface SoruIyilestirmeResult {
  layer: 'SORU_IYILESTIRME';
  items: SoruIyilestirmeItem[];
  summary: {
    total: number;
    noImprovementNeeded: number;
    criticalCount: number;
  };
}

export type SessionStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type ProgressLayer = 'SETUP' | 'DOC_MAP' | 'PAGE_LOCK' | AnalysisLayerName | PostAnalysisLayerName | 'DUMP' | 'COMPLETE';
export type AnswerType = 'ACIK' | 'KAPALI' | 'MEVCUT';
export type PdfType = 'A' | 'B' | 'C';
export type Severity = 'KRİTİK' | 'YÜKSEK' | 'ORTA' | 'DÜŞÜK';
export type PageType = 'SORU' | 'KAPAK' | 'ÖNSÖZ' | 'İÇİNDEKİLER' | 'BOŞ' | 'DİĞER';
export type AnalysisMode = 'full' | 'selected';
export type AIModelChoice = 'gemini' | 'gpt' | 'hybrid';

// --- G0 Config ---

export interface EditorSessionConfig {
  level: string;
  grade: string;
  subject: string;
  subjectLabel: string;
  pdfType: PdfType;
  pdfTypeLabel: string;
  testMode: 'AKTIF' | 'PASIF';
  reportMode: number; // 1-5
  dimension: string;
  aiModel?: AIModelChoice;
}

// --- Document / Page Map ---

export interface PageMapEntry {
  pdfPage: number;
  bookPage: string;
  questions: number[];
  firstQuestionPreview: string;
  pageType: PageType;
}

// --- Session State ---

export interface EditorSessionState {
  id: string;
  projectId: string | null;

  // Config
  level: string;
  grade: string;
  subject: string;
  subjectLabel: string;
  pdfType: string;
  pdfTypeLabel: string;
  testMode: string;
  reportMode: number;
  dimension: string;
  aiModel: string;

  // Document
  docId: string | null;
  fileName: string | null;
  totalPages: number | null;
  docMapData: string | null; // JSON string of PageMapEntry[]
  docMapLocked: boolean;

  // Current page
  currentPageId: string | null;
  currentPageIndex: number | null;
  currentFingerprint: string | null;
  mebYear: string | null;
  answerType: string | null;
  pageLocked: boolean;

  // Progress
  currentLayer: string;
  currentPhase: string | null;
  completedLayers: string | null; // JSON string of string[]
  firstReportGate: string | null;
  firstReportReleased: boolean;

  // Status
  status: string;
  createdAt: Date;
  updatedAt: Date;

  // Relations (populated when included)
  buffers?: EditorBufferRecord[];
  pageHistory?: EditorPageHistoryRecord[];
  pages?: EditorPageRecord[];
}

export interface EditorBufferRecord {
  id: string;
  sessionId: string;
  layer: string;
  data: string; // JSON string of LayerResult
  createdAt: Date;
  updatedAt: Date;
}

export interface EditorPageHistoryRecord {
  id: string;
  sessionId: string;
  pageId: string;
  pageIndex: number;
  score: number | null;
  hasCritical: boolean;
  decision: string | null;
  summaryNote: string | null;
  dumpData: string | null;
  timestamp: Date;
}

export interface EditorPageRecord {
  id: string;
  sessionId: string;
  pageIndex: number;
  imageData: string | null;
  imageMimeType: string | null;
}

// --- Layer Results ---

export interface Finding {
  id: string;
  phase: string;
  location?: string;
  questionNo?: number;
  type: string;
  severity: Severity;
  quote?: string;
  issue: string;
  suggestion: string;
  evidence?: string;
  // K1 editorial extras
  editorReference?: string;
  decisionLabel?: K1DecisionLabel;
  correctionType?: K1CorrectionType;
  responsibleUnit?: K1ResponsibleUnit;
  errorGrouping?: K1ErrorGrouping;
  repeatCount?: number;
  // K2 extras
  visualTag?: string;
  bloomLevel?: string;
  bloomVerb?: string;
  d13Level?: string;
  // K3 extras
  overflowType?: string;
  measurement?: string;
  threshold?: string;
  // K4 extras
  magentaCode?: string;
  expectedAnswer?: string;
  givenAnswer?: string;
  trace?: string;
}

export interface LayerSummary {
  critical: number;
  total: number;
  mostFrequent?: string;
  // K2 extras
  g01Status?: string;
  // K4 extras
  answerMismatches?: number;
  // K5 extras
  outcomeMismatches?: number;
  gradeDriftCount?: number;
  testBalanceIssues?: number;
}

export interface SpreadsheetRow {
  questionNo: number;
  magentaAnswer: string;
  solvedAnswer: string;
  magentaOutcome: string;
  outcomeMatch: boolean;
  magentaDifficulty: number;
  calculatedDifficulty: number;
  status: 'OK' | 'UYUŞMAZ' | 'HATA';
}

export interface HitlCandidate {
  questionNo: number;
  note: string;
  sourcePhase: string;
}

export interface LayerResult {
  status: 'OK' | 'ERROR' | 'NEEDS_INPUT' | 'CRITICAL_STOP';
  layer: string;
  phase?: string;
  findings: Finding[];
  summary: LayerSummary;
  nextAction?: string;
  // K4 extras
  spreadsheet?: SpreadsheetRow[];
  hitlCandidates?: HitlCandidate[];
  // GROA extras
  pageMatch?: {
    status: 'UYUMLU' | 'UYUMSUZ' | 'BELİRSİZ';
    pageId: string;
    fingerprint: string;
    mismatchFields?: string[];
  };
  analysisSummary?: Record<string, { total: number; critical: number }>;
  overallStatus?: string;
  // HITL extras
  items?: HitlItem[];
  // ANK extras
  ankItems?: AnkItem[];
  // SOLVE extras
  solutions?: SolveSolution[];
  // COMPARISON extras
  comparisonData?: ComparisonResult;
  // Soru İyileştirme extras
  soruIyilestirmeItems?: SoruIyilestirmeItem[];
  // Error info
  error?: string;
  raw?: string;
}

export interface HitlItem {
  questionNo: number;
  classification: 'HATA_ADAYI' | 'ITIRAZ_RISKI' | 'IYILESTIRME_ONERISI' | 'OGRETMEN_NOTU' | 'DERLENEMEDI';
  sourceLayer: string;
  finding: string;
  minimalSuggestion: string;
  finalDecision: 'ÖĞRETMEN';
}

export interface AnkItem {
  questionNo: string;
  location: string;
  quote: string;
  risk: string;
  alternative: string | null;
  severity: 'YÜKSEK' | 'ORTA' | 'DÜŞÜK';
}

// --- DOC_MAP Result ---

export interface DocMapResult {
  layer: 'DOC_MAP';
  status: 'OK' | 'ERROR';
  totalPages: number;
  pageMap: PageMapEntry[];
  summary: {
    totalQuestionPages: number;
    totalQuestions: number;
    nonQuestionPages: number;
  };
}

// --- DUMP ---

export interface DumpHeader {
  pageId: string;
  fingerprint: string;
  mebYear: string;
  pdfType: string;
  timestamp: string;
  version: string;
}

export interface CriticalFinding {
  source: string;
  id: string;
  issue: string;
}

export interface DumpResult {
  layer: 'DUMP';
  header: DumpHeader;
  criticalFindings: CriticalFinding[];
  sections: {
    A_K1: LayerResult | string;
    B_K2: LayerResult | string;
    C_K3: LayerResult | string;
    D_K4: LayerResult | string;
    E_K5: LayerResult | string;
    F_GROA: LayerResult | string;
    G_ANK: LayerResult | string;
    H_SORU_IYILESTIRME: LayerResult | string;
    I_HITL: LayerResult | string;
  };
  overallAssessment: string;
  csv: string;
  seal: string;
}

// --- API Request / Response ---

export interface AnalyzeRequest {
  mode: AnalysisMode;
  layers?: AnalysisLayerName[];
}

export interface FullAnalysisResult {
  status: 'OK' | 'ERROR';
  results: Record<string, LayerResult>;
  visibleResults: Record<string, LayerResult>;
  hasCriticalFindings: boolean;
  tokenUsage: {
    totalInputTokens: number;
    totalOutputTokens: number;
  };
}

export interface UploadPageInput {
  pageIndex: number;
  imageData: string;
  mimeType: string;
}

export interface UploadRequest {
  pages: UploadPageInput[];
  totalPages: number;
  fileName: string;
}

export interface GeminiCallResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  finishReason?: string;
}

export interface AssembledPrompt {
  systemPrompt: string;
  userMessage: string;
}

// --- SOLVE ---

export interface SolveSolution {
  questionNo: number;
  solution: string;
  answer: string;
  hasK4Critical: boolean;
  note: string | null;
}

export interface SolveResult {
  layer: 'SOLVE';
  solutions: SolveSolution[];
  summary: { totalSolved: number; criticalCount: number };
}

// --- COMPARISON ---

export interface ComparisonDeviation {
  type: 'ZORLUK_SAPMASI' | 'KONU_YIĞILMASI' | 'KAZANIM_EKSİĞİ' | 'TİP_SAPMASI';
  description: string;
  severity: 'YÜKSEK' | 'ORTA' | 'DÜŞÜK';
}

export interface ComparisonResult {
  layer: 'COMPARISON';
  applicable: boolean;
  targetExam: string;
  dataAdequacy: 'YETERLI' | 'YETERSIZ';
  totalQuestionsAnalyzed: number;
  difficultyDistribution: {
    easy: { actual: number; target: number; deviation: number };
    medium: { actual: number; target: number; deviation: number };
    hard: { actual: number; target: number; deviation: number };
  };
  topicCoverage: {
    coveredOutcomes: number;
    totalExpectedOutcomes: number;
    missingCritical: string[];
    overRepresented: string[];
  };
  questionTypeDistribution?: {
    knowledge: number;
    comprehension: number;
    application: number;
    analysis: number;
  };
  strategicAssessment: {
    verdict: 'UYGUN' | 'SAPMA_VAR' | 'UYGUN_DEĞİL';
    deviations: ComparisonDeviation[];
    summary: string;
  };
}
