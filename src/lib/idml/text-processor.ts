// ============================================================
// Metin İşleme Motoru — cozumlukesir.jsx runDizgiLive() TS Portu
// ============================================================

import type {
  ProcessedQuestion,
  ProcessedLine,
  FractionDef,
  StyleMapping,
  TemplateType,
} from "./types";
import { applyTdkCorrections } from "./tdk-dictionary";
import { applyAllMathProcessing, detectFractions } from "./math-processor";

// --- Ana Pipeline ---

/**
 * Ham metin çıktısını (Gemini output) işleyip soru bloklarına ayırır.
 * cozumlukesir.jsx runDizgiLive() fonksiyonunun TS karşılığı.
 */
export function processText(
  rawText: string,
  startNo: number,
  templateType: TemplateType
): ProcessedQuestion[] {
  // ADIM 1: Ön temizlik + Soru bölme
  let text = preClean(rawText);
  text = splitQuestions(text);

  const blocks = text
    .split("[[Q_END]]")
    .map((b) => b.trim())
    .filter((b) => b.length >= 5);

  const questions: ProcessedQuestion[] = [];
  let questionNo = startNo;

  for (const block of blocks) {
    const result = processBlock(block, questionNo, templateType);
    questions.push(result);
    if (!result.isSolution) questionNo++;
  }

  return questions;
}

// --- Ön Temizlik ---

function preClean(text: string): string {
  let r = text;
  // Yapay zeka kalıntılarını temizle
  r = r.replace(/\[ALIGN_CENTER_START\]/gi, "");
  r = r.replace(/\[ALIGN_CENTER_END\]/gi, "");
  r = r.replace(/\[ENTER\]/gi, "");
  // [[BOX_END]] → [[Q_END]]
  r = r.replace(/\[\[BOX_END\]\]/gi, "\n[[Q_END]]\n");
  // "Çözüm:" öncesinde otomatik bölme
  r = r.replace(/(?:\r?\n)(?=\s*Çözüm\s*:?)/gi, "\n[[Q_END]]\n");
  return r;
}

// --- Soru Bölme (Adım 1) ---

function splitQuestions(text: string): string {
  const rawLines = text.split(/\r?\n/);
  let result = "";

  for (let j = 0; j < rawLines.length; j++) {
    const line = rawLines[j];

    // Sonraki boş olmayan satırı bul
    let nextLine = "";
    for (let n = j + 1; n < rawLines.length; n++) {
      if (rawLines[n].trim().length > 0) {
        nextLine = rawLines[n];
        break;
      }
    }

    result += line + "\n";

    // Başlık satırı
    if (
      j === 0 &&
      line.length < 40 &&
      /(SINIF|DENEME|TARAMA|KAZANIM|TEST)/i.test(line)
    ) {
      result += "[[Q_END]]\n";
      continue;
    }

    const isCevapLine = /^Cevap/i.test(line);
    const isKazanimLine = /^[A-Ea-e]_/.test(line);
    const isAnyOption = /^\s*~?\s*[A-Ea-e]\)\s+/.test(line);
    const isOptionE = /^\s*[Ee]\)\s+/.test(line);
    const nextIsNewQ =
      /^\s*\d+[.)]\s+/.test(nextLine) &&
      !/adım|yol|aşama|çözüm/i.test(nextLine);
    const nextIsMeta =
      /^Cevap/i.test(nextLine) || /^[A-Ea-e]_/.test(nextLine);
    const isNextOption = /^\s*~?\s*[A-Ea-e]\)\s+/.test(nextLine);

    // Cevap satırı → böl
    if (isCevapLine) {
      result += "[[Q_END]]\n";
      continue;
    }
    // Kazanım kodu → böl
    if (isKazanimLine && (nextIsNewQ || nextLine === "")) {
      result += "[[Q_END]]\n";
      continue;
    }
    // Şık satırı, sonraki şık değilse → böl
    if (isAnyOption && !isNextOption && !nextIsMeta && nextLine.length > 3) {
      result += "[[Q_END]]\n";
      continue;
    }
    // E şıkkı garantisi
    if (isOptionE && !nextIsMeta && !nextIsNewQ) {
      result += "[[Q_END]]\n";
      continue;
    }
  }

  return result;
}

// --- Blok İşleme ---

