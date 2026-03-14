"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Badge } from "@/components/ui/badge";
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
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-900">Analiz Sonucu</h3>

      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        {"sceneType" in data && (
          <Badge variant="secondary" className="text-xs">
            {SCENE_TYPE_LABELS[data.sceneType] ?? data.sceneType}
          </Badge>
        )}
        {"systemType" in data && data.systemType !== "N/A" && (
          <Badge variant="outline" className="text-xs">
            {SYSTEM_TYPE_LABELS[data.systemType] ?? data.systemType}
          </Badge>
        )}
        {"compositionType" in data && (
          <Badge className="text-xs bg-gray-900 text-white">
            {COMPOSITION_TYPE_LABELS[data.compositionType] ??
              data.compositionType}
          </Badge>
        )}
        {isHW && (
          <Badge
            variant="outline"
            className={
              data.readingConfidence === "HIGH"
                ? "text-gray-900 border-gray-400 font-medium text-xs"
                : data.readingConfidence === "MEDIUM"
                  ? "text-gray-600 border-gray-300 text-xs"
                  : "text-gray-900 border-gray-500 font-semibold text-xs"
            }
          >
            Okuma: {data.readingConfidence}
          </Badge>
        )}
        {experimentCheckPassed !== null && (
          <Badge
            variant="outline"
            className={
              experimentCheckPassed
                ? "text-gray-700 border-gray-300 text-xs"
                : "text-gray-900 border-gray-500 font-semibold text-xs"
            }
          >
            Deney Kontrolü:{" "}
            {experimentCheckPassed ? "Başarılı" : "Başarısız"}
          </Badge>
        )}
      </div>

      {/* Objects */}
      {data.objects.length > 0 && (
        <div className="border border-gray-200 rounded-xl p-3 space-y-1.5">
          <h4 className="text-sm font-semibold text-gray-900">Nesneler</h4>
          <div className="space-y-1.5">
            {data.objects.map((obj) => (
              <div
                key={obj.id}
                className="flex items-center gap-2 text-sm"
              >
                <span className="font-medium text-gray-900">{obj.name}</span>
                <Badge variant="outline" className="text-xs px-1.5 py-0">
                  x{obj.count}
                </Badge>
                {obj.size && (
                  <Badge variant="secondary" className="text-xs px-1.5 py-0">
                    {obj.size}
                  </Badge>
                )}
                {obj.critical && (
                  <Badge variant="outline" className="text-xs px-1.5 py-0 border-gray-500 font-semibold text-gray-900">
                    Kritik
                  </Badge>
                )}
                {obj.variant && (
                  <span className="text-xs text-gray-500">
                    ({obj.variant})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Relations */}
      {data.relations.length > 0 && (
        <div className="border border-gray-200 rounded-xl p-3 space-y-1.5">
          <h4 className="text-sm font-semibold text-gray-900">İlişkiler</h4>
          <div className="space-y-1.5">
            {data.relations.map((rel) => (
              <div
                key={rel.id}
                className="flex items-center gap-2 text-sm"
              >
                <span className="text-gray-700">{rel.description}</span>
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
        </div>
      )}

      {/* Orientation */}
      {data.orientation &&
        (data.orientation.viewerLeft || data.orientation.viewerRight) && (
          <div className="border border-gray-200 rounded-xl p-3 space-y-1.5">
            <h4 className="text-sm font-semibold text-gray-900">Yönelim</h4>
            <div className="flex gap-4 text-sm text-gray-700">
              {data.orientation.viewerLeft && (
                <span>Sol: {data.orientation.viewerLeft}</span>
              )}
              {data.orientation.viewerRight && (
                <span>Sağ: {data.orientation.viewerRight}</span>
              )}
            </div>
          </div>
        )}

      {/* HW-specific: unreadable elements */}
      {isHW && data.unreadableElements && data.unreadableElements.length > 0 && (
        <div className="border border-gray-200 rounded-xl p-4 space-y-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Okunamayan Elemanlar
          </h4>
          <ul className="list-disc list-inside text-sm space-y-1 text-gray-700">
            {data.unreadableElements.map((el, i) => (
              <li key={i}>{el}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Notes / answerLeakCheck */}
      {"answerLeakCheck" in data && data.answerLeakCheck === "RISK_DETECTED" && (
        <div className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700 font-medium">
          Cevap sızıntısı riski tespit edildi.
        </div>
      )}

      {"notes" in data && data.notes && (
        <p className="text-xs text-gray-500">{data.notes}</p>
      )}
    </div>
  );
}
