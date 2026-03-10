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
import { Copy, Check, ChevronDown, FileDown } from "lucide-react";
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
  H_SORU_IYILESTIRME: "Soru İyileştirme",
  I_HITL: "HITL — Öğretmen Notu",
};

export default function DumpViewer({ dump }: DumpViewerProps) {
  const { sessionId, setFlowState, resetForNextPage, setError } =
    useEditorStore();
  const [copied, setCopied] = useState(false);
  const [nextLoading, setNextLoading] = useState(false);
  const [wordLoading, setWordLoading] = useState(false);

  async function handleCopyCSV() {
    await navigator.clipboard.writeText(dump.csv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadWord() {
    setWordLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/dump/word`
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Word raporu oluşturulamadı.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="(.+)"/);
      a.download = match?.[1] ?? "rapor.docx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Word indirme hatası.");
    } finally {
      setWordLoading(false);
    }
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
      <h3 className="text-sm font-semibold text-gray-900">Rapor Çıktısı (DUMP)</h3>

      {/* Header */}
      <div className="bg-gray-50 rounded-2xl p-4 text-xs space-y-1.5 font-mono border border-gray-200">
        <p className="text-gray-700"><span className="text-gray-500">Sayfa:</span> {dump.header.pageId}</p>
        <p className="text-gray-700"><span className="text-gray-500">Parmak İzi:</span> {dump.header.fingerprint}</p>
        <p className="text-gray-700"><span className="text-gray-500">MEB Yılı:</span> {dump.header.mebYear}</p>
        <p className="text-gray-700"><span className="text-gray-500">PDF Türü:</span> {dump.header.pdfType}</p>
        <p className="text-gray-700"><span className="text-gray-500">Zaman:</span> {dump.header.timestamp}</p>
        <p className="text-gray-700"><span className="text-gray-500">Sürüm:</span> {dump.header.version}</p>
      </div>

      {/* Kritik Bulgular */}
      {dump.criticalFindings.length > 0 && (
        <div className="border-2 border-gray-400 rounded-2xl p-5 bg-gray-50">
          <h4 className="text-sm font-semibold text-gray-900 mb-3">
            Kritik Bulgular ({dump.criticalFindings.length})
          </h4>
          <ul className="space-y-2">
            {dump.criticalFindings.map((cf) => (
              <li key={cf.id} className="text-xs bg-white rounded-lg p-2 border border-gray-200">
                <span className="font-mono font-medium text-gray-900">
                  [{cf.source}] {cf.id}:
                </span>{" "}
                <span className="text-gray-700">{cf.issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Bölümler */}
      <div className="space-y-2">
        {Object.entries(dump.sections).map(([key, section]) => (
          <Collapsible key={key}>
            <CollapsibleTrigger className="flex items-center justify-between w-full text-sm py-2.5 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
              <span className="font-medium text-gray-900">
                {SECTION_LABELS[key] ?? key}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">
                  {getSectionSummary(section)}
                </span>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-4 py-3 text-xs">
              {typeof section === "string" ? (
                <p className="text-gray-500">{section}</p>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="text-xs">Durum: {section.status}</Badge>
                    <Badge variant="outline" className="text-xs">
                      {section.summary.total} bulgu, {section.summary.critical} kritik
                    </Badge>
                  </div>
                  {section.findings.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {section.findings.slice(0, 5).map((f) => (
                        <li key={f.id} className="text-gray-700 bg-gray-50 rounded-lg p-2">
                          <span className="font-mono font-medium text-gray-900">{f.id}</span>:{" "}
                          {f.issue}
                        </li>
                      ))}
                      {section.findings.length > 5 && (
                        <li className="text-gray-500 text-center py-1">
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
      <div className="border border-gray-200 rounded-2xl p-5">
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Genel Değerlendirme</h4>
        <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
          {dump.overallAssessment}
        </p>
      </div>

      {/* CSV + Word */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="text-xs font-mono truncate max-w-[300px]">
          {dump.csv.slice(0, 60)}...
        </Badge>
        <Button variant="outline" size="sm" className="rounded-xl" onClick={handleCopyCSV}>
          {copied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span className="ml-1">{copied ? "Kopyalandı" : "CSV Kopyala"}</span>
        </Button>
        <Button variant="outline" size="sm" className="rounded-xl" onClick={handleDownloadWord} disabled={wordLoading}>
          <FileDown className="h-3.5 w-3.5" />
          <span className="ml-1">{wordLoading ? "Hazırlanıyor..." : "Word İndir"}</span>
        </Button>
      </div>

      {/* Mühür */}
      <p className="text-xs text-gray-400 font-mono">
        Mühür: {dump.seal}
      </p>

      {/* Aksiyonlar */}
      <div className="flex gap-2 pt-2">
        <Button onClick={handleNextPage} disabled={nextLoading} className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl">
          {nextLoading ? "Geçiliyor..." : "Sonraki Sayfa"}
        </Button>
      </div>
    </div>
  );
}
