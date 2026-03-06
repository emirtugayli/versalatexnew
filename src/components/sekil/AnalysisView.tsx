"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { FazReadData, FazHWData } from "@/lib/sekil/types";

function isFazHW(
  data: FazReadData | FazHWData
): data is FazHWData {
  return "readingConfidence" in data;
}

const SCENE_TYPE_LABELS: Record<string, string> = {
  EXPERIMENT: "Deney",
  GEOMETRIC: "Geometrik",
  EVENT: "Olay",
  PROCESS: "Süreç",
  DIAGRAM: "Diyagram",
  OTHER: "Diğer",
};

const COMPOSITION_TYPE_LABELS: Record<string, string> = {
  TYPE_SCHEMA: "Şema",
  TYPE_SINGLE_OBJECT: "Tekil Nesne",
  TYPE_SCENE: "Sahne",
};

const SYSTEM_TYPE_LABELS: Record<string, string> = {
  OPEN: "Açık Sistem",
  CLOSED: "Kapalı Sistem",
  SEMI_OPEN: "Yarı Açık",
  "N/A": "Uygulanamaz",
};

const DIRECTION_LABELS: Record<string, string> = {
  LEFT_TO_RIGHT: "Sol → Sağ",
  RIGHT_TO_LEFT: "Sağ → Sol",
  BIDIRECTIONAL: "Çift Yönlü",
  NONE: "Yönsüz",
};

export default function AnalysisView() {
  const analysis = useSekilStore((s) => s.analysis);
  const experimentCheckPassed = useSekilStore((s) => s.experimentCheckPassed);

  if (!analysis || analysis.status !== "OK") return null;

  const data = analysis.data;
  const isHW = isFazHW(data);

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Analiz Sonucu</h3>

      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        {"sceneType" in data && (
          <Badge variant="secondary">
            {SCENE_TYPE_LABELS[data.sceneType] ?? data.sceneType}
          </Badge>
        )}
        {"systemType" in data && data.systemType !== "N/A" && (
          <Badge variant="outline">
            {SYSTEM_TYPE_LABELS[data.systemType] ?? data.systemType}
          </Badge>
        )}
        {"compositionType" in data && (
          <Badge>
            {COMPOSITION_TYPE_LABELS[data.compositionType] ??
              data.compositionType}
          </Badge>
        )}
        {isHW && (
          <Badge
            className={
              data.readingConfidence === "HIGH"
                ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400"
                : data.readingConfidence === "MEDIUM"
                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-400"
                  : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400"
            }
          >
            Okuma: {data.readingConfidence}
          </Badge>
        )}
        {experimentCheckPassed !== null && (
          <Badge
            className={
              experimentCheckPassed
                ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-400"
                : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400"
            }
          >
            Deney Kontrolü:{" "}
            {experimentCheckPassed ? "Başarılı" : "Başarısız"}
          </Badge>
        )}
      </div>

      {/* Objects */}
      {data.objects.length > 0 && (
        <Card className="py-3 gap-2">
          <CardHeader className="px-4 py-0">
            <CardTitle className="text-sm">Nesneler</CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="space-y-1.5">
              {data.objects.map((obj) => (
                <div
                  key={obj.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <span className="font-medium">{obj.name}</span>
                  <Badge variant="outline" className="text-xs px-1.5 py-0">
                    x{obj.count}
                  </Badge>
                  {obj.size && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0">
                      {obj.size}
                    </Badge>
                  )}
                  {obj.critical && (
                    <Badge className="text-xs px-1.5 py-0 bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-400">
                      Kritik
                    </Badge>
                  )}
                  {obj.variant && (
                    <span className="text-xs text-muted-foreground">
                      ({obj.variant})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Relations */}
      {data.relations.length > 0 && (
        <Card className="py-3 gap-2">
          <CardHeader className="px-4 py-0">
            <CardTitle className="text-sm">İlişkiler</CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="space-y-1.5">
              {data.relations.map((rel) => (
                <div
                  key={rel.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <span>{rel.description}</span>
                  {rel.direction && rel.direction !== "NONE" && (
                    <Badge
                      variant="outline"
                      className="text-xs px-1.5 py-0"
                    >
                      {DIRECTION_LABELS[rel.direction]}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Orientation */}
      {data.orientation &&
        (data.orientation.viewerLeft || data.orientation.viewerRight) && (
          <Card className="py-3 gap-2">
            <CardHeader className="px-4 py-0">
              <CardTitle className="text-sm">Yönelim</CardTitle>
            </CardHeader>
            <CardContent className="px-4">
              <div className="flex gap-4 text-sm">
                {data.orientation.viewerLeft && (
                  <span>Sol: {data.orientation.viewerLeft}</span>
                )}
                {data.orientation.viewerRight && (
                  <span>Sağ: {data.orientation.viewerRight}</span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

      {/* HW-specific: unreadable elements */}
      {isHW && data.unreadableElements && data.unreadableElements.length > 0 && (
        <Card className="py-3 gap-2">
          <CardHeader className="px-4 py-0">
            <CardTitle className="text-sm text-destructive">
              Okunamayan Elemanlar
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <ul className="list-disc list-inside text-sm space-y-1">
              {data.unreadableElements.map((el, i) => (
                <li key={i}>{el}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Notes / answerLeakCheck */}
      {"answerLeakCheck" in data && data.answerLeakCheck === "RISK_DETECTED" && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Cevap sızıntısı riski tespit edildi.
        </div>
      )}

      {"notes" in data && data.notes && (
        <p className="text-xs text-muted-foreground">{data.notes}</p>
      )}
    </div>
  );
}
