// ============================================================
// IDML Export System — Type Definitions
// ============================================================

// --- Parsed Template Types ---

export interface ParsedTemplate {
  paragraphStyles: StyleDef[];
  characterStyles: StyleDef[];
  objectStyles: StyleDef[];
  pageWidth: number;   // pt
  pageHeight: number;  // pt
  margins: MarginDef;
  masterSpreads: string[]; // XML dosya isimleri
}

export interface StyleDef {
  selfId: string;           // "ParagraphStyle/02-Soru (P)"
  name: string;             // "02-Soru (P)"
  group: string | null;     // "KESİR_STİLLERİ" style group
  properties: Record<string, unknown>;
}

export interface MarginDef {
  top: number;
  bottom: number;
  left: number;
  right: number;
  columnCount: number;
  columnGutter: number;
}

// --- Style Mapping ---

/** İşlev anahtarları → IDML style selfId eşleştirmesi */
export interface StyleMapping {
  // Paragraf stilleri
  soruNumarasi: string;          // "02-Soru (P)" — soru numarası ile başlayan satır
  soruNumarasiBold: string;      // "03-Soru (P) (B)" — soru kökü ile biten soru numarası
  soruKoku: string;              // "04-Soru (B)" — soru kökü ("Buna göre..." gibi)
  normalMetin: string;           // "05-Soru (B) (P)" — varsayılan metin
  sikTekli: string;              // "06-Soru ABCDE" — tek sütun şıklar
  sikCiftli: string;             // "07-Soru AB-CD-E" — 2+2+1 şıklar
  sikTamBlok: string;            // "08-Soru Tam Blk" — yatay şıklar (tilde ile)
  romenRakam: string;            // "10-Soru I.II.III." — romen rakamlı satır
  romenRakamBold: string;        // "10-Soru B I'li" veya "11-Soru B I'li"
  cevapKazanim: string;          // "01_¶" — cevap/kazanım kodu satırı
  cozum: string;                 // "Çözüm" — çözüm stili
  cozumKesirli: string;          // "Çözüm_Kesirli" — kesir içeren çözüm

  // Kesir stilleri
  kesirPay: string;              // "01_kesir_pay"
  kesirPayda: string;            // "02_kesir_payda"
  kesirPayBold: string;          // "03_kesir_pay_bold"
  kesirPaydaBold: string;        // "Kesir Temel_Stil bold"
  kesirPayMagenta: string;       // "05_kesir_pay magenta"
  kesirPaydaMagenta: string;     // "06_kesir_payda magenta"

  // Karakter stilleri
  carpma: string;                // "12-CARPMA" — özel sembol karakter stili
  parantez: string;              // "parantez" — kesir parantez stili

  // Obje stilleri
  soruKutusu: string;            // "1-SORU_KUTUSU" — soru text frame stili
  kesirKutusu: string;           // "KESİR" — kesir inline frame stili
}

/** Bilinen stil isimlerinin varsayılan eşleştirme haritası */
export const DEFAULT_STYLE_NAMES: Record<keyof StyleMapping, string[]> = {
  soruNumarasi:      ["02-Soru (P)", "02-Soru(P)"],
  soruNumarasiBold:  ["03-Soru (P) (B)", "03-Soru(P)(B)"],
  soruKoku:          ["04-Soru (B)", "04-Soru(B)"],
  normalMetin:       ["05-Soru (B) (P)", "05-Soru(B)(P)"],
  sikTekli:          ["06-Soru ABCDE"],
  sikCiftli:         ["07-Soru AB-CD-E"],
  sikTamBlok:        ["08-Soru Tam Blk"],
  romenRakam:        ["10-Soru I.II.III."],
  romenRakamBold:    ["10-Soru B I'li", "11-Soru B I'li"],
  cevapKazanim:      ["01_¶"],
  cozum:             ["Çözüm"],
  cozumKesirli:      ["Çözüm_Kesirli"],
  kesirPay:          ["01_kesir_pay"],
  kesirPayda:        ["02_kesir_payda"],
  kesirPayBold:      ["03_kesir_pay_bold"],
  kesirPaydaBold:    ["Kesir Temel_Stil bold"],
  kesirPayMagenta:   ["05_kesir_pay magenta"],
  kesirPaydaMagenta: ["06_kesir_payda magenta"],
  carpma:            ["12-CARPMA"],
  parantez:          ["parantez"],
  soruKutusu:        ["1-SORU_KUTUSU"],
  kesirKutusu:       ["KESİR"],
};

// --- Text Processing Types ---

export interface ProcessedQuestion {
  questionNumber: number;
  isSolution: boolean;
  lines: ProcessedLine[];
  fractions: FractionDef[];
}

export interface ProcessedLine {
  text: string;
  styleKey: keyof StyleMapping;
  isBold: boolean;
}

export interface FractionDef {
  lineIndex: number;
  startOffset: number;
  endOffset: number;
  numerator: string;
  denominator: string;
  isBold: boolean;
  isSolution: boolean;
}

// --- IDML Generation Types ---

export interface PageLayout {
  pageIndex: number;
  frames: FrameLayout[];
}

export interface FrameLayout {
  questionIndex: number;
  x1: number;  // pt
  y1: number;  // pt
  x2: number;  // pt
  y2: number;  // pt
}

// --- Template types used in script ---

export type TemplateType = "KD_HGS" | "KD_DNM" | "KD_EXTRA_HSU" | "TO_TAR_TSK";
