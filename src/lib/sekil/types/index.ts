// ============================================================
// VersaLatex Sekil Engine — Type Definitions
// ============================================================

// --- Literal Types ---

export type CompositionType = 'TYPE_SCHEMA' | 'TYPE_SINGLE_OBJECT' | 'TYPE_SCENE';
export type TextPolicy = 'NO_TEXT' | 'SHORT_LABEL' | 'INSTRUCTION';
export type SekilPhase = 'SETUP' | 'ANALYZE' | 'CVP' | 'RENDER' | 'EVALUATE' | 'GROA';
export type SekilBufferPhase = 'faz_read' | 'faz_hw' | 'cvp' | 'eval' | 'groa';
export type Level = 'ANAOKULU' | 'ILKOKUL' | 'ORTAOKUL' | 'LISE';
export type StyleSource = 'SYSTEM_MENU' | 'USER_IMAGE' | 'USER_PROMPT';
export type CompositionInput = 'TEXT' | 'IMAGE' | 'HANDWRITING';
export type CvpMode = 'DENSITY' | 'COMPOSITION';
export type StyleCategory = 'TECHNICAL' | 'ILLUSTRATION' | 'CHARACTER' | 'SCENE' | 'ARTISTIC';
export type StyleFreedom = 'FREE' | 'LIMITED' | 'RESTRICTED';

// --- Style ---

export interface StyleDefinition {
  id: string;
  label: string;
  category: StyleCategory;
  description_tr: string;
  token_set_en: string;
}

export interface StyleMismatchResult {
  compatible: boolean;
  warning?: string;
}

// --- Session Config ---

export interface SekilSessionConfig {
  level: string;
  subject: string;
  subjectLabel: string;
  textPolicy?: string;
  minFontSize?: number | null;
  aspectRatio?: string;
  layoutType?: string;
  usage?: string;
  selectedStyleId?: string | null;
  styleSource?: string | null;
  userStylePrompt?: string | null;
  compositionInput: string;
}

// --- Session State ---

export interface SekilSessionState {
  id: string;

  // Config
  level: string;
  subject: string;
  subjectLabel: string;
  textPolicy: string;
  minFontSize: number | null;
  aspectRatio: string;
  layoutType: string;
  usage: string;

  // Stil
  selectedStyleId: string | null;
  selectedStyleTokenSet: string | null;
  styleSource: string | null;
  userStylePrompt: string | null;

  // Kompozisyon giris
  compositionInput: string;
  inputText: string | null;
  inputImageData: string | null;

  // Analiz
  analysisData: string | null;
  compositionType: string | null;
  systemType: string | null;
  experimentCheckPassed: boolean | null;

  // Kompozisyon
  cvpData: string | null;
  selectedVariant: string | null;
  lockedComposition: string | null;

  // Render
  internalPrompt: string | null;

  // Ilerleme
  currentPhase: string;
  completedPhases: string | null;

  // Durum
  status: string;
  createdAt: Date;
  updatedAt: Date;

  // Relations
  buffers?: SekilBufferRecord[];
  images?: SekilImageRecord[];
}

export interface SekilBufferRecord {
  id: string;
  sessionId: string;
  phase: string;
  data: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SekilImageRecord {
  id: string;
  sessionId: string;
  version: number;
  imageData: string | null;
  imageMimeType: string | null;
  internalPrompt: string | null;
  createdAt: Date;
}

// --- FAZ-READ Result ---

export interface FazReadObject {
  id: string;
  name: string;
  count: number;
  variant?: string;
  size?: 'SMALL' | 'MEDIUM' | 'LARGE';
  critical?: boolean;
}

export interface FazReadRelation {
  id: string;
  description: string;
  direction?: 'LEFT_TO_RIGHT' | 'RIGHT_TO_LEFT' | 'BIDIRECTIONAL' | 'NONE';
}

export interface FazReadData {
  sceneType: string;
  systemType: string;
  compositionType: CompositionType;
  objects: FazReadObject[];
  relations: FazReadRelation[];
  orientation?: {
    viewerLeft?: string;
    viewerRight?: string;
  };
  scaleRules?: string[];
  backgroundPolicy?: string;
  answerLeakCheck?: string;
  notes?: string;
}

export interface FazReadResult {
  status: 'OK' | 'ERROR' | 'NEEDS_INPUT';
  phase: string;
  data: FazReadData;
  nextAction?: string;
  error?: string;
  raw?: string;
}

// --- FAZ-HW Result ---

export interface FazHWData {
  readingConfidence: 'HIGH' | 'MEDIUM' | 'LOW';
  objects: FazReadObject[];
  relations: FazReadRelation[];
  orientation?: {
    viewerLeft?: string;
    viewerRight?: string;
  };
  unreadableElements?: string[];
  canonicalComposition?: string;
  systemCleanupNotes?: string;
}

export interface FazHWResult {
  status: 'OK' | 'ERROR' | 'NEEDS_INPUT';
  phase: string;
  data: FazHWData;
  nextAction?: string;
  error?: string;
  raw?: string;
}

// --- CVP Result ---

export interface CVPVariant {
  label: string;
  description: string;
  frame?: string;
  elements?: string;
  positioning?: string;
  scale?: string;
  background?: string;
}

export interface CVPData {
  cvpMode: CvpMode;
  variants: {
    A: CVPVariant;
    B: CVPVariant;
    C: CVPVariant;
  };
}

export interface CVPResult {
  status: 'OK' | 'ERROR';
  phase: string;
  data: CVPData;
  nextAction?: string;
  error?: string;
  raw?: string;
}

// --- Eval Result ---

export interface EvalData {
  overallScore: string;
  perceptionClarity: { score: string; note: string };
  ageAppropriateness: { score: string; note: string };
  misconceptionRisk: { score: string; note: string };
  answerLeak: { detected: boolean; note: string };
  technicalAccuracy: { score: string; note: string };
  recommendation: string;
}

export interface EvalResult {
  status: 'OK' | 'ERROR';
  phase: string;
  data: EvalData;
  error?: string;
  raw?: string;
}

// --- GROA Result ---

export interface GroaCheck {
  criterion: string;
  result: 'OK' | 'FAIL';
  note: string;
}

export interface GroaData {
  overallMatch: 'MATCH' | 'PARTIAL' | 'MISMATCH';
  checks: GroaCheck[];
  recommendation: string;
}

export interface GroaResult {
  status: 'OK' | 'ERROR';
  phase: string;
  data: GroaData;
  error?: string;
  raw?: string;
}

// --- Gemini Results ---

export interface GeminiTextCallResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  finishReason?: string;
}

export interface GeminiImageResult {
  imageBase64: string;
  mimeType: string;
  textResponse?: string;
  inputTokens: number;
  outputTokens: number;
}

export interface SekilImageInput {
  base64: string;
  mimeType: string;
}

// --- Assembled Prompt ---

export interface AssembledPrompt {
  systemPrompt: string;
  userMessage: string;
}
