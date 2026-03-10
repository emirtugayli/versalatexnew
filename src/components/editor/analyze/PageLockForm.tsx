"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEditorStore } from "@/store/editorStore";

export default function PageLockForm() {
  const {
    sessionId,
    docMap,
    setFlowState,
    setActivePageIndex,
    setSession,
    setError,
  } = useEditorStore();

  const questionPages = docMap.filter((p) => p.pageType === "SORU");

  const [selectedPage, setSelectedPage] = useState(
    questionPages.length > 0 ? String(questionPages[0].pdfPage - 1) : ""
  );
  const [mebYear, setMebYear] = useState("2025-2026");
  const [answerType, setAnswerType] = useState("KAPALI");
  const [locking, setLocking] = useState(false);

  async function handleLock() {
    setLocking(true);
    setError(null);
    try {
      const pageIndex = Number(selectedPage);
      const res = await fetch(
        `/api/editor/sessions/${sessionId}/set-page`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pageIndex, mebYear, answerType }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Sayfa kilitlenemedi.");
        return;
      }
      const updated = await res.json();
      setSession(updated);
      setActivePageIndex(pageIndex);
      setFlowState("PAGE_LOCKED");
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setLocking(false);
    }
  }

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-gray-900">Sayfa Kilitleme</h3>

      {/* Sayfa Seçimi */}
      <div className="space-y-2">
        <Label className="text-sm">Analiz Edilecek Sayfa</Label>
        <Select value={selectedPage} onValueChange={setSelectedPage}>
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder="Sayfa seçin" />
          </SelectTrigger>
          <SelectContent>
            {questionPages.map((entry) => (
              <SelectItem
                key={entry.pdfPage}
                value={String(entry.pdfPage - 1)}
              >
                PDF Sayfa {entry.pdfPage} (Kitap: {entry.bookPage}) —{" "}
                {Array.isArray(entry.questions) && entry.questions.length > 0
                  ? `Soru ${entry.questions.join(", ")}`
                  : "Soru yok"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* MEB Yılı */}
      <div className="space-y-2">
        <Label className="text-sm">MEB Kazanım Yılı</Label>
        <Input
          value={mebYear}
          onChange={(e) => setMebYear(e.target.value)}
          placeholder="2025-2026"
          className="font-mono rounded-xl"
        />
        <p className="text-xs text-gray-500">Format: YYYY-YYYY</p>
      </div>

      {/* Cevap Türü — Card-style buttons */}
      <div className="space-y-2">
        <Label className="text-sm">Cevap Türü</Label>
        <div className="space-y-2">
          {[
            { value: "KAPALI", label: "Kapalı Uçlu", desc: "Çoktan Seçmeli" },
            { value: "ACIK", label: "Açık Uçlu", desc: "Yazılı cevap" },
            { value: "MEVCUT", label: "Mevcut Cevap Anahtarı", desc: "Var olan anahtar" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setAnswerType(opt.value)}
              className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-200 cursor-pointer ${
                answerType === opt.value
                  ? "border-gray-900 bg-gray-50 shadow-sm"
                  : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              <span className={`font-medium ${answerType === opt.value ? "text-gray-900" : "text-gray-600"}`}>
                {opt.label}
              </span>
              <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <Button
        onClick={handleLock}
        disabled={locking || !selectedPage}
        className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
      >
        {locking ? "Kilitleniyor..." : "Sayfayı Kilitle"}
      </Button>
    </div>
  );
}
