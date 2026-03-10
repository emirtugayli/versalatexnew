"use client";

import { Badge } from "@/components/ui/badge";
import type { LayerResult, SoruIyilestirmeItem } from "@/lib/editor/types";

interface SoruIyilestirmeViewerProps {
  result: LayerResult;
}

function getLabelColor(label: SoruIyilestirmeItem["label"]): string {
  switch (label) {
    case "IYILESTIRME_GEREKMIYOR":
      return "bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800";
    case "OGRETMEN_KURULU_KARARI_GEREKIR":
      return "bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800";
    case "EKSIK_BILGI":
    case "EKSIK_SABIT":
    case "EKSIK_KOSUL":
    case "MUGLAKLIK_RISKI":
      return "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800";
    default:
      return "";
  }
}

function getLabelBadgeVariant(label: SoruIyilestirmeItem["label"]): "default" | "secondary" | "destructive" | "outline" {
  switch (label) {
    case "IYILESTIRME_GEREKMIYOR":
      return "secondary";
    case "OGRETMEN_KURULU_KARARI_GEREKIR":
      return "destructive";
    default:
      return "outline";
  }
}

export default function SoruIyilestirmeViewer({ result }: SoruIyilestirmeViewerProps) {
  const items = result.soruIyilestirmeItems;
  if (!items || items.length === 0) {
    return (
      <div className="border rounded-lg p-4">
        <h4 className="text-sm font-medium">Soru İyileştirme</h4>
        <p className="text-xs text-muted-foreground mt-2">Soru iyileştirme verisi bulunamadı.</p>
      </div>
    );
  }

  const noImprovementCount = items.filter((it) => it.label === "IYILESTIRME_GEREKMIYOR").length;
  const criticalCount = items.filter((it) => it.label === "OGRETMEN_KURULU_KARARI_GEREKIR").length;

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">
          Soru İyileştirme ({items.length} soru)
        </h4>
        <div className="flex gap-2">
          {noImprovementCount > 0 && (
            <Badge variant="secondary" className="text-xs">
              {noImprovementCount} uygun
            </Badge>
          )}
          {criticalCount > 0 && (
            <Badge variant="destructive" className="text-xs">
              {criticalCount} kurul kararı
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {items.map((item, i) => (
          <div
            key={i}
            className={`border rounded-md p-3 space-y-1 text-sm ${getLabelColor(item.label)}`}
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium">
                Soru {item.questionNo}
              </span>
              <Badge variant={getLabelBadgeVariant(item.label)} className="text-xs">
                {item.label}
              </Badge>
            </div>
            <p className="text-xs font-medium">{item.inspectionTitle}</p>
            <p className="text-xs">{item.currentStatus}</p>
            {item.label !== "IYILESTIRME_GEREKMIYOR" && (
              <p className="text-xs text-muted-foreground">
                Öneri: {item.minimalImprovement}
              </p>
            )}
            <p className="text-xs text-muted-foreground italic">
              {item.rationale}
            </p>
            <Badge variant="secondary" className="text-xs">
              Karar: {item.finalDecision}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
