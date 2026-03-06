"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useEditorStore } from "@/store/editorStore";
import { Copy, Check, ChevronDown } from "lucide-react";
import type { DumpResult, LayerResult } from "@/lib/editor/types";

interface DumpViewerProps {
  dump: DumpResult;
}

const SECTION_LABELS: Record<string, string> = {
  A_K1: "K1 — TDK / İmla",
  B_K2: "K2 — Pedagoji",
  C_K3: "K3 — Sayfa Düzeni",
  D_K4: "K4 — Cevap Anahtarı",
  E_K5: "K5 — Kazanım",
  F_GROA: "GROA — Genel Rapor Özeti",
  G_ANK: "ANK — Anakronizm",
  H_HITL: "HITL — Öğretmen Notu",
};

export default function DumpViewer({ dump }: DumpViewerProps) {
  const { sessionId, setFlowState, resetForNextPage, setError } =
    useEditorStore();
  const [copied, setCopied] = useState(false);
  const [nextLoading, setNextLoading] = useState(false);

  async function handleCopyCSV() {
    await navigator.clipboard.writeText(dump.csv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleNextPage() {
    setNextLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/next-page`,
        { method: "POST" }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Sonraki sayfaya geçilemedi.");
        return;
      }
      resetForNextPage();
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setNextLoading(false);
    }
  }

  function getSectionSummary(
    section: LayerResult | string
  ): string {
    if (typeof section === "string") return section;
    return `${section.summary.total} bulgu, ${section.summary.critical} kritik`;
  }

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-medium">Rapor Çıktısı (DUMP)</h3>

      {/* Header */}
      <div className="bg-muted rounded-lg p-4 text-xs space-y-1 font-mono">
        <p>Sayfa: {dump.header.pageId}</p>
        <p>Parmak İzi: {dump.header.fingerprint}</p>
        <p>MEB Yılı: {dump.header.mebYear}</p>
        <p>PDF Türü: {dump.header.pdfType}</p>
        <p>Zaman: {dump.header.timestamp}</p>
        <p>Sürüm: {dump.header.version}</p>
      </div>

      {/* Kritik Bulgular */}
      {dump.criticalFindings.length > 0 && (
        <div className="border border-red-200 dark:border-red-800 rounded-lg p-4 bg-red-50 dark:bg-red-950/30">
          <h4 className="text-sm font-medium text-red-700 dark:text-red-400 mb-2">
            Kritik Bulgular ({dump.criticalFindings.length})
          </h4>
          <ul className="space-y-1">
            {dump.criticalFindings.map((cf) => (
              <li key={cf.id} className="text-xs">
                <span className="font-mono text-red-600 dark:text-red-400">
                  [{cf.source}] {cf.id}:
                </span>{" "}
                {cf.issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Bölümler */}
      <div className="space-y-2">
        {Object.entries(dump.sections).map(([key, section]) => (
          <Collapsible key={key}>
            <CollapsibleTrigger className="flex items-center justify-between w-full text-sm py-2 px-3 border rounded-md hover:bg-muted/50 transition-colors">
              <span className="font-medium">
                {SECTION_LABELS[key] ?? key}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {getSectionSummary(section)}
                </span>
                <ChevronDown className="h-4 w-4" />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 py-2 text-xs">
              {typeof section === "string" ? (
                <p className="text-muted-foreground">{section}</p>
              ) : (
                <div className="space-y-1">
                  <p>Durum: {section.status}</p>
                  <p>
                    Toplam: {section.summary.total} bulgu,{" "}
                    {section.summary.critical} kritik
                  </p>
                  {section.findings.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {section.findings.slice(0, 5).map((f) => (
                        <li key={f.id} className="text-muted-foreground">
                          <span className="font-mono">{f.id}</span>:{" "}
                          {f.issue}
                        </li>
                      ))}
                      {section.findings.length > 5 && (
                        <li className="text-muted-foreground">
                          ...ve {section.findings.length - 5} bulgu daha
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>

      {/* Genel Değerlendirme */}
      <div className="border rounded-lg p-4">
        <h4 className="text-sm font-medium mb-2">Genel Değerlendirme</h4>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
          {dump.overallAssessment}
        </p>
      </div>

      {/* CSV */}
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="text-xs font-mono truncate max-w-[300px]">
          {dump.csv.slice(0, 60)}...
        </Badge>
        <Button variant="outline" size="sm" onClick={handleCopyCSV}>
          {copied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span className="ml-1">{copied ? "Kopyalandı" : "CSV Kopyala"}</span>
        </Button>
      </div>

      {/* Mühür */}
      <p className="text-xs text-muted-foreground font-mono">
        Mühür: {dump.seal}
      </p>

      {/* Aksiyonlar */}
      <div className="flex gap-2 pt-2">
        <Button onClick={handleNextPage} disabled={nextLoading}>
          {nextLoading ? "Geçiliyor..." : "Sonraki Sayfa"}
        </Button>
      </div>
    </div>
  );
}
