"use client";

import { Badge } from "@/components/ui/badge";
import type { LayerResult } from "@/lib/editor/types";

interface SolveViewerProps {
  result: LayerResult;
}

export default function SolveViewer({ result }: SolveViewerProps) {
  const solutions = result.solutions;
  if (!solutions || solutions.length === 0) {
    return (
      <div className="border rounded-lg p-4">
        <h4 className="text-sm font-medium">Çözümler</h4>
        <p className="text-xs text-muted-foreground mt-2">Çözüm bulunamadı.</p>
      </div>
    );
  }

  const criticalCount = solutions.filter((s) => s.hasK4Critical).length;

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">
          Çözümler ({solutions.length} soru)
        </h4>
        {criticalCount > 0 && (
          <Badge variant="destructive" className="text-xs">
            {criticalCount} kritik
          </Badge>
        )}
      </div>

      <div className="space-y-2">
        {solutions.map((sol, i) => (
          <div
            key={i}
            className={`border rounded-md p-3 space-y-1 text-sm ${
              sol.hasK4Critical
                ? "bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800"
                : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium">
                Soru {sol.questionNo}
              </span>
              <Badge variant="outline" className="text-xs">
                Cevap: {sol.answer}
              </Badge>
              {sol.hasK4Critical && (
                <Badge variant="destructive" className="text-xs">
                  KRİTİK
                </Badge>
              )}
            </div>
            <p className="text-xs font-mono bg-muted rounded px-2 py-1">
              {sol.solution}
            </p>
            {sol.note && (
              <p className="text-xs text-muted-foreground">{sol.note}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
