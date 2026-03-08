"use client";

import { useEffect } from "react";
import AppHeader from "@/components/layout/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useEditorStore } from "@/store/editorStore";
import type { EditorFlowState } from "@/store/editorStore";
import PDFPanel from "./PDFPanel";
import ControlPanel from "./ControlPanel";
import type { EditorSessionState, LayerResult } from "@/lib/editor/types";

interface AnalysisDashboardProps {
  session: EditorSessionState;
}

function deriveFlowState(session: EditorSessionState): EditorFlowState {
  // Eğer dump varsa
  if (session.buffers?.some((b) => b.layer === "dump" || b.layer === "DUMP")) {
    return "DUMPED";
  }
  // Analiz sonuçları varsa
  if (
    session.buffers &&
    session.buffers.some((b) =>
      ["k1", "k2", "k3", "k4", "k5"].includes(b.layer.toLowerCase())
    )
  ) {
    return "RESULTS_READY";
  }
  // Sayfa kilitliyse
  if (session.pageLocked) {
    return "PAGE_LOCKED";
  }
  // Doküman haritası onaylıysa
  if (session.docMapLocked) {
    return "MAP_CONFIRMED";
  }
  // Doküman haritası varsa ama onaylanmamışsa
  if (session.docMapData) {
    return "MAP_READY";
  }
  // Sayfalar varsa (DB'de kayıtlı görseller)
  if (session.pages && session.pages.length > 0) {
    return "MAP_READY";
  }
  return "NO_PDF";
}

export default function AnalysisDashboard({
  session,
}: AnalysisDashboardProps) {
  const {
    totalInputTokens,
    totalOutputTokens,
    flowState,
    resetStore,
    setSessionId,
    setSession,
    setFlowState,
    setDocMap,
    setDocMapLocked,
    setAnalysisResults,
    setActivePageIndex,
  } = useEditorStore();

  // İlk yüklemede store'u session verilerinden başlat
  useEffect(() => {
    resetStore();
    setSessionId(session.id);
    setSession(session);

    // DocMap
    if (session.docMapData) {
      try {
        const docMap = JSON.parse(session.docMapData);
        setDocMap(docMap);
      } catch {
        // parse error — skip
      }
    }
    if (session.docMapLocked) {
      setDocMapLocked(true);
    }

    // Mevcut buffer'lardan sonuçları yükle
    if (session.buffers && session.buffers.length > 0) {
      const results: Record<string, LayerResult> = {};
      let hasCritical = false;
      for (const buffer of session.buffers) {
        try {
          const parsed = JSON.parse(buffer.data) as LayerResult;
          results[buffer.layer.toUpperCase()] = parsed;
          if (parsed.summary?.critical > 0) hasCritical = true;
        } catch {
          // parse error — skip
        }
      }
      if (Object.keys(results).length > 0) {
        // visibleResults = tüm sonuçlar (reportMode gate backend'de uygulanıyor)
        setAnalysisResults(results, results, hasCritical);
      }
    }

    // Aktif sayfa
    if (session.currentPageIndex != null) {
      setActivePageIndex(session.currentPageIndex);
    }

    // Flow state
    const derived = deriveFlowState(session);
    setFlowState(derived);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  // Config badges
  const configBadges = [
    session.level,
    `${session.grade}. Sınıf`,
    session.subjectLabel,
    session.pdfTypeLabel,
    `Rapor: ${session.reportMode}`,
    session.dimension,
    session.testMode === "AKTIF" ? "Test Modu" : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <AppHeader
        actions={
          <span className="text-xs text-gray-400 font-mono">
            #{session.id.slice(0, 8)}
          </span>
        }
      >
        <span className="text-sm text-gray-500">Denetim Analizi</span>
      </AppHeader>

      {/* Config Badge Row */}
      <div className="border-b bg-gray-50/50 px-6 py-2 flex items-center gap-2 flex-wrap">
        {configBadges.map((badge, i) => (
          <Badge key={i} variant="secondary" className="text-xs font-medium">
            {badge}
          </Badge>
        ))}
      </div>

      {/* 2 Panel Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sol Panel — PDF Viewer */}
        <div className="w-1/2 border-r">
          <PDFPanel />
        </div>

        {/* Sağ Panel — Kontrol */}
        <div className="w-1/2 overflow-hidden">
          <ControlPanel />
        </div>
      </div>

      {/* Footer */}
      <div className="border-t bg-gray-50/50 px-6 py-2 flex items-center justify-between text-xs text-gray-500 shrink-0">
        <div className="flex items-center gap-4">
          <span>
            Token: {totalInputTokens.toLocaleString("tr-TR")} giriş /{" "}
            {totalOutputTokens.toLocaleString("tr-TR")} çıkış
          </span>
          <Separator orientation="vertical" className="h-3" />
          <span>Durum: {flowState}</span>
        </div>
        <span className="font-mono">Oturum: {session.id.slice(0, 12)}</span>
      </div>
    </div>
  );
}
