"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LEVELS,
  getGradesForLevel,
  getSubjectsForGrade,
  shouldAutoActivateTestMode,
  PDF_TYPES,
  REPORT_MODES,
  DIMENSIONS,
} from "@/lib/editor/config/curriculum";
import type { PdfType } from "@/lib/editor/types";

export default function G0SetupForm() {
  const router = useRouter();

  // --- State ---
  const [level, setLevel] = useState("LISE");
  const defaultGrades = getGradesForLevel("LISE");
  const [grade, setGrade] = useState(defaultGrades[0]?.id ?? "9");
  const defaultSubjects = getSubjectsForGrade(defaultGrades[0]?.id ?? "9");
  const [subject, setSubject] = useState(defaultSubjects[0]?.id ?? "1");
  const [subjectLabel, setSubjectLabel] = useState(
    defaultSubjects[0]?.label ?? ""
  );

  const [pdfType, setPdfType] = useState<PdfType>("A");
  const [pdfTypeLabel, setPdfTypeLabel] = useState(PDF_TYPES[0].label);
  const [testModeActive, setTestModeActive] = useState(false);
  const [reportMode, setReportMode] = useState(1);
  const [dimension, setDimension] = useState("A4");
  const [aiModel, setAiModel] = useState<'gemini' | 'gpt' | 'hybrid'>('gemini');
  const [aiConfig, setAiConfig] = useState<{ geminiAvailable: boolean; gptAvailable: boolean } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch('/api/editor/ai-config')
      .then(res => res.json())
      .then(data => setAiConfig(data))
      .catch(() => setAiConfig({ geminiAvailable: true, gptAvailable: false }));
  }, []);

  // --- Derived ---
  const grades = getGradesForLevel(level);
  const subjects = getSubjectsForGrade(grade);
  const autoTestMode = shouldAutoActivateTestMode(pdfType, subject);

  // --- Cascade Handlers ---
  function handleLevelChange(newLevel: string) {
    setLevel(newLevel);
    const newGrades = getGradesForLevel(newLevel);
    const firstGrade = newGrades[0]?.id ?? "";
    setGrade(firstGrade);
    const newSubjects = getSubjectsForGrade(firstGrade);
    setSubject(newSubjects[0]?.id ?? "");
    setSubjectLabel(newSubjects[0]?.label ?? "");
  }

  function handleGradeChange(newGrade: string) {
    setGrade(newGrade);
    const newSubjects = getSubjectsForGrade(newGrade);
    setSubject(newSubjects[0]?.id ?? "");
    setSubjectLabel(newSubjects[0]?.label ?? "");
  }

  function handleSubjectChange(newSubjectId: string) {
    setSubject(newSubjectId);
    const found = subjects.find((s) => s.id === newSubjectId);
    setSubjectLabel(found?.label ?? "");
  }

  function handlePdfTypeChange(newType: string) {
    setPdfType(newType as PdfType);
    const found = PDF_TYPES.find((p) => p.id === newType);
    setPdfTypeLabel(found?.label ?? "");
  }

  // --- Submit ---
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const body = {
        level,
        grade,
        subject,
        subjectLabel,
        pdfType,
        pdfTypeLabel,
        testMode: autoTestMode || testModeActive ? "AKTIF" : "PASIF",
        reportMode,
        dimension,
        aiModel,
      };

      const res = await fetch("/api/editor/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Oturum oluşturulamadı.");
        return;
      }

      const session = await res.json();
      router.push(`/panel/editor/analyze/${session.id}`);
    } catch {
      setError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Kademe */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Eğitim Kademesi</Label>
        <Select value={level} onValueChange={handleLevelChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(LEVELS).map(([key, val]) => (
              <SelectItem key={key} value={key}>
                {val.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Sınıf */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Sınıf</Label>
        <Select value={grade} onValueChange={handleGradeChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {grades.map((g) => (
              <SelectItem key={g.id} value={g.id}>
                {g.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Branş */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Branş</Label>
        <Select value={subject} onValueChange={handleSubjectChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* PDF Türü */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">PDF Türü</Label>
        <RadioGroup
          value={pdfType}
          onValueChange={handlePdfTypeChange}
          className="space-y-2"
        >
          {PDF_TYPES.map((pt) => (
            <div key={pt.id} className="flex items-start gap-3">
              <RadioGroupItem value={pt.id} id={`pdf-${pt.id}`} />
              <div>
                <Label htmlFor={`pdf-${pt.id}`} className="cursor-pointer">
                  {pt.label}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {pt.description}
                </p>
              </div>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Test Modu */}
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm font-medium">Test Modu</Label>
          <p className="text-xs text-muted-foreground">
            {autoTestMode
              ? "Otomatik aktif (Deneme Sınavı veya Genel Deneme)"
              : "Cevap anahtarı doğrulama protokolü"}
          </p>
        </div>
        <Switch
          checked={autoTestMode || testModeActive}
          onCheckedChange={setTestModeActive}
          disabled={autoTestMode}
        />
      </div>

      <Separator />

      {/* Rapor Modu */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Rapor Modu</Label>
        <Select
          value={String(reportMode)}
          onValueChange={(v) => setReportMode(Number(v))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_MODES.map((rm) => (
              <SelectItem key={rm.id} value={String(rm.id)}>
                {rm.id} — {rm.label}
                <span className="text-muted-foreground ml-2 text-xs">
                  ({rm.description})
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Ebat */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Ebat</Label>
        <Select value={dimension} onValueChange={setDimension}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DIMENSIONS.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* AI Model */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Yapay Zeka Modeli</Label>
        <RadioGroup
          value={aiModel}
          onValueChange={(v) => setAiModel(v as 'gemini' | 'gpt' | 'hybrid')}
          className="space-y-2"
        >
          <div className="flex items-start gap-3">
            <RadioGroupItem value="gemini" id="ai-gemini" />
            <div>
              <Label htmlFor="ai-gemini" className="cursor-pointer">
                Gemini 3 Flash
              </Label>
              <p className="text-xs text-muted-foreground">
                Google Gemini modeli (varsayilan)
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RadioGroupItem
              value="gpt"
              id="ai-gpt"
              disabled={aiConfig !== null && !aiConfig.gptAvailable}
            />
            <div>
              <Label htmlFor="ai-gpt" className="cursor-pointer">
                GPT-4.1
              </Label>
              <p className="text-xs text-muted-foreground">
                OpenAI modeli — tum katmanlar
              </p>
              {aiConfig && !aiConfig.gptAvailable && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  OPENAI_API_KEY tanimli degil
                </p>
              )}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RadioGroupItem
              value="hybrid"
              id="ai-hybrid"
              disabled={aiConfig !== null && !aiConfig.gptAvailable}
            />
            <div>
              <Label htmlFor="ai-hybrid" className="cursor-pointer">
                Hibrit
              </Label>
              <p className="text-xs text-muted-foreground">
                K2/K4/K5: GPT-4.1, digerleri: Gemini
              </p>
              {aiConfig && !aiConfig.gptAvailable && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  OPENAI_API_KEY tanimli degil
                </p>
              )}
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
          {error}
        </p>
      )}

      {/* Submit */}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Oluşturuluyor..." : "Oturumu Başlat"}
      </Button>
    </form>
  );
}
