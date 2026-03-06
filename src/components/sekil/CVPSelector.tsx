"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">Kompozisyon Varyantları</h3>
        <Badge variant="outline" className="text-xs">
          {cvpVariants.cvpMode === "DENSITY" ? "Yoğunluk" : "Kompozisyon"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {VARIANT_KEYS.map((key) => {
          const variant = cvpVariants.variants[key];
          if (!variant) return null;

          return (
            <Card
              key={key}
              className={cn(
                "cursor-pointer transition-all py-3 gap-2",
                selectedVariant === key
                  ? "ring-2 ring-primary shadow-md"
                  : "hover:ring-1 hover:ring-muted-foreground/30",
                isLocked && selectedVariant !== key && "opacity-50"
              )}
              onClick={() => !isLocked && setSelectedVariant(key)}
            >
              <CardHeader className="px-4 py-0">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={selectedVariant === key ? "default" : "secondary"}
                  >
                    Varyant {key}
                  </Badge>
                  <CardTitle className="text-sm">{variant.label}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-4 space-y-2 text-xs">
                <p className="text-muted-foreground">{variant.description}</p>
                {variant.frame && (
                  <div>
                    <span className="font-medium">Çerçeve: </span>
                    {variant.frame}
                  </div>
                )}
                {variant.elements && (
                  <div>
                    <span className="font-medium">Elemanlar: </span>
                    {variant.elements}
                  </div>
                )}
                {variant.positioning && (
                  <div>
                    <span className="font-medium">Yerleştirme: </span>
                    {variant.positioning}
                  </div>
                )}
                {variant.scale && (
                  <div>
                    <span className="font-medium">Ölçek: </span>
                    {variant.scale}
                  </div>
                )}
                {variant.background && (
                  <div>
                    <span className="font-medium">Arka plan: </span>
                    {variant.background}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!isLocked && (
        <Button
          onClick={handleConfirm}
          disabled={!selectedVariant || confirming}
          className="w-full"
        >
          {confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {confirming ? "Onaylanıyor..." : "Varyantı Onayla"}
        </Button>
      )}
    </div>
  );
}
