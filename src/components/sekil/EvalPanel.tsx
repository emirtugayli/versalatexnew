"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const SCORE_STYLES: Record<string, string> = {
  EXCELLENT:
    "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400",
  GOOD: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400",
  KOŞULLU:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-400",
  RISKY:
    "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-400",
  UNSUITABLE: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400",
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
        <h3 className="text-sm font-semibold">Pedagojik Değerlendirme</h3>
        <Badge className={cn("text-sm px-3 py-1", scoreStyle)}>
          {scoreLabel}
        </Badge>
      </div>

      <div className="space-y-2">
        {dimensions.map(({ key, data: dim }) => (
          <Card key={key} className="py-2 gap-1">
            <CardHeader className="px-4 py-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs">
                  {DIMENSION_LABELS[key]}
                </CardTitle>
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
            </CardHeader>
            <CardContent className="px-4">
              <p className="text-xs text-muted-foreground">{dim.note}</p>
            </CardContent>
          </Card>
        ))}

        {/* Answer Leak */}
        <Card
          className={cn(
            "py-2 gap-1",
            d.answerLeak.detected && "border-destructive"
          )}
        >
          <CardHeader className="px-4 py-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs">Cevap Sızıntısı</CardTitle>
              <Badge
                className={cn(
                  "text-xs px-1.5 py-0",
                  d.answerLeak.detected
                    ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400"
                    : "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400"
                )}
              >
                {d.answerLeak.detected ? "Tespit Edildi" : "Temiz"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">
              {d.answerLeak.note}
            </p>
          </CardContent>
        </Card>
      </div>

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
