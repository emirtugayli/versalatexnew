"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useEditorStore } from "@/store/editorStore";
import type { AnalysisLayerName } from "@/lib/editor/types";

const LAYER_OPTIONS: {
  id: AnalysisLayerName;
  label: string;
  description: string;
}[] = [
  { id: "K1", label: "TDK / Dizgi", description: "İmla, noktalama, sembol, dizgi kontrolü" },
  { id: "K2", label: "Pedagoji", description: "Kazanım, Bloom, çeldirici, görsel denetim" },
  { id: "K3", label: "Mizanpaj", description: "Margin, hizalama, optik denge, baskı güvenliği" },
  { id: "K4", label: "Cevap / Mantık", description: "Soru çözüm, cevap anahtarı, bilimsel doğruluk" },
  { id: "K5", label: "Kazanım Doğrulama", description: "Üçlü doğrulama, kazanım kayması, sınav dengesi" },
];

const ALL_LAYERS: AnalysisLayerName[] = ["K1", "K2", "K3", "K4", "K5"];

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
                  selectedLayers.length === ALL_LAYERS.length ? [] : ALL_LAYERS
                )
              }
              className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
            >
              {selectedLayers.length === ALL_LAYERS.length
                ? "Tümünü Kaldır"
                : "Tümünü Seç"}
            </button>
          </div>

          {LAYER_OPTIONS.map((layer) => (
            <div key={layer.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
              <Checkbox
                id={`layer-${layer.id}`}
                checked={selectedLayers.includes(layer.id)}
                onCheckedChange={() => toggleSelectedLayer(layer.id)}
              />
              <Label
                htmlFor={`layer-${layer.id}`}
                className="cursor-pointer"
              >
                <span className="text-sm font-mono font-medium text-gray-900">{layer.id}</span>{" "}
                <span className="text-sm text-gray-500">— {layer.label}</span>
                <p className="text-xs text-gray-400">{layer.description}</p>
              </Label>
            </div>
          ))}

          {/* Hızlı seçim butonları */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setSelectedLayers(["K1", "K2"])}
            >
              Dil + Pedagoji
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setSelectedLayers(["K3"])}
            >
              Sadece Mizanpaj
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setSelectedLayers(["K4", "K5"])}
            >
              Cevap + Kazanım
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setSelectedLayers(ALL_LAYERS)}
            >
              Tümü
            </Button>
          </div>

          {/* Seçim bilgisi */}
          <p className="text-xs text-gray-400">
            {selectedLayers.length} katman seçildi — tahmini {selectedLayers.length} API çağrısı
          </p>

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
