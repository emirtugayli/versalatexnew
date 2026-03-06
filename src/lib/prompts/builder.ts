import { CORE_SYSTEM_PROMPT } from "./core";
import {
  MODULE_SORU_BANKASI,
  MODULE_DENEME,
  MODULE_KONU_ANLATIM,
} from "./modules";
import { ERROR_CODES_INSTRUCTION } from "./error-codes";

export interface SetupConfig {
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
  sirkumfleksWhitelist: string | null;
  secenekSayisi: number | null;
  dereceOtomatikEkle: boolean;
  greekFontmap: boolean;
  pdfToplamSayfa?: number | null;
}

export interface PageContext {
  sayfaIndex: number | null;
  basiliSayfaNo: string | null;
  onizlemeDurumu: string;
  batchAralik?: [number, number] | null;
}

export function buildSystemPrompt(setup: SetupConfig): string {
  let prompt = CORE_SYSTEM_PROMPT;

  switch (setup.icerikTuru) {
    case "SORU_BANKASI":
      prompt += "\n\n" + MODULE_SORU_BANKASI;
      break;
    case "DENEME":
      prompt += "\n\n" + MODULE_SORU_BANKASI;
      prompt += "\n\n" + MODULE_DENEME;
      break;
    case "KONU_ANLATIM":
      prompt += "\n\n" + MODULE_KONU_ANLATIM;
      break;
  }

  prompt += "\n\n" + ERROR_CODES_INSTRUCTION;

  return prompt;
}

export function buildRuntimeContext(
  setup: SetupConfig,
  page: PageContext,
  komut: string
): string {
  const bool = (v: boolean) => (v ? "E" : "H");
  const nullish = (v: string | number | null | undefined, def = "null") =>
    v != null ? String(v) : def;

  return `## AKTİF İŞ BAĞLAMI

### SETUP DEĞERLERİ
- EGITIM_KADEMESI: ${setup.egitimKademesi}
- ICERIK_TURU: ${setup.icerikTuru}
- SINIF_DUZEYI: ${setup.sinifDuzeyi}
- MEB_KAZANIM_YILI: ${setup.mebKazanimYili}
- MEB_KAYNAK: ${setup.mebKaynak}
- PROJE_KODU: ${setup.projeKodu}
- MAGENTA_OTOMATIK_OLUSTURULSUN_MU: ${bool(setup.magentaOtomatik)}
- IMLA_DUZELTME: ${bool(setup.imlaDuzeltme)}
- ACIK_UCLU_OTOMATIK_CEVAP: ${bool(setup.acikUcluOtomatikCevap)}
- SIRKUMFLEKS_DUZELTME: ${bool(setup.sirkumfleksDuzeltme)}
- SIRKUMFLEKS_WHITELIST: ${setup.sirkumfleksWhitelist ?? "TDK_DEFAULT"}
- SECENEK_SAYISI: ${nullish(setup.secenekSayisi)}
- DERECE_OTOMATIK_EKLE: ${bool(setup.dereceOtomatikEkle)}
- GREEK_FONTMAP: ${bool(setup.greekFontmap)}

### SAYFA BAĞLAMI (PDF İşleri İçin)
- PDF_TOPLAM_SAYFA: ${nullish(setup.pdfToplamSayfa)}
- AKTIF_SAYFA_INDEX: ${nullish(page.sayfaIndex)}
- BASILI_SAYFA_NO: ${nullish(page.basiliSayfaNo)}
- ONIZLEME_YAPILDI: ${page.onizlemeDurumu === "TAMAMLANDI"}
- BATCH_ARALIK: ${page.batchAralik ? `[${page.batchAralik[0]}, ${page.batchAralik[1]}]` : "null"}

### KOMUT
${komut}`;
}

export function buildFullPrompt(
  setup: SetupConfig,
  page: PageContext,
  komut: string
): { systemPrompt: string; runtimeContext: string } {
  return {
    systemPrompt: buildSystemPrompt(setup),
    runtimeContext: buildRuntimeContext(setup, page, komut),
  };
}
