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
  displayName: string;
  thumbnailPath: string;
  category: StyleCategory;
  description_tr: string;
  token_set_en: string;
  negative_prompt_en?: string;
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

  // Proje
  projectId: string | null;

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
  styleProfileId: string | null;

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

  // Karakter & Kitap
  characterIds: string | null;
  bookPageId: string | null;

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

// --- Character System ---

export interface CharacterPhysicalTraits {
  hair: string;
  hairColor?: string;
  eyeColor?: string;
  skinTone?: string;
  height?: string;
  headRatio?: string; // e.g. "3.5 heads tall"
  distinguishingFeatures?: string[];
}

export interface CharacterClothing {
  top?: string;
  topColor?: string;
  bottom?: string;
  bottomColor?: string;
  shoes?: string;
  shoesColor?: string;
  additional?: string;
}

export interface SekilCharacterData {
  id: string;
  projectId: string;
  name: string;
  ageRange?: string | null;
  gender?: string | null;
  physicalTraits?: CharacterPhysicalTraits | null;
  clothing?: CharacterClothing | null;
  accessories?: string[] | null;
  personality?: string | null;
  sheetFront?: string | null;
  sheetThreeQ?: string | null;
  sheetProfile?: string | null;
  sheetExpressions?: string | null;
  colorPalette?: string[] | null;
  promptFragment?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CharacterCreateInput {
  projectId: string;
  name: string;
  ageRange?: string;
  gender?: string;
  physicalTraits?: CharacterPhysicalTraits;
  clothing?: CharacterClothing;
  accessories?: string[];
  personality?: string;
  colorPalette?: string[];
}

export interface CharacterReference {
  image: string; // base64
  description: string;
}

// --- Style Profile ---

export interface SekilStyleProfileData {
  id: string;
  projectId: string;
  name: string;
  baseStyleId?: string | null;
  colorPalette?: string[] | null;
  lineWeight?: string | null;
  shadingStyle?: string | null;
  backgroundStyle?: string | null;
  texture?: string | null;
  styleTokens?: string | null;
  negativeTokens?: string | null;
  referenceImage?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StyleProfileCreateInput {
  projectId: string;
  name: string;
  baseStyleId?: string;
  colorPalette?: string[];
  lineWeight?: string;
  shadingStyle?: string;
  backgroundStyle?: string;
  texture?: string;
  styleTokens?: string;
  negativeTokens?: string;
}

// --- Book Project ---

export type PageStatus = 'draft' | 'generated' | 'revision' | 'approved' | 'exported';
export type BookStatus = 'draft' | 'in_progress' | 'review' | 'completed';

export interface SekilBookData {
  id: string;
  projectId: string;
  title: string;
  description?: string | null;
  styleProfileId?: string | null;
  printConfig?: PrintConfig | null;
  status: BookStatus;
  characters?: SekilCharacterData[];
  chapters?: SekilChapterData[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SekilChapterData {
  id: string;
  bookId: string;
  title: string;
  order: number;
  pages?: SekilPageData[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SekilPageData {
  id: string;
  chapterId: string;
  pageNumber: number;
  prompt?: string | null;
  characterIds?: string[] | null;
  status: PageStatus;
  notes?: string | null;
  versions?: SekilPageVersionData[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SekilPageVersionData {
  id: string;
  pageId: string;
  versionNumber: number;
  imageData?: string | null;
  imageMimeType?: string | null;
  prompt?: string | null;
  evalScore?: string | null;
  revisionNote?: string | null;
  selected: boolean;
  createdAt: Date;
}

export interface PrintConfig {
  dpi: number;
  colorSpace: 'RGB' | 'CMYK';
  bleedMm: number;
  trimWidth: number;
  trimHeight: number;
  fileFormat: 'TIFF' | 'PNG' | 'PDF';
}

// --- Image Generation Options ---

export interface SekilImageGenerationOptions {
  characterRefs?: CharacterReference[];
  styleRef?: { image: string; description: string };
  negativePrompt?: string;
  aspectRatio?: string;
}

// --- Assembled Prompt ---

export interface AssembledPrompt {
  systemPrompt: string;
  userMessage: string;
}
