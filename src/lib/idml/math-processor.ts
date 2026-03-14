// ============================================================
// Matematik İşleme — cozumlukesir.jsx'ten port
// Karekök, açı, birim, pi dönüşümleri ve kesir tespiti
// ============================================================

import type { FractionDef } from "./types";

/**
 * Geometri açı düzeltmesi.
 * cozumlukesir.jsx satır 596-604
 *
 * m(ABC) → m(AéBC)  — 3 harfli açı
 * m(AB)  → m(éAB)   — 2 harfli yay ölçüsü
 * m(B)   → m(ëB)    — tek harfli açı
 */
export function fixGeometryAngles(text: string): string {
  let r = text;
  // m(AëBC) → m(AéBC) düzeltme
  r = r.replace(
    /m\s*\(\s*([A-Za-z])\s*ë\s*([A-Za-z])\s*([A-Za-z])\s*\)/g,
    "m($1é$2$3)"
  );
  // m(éA) → m(ëA) düzeltme
  r = r.replace(/m\s*\(\s*é\s*([A-Za-z])\s*\)/g, "m(ë$1)");
  // 3 harfli açı: m(ABC) → m(AéBC)
  r = r.replace(
    /m\s*\(\s*([A-Za-z])\s*([A-Za-z])\s*([A-Za-z])\s*\)/g,
    "m($1é$2$3)"
  );
  // 2 harfli yay: m(AB) → m(éAB)
  r = r.replace(/m\s*\(\s*([A-Za-z])\s*([A-Za-z])\s*\)/g, "m(é$1$2)");
  // Tek harfli: m(B) → m(ëB)
  r = r.replace(/m\s*\(\s*([A-Za-z])\s*\)/g, "m(ë$1)");
  return r;
}

/**
 * Karekök dönüşümleri.
 * cozumlukesir.jsx satır 606-644
 *
 * ² (satır başı) → √  (Gemini halüsinasyon düzeltme)
 * √  → ñ  (tek haneli)
 * √xx → ò  (2 haneli)
 * √xxx → ó  (3 haneli)
 * √xxxx → ô  (4+ haneli)
 */
export function fixSquareRoots(text: string): string {
  let r = text;

  // Gemini halüsinasyon: satır başı ² → √
  r = r.replace(/(^|[/\s([{=+\-<>~:;,])²/g, "$1√");

  // √ → ñ (genel dönüşüm)
  r = r.replace(/√/g, "ñ");

  // 4+ haneli: ñxxxx → ôxxxx
  r = r.replace(/ñ([a-zA-Z0-9]{4,})(?![a-zA-Z0-9])/g, "ô$1");
  // 3 haneli: ñxxx → óxxx
  r = r.replace(/ñ([a-zA-Z0-9]{3})(?![a-zA-Z0-9])/g, "ó$1");
  // 2 haneli: ñxx → òxx
  r = r.replace(/ñ([a-zA-Z0-9]{2})(?![a-zA-Z0-9])/g, "ò$1");

  // Çapraz düzeltmeler
  r = r.replace(/ò([a-zA-Z0-9]{3})(?![a-zA-Z0-9])/g, "ó$1");
  r = r.replace(/ò([a-zA-Z0-9])(?![a-zA-Z0-9])/g, "ñ$1");
  r = r.replace(/ó([a-zA-Z0-9]{2})(?![a-zA-Z0-9])/g, "ò$1");
  r = r.replace(/ó([a-zA-Z0-9])(?![a-zA-Z0-9])/g, "ñ$1");

  return r;
}

/**
 * Unicode üst/alt indis dönüşümü.
 * cozumlukesir.jsx satır 614-622
 */
export function fixUnicodeSuperSub(text: string): string {
  let r = text;

  // Üst indis → normal
  r = r
    .replace(/⁰/g, "0").replace(/¹/g, "1").replace(/²/g, "2")
    .replace(/³/g, "3").replace(/⁴/g, "4").replace(/⁵/g, "5")
    .replace(/⁶/g, "6").replace(/⁷/g, "7").replace(/⁸/g, "8")
    .replace(/⁹/g, "9");

  // Alt indis → normal
  r = r
    .replace(/₀/g, "0").replace(/₁/g, "1").replace(/₂/g, "2")
    .replace(/₃/g, "3").replace(/₄/g, "4").replace(/₅/g, "5")
    .replace(/₆/g, "6").replace(/₇/g, "7").replace(/₈/g, "8")
    .replace(/₉/g, "9");

  // Kimya okları
  r = r.replace(/⇌/g, "ƒ");
  r = r.replace(/->/g, "→");

  return r;
}

/**
 * Birim düzeltme: cm^2 → cm2, km^3 → km3
 * cozumlukesir.jsx satır 647
 */
export function fixUnits(text: string): string {
  return text.replace(/(cm|mm|km|br|m)\s*\^\s*([23])/gi, "$1$2");
}

/**
 * Akıllı pi dönüştürücü: "pi" → π (pilav, pisagor bozulmaz)
 * cozumlukesir.jsx satır 630
 */
export function fixPi(text: string): string {
  return text.replace(
    /(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ])[Pp]i(?![a-zA-ZçğıöşüÇĞİÖŞÜ])/g,
    "$1π"
  );
}

/**
 * Matematiksel boşluk düzeltme: (x-3) → (x - 3), f(x)=tanx → f(x) = tanx
 * cozumlukesir.jsx satır 586-594
 */
export function fixMathSpacing(text: string): string {
  let r = text;
  let prev = "";
  while (prev !== r) {
    prev = r;
    r = r.replace(
      /([a-zA-ZçğıöşüÇĞİÖŞÜ0-9)\]})°π%])\s*([+\-\u2013\u2014\u2212=])\s*([a-zA-ZçğıöşüÇĞİÖŞÜ0-9([{°π])/g,
      "$1 $2 $3"
    );
  }
  // Virgül sonrası boşluk
  r = r.replace(/,(\S)/g, ", $1");
  return r;
}

/**
 * Bölme işareti boşluk temizleme: "Alan(ABCD) / 2" → "Alan(ABCD)/2"
 * cozumlukesir.jsx satır 624-626
 */
export function fixDivisionSpacing(text: string): string {
  let r = text;
  r = r.replace(/\)\s+\/\s+/g, ")/");
  r = r.replace(/\s+\/\s+(\d)/g, "/$1");
  return r;
}

