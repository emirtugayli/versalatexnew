"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

const SINIF_RANGE: Record<string, number[]> = {
  ILKOKUL: [1, 2, 3, 4],
  ORTAOKUL: [5, 6, 7, 8],
  LISE: [9, 10, 11, 12],
};

interface CopyFromJob {
  egitimKademesi: string;
  icerikTuru: string;
  sinifDuzeyi: number;
  mebKazanimYili: string;
  mebKaynak: string;
  projeKodu: string;
  magentaOtomatik: boolean;
  imlaDuzeltme: boolean;
  acikUcluOtomatikCevap: boolean;
  sirkumfleksDuzeltme: boolean;
  sirkumfleksWhitelist?: string | null;
  secenekSayisi?: number | null;
  dereceOtomatikEkle: boolean;
  greekFontmap: boolean;
}

interface SetupFormProps {
  projectId: string;
  copyFromJob?: CopyFromJob | null;
}

export default function SetupForm({ projectId, copyFromJob }: SetupFormProps) {
  const router = useRouter();

  const defaultKademe = copyFromJob?.egitimKademesi ?? "LISE";
  const defaultIcerik = copyFromJob?.icerikTuru ?? "SORU_BANKASI";

  const [egitimKademesi, setEgitimKademesi] = useState(defaultKademe);
  const [icerikTuru, setIcerikTuru] = useState(defaultIcerik);
  const [sinifDuzeyi, setSinifDuzeyi] = useState(
    copyFromJob?.sinifDuzeyi?.toString() ??
      String(SINIF_RANGE[defaultKademe][SINIF_RANGE[defaultKademe].length - 1])
  );
  const [mebKazanimYili, setMebKazanimYili] = useState(
    copyFromJob?.mebKazanimYili ?? "2025-2026"
  );
  const [mebKaynak, setMebKaynak] = useState(copyFromJob?.mebKaynak ?? "");
  const [projeKodu, setProjeKodu] = useState(copyFromJob?.projeKodu ?? "SORU");
  const [magentaOtomatik, setMagentaOtomatik] = useState(
    copyFromJob?.magentaOtomatik ?? false
  );
  const [imlaDuzeltme, setImlaDuzeltme] = useState(
    copyFromJob?.imlaDuzeltme ?? false
  );
  const [acikUcluOtomatikCevap, setAcikUcluOtomatikCevap] = useState(
    copyFromJob?.acikUcluOtomatikCevap ?? false
  );
  const [sirkumfleksDuzeltme, setSirkumfleksDuzeltme] = useState(
    copyFromJob?.sirkumfleksDuzeltme ?? false
  );
  const [sirkumfleksWhitelist, setSirkumfleksWhitelist] = useState(
    copyFromJob?.sirkumfleksWhitelist ?? ""
  );
  const [secenekSayisi, setSecenekSayisi] = useState<string>(
    copyFromJob?.secenekSayisi?.toString() ?? ""
  );
  const [dereceOtomatikEkle, setDereceOtomatikEkle] = useState(
    copyFromJob?.dereceOtomatikEkle ?? false
  );
  const [greekFontmap, setGreekFontmap] = useState(
    copyFromJob?.greekFontmap ?? false
  );

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function handleKademeChange(kademe: string) {
    setEgitimKademesi(kademe);
    const range = SINIF_RANGE[kademe];
    setSinifDuzeyi(String(range[range.length - 1]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const body = {
        projectId,
        egitimKademesi,
        icerikTuru,
        sinifDuzeyi: parseInt(sinifDuzeyi, 10),
        mebKazanimYili,
        mebKaynak,
        projeKodu,
        magentaOtomatik,
        imlaDuzeltme,
        acikUcluOtomatikCevap,
        sirkumfleksDuzeltme,
        sirkumfleksWhitelist: sirkumfleksDuzeltme && sirkumfleksWhitelist
          ? sirkumfleksWhitelist
          : null,
        secenekSayisi:
          icerikTuru !== "KONU_ANLATIM" && secenekSayisi
            ? parseInt(secenekSayisi, 10)
            : null,
        dereceOtomatikEkle,
        greekFontmap,
      };

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json() as { error?: string };
        setError(data.error ?? "İş oluşturulamadı.");
        return;
      }

      const job = await res.json() as { id: string };
      router.push(`/panel/yazi/project/${projectId}/job/${job.id}`);
    } catch {
      setError("Ağ hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  const sinifRange = SINIF_RANGE[egitimKademesi] ?? [];
  const showSecenekSayisi = icerikTuru !== "KONU_ANLATIM";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Eğitim Kademesi */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Eğitim Kademesi *</Label>
        <RadioGroup
          value={egitimKademesi}
          onValueChange={handleKademeChange}
          className="flex gap-4"
        >
          {[
            { value: "ILKOKUL", label: "İlkokul" },
            { value: "ORTAOKUL", label: "Ortaokul" },
            { value: "LISE", label: "Lise" },
          ].map(({ value, label }) => (
            <div key={value} className="flex items-center gap-1.5">
              <RadioGroupItem value={value} id={`kademe-${value}`} />
              <Label htmlFor={`kademe-${value}`} className="cursor-pointer">
                {label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* İçerik Türü */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">İçerik Türü *</Label>
        <RadioGroup
          value={icerikTuru}
          onValueChange={setIcerikTuru}
          className="flex gap-4"
        >
          {[
            { value: "SORU_BANKASI", label: "Soru Bankası" },
            { value: "DENEME", label: "Deneme" },
            { value: "KONU_ANLATIM", label: "Konu Anlatım" },
          ].map(({ value, label }) => (
            <div key={value} className="flex items-center gap-1.5">
              <RadioGroupItem value={value} id={`icerik-${value}`} />
              <Label htmlFor={`icerik-${value}`} className="cursor-pointer">
                {label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Sınıf Düzeyi */}
      <div className="space-y-2">
        <Label htmlFor="sinif-duzeyi" className="text-sm font-medium">
          Sınıf Düzeyi *
        </Label>
        <Select value={sinifDuzeyi} onValueChange={setSinifDuzeyi}>
          <SelectTrigger id="sinif-duzeyi" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sinifRange.map((s) => (
              <SelectItem key={s} value={String(s)}>
                {s}. Sınıf
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* MEB Kazanım Yılı */}
      <div className="space-y-2">
        <Label htmlFor="meb-yil" className="text-sm font-medium">
          MEB Kazanım Yılı *
        </Label>
        <Input
          id="meb-yil"
          placeholder="2025-2026"
          value={mebKazanimYili}
          onChange={(e) => setMebKazanimYili(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {/* MEB Kaynak */}
      <div className="space-y-2">
        <Label htmlFor="meb-kaynak" className="text-sm font-medium">
          MEB Kaynak *
        </Label>
        <Input
          id="meb-kaynak"
          placeholder="Örn: Matematik_11_SB.pdf"
          value={mebKaynak}
          onChange={(e) => setMebKaynak(e.target.value)}
        />
      </div>

      <Separator />

      {/* Gelişmiş Ayarlar */}
      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between">
            Gelişmiş Ayarlar
            <span className="text-xs text-muted-foreground">
              {advancedOpen ? "▲ Gizle" : "▼ Göster"}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-5 mt-4">
          {/* Proje Kodu */}
          <div className="space-y-2">
            <Label htmlFor="proje-kodu" className="text-sm font-medium">
              Proje Kodu
            </Label>
            <Input
              id="proje-kodu"
              placeholder="SORU"
              value={projeKodu}
              onChange={(e) => setProjeKodu(e.target.value)}
              className="max-w-xs"
            />
          </div>

          {/* Seçenek Sayısı — yalnız SORU_BANKASI / DENEME */}
          {showSecenekSayisi && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Seçenek Sayısı</Label>
              <RadioGroup
                value={secenekSayisi}
                onValueChange={setSecenekSayisi}
                className="flex gap-4"
              >
                {["3", "4", "5"].map((v) => (
                  <div key={v} className="flex items-center gap-1.5">
                    <RadioGroupItem value={v} id={`secenek-${v}`} />
                    <Label htmlFor={`secenek-${v}`} className="cursor-pointer">
                      {v} şık
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              <p className="text-xs text-muted-foreground">
                Boş bırakılırsa kademeye göre otomatik atanır.
              </p>
            </div>
          )}

          {/* Switch'ler */}
          <div className="grid gap-3">
            {[
              {
                id: "magenta",
                label: "MAGENTA Otomatik Oluştur",
                desc: "Öğretmen yazmamışsa kazanım kodu otomatik üretilsin",
                value: magentaOtomatik,
                onChange: setMagentaOtomatik,
                show: icerikTuru !== "KONU_ANLATIM",
              },
              {
                id: "imla",
                label: "İmla Düzeltme",
                desc: "Tek harf kaymalarını otomatik düzelt",
                value: imlaDuzeltme,
                onChange: setImlaDuzeltme,
              },
              {
                id: "acik-uclu",
                label: "Açık Uçlu Otomatik Cevap",
                desc: "Seçeneksiz sorularda otomatik cevap üret",
                value: acikUcluOtomatikCevap,
                onChange: setAcikUcluOtomatikCevap,
                show: icerikTuru !== "KONU_ANLATIM",
              },
              {
                id: "derece",
                label: "Derece Otomatik Ekle",
                desc: "Açı ifadelerinde °C otomatik eklensin",
                value: dereceOtomatikEkle,
                onChange: setDereceOtomatikEkle,
              },
              {
                id: "greek",
                label: "Greek Fontmap",
                desc: "Yunan harfi → fontmap sembol dönüşümü",
                value: greekFontmap,
                onChange: setGreekFontmap,
              },
            ]
              .filter((item) => item.show !== false)
              .map(({ id, label, desc, value, onChange }) => (
                <div key={id} className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  <Switch
                    checked={value}
                    onCheckedChange={onChange}
                  />
                </div>
              ))}

            {/* Sirkümfleks (özel: whitelist textarea) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-medium">Sirkümfleks Düzeltme</p>
                  <p className="text-xs text-muted-foreground">
                    Şapkalı harf düzeltmesi (whitelist ile)
                  </p>
                </div>
                <Switch
                  checked={sirkumfleksDuzeltme}
                  onCheckedChange={setSirkumfleksDuzeltme}
                />
              </div>
              {sirkumfleksDuzeltme && (
                <div className="space-y-1 pl-2 border-l-2 border-muted ml-2">
                  <Label htmlFor="whitelist" className="text-xs text-muted-foreground">
                    Whitelist (her satıra bir kelime, boş ise TDK varsayılan)
                  </Label>
                  <Textarea
                    id="whitelist"
                    rows={4}
                    placeholder={"rüzgar\nhâlâ\nkâr"}
                    value={sirkumfleksWhitelist}
                    onChange={(e) => setSirkumfleksWhitelist(e.target.value)}
                    className="text-sm font-mono"
                  />
                </div>
              )}
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {error && (
        <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          İptal
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Oluşturuluyor..." : "İşi Oluştur ve Çalışmaya Başla"}
        </Button>
      </div>
    </form>
  );
}
