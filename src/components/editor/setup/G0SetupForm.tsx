"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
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

interface G0SetupFormProps {
  projectId?: string;
}

export default function G0SetupForm({ projectId }: G0SetupFormProps) {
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
        projectId,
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
    <motion.form
      onSubmit={handleSubmit}
      className="space-y-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Kademe */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Eğitim Kademesi</Label>
        <Select value={level} onValueChange={handleLevelChange}>
          <SelectTrigger className="rounded-xl">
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
          <SelectTrigger className="rounded-xl">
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
          <SelectTrigger className="rounded-xl">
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

      {/* PDF Türü — Card-style buttons */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">PDF Türü</Label>
        <div className="space-y-2">
          {PDF_TYPES.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => handlePdfTypeChange(pt.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-200 cursor-pointer ${
                pdfType === pt.id
                  ? "border-gray-900 bg-gray-50 shadow-sm"
                  : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              <span className={`font-medium ${pdfType === pt.id ? "text-gray-900" : "text-gray-600"}`}>
                {pt.label}
              </span>
              <p className="text-xs text-gray-500 mt-0.5">{pt.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Test Modu */}
      <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200">
        <div>
          <Label className="text-sm font-medium">Test Modu</Label>
          <p className="text-xs text-gray-500">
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
          <SelectTrigger className="rounded-xl">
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
          <SelectTrigger className="rounded-xl">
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

      {/* AI Model — Card-style buttons */}
      <div className="space-y-3">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-gray-500" />
          Yapay Zeka Modeli
        </Label>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setAiModel('gemini')}
            className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-200 cursor-pointer ${
              aiModel === 'gemini'
                ? "border-gray-900 bg-gray-50 shadow-sm"
                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
            }`}
          >
            <span className={`font-medium ${aiModel === 'gemini' ? "text-gray-900" : "text-gray-600"}`}>
              Gemini 3 Flash
            </span>
            <p className="text-xs text-gray-500 mt-0.5">Google Gemini modeli (varsayılan)</p>
          </button>

          <button
            type="button"
            onClick={() => {
              if (aiConfig && aiConfig.gptAvailable) setAiModel('gpt');
            }}
            disabled={aiConfig !== null && !aiConfig.gptAvailable}
            className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-200 ${
              aiConfig !== null && !aiConfig.gptAvailable
                ? "opacity-50 cursor-not-allowed"
                : "cursor-pointer"
            } ${
              aiModel === 'gpt'
                ? "border-gray-900 bg-gray-50 shadow-sm"
                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
            }`}
          >
            <span className={`font-medium ${aiModel === 'gpt' ? "text-gray-900" : "text-gray-600"}`}>
              GPT-4.1
            </span>
            <p className="text-xs text-gray-500 mt-0.5">OpenAI modeli — tüm katmanlar</p>
            {aiConfig && !aiConfig.gptAvailable && (
              <p className="text-xs text-gray-400 mt-1">OPENAI_API_KEY tanımlı değil</p>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (aiConfig && aiConfig.gptAvailable) setAiModel('hybrid');
            }}
            disabled={aiConfig !== null && !aiConfig.gptAvailable}
            className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-200 ${
              aiConfig !== null && !aiConfig.gptAvailable
                ? "opacity-50 cursor-not-allowed"
                : "cursor-pointer"
            } ${
              aiModel === 'hybrid'
                ? "border-gray-900 bg-gray-50 shadow-sm"
                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
            }`}
          >
            <span className={`font-medium ${aiModel === 'hybrid' ? "text-gray-900" : "text-gray-600"}`}>
              Hibrit
            </span>
            <p className="text-xs text-gray-500 mt-0.5">K2/K4/K5: GPT-4.1, diğerleri: Gemini</p>
            {aiConfig && !aiConfig.gptAvailable && (
              <p className="text-xs text-gray-400 mt-1">OPENAI_API_KEY tanımlı değil</p>
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-gray-700 bg-gray-100 rounded-xl px-4 py-3 border border-gray-200">
          {error}
        </p>
      )}

      {/* Submit */}
      <Button
        type="submit"
        className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        disabled={submitting}
      >
        {submitting ? "Oluşturuluyor..." : "Oturumu Başlat"}
      </Button>
    </motion.form>
  );
}
