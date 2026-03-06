"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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

export default function SekilSetupForm() {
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
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. Kademe */}
      <div className="space-y-2">
        <Label>Kademe</Label>
        <Select value={kademe} onValueChange={(v) => setKademe(v as Level)}>
          <SelectTrigger className="w-full">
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
        <Label>Ders</Label>
        <Select value={ders} onValueChange={setDers}>
          <SelectTrigger className="w-full">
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

      {/* 3. Yazı Kullanımı */}
      <div className="space-y-2">
        <Label>Yazı Kullanımı</Label>
        <RadioGroup
          value={yaziKullanimi}
          onValueChange={(v) => setYaziKullanimi(v as TextPolicy)}
          className="flex gap-4"
        >
          {[
            { value: "NO_TEXT", label: "Yok" },
            { value: "SHORT_LABEL", label: "Kısa etiket" },
            { value: "INSTRUCTION", label: "Yönerge" },
          ].map((opt) => (
            <div key={opt.value} className="flex items-center gap-2">
              <RadioGroupItem value={opt.value} id={`yazi-${opt.value}`} />
              <Label htmlFor={`yazi-${opt.value}`} className="font-normal">
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* 4. Punto (koşullu) */}
      {yaziKullanimi !== "NO_TEXT" && (
        <div className="space-y-2">
          <Label>Punto</Label>
          <Input
            type="number"
            min={6}
            max={72}
            value={punto}
            onChange={(e) => setPunto(e.target.value)}
            className="w-24"
          />
        </div>
      )}

      <Separator />

      {/* 5. Üretim Boyutu */}
      <div className="space-y-2">
        <Label>Üretim Boyutu</Label>
        <RadioGroup
          value={uretimBoyutu}
          onValueChange={setUretimBoyutu}
          className="flex flex-wrap gap-4"
        >
          {[
            { value: "1:1", label: "Kare 1:1" },
            { value: "16:9", label: "Yatay 16:9" },
            { value: "9:16", label: "Dikey 9:16" },
            { value: "AUTO", label: "Otomatik" },
          ].map((opt) => (
            <div key={opt.value} className="flex items-center gap-2">
              <RadioGroupItem value={opt.value} id={`boyut-${opt.value}`} />
              <Label htmlFor={`boyut-${opt.value}`} className="font-normal">
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* 6. Yayın Ölçüsü */}
      <div className="space-y-2">
        <Label>Yayın Ölçüsü</Label>
        <Select value={yayinOlcusu} onValueChange={setYayinOlcusu}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="SINGLE_COLUMN">Tek Sütun</SelectItem>
            <SelectItem value="DOUBLE_COLUMN">Çift Sütun</SelectItem>
            <SelectItem value="BOX_SPOT">Kutu-Spot</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 7. Kullanım */}
      <div className="space-y-2">
        <Label>Kullanım</Label>
        <RadioGroup
          value={kullanim}
          onValueChange={setKullanim}
          className="flex gap-4"
        >
          {[
            { value: "SCREEN", label: "Ekran" },
            { value: "PRINT", label: "Baskı" },
          ].map((opt) => (
            <div key={opt.value} className="flex items-center gap-2">
              <RadioGroupItem value={opt.value} id={`kullanim-${opt.value}`} />
              <Label
                htmlFor={`kullanim-${opt.value}`}
                className="font-normal"
              >
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <Separator />

      {/* 8. Kompozisyon Girişi */}
      <div className="space-y-2">
        <Label>Kompozisyon Girişi</Label>
        <RadioGroup
          value={kompozisyonGirisi}
          onValueChange={(v) => setKomozisyonGirisi(v as CompositionInput)}
          className="flex gap-4"
        >
          {[
            { value: "TEXT", label: "Metin" },
            { value: "IMAGE", label: "Görsel" },
            { value: "HANDWRITING", label: "El Yazısı" },
          ].map((opt) => (
            <div key={opt.value} className="flex items-center gap-2">
              <RadioGroupItem value={opt.value} id={`komp-${opt.value}`} />
              <Label htmlFor={`komp-${opt.value}`} className="font-normal">
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <Separator />

      {/* 9. Stil Belirleme */}
      <div className="space-y-2">
        <Label>Stil Belirleme</Label>
        <RadioGroup
          value={stilBelirleme}
          onValueChange={(v) => setStilBelirleme(v as StyleSource)}
          className="space-y-2"
        >
          {[
            { value: "SYSTEM_MENU", label: "Sistem Menüsü" },
            { value: "USER_IMAGE", label: "Görsel Yükle (Yakında)" },
            { value: "USER_PROMPT", label: "Kendi Promptum" },
          ].map((opt) => (
            <div key={opt.value} className="flex items-center gap-2">
              <RadioGroupItem
                value={opt.value}
                id={`stil-${opt.value}`}
                disabled={opt.value === "USER_IMAGE"}
              />
              <Label htmlFor={`stil-${opt.value}`} className="font-normal">
                {opt.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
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
          <Label>Stil Açıklaması</Label>
          <Textarea
            value={userStylePrompt}
            onChange={(e) => setUserStylePrompt(e.target.value)}
            placeholder="İstediğiniz stili tarif edin..."
            rows={3}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Submit */}
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {submitting ? "Oluşturuluyor..." : "Oturum Oluştur"}
      </Button>
    </form>
  );
}
