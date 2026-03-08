"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface CVPSelectorProps {
  sessionId: string;
}

const VARIANT_KEYS = ["A", "B", "C"] as const;

export default function CVPSelector({ sessionId }: CVPSelectorProps) {
  const cvpVariants = useSekilStore((s) => s.cvpVariants);
  const selectedVariant = useSekilStore((s) => s.selectedVariant);
  const flowState = useSekilStore((s) => s.flowState);
  const setSelectedVariant = useSekilStore((s) => s.setSelectedVariant);
  const setFlowState = useSekilStore((s) => s.setFlowState);
  const setError = useSekilStore((s) => s.setError);

  const [confirming, setConfirming] = useState(false);

  if (!cvpVariants) return null;

  const isLocked =
    flowState !== "SELECTING_VARIANT" && flowState !== "COMPOSING";

  async function handleConfirm() {
    if (!selectedVariant) return;
    setConfirming(true);
    try {
      const res = await fetch(
        `/api/sekil/sessions/${sessionId}/select-variant`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variant: selectedVariant }),
        }
      );
      if (res.ok) {
        setFlowState("CVP_READY");
      } else {
        const data = await res.json();
        setError(data.error ?? "Varyant seçimi başarısız.");
      }
    } catch {
      setError("Ağ hatası.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-gray-900">Kompozisyon Varyantları</h3>
        <Badge variant="outline" className="text-xs">
          {cvpVariants.cvpMode === "DENSITY" ? "Yoğunluk" : "Kompozisyon"}
        </Badge>
      </div>

      <div className="space-y-2">
        {VARIANT_KEYS.map((key) => {
          const variant = cvpVariants.variants[key];
          if (!variant) return null;
          const isSelected = selectedVariant === key;

          return (
            <button
              key={key}
              type="button"
              className={cn(
                "w-full text-left p-4 rounded-xl border transition-all",
                isSelected
                  ? "border-gray-900 bg-gray-50"
                  : "border-gray-200 hover:border-gray-300",
                isLocked && !isSelected && "opacity-50 cursor-default"
              )}
              onClick={() => !isLocked && setSelectedVariant(key)}
              disabled={isLocked && !isSelected}
            >
              <div className="flex items-center gap-2 mb-1">
                <Badge
                  variant={isSelected ? "default" : "secondary"}
                  className={cn("text-xs", isSelected && "bg-gray-900 text-white")}
                >
                  {key}
                </Badge>
                <span className="text-sm font-medium text-gray-900">{variant.label}</span>
              </div>
              <p className="text-xs text-gray-500 mb-2">{variant.description}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                {variant.frame && <span>Çerçeve: {variant.frame}</span>}
                {variant.elements && <span>Elemanlar: {variant.elements}</span>}
                {variant.positioning && <span>Yerleştirme: {variant.positioning}</span>}
                {variant.scale && <span>Ölçek: {variant.scale}</span>}
                {variant.background && <span>Arka plan: {variant.background}</span>}
              </div>
            </button>
          );
        })}
      </div>

      {!isLocked && (
        <Button
          onClick={handleConfirm}
          disabled={!selectedVariant || confirming}
          className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        >
          {confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {confirming ? "Onaylanıyor..." : "Varyantı Onayla"}
        </Button>
      )}
    </div>
  );
}
