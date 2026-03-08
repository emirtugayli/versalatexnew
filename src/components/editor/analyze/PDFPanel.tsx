"use client";

import { useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useEditorStore } from "@/store/editorStore";
import {
  Upload,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function PDFPanel() {
  const {
    pdfFile,
    pdfTotalPages,
    pageDataUrls,
    activePageIndex,
    flowState,
    setPdfFile,
    setPdfTotalPages,
    setPageDataUrls,
    setActivePageIndex,
    setFlowState,
    setLoading,
    setError,
  } = useEditorStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState(1);
  const [isDragOver, setIsDragOver] = useState(false);
  const [extracting, setExtracting] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.includes("pdf")) {
        setError("Sadece PDF dosyaları kabul edilir.");
        return;
      }
      setExtracting(true);
      setError(null);
      try {
        const { getPdfPageCount, extractAllPagesAsDataUrls } = await import(
          "@/lib/pdf-utils"
        );
        const pageCount = await getPdfPageCount(file);
        const dataUrls = await extractAllPagesAsDataUrls(file, 1.2);

        setPdfFile(file, file.name);
        setPdfTotalPages(pageCount);
        setPageDataUrls(dataUrls);
        setActivePageIndex(0);
        if (flowState === "NO_PDF") {
          setFlowState("PDF_LOADED");
        }
      } catch {
        setError("PDF dosyası okunamadı.");
      } finally {
        setExtracting(false);
      }
    },
    [
      flowState,
      setPdfFile,
      setPdfTotalPages,
      setPageDataUrls,
      setActivePageIndex,
      setFlowState,
      setError,
    ]
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  const hasPages = pageDataUrls.length > 0;
  const currentDataUrl = hasPages ? pageDataUrls[activePageIndex] : null;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b bg-gray-50/50 px-4 py-2 shrink-0">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={() => fileInputRef.current?.click()}
            disabled={extracting}
          >
            <Upload className="h-3.5 w-3.5 mr-1" />
            {extracting ? "Okunuyor..." : "PDF Yükle"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleInputChange}
          />
          {pdfFile && (
            <span className="text-xs text-muted-foreground truncate max-w-[150px]">
              {pdfFile.name}
            </span>
          )}
        </div>

        {hasPages && (
          <div className="flex items-center gap-1 border border-gray-200 rounded-lg px-1 py-0.5">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-gray-500 w-12 text-center font-mono">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        {!hasPages ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`flex flex-col items-center justify-center min-h-[60vh] gap-4 m-4 border-2 border-dashed rounded-2xl transition-colors ${
              isDragOver
                ? "border-gray-400 bg-gray-50"
                : "border-gray-300"
            }`}
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100">
              <Upload className="h-8 w-8 text-gray-400" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-900">PDF dosyası yükleyin</p>
              <p className="text-xs text-gray-500 mt-1">
                Sürükle-bırak veya tıklayarak seçin
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => fileInputRef.current?.click()}
            >
              Dosya Seç
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center p-4">
            {currentDataUrl && (
              <img
                src={currentDataUrl}
                alt={`Sayfa ${activePageIndex + 1}`}
                className="shadow-md rounded border"
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: "top center",
                }}
              />
            )}
          </div>
        )}
      </ScrollArea>

      {/* Navigation */}
      {hasPages && (
        <div className="flex items-center justify-center gap-3 border-t bg-gray-50/50 px-4 py-2 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-lg"
            onClick={() => setActivePageIndex(Math.max(0, activePageIndex - 1))}
            disabled={activePageIndex === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Önceki
          </Button>
          <span className="text-sm font-mono text-gray-700">
            {activePageIndex + 1} / {pdfTotalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-lg"
            onClick={() =>
              setActivePageIndex(
                Math.min(pdfTotalPages - 1, activePageIndex + 1)
              )
            }
            disabled={activePageIndex >= pdfTotalPages - 1}
          >
            Sonraki
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
