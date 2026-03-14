"use client";

import { useState, useCallback } from "react";
import { useSekilStore } from "@/store/sekilStore";
import { Button } from "@/components/ui/button";
import { Loader2, ZoomIn, ZoomOut, RotateCcw, Download } from "lucide-react";

interface RenderViewProps {
  sessionId: string;
}

export default function RenderView({ sessionId }: RenderViewProps) {
  const renderedImageData = useSekilStore((s) => s.renderedImageData);
  const renderedImageMimeType = useSekilStore((s) => s.renderedImageMimeType);
  const flowState = useSekilStore((s) => s.flowState);

  const [zoom, setZoom] = useState(1);

  const handleDownload = useCallback(() => {
    if (!renderedImageData) return;
    const mime = renderedImageMimeType ?? "image/png";
    const ext = mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : "png";
    const byteString = atob(renderedImageData);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sekil_${sessionId.slice(0, 8)}_${date}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [renderedImageData, renderedImageMimeType, sessionId]);

  if (flowState === "RENDERING") {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        <p className="text-sm text-gray-500">Görsel üretiliyor...</p>
      </div>
    );
  }

  if (!renderedImageData) return null;

  const src = `data:${renderedImageMimeType ?? "image/png"};base64,${renderedImageData}`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Üretilen Görsel</h3>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 rounded-lg text-xs gap-1.5"
            onClick={handleDownload}
          >
            <Download className="h-3.5 w-3.5" />
            İndir
          </Button>
          <div className="flex items-center gap-0 border border-gray-200 rounded-lg p-0.5 ml-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-md"
              onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs text-gray-500 w-12 text-center font-mono">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-md"
              onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-md"
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-auto rounded-2xl border border-gray-200 bg-gray-50/50">
        <div
          className="flex items-center justify-center p-4 min-h-[200px]"
          style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
        >
          <img
            src={src}
            alt="Üretilen görsel"
            className="max-w-full"
          />
        </div>
      </div>
    </div>
  );
}
