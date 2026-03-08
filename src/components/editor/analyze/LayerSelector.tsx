"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useEditorStore } from "@/store/editorStore";
import type { AnalysisLayerName } from "@/lib/editor/types";

const LAYER_LABELS: Record<AnalysisLayerName, string> = {
  K1: "TDK / İmla Denetimi",
  K2: "Pedagoji / Bloom Taksonomisi",
  K3: "Sayfa Düzeni / Taşma Analizi",
  K4: "Cevap Anahtarı Doğrulama",
  K5: "Kazanım Eşleştirme",
};

interface LayerSelectorProps {
  onStartAnalysis: (mode: "full" | "selected") => void;
  disabled?: boolean;
}

export default function LayerSelector({
  onStartAnalysis,
  disabled,
}: LayerSelectorProps) {
  const { selectedLayers, toggleSelectedLayer, setSelectedLayers } =
    useEditorStore();
  const [showSelected, setShowSelected] = useState(false);

  const allLayers: AnalysisLayerName[] = ["K1", "K2", "K3", "K4", "K5"];

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-gray-900">Analiz Katmanları</h3>

      {/* Tam Analiz */}
      <Button
        onClick={() => onStartAnalysis("full")}
        disabled={disabled}
        className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        size="lg"
      >
        Tam Analiz Başlat (K1-K5)
      </Button>

      {/* Seçmeli Toggle */}
      <button
        type="button"
        onClick={() => setShowSelected(!showSelected)}
        className="text-sm text-gray-500 hover:text-gray-900 transition-colors underline"
      >
        {showSelected ? "Seçmeli analizi gizle" : "Seçmeli analiz..."}
      </button>

      {showSelected && (
        <div className="space-y-3 border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Çalıştırılacak katmanları seçin
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedLayers(
                  selectedLayers.length === allLayers.length ? [] : allLayers
                )
              }
              className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
            >
              {selectedLayers.length === allLayers.length
                ? "Tümünü Kaldır"
                : "Tümünü Seç"}
            </button>
          </div>

          {allLayers.map((layer) => (
            <div key={layer} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
              <Checkbox
                id={`layer-${layer}`}
                checked={selectedLayers.includes(layer)}
                onCheckedChange={() => toggleSelectedLayer(layer)}
              />
              <Label
                htmlFor={`layer-${layer}`}
                className="cursor-pointer text-sm"
              >
                <span className="font-mono font-medium text-gray-900">{layer}</span>{" "}
                <span className="text-gray-500">
                  — {LAYER_LABELS[layer]}
                </span>
              </Label>
            </div>
          ))}

          <Button
            onClick={() => onStartAnalysis("selected")}
            disabled={disabled || selectedLayers.length === 0}
            variant="outline"
            className="w-full rounded-xl"
          >
            Seçilenleri Çalıştır ({selectedLayers.length})
          </Button>
        </div>
      )}
    </div>
  );
}
