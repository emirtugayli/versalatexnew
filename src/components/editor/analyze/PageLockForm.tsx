"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
      <h3 className="text-sm font-medium">Sayfa Kilitleme</h3>

      {/* Sayfa Seçimi */}
      <div className="space-y-2">
        <Label className="text-sm">Analiz Edilecek Sayfa</Label>
        <Select value={selectedPage} onValueChange={setSelectedPage}>
          <SelectTrigger>
            <SelectValue placeholder="Sayfa seçin" />
          </SelectTrigger>
          <SelectContent>
            {questionPages.map((entry) => (
              <SelectItem
                key={entry.pdfPage}
                value={String(entry.pdfPage - 1)}
              >
                PDF Sayfa {entry.pdfPage} (Kitap: {entry.bookPage}) —{" "}
                {entry.questions.length > 0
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
          className="font-mono"
        />
        <p className="text-xs text-muted-foreground">Format: YYYY-YYYY</p>
      </div>

      {/* Cevap Türü */}
      <div className="space-y-2">
        <Label className="text-sm">Cevap Türü</Label>
        <RadioGroup
          value={answerType}
          onValueChange={setAnswerType}
          className="space-y-2"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="KAPALI" id="ans-kapali" />
            <Label htmlFor="ans-kapali" className="cursor-pointer text-sm">
              Kapalı Uçlu (Çoktan Seçmeli)
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="ACIK" id="ans-acik" />
            <Label htmlFor="ans-acik" className="cursor-pointer text-sm">
              Açık Uçlu
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="MEVCUT" id="ans-mevcut" />
            <Label htmlFor="ans-mevcut" className="cursor-pointer text-sm">
              Mevcut Cevap Anahtarı
            </Label>
          </div>
        </RadioGroup>
      </div>

      <Button
        onClick={handleLock}
        disabled={locking || !selectedPage}
        className="w-full"
      >
        {locking ? "Kilitleniyor..." : "Sayfayı Kilitle"}
      </Button>
    </div>
  );
}
