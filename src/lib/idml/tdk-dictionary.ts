// ============================================================
// TDK Şapka Düzeltmeleri — cozumlukesir.jsx'ten port
// ============================================================

/** Güvenli TDK düzeltmeleri (her zaman uygulanan) */
export const TDK_SAFE_MAP: Record<string, string> = {
  kagit: "kâğıt",       Kagit: "Kâğıt",
  kagıt: "kâğıt",       Kagıt: "Kâğıt",
  kağıt: "kâğıt",       Kağıt: "Kâğıt",
  ruzgar: "rüzgâr",     Ruzgar: "Rüzgâr",
  hikaye: "hikâye",      Hikaye: "Hikâye",
  dukkan: "dükkân",      Dukkan: "Dükkân",
  imkan: "imkân",        Imkan: "İmkân",
  mekan: "mekân",        Mekan: "Mekân",
  zeka: "zekâ",          Zeka: "Zekâ",
  mahkum: "mahkûm",      Mahkum: "Mahkûm",
  tezgah: "tezgâh",      Tezgah: "Tezgâh",
  guzergah: "güzergâh",  Guzergah: "Güzergâh",
  yadigar: "yadigâr",    Yadigar: "Yadigâr",
  katip: "kâtip",        Katip: "Kâtip",
  kabus: "kâbus",        Kabus: "Kâbus",
  kainat: "kâinat",      Kainat: "Kâinat",
  sukut: "sükût",        Sukut: "Sükût",
  sukun: "sükûn",        Sukun: "Sükûn",
  ikamet: "ikâmet",      Ikamet: "İkâmet",
  karargah: "karargâh",  Karargah: "Karargâh",
  kase: "kâse",          Kase: "Kâse",
  kamil: "kâmil",        Kamil: "Kâmil",
  kafi: "kâfi",          Kafi: "Kâfi",
  kafir: "kâfir",        Kafir: "Kâfir",
  kagir: "kâgir",        Kagir: "Kâgir",
  karli: "kârlı",        Karli: "Kârlı",
  milli: "millî",        Milli: "Millî",
  dini: "dinî",          Dini: "Dinî",
  ilmi: "ilmî",          Ilmi: "İlmî",
  edebi: "edebî",        Edebi: "Edebî",
  askeri: "askerî",      Askeri: "Askerî",
  siyasi: "siyasî",      Siyasi: "Siyasî",
  tarihi: "tarihî",      Tarihi: "Tarihî",
};

/** Riskli TDK düzeltmeleri (varsayılan olarak pasif) */
export const TDK_RISKY_MAP: Record<string, string> = {
  // Bunlar bağlama bağlı — "adet" sayı mı "âdet" gelenek mi?
  // Aktif etmek için bu satırların comment'ini kaldır:
  // adet: "âdet",   Adet: "Âdet",
  // alem: "âlem",   Alem: "Âlem",
  // asik: "âşık",   Asik: "Âşık",
  // hakim: "hâkim", Hakim: "Hâkim",
  // hala: "hâlâ",   Hala: "Hâlâ",
  // kar: "kâr",     Kar: "Kâr",
  // yar: "yâr",     Yar: "Yâr",
};

// Regex cache — her kelime için önceden derlenmiş regex
const safeRegexCache: Map<string, RegExp> = new Map();
const riskyRegexCache: Map<string, RegExp> = new Map();

function getRegex(
  cache: Map<string, RegExp>,
  word: string
): RegExp {
  let rx = cache.get(word);
  if (!rx) {
    rx = new RegExp(`\\b${word}\\b`, "g");
    cache.set(word, rx);
  }
  return rx;
}

/**
 * Metne TDK şapka düzeltmelerini uygula.
 * cozumlukesir.jsx satır 649-663'ün TypeScript karşılığı.
 */
export function applyTdkCorrections(
  text: string,
  includeRisky = false
): string {
  let result = text;

  // Güvenli düzeltmeler
  for (const [word, replacement] of Object.entries(TDK_SAFE_MAP)) {
    const rx = getRegex(safeRegexCache, word);
    result = result.replace(rx, replacement);
  }

  // Riskli düzeltmeler (opsiyonel)
  if (includeRisky) {
    for (const [word, replacement] of Object.entries(TDK_RISKY_MAP)) {
      const rx = getRegex(riskyRegexCache, word);
      result = result.replace(rx, replacement);
    }
  }

  return result;
}
