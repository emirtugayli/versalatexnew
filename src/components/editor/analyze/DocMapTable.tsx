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
    (sum, p) => sum + p.questions.length,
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
      <h3 className="text-sm font-medium">Doküman Haritası</h3>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-3 py-2 text-left font-medium">PDF#</th>
              <th className="px-3 py-2 text-left font-medium">Kitap#</th>
              <th className="px-3 py-2 text-left font-medium">Tür</th>
              <th className="px-3 py-2 text-left font-medium">Sorular</th>
              <th className="px-3 py-2 text-left font-medium">Önizleme</th>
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
                  {entry.questions.length > 0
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

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {questionPages.length} soru sayfası, {totalQuestions} toplam soru,{" "}
          {docMap.length - questionPages.length} diğer sayfa
        </span>
      </div>

      <div className="flex gap-2">
        <Button onClick={handleConfirm} disabled={confirming}>
          {confirming ? "Onaylanıyor..." : "Haritayı Onayla"}
        </Button>
        <Button variant="outline" onClick={handleRescan} disabled={confirming}>
          Yeniden Tara
        </Button>
      </div>
    </div>
  );
}
