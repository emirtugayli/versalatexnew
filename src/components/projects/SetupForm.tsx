"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Settings2 } from "lucide-react";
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
    <motion.form
      onSubmit={handleSubmit}
      className="space-y-7"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.4, 0.25, 1] as const }}
    >
      {/* Eğitim Kademesi */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-gray-900">Eğitim Kademesi *</Label>
        <div className="flex gap-3">
          {[
            { value: "ILKOKUL", label: "İlkokul" },
            { value: "ORTAOKUL", label: "Ortaokul" },
            { value: "LISE", label: "Lise" },
          ].map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => handleKademeChange(value)}
              className={`flex-1 px-4 py-3 rounded-xl border text-sm font-medium transition-all duration-200 cursor-pointer ${
                egitimKademesi === value
                  ? "border-gray-900 bg-gray-50 text-gray-900 shadow-sm"
                  : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* İçerik Türü */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-gray-900">İçerik Türü *</Label>
        <div className="flex gap-3">
          {[
            { value: "SORU_BANKASI", label: "Soru Bankası" },
            { value: "DENEME", label: "Deneme" },
            { value: "KONU_ANLATIM", label: "Konu Anlatım" },
          ].map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setIcerikTuru(value)}
              className={`flex-1 px-4 py-3 rounded-xl border text-sm font-medium transition-all duration-200 cursor-pointer ${
                icerikTuru === value
                  ? "border-gray-900 bg-gray-50 text-gray-900 shadow-sm"
                  : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sınıf Düzeyi */}
      <div className="space-y-2">
        <Label htmlFor="sinif-duzeyi" className="text-sm font-medium text-gray-900">
          Sınıf Düzeyi *
        </Label>
        <Select value={sinifDuzeyi} onValueChange={setSinifDuzeyi}>
          <SelectTrigger id="sinif-duzeyi" className="w-40 rounded-xl">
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
        <Label htmlFor="meb-yil" className="text-sm font-medium text-gray-900">
          MEB Kazanım Yılı *
        </Label>
        <Input
          id="meb-yil"
          placeholder="2025-2026"
          value={mebKazanimYili}
          onChange={(e) => setMebKazanimYili(e.target.value)}
          className="max-w-xs rounded-xl"
        />
      </div>

      {/* MEB Kaynak */}
      <div className="space-y-2">
        <Label htmlFor="meb-kaynak" className="text-sm font-medium text-gray-900">
          MEB Kaynak *
        </Label>
        <Input
          id="meb-kaynak"
          placeholder="Örn: Matematik_11_SB.pdf"
          value={mebKaynak}
          onChange={(e) => setMebKaynak(e.target.value)}
          className="rounded-xl"
        />
      </div>

      <Separator />

      {/* Gelişmiş Ayarlar */}
      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between rounded-xl">
            <span className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-gray-500" />
              Gelişmiş Ayarlar
            </span>
            <span className="text-xs text-muted-foreground">
              {advancedOpen ? "Gizle" : "Göster"}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-5 mt-5">
          {/* Proje Kodu */}
          <div className="space-y-2">
            <Label htmlFor="proje-kodu" className="text-sm font-medium text-gray-900">
              Proje Kodu
            </Label>
            <Input
              id="proje-kodu"
              placeholder="SORU"
              value={projeKodu}
              onChange={(e) => setProjeKodu(e.target.value)}
              className="max-w-xs rounded-xl"
            />
          </div>

          {/* Seçenek Sayısı — yalnız SORU_BANKASI / DENEME */}
          {showSecenekSayisi && (
            <div className="space-y-3">
              <Label className="text-sm font-medium text-gray-900">Seçenek Sayısı</Label>
              <div className="flex gap-3">
                {["3", "4", "5"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSecenekSayisi(secenekSayisi === v ? "" : v)}
                    className={`px-5 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 cursor-pointer ${
                      secenekSayisi === v
                        ? "border-gray-900 bg-gray-50 text-gray-900 shadow-sm"
                        : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50/50"
                    }`}
                  >
                    {v} şık
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Boş bırakılırsa kademeye göre otomatik atanır.
              </p>
            </div>
          )}

          {/* Switch'ler */}
          <div className="space-y-2">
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
                <div
                  key={id}
                  className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{label}</p>
                    <p className="text-xs text-gray-500">{desc}</p>
                  </div>
                  <Switch
                    checked={value}
                    onCheckedChange={onChange}
                  />
                </div>
              ))}

            {/* Sirkümfleks (özel: whitelist textarea) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-900">Sirkümfleks Düzeltme</p>
                  <p className="text-xs text-gray-500">
                    Şapkalı harf düzeltmesi (whitelist ile)
                  </p>
                </div>
                <Switch
                  checked={sirkumfleksDuzeltme}
                  onCheckedChange={setSirkumfleksDuzeltme}
                />
              </div>
              {sirkumfleksDuzeltme && (
                <div className="space-y-1 pl-3 border-l-2 border-gray-200 ml-3">
                  <Label htmlFor="whitelist" className="text-xs text-gray-500">
                    Whitelist (her satıra bir kelime, boş ise TDK varsayılan)
                  </Label>
                  <Textarea
                    id="whitelist"
                    rows={4}
                    placeholder={"rüzgar\nhâlâ\nkâr"}
                    value={sirkumfleksWhitelist}
                    onChange={(e) => setSirkumfleksWhitelist(e.target.value)}
                    className="text-sm font-mono rounded-xl"
                  />
                </div>
              )}
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {error && (
        <div className="p-4 bg-red-50 rounded-xl border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          className="rounded-xl"
        >
          İptal
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl px-6 py-2.5 shadow-sm"
        >
          {submitting ? "Oluşturuluyor..." : "İşi Oluştur ve Çalışmaya Başla"}
        </Button>
      </div>
    </motion.form>
  );
}
