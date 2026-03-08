"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StilGallery from "./StilGallery";
import {
  SEKIL_LEVELS,
  getSekilSubjects,
} from "@/lib/sekil/config/sekilCurriculum";
import type {
  Level,
  TextPolicy,
  CompositionInput,
  StyleSource,
} from "@/lib/sekil/types";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SekilSetupFormProps {
  projectId?: string;
}

export default function SekilSetupForm({ projectId }: SekilSetupFormProps) {
  const router = useRouter();

  // --- Form state ---
  const [kademe, setKademe] = useState<Level>("LISE");
  const [ders, setDers] = useState("1");
  const [dersLabel, setDersLabel] = useState("");
  const [yaziKullanimi, setYaziKullanimi] = useState<TextPolicy>("NO_TEXT");
  const [punto, setPunto] = useState("12");
  const [uretimBoyutu, setUretimBoyutu] = useState("1:1");
  const [yayinOlcusu, setYayinOlcusu] = useState("SINGLE_COLUMN");
  const [kullanim, setKullanim] = useState("SCREEN");
  const [kompozisyonGirisi, setKomozisyonGirisi] =
    useState<CompositionInput>("TEXT");
  const [stilBelirleme, setStilBelirleme] =
    useState<StyleSource>("SYSTEM_MENU");
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null);
  const [userStylePrompt, setUserStylePrompt] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // --- Derived ---
  const subjects = getSekilSubjects(kademe);

  // Kademe değişince ders reset
  useEffect(() => {
    const list = getSekilSubjects(kademe);
    if (list.length > 0) {
      setDers(list[0].id);
      setDersLabel(list[0].label);
    }
  }, [kademe]);

  // Ders değişince label güncelle
  useEffect(() => {
    const found = subjects.find((s) => s.id === ders);
    if (found) setDersLabel(found.label);
  }, [ders, subjects]);

  // --- Submit ---
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const body = {
        projectId: projectId || undefined,
        level: kademe,
        subject: ders,
        subjectLabel: dersLabel,
        compositionInput: kompozisyonGirisi,
        textPolicy: yaziKullanimi,
        minFontSize:
          yaziKullanimi !== "NO_TEXT" ? parseInt(punto, 10) || null : null,
        aspectRatio: uretimBoyutu,
        layoutType: yayinOlcusu,
        usage: kullanim,
        selectedStyleId:
          stilBelirleme === "SYSTEM_MENU" ? selectedStyleId : null,
        styleSource: stilBelirleme,
        userStylePrompt:
          stilBelirleme === "USER_PROMPT" ? userStylePrompt : null,
      };

      const res = await fetch("/api/sekil/sessions", {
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
      router.push(`/panel/sekil/studio/${session.id}`);
    } catch {
      setError("Ağ hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* 1. Kademe */}
      <div className="space-y-2">
        <Label className="text-gray-900">Kademe</Label>
        <Select value={kademe} onValueChange={(v) => setKademe(v as Level)}>
          <SelectTrigger className="w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SEKIL_LEVELS.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 2. Ders */}
      <div className="space-y-2">
        <Label className="text-gray-900">Ders</Label>
        <Select value={ders} onValueChange={setDers}>
          <SelectTrigger className="w-full rounded-xl">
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

      {/* 3. Yazı Kullanımı — Card buttons */}
      <div className="space-y-2">
        <Label className="text-gray-900">Yazı Kullanımı</Label>
        <div className="flex flex-wrap gap-2">
          {([
            { value: "NO_TEXT" as TextPolicy, label: "Yok" },
            { value: "SHORT_LABEL" as TextPolicy, label: "Kısa etiket" },
            { value: "INSTRUCTION" as TextPolicy, label: "Yönerge" },
          ]).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setYaziKullanimi(opt.value)}
              className={cn(
                "px-4 py-2 text-sm rounded-xl border transition-all",
                yaziKullanimi === opt.value
                  ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Punto (koşullu) */}
      {yaziKullanimi !== "NO_TEXT" && (
        <div className="space-y-2">
          <Label className="text-gray-900">Punto</Label>
          <Input
            type="number"
            min={6}
            max={72}
            value={punto}
            onChange={(e) => setPunto(e.target.value)}
            className="w-24 rounded-xl"
          />
        </div>
      )}

      <Separator />

      {/* 5. Üretim Boyutu — Card buttons */}
      <div className="space-y-2">
        <Label className="text-gray-900">Üretim Boyutu</Label>
        <div className="flex flex-wrap gap-2">
          {[
            { value: "1:1", label: "Kare 1:1" },
            { value: "16:9", label: "Yatay 16:9" },
            { value: "9:16", label: "Dikey 9:16" },
            { value: "AUTO", label: "Otomatik" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setUretimBoyutu(opt.value)}
              className={cn(
                "px-4 py-2 text-sm rounded-xl border transition-all",
                uretimBoyutu === opt.value
                  ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Yayın Ölçüsü */}
      <div className="space-y-2">
        <Label className="text-gray-900">Yayın Ölçüsü</Label>
        <Select value={yayinOlcusu} onValueChange={setYayinOlcusu}>
          <SelectTrigger className="w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="SINGLE_COLUMN">Tek Sütun</SelectItem>
            <SelectItem value="DOUBLE_COLUMN">Çift Sütun</SelectItem>
            <SelectItem value="BOX_SPOT">Kutu-Spot</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 7. Kullanım — Card buttons */}
      <div className="space-y-2">
        <Label className="text-gray-900">Kullanım</Label>
        <div className="flex flex-wrap gap-2">
          {[
            { value: "SCREEN", label: "Ekran" },
            { value: "PRINT", label: "Baskı" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setKullanim(opt.value)}
              className={cn(
                "px-4 py-2 text-sm rounded-xl border transition-all",
                kullanim === opt.value
                  ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* 8. Kompozisyon Girişi — Card buttons */}
      <div className="space-y-2">
        <Label className="text-gray-900">Kompozisyon Girişi</Label>
        <div className="flex flex-wrap gap-2">
          {([
            { value: "TEXT" as CompositionInput, label: "Metin" },
            { value: "IMAGE" as CompositionInput, label: "Görsel" },
            { value: "HANDWRITING" as CompositionInput, label: "El Yazısı" },
          ]).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setKomozisyonGirisi(opt.value)}
              className={cn(
                "px-4 py-2 text-sm rounded-xl border transition-all",
                kompozisyonGirisi === opt.value
                  ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* 9. Stil Belirleme — Card buttons */}
      <div className="space-y-2">
        <Label className="text-gray-900">Stil Belirleme</Label>
        <div className="flex flex-wrap gap-2">
          {([
            { value: "SYSTEM_MENU" as StyleSource, label: "Sistem Menüsü" },
            { value: "USER_IMAGE" as StyleSource, label: "Görsel Yükle (Yakında)", disabled: true },
            { value: "USER_PROMPT" as StyleSource, label: "Kendi Promptum" },
          ]).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => !opt.disabled && setStilBelirleme(opt.value)}
              disabled={opt.disabled}
              className={cn(
                "px-4 py-2 text-sm rounded-xl border transition-all",
                stilBelirleme === opt.value
                  ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                  : "border-gray-200 text-gray-600 hover:border-gray-300",
                opt.disabled && "opacity-40 cursor-not-allowed"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conditional: StilGallery */}
      {stilBelirleme === "SYSTEM_MENU" && (
        <StilGallery
          selectedStyleId={selectedStyleId}
          onSelect={setSelectedStyleId}
        />
      )}

      {/* Conditional: User prompt textarea */}
      {stilBelirleme === "USER_PROMPT" && (
        <div className="space-y-2">
          <Label className="text-gray-900">Stil Açıklaması</Label>
          <Textarea
            value={userStylePrompt}
            onChange={(e) => setUserStylePrompt(e.target.value)}
            placeholder="İstediğiniz stili tarif edin..."
            rows={3}
            className="rounded-xl"
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700">
          {error}
        </div>
      )}

      {/* Submit */}
      <Button
        type="submit"
        disabled={submitting}
        className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
      >
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {submitting ? "Oluşturuluyor..." : "Oturum Oluştur"}
      </Button>
    </motion.form>
  );
}
