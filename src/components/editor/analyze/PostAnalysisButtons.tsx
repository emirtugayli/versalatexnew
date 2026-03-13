"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useEditorStore } from "@/store/editorStore";
import FindingCard from "./FindingCard";
import SeverityBadge from "./SeverityBadge";
import SolveViewer from "./SolveViewer";
import ComparisonViewer from "./ComparisonViewer";
import SoruIyilestirmeViewer from "./SoruIyilestirmeViewer";
import type { LayerResult } from "@/lib/editor/types";

export default function PostAnalysisButtons() {
  const {
    sessionId,
    session,
    analysisResults,
    groaResult,
    ankResult,
    soruIyilestirmeResult,
    hitlResult,
    solveResult,
    comparisonResult,
    setGroaResult,
    setAnkResult,
    setSoruIyilestirmeResult,
    setHitlResult,
    setSolveResult,
    setComparisonResult,
    setDumpResult,
    setFlowState,
    addTokens,
    setError,
  } = useEditorStore();

  const [groaLoading, setGroaLoading] = useState(false);
  const [ankLoading, setAnkLoading] = useState(false);
  const [soruIyilestirmeLoading, setSoruIyilestirmeLoading] = useState(false);
  const [hitlLoading, setHitlLoading] = useState(false);
  const [solveLoading, setSolveLoading] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [dumpLoading, setDumpLoading] = useState(false);

  const hasAnyResult = Object.keys(analysisResults).length > 0;

  async function callPostLayer(
    endpoint: string,
    setLoading: (v: boolean) => void,
    setResult: (r: LayerResult) => void
  ) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/${endpoint}`,
        { method: "POST" }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? `${endpoint.toUpperCase()} başarısız.`);
        return;
      }
      const data = await res.json();
      if (data.tokenUsage) {
        addTokens(data.tokenUsage.inputTokens, data.tokenUsage.outputTokens);
      }
      if (data.result?.status === 'ERROR') {
        setError(data.result.error ?? `${endpoint.toUpperCase()} analiz hatası.`);
      }
      setResult(data.result);
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDump() {
    setDumpLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/dump`
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Rapor oluşturulamadı.");
        return;
      }
      const data = await res.json();
      setDumpResult(data);
      setFlowState("DUMPED");
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setDumpLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Separator />
      <h3 className="text-sm font-semibold text-gray-900">Post-Analiz İşlemleri</h3>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() =>
            callPostLayer("groa", setGroaLoading, setGroaResult)
          }
          disabled={groaLoading || !hasAnyResult}
        >
          {groaLoading ? "Çalışıyor..." : "GROA"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() =>
            callPostLayer("ank", setAnkLoading, setAnkResult)
          }
          disabled={ankLoading || !hasAnyResult}
        >
          {ankLoading ? "Çalışıyor..." : "ANK"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() =>
            callPostLayer("soru-iyilestirme", setSoruIyilestirmeLoading, setSoruIyilestirmeResult)
          }
          disabled={soruIyilestirmeLoading || !analysisResults['K4'] || !analysisResults['K5']}
        >
          {soruIyilestirmeLoading ? "İyileştiriliyor..." : "Soru İyileştirme"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() =>
            callPostLayer("hitl", setHitlLoading, setHitlResult)
          }
          disabled={hitlLoading || !hasAnyResult}
        >
          {hitlLoading ? "Çalışıyor..." : "HITL"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() =>
            callPostLayer("solve", setSolveLoading, setSolveResult)
          }
          disabled={solveLoading || !analysisResults['K4']}
        >
          {solveLoading ? "Çözülüyor..." : "Çözümleri Göster"}
        </Button>
        {session?.pdfType === 'C' && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() =>
              callPostLayer("comparison", setComparisonLoading, setComparisonResult)
            }
            disabled={comparisonLoading || !analysisResults['K4'] || !analysisResults['K5']}
          >
            {comparisonLoading ? "Kıyaslanıyor..." : "Sınav Standardı Kıyası"}
          </Button>
        )}
        <Button
          size="sm"
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
          onClick={handleDump}
          disabled={dumpLoading || !hasAnyResult}
        >
          {dumpLoading ? "Oluşturuluyor..." : "Rapor İndir"}
        </Button>
      </div>

      {/* GROA Sonucu — özel layout (pageMatch + analysisSummary) */}
      {groaResult && (
        <div className="border border-gray-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">GROA Sonucu</h4>
          {groaResult.pageMatch && (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  Sayfa Eşleşmesi:
                </span>
                <Badge
                  variant="outline"
                  className={
                    groaResult.pageMatch.status === "UYUMLU"
                      ? "text-green-700 border-green-200 dark:text-green-400"
                      : groaResult.pageMatch.status === "UYUMSUZ"
                        ? "text-red-700 border-red-200 dark:text-red-400"
                        : "text-yellow-700 border-yellow-200 dark:text-yellow-400"
                  }
                >
                  {groaResult.pageMatch.status}
                </Badge>
              </div>
              {groaResult.pageMatch.mismatchFields &&
                groaResult.pageMatch.mismatchFields.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Uyumsuz alanlar:{" "}
                    {groaResult.pageMatch.mismatchFields.join(", ")}
                  </p>
                )}
            </div>
          )}
          {groaResult.analysisSummary && (
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">
                Katman Özeti:
              </span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(groaResult.analysisSummary).map(
                  ([key, val]) => (
                    <Badge key={key} variant="outline" className="text-xs">
                      {key}: {val.total} bulgu
                      {val.critical > 0 && ` (${val.critical} kritik)`}
                    </Badge>
                  )
                )}
              </div>
            </div>
          )}
          {groaResult.overallStatus && (
            <p className="text-sm">{groaResult.overallStatus}</p>
          )}
        </div>
      )}

      {/* ANK Sonucu */}
      {ankResult && ankResult.ankItems && ankResult.ankItems.length > 0 && (
        <div className="border border-gray-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">
            ANK Sonucu ({ankResult.ankItems.length} bulgu)
          </h4>
          <div className="space-y-2">
            {ankResult.ankItems.map((item, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-3 space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={item.severity} />
                  <span className="font-mono text-xs">
                    Soru {item.questionNo}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.location}
                  </span>
                </div>
                <div className="bg-muted rounded px-2 py-1 text-xs font-mono">
                  &ldquo;{item.quote}&rdquo;
                </div>
                <p className="text-xs">{item.risk}</p>
                {item.alternative && (
                  <p className="text-xs text-muted-foreground">
                    Alternatif: {item.alternative}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {ankResult && !ankResult.ankItems && ankResult.status !== 'ERROR' && (
        <div className="border border-gray-200 rounded-2xl p-5">
          <h4 className="text-sm font-semibold text-gray-900">ANK Sonucu</h4>
          <p className="text-xs text-gray-500 mt-1">
            Anlam kayması bulgusu tespit edilmedi.
          </p>
        </div>
      )}

      {/* Soru İyileştirme Sonucu */}
      {soruIyilestirmeResult && <SoruIyilestirmeViewer result={soruIyilestirmeResult} />}

      {/* HITL Sonucu */}
      {hitlResult && hitlResult.items && (
        <div className="border border-gray-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-semibold text-gray-900">
            HITL Sonucu ({hitlResult.items.length} madde)
          </h4>
          <div className="space-y-2">
            {hitlResult.items.map((item, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-3 space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {item.classification}
                  </Badge>
                  <span className="font-mono text-xs">
                    Soru {item.questionNo}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Kaynak: {item.sourceLayer}
                  </span>
                </div>
                <p className="text-xs">{item.finding}</p>
                <p className="text-xs text-muted-foreground">
                  Öneri: {item.minimalSuggestion}
                </p>
                <Badge variant="secondary" className="text-xs">
                  Karar: {item.finalDecision}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SOLVE Sonucu */}
      {solveResult && <SolveViewer result={solveResult} />}

      {/* COMPARISON Sonucu */}
      {comparisonResult && <ComparisonViewer result={comparisonResult} />}
    </div>
  );
}
