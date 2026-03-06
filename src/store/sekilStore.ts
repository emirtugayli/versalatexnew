"use client";

import { create } from "zustand";
import type {
  SekilSessionState,
  FazReadResult,
  FazHWResult,
  CVPData,
  EvalResult,
  GroaResult,
} from "@/lib/sekil/types";

// --- FlowState ---

export type SekilFlowState =
  | "READY"
  | "ANALYZING"
  | "ANALYSIS_DONE"
  | "COMPOSING"
  | "SELECTING_VARIANT"
  | "CVP_READY"
  | "RENDERING"
  | "RENDERED"
  | "EVALUATING"
  | "EVALUATED"
  | "GROA_RUNNING"
  | "GROA_DONE";

// --- Store Interface ---

export interface SekilStore {
  // Session
  session: SekilSessionState | null;
  flowState: SekilFlowState;

  // Composition input (CompositionPanel yazar, ActionBar okur)
  inputText: string;
  inputImageBase64: string | null;
  inputImageMimeType: string | null;

  // Analysis
  analysis: FazReadResult | FazHWResult | null;
  experimentCheckPassed: boolean | null;

  // CVP
  cvpVariants: CVPData | null;
  selectedVariant: "A" | "B" | "C" | null;

  // Render
  renderedImageId: string | null;
  renderedImageData: string | null;
  renderedImageMimeType: string | null;

  // Evaluation
  evalResult: EvalResult | null;
  groaResult: GroaResult | null;

  // GROA reference image (GroaPanel yazar, ActionBar okur)
  groaReferenceBase64: string | null;
  groaReferenceMimeType: string | null;

  // Style mismatch
  styleMismatchWarning: string | null;

  // UI
  loading: boolean;
  error: string | null;

  // Token tracking
  totalInputTokens: number;
  totalOutputTokens: number;

  // --- Actions ---
  setSession: (s: SekilSessionState) => void;
  setFlowState: (fs: SekilFlowState) => void;

  setInputText: (text: string) => void;
  setInputImage: (base64: string, mimeType: string) => void;
  clearInputImage: () => void;

  setAnalysis: (a: FazReadResult | FazHWResult) => void;
  setExperimentCheckPassed: (v: boolean | null) => void;

  setCvpVariants: (cvp: CVPData) => void;
  setSelectedVariant: (v: "A" | "B" | "C") => void;

  setRenderedImage: (data: string, mimeType: string, id: string) => void;

  setEvalResult: (r: EvalResult) => void;
  setGroaResult: (r: GroaResult) => void;

  setGroaReference: (base64: string, mimeType: string) => void;
  clearGroaReference: () => void;

  setStyleMismatchWarning: (w: string | null) => void;
  setLoading: (l: boolean) => void;
  setError: (e: string | null) => void;
  addTokens: (input: number, output: number) => void;

  resetForNewRender: () => void;
  resetStore: () => void;
}

// --- Initial State ---

const initialState = {
  session: null,
  flowState: "READY" as SekilFlowState,

  inputText: "",
  inputImageBase64: null,
  inputImageMimeType: null,

  analysis: null,
  experimentCheckPassed: null,

  cvpVariants: null,
  selectedVariant: null,

  renderedImageId: null,
  renderedImageData: null,
  renderedImageMimeType: null,

  evalResult: null,
  groaResult: null,

  groaReferenceBase64: null,
  groaReferenceMimeType: null,

  styleMismatchWarning: null,

  loading: false,
  error: null,

  totalInputTokens: 0,
  totalOutputTokens: 0,
};

// --- Store ---

export const useSekilStore = create<SekilStore>((set) => ({
  ...initialState,

  setSession: (s) => set({ session: s }),
  setFlowState: (fs) => set({ flowState: fs }),

  setInputText: (text) => set({ inputText: text }),
  setInputImage: (base64, mimeType) =>
    set({ inputImageBase64: base64, inputImageMimeType: mimeType }),
  clearInputImage: () =>
    set({ inputImageBase64: null, inputImageMimeType: null }),

  setAnalysis: (a) => set({ analysis: a }),
  setExperimentCheckPassed: (v) => set({ experimentCheckPassed: v }),

  setCvpVariants: (cvp) => set({ cvpVariants: cvp }),
  setSelectedVariant: (v) => set({ selectedVariant: v }),

  setRenderedImage: (data, mimeType, id) =>
    set({
      renderedImageData: data,
      renderedImageMimeType: mimeType,
      renderedImageId: id,
    }),

  setEvalResult: (r) => set({ evalResult: r }),
  setGroaResult: (r) => set({ groaResult: r }),

  setGroaReference: (base64, mimeType) =>
    set({ groaReferenceBase64: base64, groaReferenceMimeType: mimeType }),
  clearGroaReference: () =>
    set({ groaReferenceBase64: null, groaReferenceMimeType: null }),

  setStyleMismatchWarning: (w) => set({ styleMismatchWarning: w }),
  setLoading: (l) => set({ loading: l }),
  setError: (e) => set({ error: e }),
  addTokens: (input, output) =>
    set((state) => ({
      totalInputTokens: state.totalInputTokens + input,
      totalOutputTokens: state.totalOutputTokens + output,
    })),

  resetForNewRender: () =>
    set({
      renderedImageId: null,
      renderedImageData: null,
      renderedImageMimeType: null,
      evalResult: null,
      groaResult: null,
      groaReferenceBase64: null,
      groaReferenceMimeType: null,
      flowState: "ANALYSIS_DONE",
    }),

  resetStore: () => set(initialState),
}));
