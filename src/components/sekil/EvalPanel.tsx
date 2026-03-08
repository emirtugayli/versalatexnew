"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const SCORE_STYLES: Record<string, string> = {
  EXCELLENT: "bg-gray-100 text-gray-800 border-gray-300",
  GOOD: "bg-gray-50 text-gray-700 border-gray-200",
  KOŞULLU: "bg-gray-100 text-gray-600 border-gray-200",
  RISKY: "bg-gray-200 text-gray-800 border-gray-400",
  UNSUITABLE: "bg-gray-300 text-gray-900 border-gray-500 font-semibold",
};

const SCORE_LABELS: Record<string, string> = {
  EXCELLENT: "Mükemmel",
  GOOD: "İyi",
  KOŞULLU: "Koşullu",
  RISKY: "Riskli",
  UNSUITABLE: "Uygunsuz",
};

const DIMENSION_LABELS: Record<string, string> = {
  perceptionClarity: "Algı Netliği",
  ageAppropriateness: "Yaş Uygunluğu",
  misconceptionRisk: "Kavram Yanılgısı Riski",
  technicalAccuracy: "Teknik Doğruluk",
};

export default function EvalPanel() {
  const evalResult = useSekilStore((s) => s.evalResult);

  if (!evalResult || evalResult.status !== "OK") return null;

  const d = evalResult.data;
  const scoreStyle = SCORE_STYLES[d.overallScore] ?? SCORE_STYLES.KOŞULLU;
  const scoreLabel = SCORE_LABELS[d.overallScore] ?? d.overallScore;

  const dimensions = [
    { key: "perceptionClarity", data: d.perceptionClarity },
    { key: "ageAppropriateness", data: d.ageAppropriateness },
    { key: "misconceptionRisk", data: d.misconceptionRisk },
    { key: "technicalAccuracy", data: d.technicalAccuracy },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-900">Pedagojik Değerlendirme</h3>
        <Badge variant="outline" className={cn("text-sm px-3 py-1", scoreStyle)}>
          {scoreLabel}
        </Badge>
      </div>

      <div className="space-y-2">
        {dimensions.map(({ key, data: dim }) => (
          <div key={key} className="border border-gray-200 rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-900">
                {DIMENSION_LABELS[key]}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs px-1.5 py-0",
                  SCORE_STYLES[dim.score]
                )}
              >
                {SCORE_LABELS[dim.score] ?? dim.score}
              </Badge>
            </div>
            <p className="text-xs text-gray-500">{dim.note}</p>
          </div>
        ))}

        {/* Answer Leak */}
        <div
          className={cn(
            "border rounded-xl p-3 space-y-1",
            d.answerLeak.detected
              ? "border-gray-500"
              : "border-gray-200"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-900">Cevap Sızıntısı</span>
            <Badge
              variant="outline"
              className={cn(
                "text-xs px-1.5 py-0",
                d.answerLeak.detected
                  ? "border-gray-500 text-gray-900 font-semibold"
                  : "border-gray-200 text-gray-600"
              )}
            >
              {d.answerLeak.detected ? "Tespit Edildi" : "Temiz"}
            </Badge>
          </div>
          <p className="text-xs text-gray-500">
            {d.answerLeak.note}
          </p>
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