function processBlock(
  blockStr: string,
  questionNo: number,
  templateType: TemplateType
): ProcessedQuestion {
  let lines = blockStr.split(/\r?\n/).map((l) => l.trim());

  // Çözüm kutusu tespiti
  const isSolution = /^\s*Çözüm\s*:?/i.test(lines[0]);
  if (isSolution) {
    lines[0] = lines[0].replace(/^\s*Çözüm\s*:?\s*/i, "");
    lines = lines.filter((l) => l.length > 0);
  }

  // Soru numarası ekleme
  if (!isSolution) {
    if (/^\d+/.test(lines[0])) {
      lines[0] = lines[0].replace(/^\d+[.\s]*/, `${questionNo}.\t`);
    } else {
      lines[0] = `${questionNo}.\t${lines[0]}`;
    }
  }

  // Cevap satırını soru kökü altına taşı
  lines = moveCevapAfterKok(lines);

  // Word fix + tab standardı
  lines = wordFixAndTabs(lines);

  // Şık gruplama
  lines = groupOptions(lines);

  // Satır bazlı metin işleme + stil atama
  const processedLines: ProcessedLine[] = [];
  const allFractions: FractionDef[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // [TAB] → \t
    line = line.replace(/\[TAB\]/gi, "\t");

    // Parantez içi diakritik temizliği
    line = cleanParenthesisDiacritics(line);

    // Şık tab düzeltme
    if (!line.includes("~")) {
      line = line.replace(/^([A-Ea-e])\)\s*/, "$1)\t");
    }

    // Romen rakamları
    if (
      templateType === "KD_HGS" ||
      templateType === "KD_EXTRA_HSU" ||
      templateType === "KD_DNM" ||
      templateType === "TO_TAR_TSK"
    ) {
      line = line.replace(/^([IVXivx]+)\.\s+/, "\t$1.\t");
    }

    // Cevap satırı dönüşümü
    line = line.replace(/^Cevap\s*[:.]?\s*([A-Ea-e]_.*)$/i, "$1");
    line = line.replace(
      /^Cevap\s*[:.]?\s*([A-Ea-e])\s*$/i,
      "$1_Kazanım_Zorluk"
    );

    // Matematik işleme
    line = applyAllMathProcessing(line);

    // TDK şapka düzeltmeleri
    line = applyTdkCorrections(line);

    // ** temizle (bold marker)
    const cleanLine = line.replace(/\*\*/g, "").replace(/¬/g, "");

    // Stil belirleme
    const styleKey = determineStyle(cleanLine, isSolution, templateType);
    const isBold = line.includes("**");

    // Kesir tespiti
    const fractions = detectFractions(cleanLine, i, isBold, isSolution);
    allFractions.push(...fractions);

    processedLines.push({
      text: cleanLine,
      styleKey,
      isBold,
    });
  }

  return {
    questionNumber: questionNo,
    isSolution,
    lines: processedLines,
    fractions: allFractions,
  };
}

// --- Cevap Satırı Taşıma ---

function moveCevapAfterKok(lines: string[]): string[] {
  let qIdx = -1;
  let aIdx = -1;

  for (let k = 0; k < lines.length; k++) {
    const clean = lines[k].replace(/\*\*/g, "").trim();
    // SEN ÇÖZ ve CEVAP satırlarını atla
    if (!/^(SEN\s*ÇÖZ|CEVAP)/i.test(clean)) {
      if (
        /(\?|:)\s*$/.test(clean) ||
        /(bulunuz|gösteriniz|hesaplayınız|belirleyiniz|yazınız|söyleyiniz)\.?\s*$/i.test(
          clean
        )
      ) {
        qIdx = k;
      }
    }
    if (/^(\*\*\s*)?Cevap/i.test(lines[k]) || /^CEVAP/.test(lines[k])) {
      aIdx = k;
    }
  }

  if (qIdx !== -1 && aIdx !== -1 && aIdx > qIdx) {
    const aLine = lines.splice(aIdx, 1)[0];
    lines.splice(qIdx + 1, 0, aLine);
  }

  return lines;
}

// --- Word Fix + Tab Standardı ---

function wordFixAndTabs(lines: string[]): string[] {
  const result = [...lines];

  for (let z = 0; z < result.length; z++) {
    result[z] = result[z].trim();

    // ~ veya [[ içeren satırlara dokunma
    if (result[z].includes("~") || result[z].includes("[[")) continue;

    // A), A ) → A)\t
    if (/^\s*([A-Ea-e])\s*\)\s*/.test(result[z])) {
      result[z] = result[z].replace(/^\s*([A-Ea-e])\s*\)\s*/, "$1)\t");
    }

    // Yapışık şıkları ayır: "A)\tMetin B) Metin" → ayrı satırlar
    if (/^[A-Ea-e]\)/.test(result[z])) {
      const splitLine = result[z].replace(
        /(\s|\t)([B-Eb-e])\s*\)\s*/g,
        "\n$2)\t"
      );
      if (splitLine.includes("\n")) {
        const parts = splitLine
          .split("\n")
          .map((p) => {
            let cp = p.trim();
            if (/^([A-Ea-e])\)\s+/.test(cp)) {
              cp = cp.replace(/^([A-Ea-e])\)\s+/, "$1)\t");
            } else if (/^([A-Ea-e])\)(?![	])/.test(cp)) {
              cp = cp.replace(/^([A-Ea-e])\)/, "$1)\t");
            }
            return cp;
          })
          .filter((p) => p.length > 0);

        result.splice(z, 1, ...parts);
        z += parts.length - 1;
      }
    }
  }

  return result;
}

