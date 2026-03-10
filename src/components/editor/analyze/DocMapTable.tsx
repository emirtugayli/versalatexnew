"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editorStore";

export default function DocMapTable() {
  const { sessionId, docMap, setDocMapLocked, setFlowState, setError } =
    useEditorStore();
  const [confirming, setConfirming] = useState(false);

  const questionPages = docMap.filter((p) => p.pageType === "SORU");
  const totalQuestions = questionPages.reduce(
    (sum, p) => sum + (Array.isArray(p.questions) ? p.questions.length : 0),
    0
  );

  async function handleConfirm() {
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/confirm-map`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ docMap }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Harita onaylanamadı.");
        return;
      }
      setDocMapLocked(true);
      setFlowState("MAP_CONFIRMED");
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setConfirming(false);
    }
  }

  function handleRescan() {
    setFlowState("PDF_LOADED");
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">Doküman Haritası</h3>

      <div className="overflow-x-auto border border-gray-200 rounded-2xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="px-3 py-2.5 text-left font-medium text-gray-700">PDF#</th>
              <th className="px-3 py-2.5 text-left font-medium text-gray-700">Kitap#</th>
              <th className="px-3 py-2.5 text-left font-medium text-gray-700">Tür</th>
              <th className="px-3 py-2.5 text-left font-medium text-gray-700">Sorular</th>
              <th className="px-3 py-2.5 text-left font-medium text-gray-700">Önizleme</th>
            </tr>
          </thead>
          <tbody>
            {docMap.map((entry) => (
              <tr
                key={entry.pdfPage}
                className={cn(
                  "border-b",
                  entry.pageType !== "SORU" && "text-muted-foreground bg-muted/20"
                )}
              >
                <td className="px-3 py-2 font-mono">{entry.pdfPage}</td>
                <td className="px-3 py-2">{entry.bookPage}</td>
                <td className="px-3 py-2">
                  <Badge variant="outline" className="text-xs">
                    {entry.pageType}
                  </Badge>
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {Array.isArray(entry.questions) && entry.questions.length > 0
                    ? entry.questions.join(", ")
                    : "—"}
                </td>
                <td className="px-3 py-2 text-xs truncate max-w-[200px]">
                  {entry.firstQuestionPreview || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <Badge variant="secondary" className="font-medium">
          {questionPages.length} soru sayfası
        </Badge>
        <Badge variant="secondary" className="font-medium">
          {totalQuestions} toplam soru
        </Badge>
        <Badge variant="outline" className="font-medium">
          {docMap.length - questionPages.length} diğer sayfa
        </Badge>
      </div>

      <div className="flex gap-2">
        <Button onClick={handleConfirm} disabled={confirming} className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl">
          {confirming ? "Onaylanıyor..." : "Haritayı Onayla"}
        </Button>
        <Button variant="outline" onClick={handleRescan} disabled={confirming} className="rounded-xl">
          Yeniden Tara
        </Button>
      </div>
    </div>
  );
}