/**
 * Tüm matematik işlemlerini sırayla uygula.
 */
export function applyAllMathProcessing(text: string): string {
  let r = text;
  r = fixUnicodeSuperSub(r);
  r = fixDivisionSpacing(r);
  r = fixPi(r);
  r = fixMathSpacing(r);
  r = fixGeometryAngles(r);
  r = fixSquareRoots(r);
  r = fixUnits(r);
  return r;
}

// --- Kesir Tespiti ---

/**
 * Bir satırda kesir (a/b) kalıplarını tespit et.
 * cozumlukesir.jsx satır 822'deki GREP pattern'in TypeScript karşılığı.
 */
const FRACTION_REGEX =
  /(?<!\d\/)(-?[a-zA-ZçğıöşüÇĞİÖŞÜ]*\([^/\)]+\)|[-–\u2013\u2212]?[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\[\]|.+pπñòóôéë\-]+)[/\u2044]([a-zA-ZçğıöşüÇĞİÖŞÜ]*\([^/\)]+\)|[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\[\]|.+pπñòóôéë\-]+)(?!\/\d)/g;

export function detectFractions(
  text: string,
  lineIndex: number,
  isBold: boolean,
  isSolution: boolean
): FractionDef[] {
  const fractions: FractionDef[] = [];
  let match: RegExpExecArray | null;

  // Reset lastIndex
  FRACTION_REGEX.lastIndex = 0;

  while ((match = FRACTION_REGEX.exec(text)) !== null) {
    const fullMatch = match[0];
    const slashIdx = fullMatch.indexOf("/");
    if (slashIdx < 0) continue;

    let numerator = fullMatch.substring(0, slashIdx).trim();
    let denominator = fullMatch.substring(slashIdx + 1).trim();

    // π → p dönüşümü (InDesign font eşleştirmesi için)
    numerator = numerator.replace(/π/g, "p").replace(/\u03C0/g, "p");
    denominator = denominator.replace(/π/g, "p").replace(/\u03C0/g, "p");

    // Boşlukları temizle
    numerator = numerator.replace(/\s+/g, "");
    denominator = denominator.replace(/\s+/g, "");

    if (!numerator || !denominator) continue;

    fractions.push({
      lineIndex,
      startOffset: match.index,
      endOffset: match.index + fullMatch.length,
      numerator,
      denominator,
      isBold,
      isSolution,
    });
  }

  return fractions;
}
