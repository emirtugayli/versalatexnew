"use client";

import { useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, FileSearch } from "lucide-react";
import { useEditorStore } from "@/store/editorStore";
import DocMapTable from "./DocMapTable";
import PageLockForm from "./PageLockForm";
import LayerSelector from "./LayerSelector";
import AnalysisProgress from "./AnalysisProgress";
import ResultsAccordion from "./ResultsAccordion";
import PostAnalysisButtons from "./PostAnalysisButtons";
import DumpViewer from "./DumpViewer";
import type { AnalysisMode } from "@/lib/editor/types";

export default function ControlPanel() {
  const {
    sessionId,
    pdfFile,
    pdfFileName,
    pdfTotalPages,
    flowState,
    selectedLayers,
    dumpResult,
    error,
    loading,
    setFlowState,
    setDocMap,
    setLoading,
    setError,
    setAnalysisResults,
    addTokens,
  } = useEditorStore();

  // Upload + DOC_MAP
  const handleUploadAndMap = useCallback(async () => {
    if (!pdfFile || !sessionId) return;
    setFlowState("UPLOADING");
    setLoading(true);
    setError(null);

    try {
      const { extractPageAsBase64 } = await import("@/lib/pdf-utils");

      const pages = [];
      for (let i = 0; i < pdfTotalPages; i++) {
        const { base64, mimeType } = await extractPageAsBase64(
          pdfFile,
          i + 1,
          1.5
        );
        pages.push({ pageIndex: i, imageData: base64, mimeType });
      }

      const res = await fetch(
        `/api/editor/sessions/${sessionId}/upload`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pages,
            totalPages: pdfTotalPages,
            fileName: pdfFileName,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const status = res.status;
        if (status === 413) {
          setError(
            "PDF dosyası çok büyük. Daha az sayfalı bir dosya deneyin."
          );
        } else {
          setError(
            (data as { error?: string }).error ?? "Upload başarısız."
          );
        }
        setFlowState("PDF_LOADED");
        return;
      }

      const data = await res.json();
      setDocMap(data.docMap);
      addTokens(
        data.tokenUsage.totalInputTokens,
        data.tokenUsage.totalOutputTokens
      );
      setFlowState("MAP_READY");
    } catch {
      setError("Upload sırasında hata oluştu.");
      setFlowState("PDF_LOADED");
    } finally {
      setLoading(false);
    }
  }, [
    pdfFile,
    pdfFileName,
    pdfTotalPages,
    sessionId,
    setFlowState,
    setLoading,
    setError,
    setDocMap,
    addTokens,
  ]);

  // Analiz başlat
  const handleStartAnalysis = useCallback(
    async (mode: "full" | "selected") => {
      if (!sessionId) return;
      setFlowState("ANALYZING");
      setLoading(true);
      setError(null);

      try {
        const body: { mode: AnalysisMode; layers?: string[] } = { mode };
        if (mode === "selected") {
          body.layers = selectedLayers;
        }

        const res = await fetch(
          `/api/editor/sessions/${sessionId}/analyze`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        );

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(
            (data as { error?: string }).error ?? "Analiz başarısız."
          );
          setFlowState("PAGE_LOCKED");
          return;
        }

        const data = await res.json();
        setAnalysisResults(
          data.results,
          data.visibleResults,
          data.hasCriticalFindings
        );
        addTokens(
          data.tokenUsage.totalInputTokens,
          data.tokenUsage.totalOutputTokens
        );
        setFlowState("RESULTS_READY");
      } catch {
        setError("Analiz sırasında hata oluştu.");
        setFlowState("PAGE_LOCKED");
      } finally {
        setLoading(false);
      }
    },
    [
      sessionId,
      selectedLayers,
      setFlowState,
      setLoading,
      setError,
      setAnalysisResults,
      addTokens,
    ]
  );

  // Render by flow state
  function renderContent() {
    switch (flowState) {
      case "NO_PDF":
        return (
          <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gray-100">
              <Upload className="h-7 w-7 text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-900">PDF Bekleniyor</p>
            <p className="text-xs text-gray-500">
              Analiz için sol panelden PDF dosyası yükleyin.
            </p>
          </div>
        );

      case "PDF_LOADED":
        return (
          <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gray-100">
              <FileSearch className="h-7 w-7 text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-900">
              PDF yüklendi ({pdfTotalPages} sayfa)
            </p>
            <p className="text-xs text-gray-500">
              Doküman haritası oluşturmak için taramayı başlatın.
            </p>
            <Button onClick={handleUploadAndMap} className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl">
              Haritala
            </Button>
          </div>
        );

      case "UPLOADING":
        return (
          <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center">
            <Progress className="h-2 w-48 animate-pulse" />
            <p className="text-sm font-medium text-gray-900">
              Sayfalar yükleniyor ve haritalanıyor...
            </p>
            <p className="text-xs text-gray-500">
              Bu işlem birkaç dakika sürebilir.
            </p>
          </div>
        );

      case "MAP_READY":
        return <DocMapTable />;

      case "MAP_CONFIRMED":
        return <PageLockForm />;

      case "PAGE_LOCKED":
        return (
          <LayerSelector
            onStartAnalysis={handleStartAnalysis}
            disabled={loading}
          />
        );

      case "ANALYZING":
        return <AnalysisProgress />;

      case "RESULTS_READY":
        return (
          <div className="space-y-4">
            <ResultsAccordion />
            <PostAnalysisButtons />
          </div>
        );

      case "DUMPED":
        return dumpResult ? (
          <DumpViewer dump={dumpResult} />
        ) : (
          <p className="text-sm text-muted-foreground">Rapor yükleniyor...</p>
        );

      default:
        return null;
    }
  }

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 min-h-0 p-4">
        {/* Error */}
        {error && (
          <div className="mb-4 text-sm text-gray-700 bg-gray-100 rounded-xl px-4 py-3 border border-gray-200">
            {error}
          </div>
        )}
        {renderContent()}
      </ScrollArea>
    </div>
  );
}
