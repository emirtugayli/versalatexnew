"use client";

import { create } from "zustand";

export interface PageState {
  id: string;
  sayfaIndex: number;
  imageBase64?: string;
  imageDataUrl?: string;
  mimeType?: string;
  onizlemeDurumu: string;
  islemeDurumu: string;
  basiliSayfaNo?: string | null;
  output?: string | null;
  errorCode?: string | null;
  errorDetails?: string | null;
  soruSayisi?: number | null;
  yogunluk?: string | null;
  selected: boolean;
}

export interface WorkspaceStore {
  // Job bağlamı
  jobId: string | null;
  pages: PageState[];
  activePageIndex: number | null;

  // Token takip
  totalInputTokens: number;
  totalOutputTokens: number;

  // PDF durumu
  pdfFile: File | null;
  pdfTotalPages: number;
  pdfDataUrls: string[]; // Tüm sayfaların önizleme görsel URL'leri

  // Aksiyonlar
  setJobId: (id: string) => void;
  setPages: (pages: PageState[]) => void;
  setActivePage: (index: number | null) => void;
  updatePage: (sayfaIndex: number, updates: Partial<PageState>) => void;
  upsertPage: (page: PageState) => void;
  togglePageSelection: (sayfaIndex: number) => void;
  selectAll: () => void;
  deselectAll: () => void;
  setPdfFile: (file: File | null) => void;
  setPdfTotalPages: (n: number) => void;
  setPdfDataUrls: (urls: string[]) => void;
  addTokens: (input: number, output: number) => void;
  resetStore: () => void;
}

const initialState = {
  jobId: null,
  pages: [],
  activePageIndex: null,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  pdfFile: null,
  pdfTotalPages: 0,
  pdfDataUrls: [],
};

export const useWorkspaceStore = create<WorkspaceStore>((set) => ({
  ...initialState,

  setJobId: (id) => set({ jobId: id }),

  setPages: (pages) => set({ pages }),

  setActivePage: (index) => set({ activePageIndex: index }),

  updatePage: (sayfaIndex, updates) =>
    set((state) => ({
      pages: state.pages.map((p) =>
        p.sayfaIndex === sayfaIndex ? { ...p, ...updates } : p
      ),
    })),

  upsertPage: (page) =>
    set((state) => {
      const existing = state.pages.find(
        (p) => p.sayfaIndex === page.sayfaIndex
      );
      if (existing) {
        return {
          pages: state.pages.map((p) =>
            p.sayfaIndex === page.sayfaIndex ? { ...p, ...page } : p
          ),
        };
      }
      return { pages: [...state.pages, page] };
    }),

  togglePageSelection: (sayfaIndex) =>
    set((state) => ({
      pages: state.pages.map((p) =>
        p.sayfaIndex === sayfaIndex ? { ...p, selected: !p.selected } : p
      ),
    })),

  selectAll: () =>
    set((state) => ({
      pages: state.pages.map((p) => ({ ...p, selected: true })),
    })),

  deselectAll: () =>
    set((state) => ({
      pages: state.pages.map((p) => ({ ...p, selected: false })),
    })),

  setPdfFile: (file) => set({ pdfFile: file }),

  setPdfTotalPages: (n) => set({ pdfTotalPages: n }),

  setPdfDataUrls: (urls) => set({ pdfDataUrls: urls }),

  addTokens: (input, output) =>
    set((state) => ({
      totalInputTokens: state.totalInputTokens + input,
      totalOutputTokens: state.totalOutputTokens + output,
    })),

  resetStore: () => set(initialState),
}));
