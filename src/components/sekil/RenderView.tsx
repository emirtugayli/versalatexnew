"use client";

import { useState } from "react";
import { useSekilStore } from "@/store/sekilStore";
import { Button } from "@/components/ui/button";
import { Loader2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

export default function RenderView() {
  const renderedImageData = useSekilStore((s) => s.renderedImageData);
  const renderedImageMimeType = useSekilStore((s) => s.renderedImageMimeType);
  const flowState = useSekilStore((s) => s.flowState);

  const [zoom, setZoom] = useState(1);

  if (flowState === "RENDERING") {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Görsel üretiliyor...</p>
      </div>
    );
  }

  if (!renderedImageData) return null;

  const src = `data:${renderedImageMimeType ?? "image/png"};base64,${renderedImageData}`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Üretilen Görsel</h3>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-xs text-muted-foreground w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => setZoom(1)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="overflow-auto rounded-lg border bg-muted/20 max-h-[500px]">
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