// --- Şık Gruplama ---

function groupOptions(lines: string[]): string[] {
  const result = [...lines];

  const optIdx: number[] = [];
  for (let o = 0; o < result.length; o++) {
    if (/^[A-Ea-e]\)/.test(result[o])) optIdx.push(o);
  }

  // 5'li şık gruplama
  if (optIdx.length === 5) {
    const opts: string[] = [];
    let isComplex = false;
    for (const idx of optIdx) {
      const content = result[idx];
      if (/[{}[\]/\\π\u03C0\u221A]/.test(content) || content.includes("~"))
        isComplex = true;
      opts.push(
        content.replace(/^\s*[A-Ea-e][).]\s+/, "").replace(/\s+$/, "")
      );
    }
    if (!isComplex) {
      const avgLen = opts.join("").length / 5;
      const h = ["A) ", "B) ", "C) ", "D) ", "E) "];
      if (avgLen <= 5) {
        result.splice(
          optIdx[0],
          5,
          h.map((hdr, i) => hdr + opts[i]).join(" ~ ")
        );
      } else if (avgLen <= 12) {
        result.splice(
          optIdx[0],
          5,
          h[0] + opts[0] + " ~ " + h[1] + opts[1] + " ~ " + h[2] + opts[2],
          "~ " + h[3] + opts[3] + " ~ " + h[4] + opts[4] + " ~"
        );
      }
    }
  }
  // 4'lü ve 3'lü şık gruplama
  else if (optIdx.length === 4 || optIdx.length === 3) {
    const opts: string[] = [];
    let isComplex = false;
    for (const idx of optIdx) {
      const content = result[idx];
      if (/[{}[\]/\\π\u03C0\u221A]/.test(content) || content.includes("~"))
        isComplex = true;
      opts.push(
        content.replace(/^\s*[A-Ea-e][).]\s+/, "").replace(/\s+$/, "")
      );
    }
    if (!isComplex && opts.join("").length / optIdx.length <= 10) {
      const h = ["A) ", "B) ", "C) ", "D) "];
      let rowStr = "";
      for (let r = 0; r < optIdx.length; r++) {
        rowStr +=
          h[r] + opts[r] + (r === optIdx.length - 1 ? "" : " ~ ");
      }
      result.splice(optIdx[0], optIdx.length, rowStr);
    }
  }

  return result;
}

// --- Parantez İçi Diakritik Temizliği ---

function cleanParenthesisDiacritics(text: string): string {
  let r = text;
  r = r.replace(
    /\(([A-Za-z0-9])[ÂÀÁÃÄâàáãä]([A-Za-z0-9])\)/g,
    "($1A$2)"
  );
  r = r.replace(
    /\(([A-Za-z0-9])[ÊÈÉËêèéë]([A-Za-z0-9])\)/g,
    "($1E$2)"
  );
  r = r.replace(
    /\(([A-Za-z0-9])[ÎÏİÍÌîïıíì]([A-Za-z0-9])\)/g,
    "($1I$2)"
  );
  r = r.replace(
    /\(([A-Za-z0-9])[ÔÖÒÓÕôöòóõ]([A-Za-z0-9])\)/g,
    "($1O$2)"
  );
  r = r.replace(
    /\(([A-Za-z0-9])[ÛÜÙÚûüùú]([A-Za-z0-9])\)/g,
    "($1U$2)"
  );
  return r;
}

// --- Stil Belirleme ---

function determineStyle(
  line: string,
  isSolution: boolean,
  _templateType: TemplateType
): keyof StyleMapping {
  if (isSolution) return "cozum";

  const isEquation = /[+\-=><]/.test(line) && !/^\d+\./.test(line);

  // Romen rakamları
  if (/^\s*[IVXivx]+\./.test(line)) return "romenRakam";

  // Soru numarası
  if (/^\d+/.test(line) && !isEquation) {
    const isStemEnd =
      /(\?|:)\s*$/.test(line) ||
      /(aşağıdakilerden|hangisidir|nedir|kaçtır|göre|bulunuz|belirleyiniz|hesaplayınız)\.?\s*$/i.test(
        line
      );
    return isStemEnd ? "soruNumarasiBold" : "soruNumarasi";
  }

  // Şıklar
  if (/^[A-E][\s)]/.test(line) || /^~\s*[A-E][\s)]/.test(line)) {
    const optCount = (line.match(/[A-E][\s)]/g) || []).length;
    if (optCount >= 3 || line.includes("~")) return "sikTamBlok";
    if (optCount === 2) return "sikCiftli";
    return "sikTekli";
  }

  // Cevap/Kazanım
  if (/^[A-Ea-e]_/.test(line) || line.includes("Kazanım_Zorluk"))
    return "cevapKazanim";

  // Soru kökü ifadeleri
  if (line.includes("Buna göre") || /(\?|:)\s*$/.test(line))
    return "soruKoku";

  // Varsayılan
  return "normalMetin";
}
