"use client";

import { create } from "zustand";
import type {
  EditorSessionState,
  PageMapEntry,
  LayerResult,
  DumpResult,
  AnalysisLayerName,
} from "@/lib/editor/types";

// Sağ panel durum makinesi
export type EditorFlowState =
  | "NO_PDF"
  | "PDF_LOADED"
  | "UPLOADING"
  | "MAP_READY"
  | "MAP_CONFIRMED"
  | "PAGE_LOCKED"
  | "ANALYZING"
  | "RESULTS_READY"
  | "DUMPED";

export interface EditorStore {
  // Oturum
  sessionId: string | null;
  session: EditorSessionState | null;

  // PDF (client-side)
  pdfFile: File | null;
  pdfFileName: string | null;
  pdfTotalPages: number;
  pageDataUrls: string[];
  activePageIndex: number;

  // Doküman haritası
  docMap: PageMapEntry[];
  docMapLocked: boolean;

  // Akış durumu
  flowState: EditorFlowState;

  // Analiz
  selectedLayers: AnalysisLayerName[];
  analysisResults: Record<string, LayerResult>;
  visibleResults: Record<string, LayerResult>;
  hasCriticalFindings: boolean;
  currentRunningLayer: string | null;

  // Post-analiz
  groaResult: LayerResult | null;
  ankResult: LayerResult | null;
  soruIyilestirmeResult: LayerResult | null;
  hitlResult: LayerResult | null;
  solveResult: LayerResult | null;
  comparisonResult: LayerResult | null;
  dumpResult: DumpResult | null;

  // Token takibi
  totalInputTokens: number;
  totalOutputTokens: number;

  // UI
  error: string | null;
  loading: boolean;

  // Aksiyonlar
  setSessionId: (id: string) => void;
  setSession: (s: EditorSessionState) => void;
  setPdfFile: (file: File, fileName: string) => void;
  setPdfTotalPages: (n: number) => void;
  setPageDataUrls: (urls: string[]) => void;
  setActivePageIndex: (idx: number) => void;
  setDocMap: (map: PageMapEntry[]) => void;
  setDocMapLocked: (locked: boolean) => void;
  setFlowState: (state: EditorFlowState) => void;
  setSelectedLayers: (layers: AnalysisLayerName[]) => void;
  toggleSelectedLayer: (layer: AnalysisLayerName) => void;
  setAnalysisResults: (
    results: Record<string, LayerResult>,
    visible: Record<string, LayerResult>,
    hasCritical: boolean
  ) => void;
  setCurrentRunningLayer: (layer: string | null) => void;
  setGroaResult: (result: LayerResult) => void;
  setAnkResult: (result: LayerResult) => void;
  setSoruIyilestirmeResult: (result: LayerResult) => void;
  setHitlResult: (result: LayerResult) => void;
  setSolveResult: (result: LayerResult) => void;
  setComparisonResult: (result: LayerResult) => void;
  setDumpResult: (dump: DumpResult) => void;
  addTokens: (input: number, output: number) => void;
  setError: (err: string | null) => void;
  setLoading: (loading: boolean) => void;
  resetForNextPage: () => void;
  resetStore: () => void;
}

const initialState = {
  sessionId: null as string | null,
  session: null as EditorSessionState | null,
  pdfFile: null as File | null,
  pdfFileName: null as string | null,
  pdfTotalPages: 0,
  pageDataUrls: [] as string[],
  activePageIndex: 0,
  docMap: [] as PageMapEntry[],
  docMapLocked: false,
  flowState: "NO_PDF" as EditorFlowState,
  selectedLayers: ["K1", "K2", "K3", "K4", "K5"] as AnalysisLayerName[],
  analysisResults: {} as Record<string, LayerResult>,
  visibleResults: {} as Record<string, LayerResult>,
  hasCriticalFindings: false,
  currentRunningLayer: null as string | null,
  groaResult: null as LayerResult | null,
  ankResult: null as LayerResult | null,
  soruIyilestirmeResult: null as LayerResult | null,
  hitlResult: null as LayerResult | null,
  solveResult: null as LayerResult | null,
  comparisonResult: null as LayerResult | null,
  dumpResult: null as DumpResult | null,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  error: null as string | null,
  loading: false,
};

export const useEditorStore = create<EditorStore>((set) => ({
  ...initialState,

  setSessionId: (id) => set({ sessionId: id }),

  setSession: (s) => set({ session: s }),

  setPdfFile: (file, fileName) => set({ pdfFile: file, pdfFileName: fileName }),

  setPdfTotalPages: (n) => set({ pdfTotalPages: n }),

  setPageDataUrls: (urls) => set({ pageDataUrls: urls }),

  setActivePageIndex: (idx) => set({ activePageIndex: idx }),

  setDocMap: (map) => set({ docMap: map }),

  setDocMapLocked: (locked) => set({ docMapLocked: locked }),

  setFlowState: (state) => set({ flowState: state }),

  setSelectedLayers: (layers) => set({ selectedLayers: layers }),

  toggleSelectedLayer: (layer) =>
    set((state) => {
      const has = state.selectedLayers.includes(layer);
      return {
        selectedLayers: has
          ? state.selectedLayers.filter((l) => l !== layer)
          : [...state.selectedLayers, layer],
      };
    }),

  setAnalysisResults: (results, visible, hasCritical) =>
    set({
      analysisResults: results,
      visibleResults: visible,
      hasCriticalFindings: hasCritical,
    }),

  setCurrentRunningLayer: (layer) => set({ currentRunningLayer: layer }),

  setGroaResult: (result) => set({ groaResult: result }),

  setAnkResult: (result) => set({ ankResult: result }),

  setSoruIyilestirmeResult: (result) => set({ soruIyilestirmeResult: result }),

  setHitlResult: (result) => set({ hitlResult: result }),

  setSolveResult: (result) => set({ solveResult: result }),

  setComparisonResult: (result) => set({ comparisonResult: result }),

  setDumpResult: (dump) => set({ dumpResult: dump }),

  addTokens: (input, output) =>
    set((state) => ({
      totalInputTokens: state.totalInputTokens + input,
      totalOutputTokens: state.totalOutputTokens + output,
    })),

  setError: (err) => set({ error: err }),

  setLoading: (loading) => set({ loading }),

  resetForNextPage: () =>
    set({
      analysisResults: {},
      visibleResults: {},
      hasCriticalFindings: false,
      currentRunningLayer: null,
      groaResult: null,
      ankResult: null,
      soruIyilestirmeResult: null,
      hitlResult: null,
      solveResult: null,
      comparisonResult: null,
      dumpResult: null,
      selectedLayers: ["K1", "K2", "K3", "K4", "K5"],
      flowState: "MAP_CONFIRMED",
      error: null,
    }),

  resetStore: () => set(initialState),
}));
