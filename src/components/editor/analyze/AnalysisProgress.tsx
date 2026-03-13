"use client";

import { useEffect, useRef, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { useEditorStore } from "@/store/editorStore";
import { Check, Loader2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const LAYER_ORDER = ["K1", "K2", "K3", "K4", "K5"];

export default function AnalysisProgress() {
  const { sessionId, flowState, selectedLayers, setCurrentRunningLayer } = useEditorStore();
  const [polledLayer, setPolledLayer] = useState<string | null>(null);
  const [polledPhase, setPolledPhase] = useState<string | null>(null);
  const [polledAiModel, setPolledAiModel] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Seçili katmanları kanonik sırada filtrele
  const activeLayers = LAYER_ORDER.filter((l) => selectedLayers.includes(l as never));

  useEffect(() => {
    if (flowState !== "ANALYZING" || !sessionId) return;

    async function poll() {
      try {
        const res = await fetch(`/api/editor/sessions/${sessionId}`);
        if (!res.ok) return;
        const data = await res.json();
        setPolledLayer(data.currentLayer);
        setPolledPhase(data.currentPhase);
        setPolledAiModel(data.aiModel || null);
        setCurrentRunningLayer(data.currentLayer);
      } catch {
        // polling failure — silently ignore
      }
    }

    poll();
    intervalRef.current = setInterval(poll, 3000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [flowState, sessionId, setCurrentRunningLayer]);

  const currentIdx = polledLayer ? activeLayers.indexOf(polledLayer) : -1;
  const progressPercent =
    currentIdx >= 0 ? Math.round(((currentIdx + 0.5) / activeLayers.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-gray-900">
        Analiz Devam Ediyor
        {polledAiModel && polledAiModel !== 'gemini' && (
          <span className="text-xs text-gray-500 ml-2">
            ({polledAiModel === 'gpt' ? 'GPT-4.1' : 'Hibrit'})
          </span>
        )}
      </h3>

      <Progress value={progressPercent} className="h-2.5" />

      <div className="space-y-1">
        {activeLayers.map((layer, idx) => {
          const isCompleted =
            currentIdx > idx ||
            (currentIdx === idx && polledPhase === "COMPLETED");
          const isRunning =
            currentIdx === idx && polledPhase !== "COMPLETED";
          const isPending = currentIdx < idx;

          return (
            <div
              key={layer}
              className={cn(
                "flex items-center gap-3 text-sm py-2 px-3 rounded-lg",
                isCompleted && "bg-gray-50",
                isRunning && "bg-gray-100",
                isPending && "text-gray-400"
              )}
            >
              {isCompleted && (
                <Check className="h-4 w-4 text-gray-700" />
              )}
              {isRunning && (
                <Loader2 className="h-4 w-4 animate-spin text-gray-900" />
              )}
              {isPending && <Circle className="h-4 w-4" />}
              <span className={cn("font-mono", isRunning && "font-medium text-gray-900")}>{layer}</span>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-gray-500">
        {activeLayers.length < 5
          ? `${activeLayers.length} katman analiz ediliyor.`
          : "Tam analiz devam ediyor."
        }{" "}
        Bu işlem birkaç dakika sürebilir.
      </p>
    </div>
  );
}
