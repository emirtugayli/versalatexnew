"use client";

import { useCallback } from "react";
import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MATCH_STYLES: Record<string, { class: string; label: string }> = {
  MATCH: {
    class: "bg-gray-100 text-gray-800 border-gray-300",
    label: "Eşleşiyor",
  },
  PARTIAL: {
    class: "bg-gray-200 text-gray-700 border-gray-300",
    label: "Kısmi Eşleşme",
  },
  MISMATCH: {
    class: "bg-gray-300 text-gray-900 border-gray-500 font-semibold",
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
        <h3 className="text-sm font-semibold text-gray-900">GROA Referans Görseli</h3>
        <p className="text-xs text-gray-500">
          Opsiyonel: Karşılaştırma için bir referans görsel yükleyebilirsiniz.
        </p>
        {groaReferenceBase64 ? (
          <div className="relative inline-block">
            <img
              src={`data:${groaReferenceMimeType};base64,${groaReferenceBase64}`}
              alt="Referans"
              className="max-h-32 rounded-xl border border-gray-200"
            />
            <Button
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 bg-gray-900 text-white hover:bg-gray-800"
              onClick={clearGroaReference}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
            <ImagePlus className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-700">Referans Yükle</span>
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
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-900">GROA Doğrulama</h3>
        <Badge variant="outline" className={cn("text-sm px-3 py-1", matchInfo.class)}>
          {matchInfo.label}
        </Badge>
      </div>

      {/* Checks */}
      <div className="border border-gray-200 rounded-xl p-3 space-y-2">
        <h4 className="text-sm font-semibold text-gray-900">Kontroller</h4>
        <div className="space-y-2">
          {d.checks.map((check, i) => (
            <div key={i} className="flex items-start gap-2 text-sm">
              <Badge
                variant="outline"
                className={cn(
                  "text-xs px-1.5 py-0 mt-0.5 shrink-0",
                  check.result === "OK"
                    ? "text-gray-700 border-gray-300"
                    : "text-gray-900 border-gray-500 font-semibold"
                )}
              >
                {check.result}
              </Badge>
              <div>
                <span className="font-medium text-gray-900">{check.criterion}</span>
                {check.note && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {check.note}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendation */}
      {d.recommendation && (
        <div className="rounded-xl bg-gray-50 border border-gray-200 p-3 text-sm text-gray-700">
          <span className="font-medium">Öneri: </span>
          {d.recommendation}
        </div>
      )}
    </div>
  );
}
