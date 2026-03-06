"use client";

import { useCallback } from "react";
import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MATCH_STYLES: Record<string, { class: string; label: string }> = {
  MATCH: {
    class:
      "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400",
    label: "Eşleşiyor",
  },
  PARTIAL: {
    class:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-400",
    label: "Kısmi Eşleşme",
  },
  MISMATCH: {
    class: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400",
    label: "Uyumsuz",
  },
};

export default function GroaPanel() {
  const groaResult = useSekilStore((s) => s.groaResult);
  const groaReferenceBase64 = useSekilStore((s) => s.groaReferenceBase64);
  const groaReferenceMimeType = useSekilStore((s) => s.groaReferenceMimeType);
  const flowState = useSekilStore((s) => s.flowState);
  const setGroaReference = useSekilStore((s) => s.setGroaReference);
  const clearGroaReference = useSekilStore((s) => s.clearGroaReference);

  const handleRefUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(",")[1];
        setGroaReference(base64, file.type || "image/jpeg");
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    },
    [setGroaReference]
  );

  // Show reference upload before GROA runs
  const showRefUpload =
    flowState === "RENDERED" || flowState === "EVALUATED";

  if (!groaResult && !showRefUpload) return null;

  // Reference upload section
  if (!groaResult && showRefUpload) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">GROA Referans Görseli</h3>
        <p className="text-xs text-muted-foreground">
          Opsiyonel: Karşılaştırma için bir referans görsel yükleyebilirsiniz.
        </p>
        {groaReferenceBase64 ? (
          <div className="relative inline-block">
            <img
              src={`data:${groaReferenceMimeType};base64,${groaReferenceBase64}`}
              alt="Referans"
              className="max-h-32 rounded-lg border"
            />
            <Button
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6"
              onClick={clearGroaReference}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <label className="inline-flex items-center gap-2 px-3 py-2 border rounded-md cursor-pointer hover:bg-muted/30 transition-colors">
            <ImagePlus className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Referans Yükle</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleRefUpload}
              className="hidden"
            />
          </label>
        )}
      </div>
    );
  }

  // GROA results display
  if (!groaResult || groaResult.status !== "OK") return null;

  const d = groaResult.data;
  const matchInfo = MATCH_STYLES[d.overallMatch] ?? MATCH_STYLES.PARTIAL;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-semibold">GROA Doğrulama</h3>
        <Badge className={cn("text-sm px-3 py-1", matchInfo.class)}>
          {matchInfo.label}
        </Badge>
      </div>

      {/* Checks */}
      <Card className="py-3 gap-2">
        <CardHeader className="px-4 py-0">
          <CardTitle className="text-sm">Kontroller</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <div className="space-y-2">
            {d.checks.map((check, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <Badge
                  className={cn(
                    "text-xs px-1.5 py-0 mt-0.5 shrink-0",
                    check.result === "OK"
                      ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400"
                      : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400"
                  )}
                >
                  {check.result}
                </Badge>
                <div>
                  <span className="font-medium">{check.criterion}</span>
                  {check.note && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {check.note}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recommendation */}
      {d.recommendation && (
        <div className="rounded-md bg-muted/50 p-3 text-sm">
          <span className="font-medium">Öneri: </span>
          {d.recommendation}
        </div>
      )}
    </div>
  );
}
