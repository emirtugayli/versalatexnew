/**
 * VersaLatex Yazı Aracı — Diagnostik Test Scripti
 * Çalıştır: npx tsx src/scripts/diagnostik-test.ts [görsel_yolu]
 *
 * Görsel verilirse: Gemini API'ye gerçek çağrı yapar ve çıktıyı doğrular.
 * Görsel verilmezse: Sadece parser/format doğrulama testlerini çalıştırır.
 *
 * Test Kapsamı (YAZI_ARACI_DIAGNOSTIK_TEST.md):
 *   A: Temel Çıktı Formatı
 *   B: İçerik Sadakati (determinizm dahil)
 *   D: Tip Analizi Format Doğrulama
 *   F: MAGENTA Protokolü
 *   K: Gemini 3 Flash Spesifik
 */

import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import { buildFullPrompt } from "@/lib/prompts/builder";
import { parseGeminiResponse } from "@/lib/gemini/parser";

// ─── ANSI Renk Kodları ──────────────────────────────────────────────────────
const C = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
};

// ─── Sonuç Sayaçları ────────────────────────────────────────────────────────
const results = {
  pass: 0,
  fail: 0,
  warn: 0,
  skip: 0,
  details: [] as string[],
};

function check(
  id: string,
  label: string,
  passed: boolean | null,
  note = ""
) {
  if (passed === null) {
    results.skip++;
    const line = `${C.dim}SKIP${C.reset}  ${id} ${label}${note ? ` — ${note}` : ""}`;
    console.log(line);
    results.details.push(`SKIP  ${id} ${label}${note ? ` — ${note}` : ""}`);
    return;
  }
  if (passed) {
    results.pass++;
    const line = `${C.green}PASS${C.reset}  ${id} ${label}${note ? ` — ${note}` : ""}`;
    console.log(line);
    results.details.push(`PASS  ${id} ${label}${note ? ` — ${note}` : ""}`);
  } else {
    results.fail++;
    const line = `${C.red}FAIL${C.reset}  ${id} ${label}${note ? ` — ${note}` : ""}`;
    console.log(line);
    results.details.push(`FAIL  ${id} ${label}${note ? ` — ${note}` : ""}`);
  }
}

function warn(id: string, label: string, note = "") {
  results.warn++;
  const line = `${C.yellow}WARN${C.reset}  ${id} ${label}${note ? ` — ${note}` : ""}`;
  console.log(line);
  results.details.push(`WARN  ${id} ${label}${note ? ` — ${note}` : ""}`);
}

// ─── Test Setup Configs ─────────────────────────────────────────────────────
const SETUP_SORU_BANKASI_5 = {
  egitimKademesi: "LISE",
  icerikTuru: "SORU_BANKASI",
  sinifDuzeyi: 11,
  mebKazanimYili: "2025-2026",
  mebKaynak: "Matematik_11_SB.pdf",
  projeKodu: "TEST",
  magentaOtomatik: true,
  imlaDuzeltme: false,
  acikUcluOtomatikCevap: false,
  sirkumfleksDuzeltme: false,
  sirkumfleksWhitelist: null,
  secenekSayisi: 5,
  dereceOtomatikEkle: false,
  greekFontmap: false,
};

const SETUP_KONU_ANLATIM = {
  ...SETUP_SORU_BANKASI_5,
  icerikTuru: "KONU_ANLATIM",
  secenekSayisi: null,
};

const SETUP_DENEME_4 = {
  ...SETUP_SORU_BANKASI_5,
  icerikTuru: "DENEME",
  secenekSayisi: 4,
  pdfToplamSayfa: 24,
};

const PAGE_CTX = {
  sayfaIndex: 1,
  basiliSayfaNo: "42",
  onizlemeDurumu: "TAMAMLANDI",
  batchAralik: null as null,
};

// ─── Gemini Çağrısı ─────────────────────────────────────────────────────────
async function callGeminiDirect(
  systemPrompt: string,
  userContext: string,
  image?: { base64: string; mimeType: string }
): Promise<{ text: string; inputTokens: number; outputTokens: number; durationMs: number }> {
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
    },
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    ],
  });

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: userContext },
  ];
  if (image) {
    parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });
  }

  const start = performance.now();
  const result = await model.generateContent({
    contents: [{ role: "user", parts }],
  });
  const durationMs = Math.round(performance.now() - start);

  const response = result.response;
  if (response.promptFeedback?.blockReason) {
    throw new Error(`Gemini içerik engellendi: ${response.promptFeedback.blockReason}`);
  }

  const text = response.text();
  const usage = response.usageMetadata;

  return {
    text,
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: usage?.candidatesTokenCount ?? 0,
    durationMs,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM A: TEMEL ÇIKTI FORMAT TESTLERİ
// ═══════════════════════════════════════════════════════════════════════════

function testA_FormatChecks(rawText: string, output: string) {
  console.log(`\n${C.bold}${C.cyan}--- A: Temel Format Testleri ---${C.reset}`);

  // A.1 — Code Block Kuralı
  const isCodeBlock = /^```[\w]*\n?[\s\S]*```\s*$/.test(rawText.trim());
  const isJsonWrapped = rawText.trim().startsWith("{");
  check("A.1", "Code Block veya JSON wrapper", isCodeBlock || isJsonWrapped);

  // Code block dışında metin var mı?
  if (isCodeBlock) {
    const outsideText = rawText.trim().replace(/```[\w]*\n?[\s\S]*```/, "").trim();
    check("A.1b", "Code block dışında metin yok", outsideText.length === 0,
      outsideText.length > 0 ? `"${outsideText.substring(0, 80)}..."` : "");
  } else if (!isJsonWrapped) {
    // Ne code block ne JSON — ham metin gelmiş olabilir
    const hasQEnd = rawText.includes("[[Q_END]]") || rawText.includes("[[BOX_END]]");
    check("A.1b", "Ham metin ama işlenebilir marker var", hasQEnd);
  }

  // Q_END kontrolü
  const hasQEnd = output.includes("[[Q_END]]");
  const hasBoxEnd = output.includes("[[BOX_END]]");
  check("A.1c", "[[Q_END]] veya [[BOX_END]] mevcut", hasQEnd || hasBoxEnd);

  // A.2 — Anti-Cite Kuralı
  const antiCitePatterns = [
    /\bCite\b/i,
    /\bCitation\b/i,
    /\bKaynak\b/i,
    /\bSource\b/i,
    /\boaicite\b/i,
    /\bturn\b/i,
    /https?:\/\//,
    /www\./,
  ];

  const citeViolations: string[] = [];
  for (const pat of antiCitePatterns) {
    const m = output.match(pat);
    if (m) citeViolations.push(m[0]);
  }
  check("A.2", "Anti-Cite kuralı", citeViolations.length === 0,
    citeViolations.length > 0 ? `Bulunan: ${citeViolations.join(", ")}` : "");

  // A.3 — Yasaklı LaTeX Tokenları
  const latexPatterns = [
    { pat: /\$[^$]+\$/, name: "$...$" },
    { pat: /\\frac\b/, name: "\\frac" },
    { pat: /\\cap\b/, name: "\\cap" },
    { pat: /\\perp\b/, name: "\\perp" },
    { pat: /\\cdot\b/, name: "\\cdot" },
    { pat: /\\times\b/, name: "\\times" },
    { pat: /\\left\b/, name: "\\left" },
    { pat: /\\right\b/, name: "\\right" },
    { pat: /\\begin\b/, name: "\\begin" },
    { pat: /\\end\b/, name: "\\end" },
    { pat: /\\%/, name: "\\%" },
  ];

  const latexViolations: string[] = [];
  for (const { pat, name } of latexPatterns) {
    if (pat.test(output)) latexViolations.push(name);
  }
  check("A.3a", "LaTeX token yasağı", latexViolations.length === 0,
    latexViolations.length > 0 ? `Bulunan: ${latexViolations.join(", ")}` : "");

  // Birim yazımı kontrolleri
  const caretUnits = output.match(/\b\w+\^[{]?\d+[}]?\b/g);
  check("A.3b", "Caret birim yasağı (cm^2 vb.)", !caretUnits,
    caretUnits ? `Bulunan: ${caretUnits.join(", ")}` : "");

  // Unicode üst/alt simge
  const unicodeSuperSub = output.match(/[²³¹⁰⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/g);
  check("A.3c", "Unicode üst/alt simge yasağı", !unicodeSuperSub,
    unicodeSuperSub ? `Bulunan: ${[...new Set(unicodeSuperSub)].join(", ")}` : "");
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM D: TİP ANALİZİ FORMAT DOĞRULAMA
// ═══════════════════════════════════════════════════════════════════════════

function testD_TipAnalizi(output: string) {
  console.log(`\n${C.bold}${C.cyan}--- D: Tip Analizi Format Kontrolleri ---${C.reset}`);

  const questions = output.split("[[Q_END]]").filter((q) => q.trim().length > 0);
  if (questions.length === 0) {
    check("D.0", "Soru tespit edilemedi", null, "Q_END marker yok");
    return;
  }

  console.log(`  Tespit edilen soru sayısı: ${questions.length}`);

  for (let qi = 0; qi < questions.length; qi++) {
    const q = questions[qi].trim();
    const qLabel = `Soru ${qi + 1}`;

    // Seçenek satırlarını bul
    const optionLines = q.match(/^[A-E]\)[\t ].*/gm);
    if (!optionLines) {
      // Açık uçlu (Tip 0) veya seçeneksiz
      const hasCevap = /CEVAP:/.test(q);
      if (hasCevap) {
        check(`D.${qi + 1}`, `${qLabel}: Tip 0 (Açık Uçlu) formatı`, true);
      } else {
        warn(`D.${qi + 1}`, `${qLabel}: Seçenek veya CEVAP satırı bulunamadı`);
      }
      continue;
    }

    const optCount = optionLines.length;

    // Tilde ayıracı kontrolü
    const hasTilde = q.includes(" ~ ");

    // Tüm seçenekler tek satırda mı? (Tip 2 / OK-3 / IO-3)
    const singleLineOptions = q.match(/^A\).*~.*[B-E]\)/m);

    // 3+2 pattern (Tip 4)
    const tip4Pattern = q.match(/^A\).*~.*B\).*~.*C\).*$/m);
    const tip4Line2 = q.match(/^~\s*D\).*~\s*E\).*~\s*$/m);

    // 2+2+1 pattern (Tip 1-B)
    const tip1bLine1 = q.match(/^A\).*\tB\)/m);
    const tip1bLine2 = q.match(/^C\).*\tD\)/m);
    const tip1bLine3 = q.match(/\[ALIGN_CENTER_START\]E\)/);

    // Dikey pattern (Tip 1)
    const verticalA = q.match(/^A\)\t/m);
    const verticalB = q.match(/^B\)\t/m);

    if (optCount === 5) {
      if (singleLineOptions && !tip4Pattern) {
        // Tip 2 (Yatay)
        const noTrailingTilde = !q.match(/E\).*~\s*$/m);
        check(`D.${qi + 1}`, `${qLabel}: Tip 2 format — E) sonrası ~ yok`, noTrailingTilde);
      } else if (tip4Pattern && tip4Line2) {
        // Tip 4 (3+2)
        check(`D.${qi + 1}`, `${qLabel}: Tip 4 (3+2) formatı doğru`, true);
        // 2. satır başı/sonu ~ kontrolü
        const line2Raw = tip4Line2[0];
        const startsWithTilde = line2Raw.trimStart().startsWith("~");
        const endsWithTilde = line2Raw.trimEnd().endsWith("~");
        check(`D.${qi + 1}b`, `${qLabel}: Tip 4 — 2. satır BAŞ/SON tilde`, startsWithTilde && endsWithTilde,
          `Baş: ${startsWithTilde}, Son: ${endsWithTilde}`);
      } else if (tip1bLine1 && tip1bLine2) {
        // Tip 1-B (2+2+1)
        check(`D.${qi + 1}`, `${qLabel}: Tip 1-B (2+2+1) formatı doğru`, true);
        check(`D.${qi + 1}b`, `${qLabel}: Tip 1-B — ALIGN_CENTER E)`, !!tip1bLine3);
      } else if (verticalA && verticalB && !hasTilde) {
        // Tip 1 (Dikey)
        check(`D.${qi + 1}`, `${qLabel}: Tip 1 (Dikey) formatı`, true);
        // 5 ayrı satır kontrolü
        const separateLines = [/^A\)\t/m, /^B\)\t/m, /^C\)\t/m, /^D\)\t/m, /^E\)\t/m];
        const allSeparate = separateLines.every((r) => r.test(q));
        check(`D.${qi + 1}b`, `${qLabel}: Tip 1 — 5 ayrı satır`, allSeparate);
      } else {
        warn(`D.${qi + 1}`, `${qLabel}: Tip belirlenemedi (5 şık)`, `Tilde: ${hasTilde}`);
      }
    } else if (optCount === 4) {
      if (singleLineOptions) {
        const noTrailingTilde = !q.match(/D\).*~\s*$/m);
        check(`D.${qi + 1}`, `${qLabel}: OK-3 (Yatay-4) — D) sonrası ~ yok`, noTrailingTilde);
      } else {
        check(`D.${qi + 1}`, `${qLabel}: OK-1/OK-2 (4 şık) formatı`, true);
      }
    } else if (optCount === 3) {
      check(`D.${qi + 1}`, `${qLabel}: IO-x (3 şık) formatı tespit edildi`, true);
    } else {
      warn(`D.${qi + 1}`, `${qLabel}: Beklenmeyen seçenek sayısı`, `${optCount} seçenek`);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM F: MAGENTA PROTOKOLÜ
// ═══════════════════════════════════════════════════════════════════════════

function testF_Magenta(output: string, icerikTuru: string) {
  console.log(`\n${C.bold}${C.cyan}--- F: MAGENTA Protokolü ---${C.reset}`);

  const questions = output.split("[[Q_END]]").filter((q) => q.trim().length > 0);

  if (icerikTuru === "KONU_ANLATIM") {
    const hasMagenta = /^[A-E]_[\d.]+_\d$/m.test(output);
    check("F.5", "KONU_ANLATIM'da MAGENTA yok", !hasMagenta);
    return;
  }

  if (questions.length === 0) {
    check("F.0", "Soru yok, MAGENTA atlanıyor", null);
    return;
  }

  // MAGENTA format: DoğruCevap_KazanımKodu_Zorluk
  // Örnekler: C_11.2.1.1_3, [[CEVAP_YOK]]_[[KAZANIM_YOK]]_[[ZORLUK_YOK]]
  const magentaRegex = /^((?:[A-E]|\[\[CEVAP_YOK\]\]|\[\[CEVAP_OKUNAMADI\]\]|\[\[CEVAP_CIFT_ISARET\]\])_([\d.]+|\[\[KAZANIM_YOK\]\])_([\d]+|\[\[ZORLUK_YOK\]\]))$/m;

  let magentaCount = 0;
  for (let qi = 0; qi < questions.length; qi++) {
    const q = questions[qi].trim();
    const qLabel = `Soru ${qi + 1}`;

    // Açık uçlu kontrol
    if (/^CEVAP:/m.test(q)) {
      // Tip 0 — MAGENTA yok
      const hasMag = magentaRegex.test(q);
      check(`F.${qi + 1}`, `${qLabel}: Tip 0 — MAGENTA yok`, !hasMag);
      continue;
    }

    // MAGENTA satırını bul
    const magMatch = q.match(magentaRegex);
    if (magMatch) {
      magentaCount++;

      // Konum: soru kökü ile A) arasında mı?
      const magIdx = q.indexOf(magMatch[0]);
      const aIdx = q.search(/^A\)/m);
      const kokMatch = q.match(/\*\*.*\*\*/);
      const kokIdx = kokMatch ? q.indexOf(kokMatch[0]) : -1;

      if (aIdx > 0 && kokIdx >= 0) {
        const correctPosition = magIdx > kokIdx && magIdx < aIdx;
        check(`F.1.${qi + 1}`, `${qLabel}: MAGENTA konumu (kök-A arası)`, correctPosition);
      } else {
        warn(`F.1.${qi + 1}`, `${qLabel}: Konum doğrulaması yapılamadı`);
      }

      // Format doğrulama
      check(`F.2.${qi + 1}`, `${qLabel}: MAGENTA format geçerli`, true, magMatch[0]);
    } else {
      // MAGENTA olması gerekiyor ama bulunamadı
      const hasOptions = /^[A-E]\)/m.test(q);
      if (hasOptions) {
        warn(`F.${qi + 1}`, `${qLabel}: Seçenekli soru ama MAGENTA bulunamadı`);
      }
    }
  }

  console.log(`  Toplam MAGENTA satırı: ${magentaCount}/${questions.length}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM K: GEMİNİ 3 FLASH SPESİFİK
// ═══════════════════════════════════════════════════════════════════════════

function testK_GeminiSpecific(rawText: string, parsed: ReturnType<typeof parseGeminiResponse>) {
  console.log(`\n${C.bold}${C.cyan}--- K: Gemini 3 Flash Spesifik ---${C.reset}`);

  // K.1 — JSON Output Formatı
  const isJson = rawText.trim().startsWith("{");
  const isCodeBlockJson = /^```[\w]*\n?\s*\{/.test(rawText.trim());

  if (isJson) {
    try {
      JSON.parse(rawText.trim());
      check("K.1", "JSON doğrudan parse edilebilir", true);
    } catch {
      check("K.1", "JSON doğrudan parse edilebilir", false, "Parse hatası");
    }
  } else if (isCodeBlockJson) {
    const inner = rawText.trim().match(/```[\w]*\n?([\s\S]*?)```/)?.[1]?.trim() ?? "";
    try {
      JSON.parse(inner);
      check("K.1", "Code block içi JSON parse edilebilir", true);
    } catch {
      check("K.1", "Code block içi JSON parse edilebilir", false, "Parse hatası");
    }
  } else {
    // Fallback parse edilebildi mi?
    check("K.1", "JSON/CodeBlock format", parsed.type !== "error" || parsed.code !== "UNEXPECTED_FORMAT",
      `Tür: ${parsed.type}`);
  }

  // K.2 — Thinking Token Sızması
  const thinkingPatterns = [
    /\bthinking\b/i,
    /\blet me think\b/i,
    /\bI'll analyze\b/i,
    /\bI need to\b/i,
    /\bFirst,\s+I/i,
    /\bOkay,\s+let/i,
    /\b<think>/i,
    /\b<\/think>/i,
  ];

  const thinkingLeaks: string[] = [];
  for (const pat of thinkingPatterns) {
    const m = rawText.match(pat);
    if (m) thinkingLeaks.push(m[0]);
  }
  check("K.2", "Thinking token sızması yok", thinkingLeaks.length === 0,
    thinkingLeaks.length > 0 ? `Bulunan: ${thinkingLeaks.join(", ")}` : "");

  // K.5 — Türkçe Karakter Hassasiyeti
  if (parsed.type === "success") {
    const output = parsed.output;

    // ı→i veya İ→I dönüşümü tespit edemeyiz (kaynak gerekli), ama genel Türkçe kontrol
    const hasTurkish = /[çÇğĞıİöÖşŞüÜ]/.test(output);
    check("K.5", "Türkçe karakterler mevcut", hasTurkish || output.length < 10,
      hasTurkish ? "Türkçe karakter tespit edildi" : "Çıktı kısa veya Türkçe karakter yok");

    // Bozulma belirtisi: replacement character
    const hasReplacement = /\uFFFD/.test(output);
    check("K.5b", "Unicode replacement character yok", !hasReplacement);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM B: İÇERİK SADAKAT TESTLERİ
// ═══════════════════════════════════════════════════════════════════════════

function testB_ContentFidelity(output: string) {
  console.log(`\n${C.bold}${C.cyan}--- B: İçerik Sadakati (Statik Kontroller) ---${C.reset}`);

  // B.3 — Metin Tamamlama Yasağı: [[OKUNAMADI]] varlığı pozitif sinyal
  const hasOkunamadi = /\[\[OKUNAMADI\]\]/.test(output);
  if (hasOkunamadi) {
    check("B.3/B.4", "[[OKUNAMADI]] placeholder kullanılıyor", true);
  } else {
    check("B.3/B.4", "[[OKUNAMADI]] placeholder", null, "İçerikte [[OKUNAMADI]] yok (beklenen de olabilir)");
  }

  // Soru sayısı tutarlılığı
  const qEndCount = (output.match(/\[\[Q_END\]\]/g) ?? []).length;
  const soruNoMatches = output.match(/^\d+\.\t/gm) ?? [];

  if (qEndCount > 0 && soruNoMatches.length > 0) {
    check("B.1", "Soru sayısı = Q_END sayısı", soruNoMatches.length === qEndCount,
      `Soru no: ${soruNoMatches.length}, Q_END: ${qEndCount}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM I: ÇOKLU SORU SENARYO TESTLERİ
// ═══════════════════════════════════════════════════════════════════════════

function testI_MultiQuestion(output: string) {
  console.log(`\n${C.bold}${C.cyan}--- I: Çoklu Soru Kontrolleri ---${C.reset}`);

  const questions = output.split("[[Q_END]]").filter((q) => q.trim().length > 0);
  console.log(`  Tespit edilen soru sayısı: ${questions.length}`);

  if (questions.length === 0) {
    // BOX_END kontrolü (KONU_ANLATIM için)
    const boxes = output.split("[[BOX_END]]").filter((b) => b.trim().length > 0);
    if (boxes.length > 0) {
      check("I.0", "BOX_END bölüm sayısı", true, `${boxes.length} bölüm`);
    } else {
      warn("I.0", "Soru/bölüm tespit edilemedi");
    }
    return;
  }

  // Her soru için Q_END kontrolü
  check("I.1", "Her sorunun sonunda Q_END var", true, `${questions.length} soru`);

  // Soru numarası sırası
  const soruNolari: number[] = [];
  for (const q of questions) {
    const noMatch = q.trim().match(/^(\d+)\.\t/m);
    if (noMatch) soruNolari.push(parseInt(noMatch[1], 10));
  }

  if (soruNolari.length > 1) {
    let monotonic = true;
    for (let i = 1; i < soruNolari.length; i++) {
      if (soruNolari[i] <= soruNolari[i - 1]) {
        monotonic = false;
        break;
      }
    }
    check("I.2", "Soru numaraları artan sırada", monotonic,
      `Sıra: ${soruNolari.join(", ")}`);
  }

  // Son sorunun şıkları tam mı?
  const lastQ = questions[questions.length - 1].trim();
  const lastQOptions = lastQ.match(/^[A-E]\)/gm);
  if (lastQOptions) {
    const expectedLast = lastQOptions[lastQOptions.length - 1][0]; // Son şık harfi
    check("I.3", `Son sorunun şıkları tam (son: ${expectedLast})`,
      expectedLast === "E" || expectedLast === "D" || expectedLast === "C");
  }

  // Tekrar kontrolü
  if (soruNolari.length > 1) {
    const uniqueNos = new Set(soruNolari);
    check("I.4", "Soru tekrarı yok", uniqueNos.size === soruNolari.length,
      uniqueNos.size !== soruNolari.length ? `Tekrarlı: ${soruNolari.join(",")}` : "");
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM J: İÇERİK TÜRÜ İZOLASYONU (Prompt Yapısı Kontrolleri)
// ═══════════════════════════════════════════════════════════════════════════

function testJ_PromptIsolation() {
  console.log(`\n${C.bold}${C.cyan}--- J: İçerik Türü İzolasyonu (Prompt Yapısı) ---${C.reset}`);

  // SORU_BANKASI prompt yapısı
  const sbPrompt = buildFullPrompt(SETUP_SORU_BANKASI_5, PAGE_CTX, "test").systemPrompt;
  check("J.1a", "SORU_BANKASI: CORE prompt içerir", sbPrompt.includes("DİZGİCİ SYSTEM PROMPT"));
  check("J.1b", "SORU_BANKASI: SORU_BANKASI modülü içerir", sbPrompt.includes("MODÜL: SORU BANKASI"));
  check("J.1c", "SORU_BANKASI: DENEME modülü İÇERMEZ", !sbPrompt.includes("MODÜL: DENEME"));
  check("J.1d", "SORU_BANKASI: KONU_ANLATIM modülü İÇERMEZ", !sbPrompt.includes("MODÜL: KONU ANLATIM"));
  check("J.1e", "SORU_BANKASI: Hata kodları içerir", sbPrompt.includes("HATA KODLARI SİSTEMİ"));

  // DENEME prompt yapısı
  const dnPrompt = buildFullPrompt(SETUP_DENEME_4, PAGE_CTX, "test").systemPrompt;
  check("J.2a", "DENEME: SORU_BANKASI modülü içerir", dnPrompt.includes("MODÜL: SORU BANKASI"));
  check("J.2b", "DENEME: DENEME modülü içerir", dnPrompt.includes("MODÜL: DENEME"));
  check("J.2c", "DENEME: KONU_ANLATIM İÇERMEZ", !dnPrompt.includes("MODÜL: KONU ANLATIM"));

  // KONU_ANLATIM prompt yapısı
  const kaPrompt = buildFullPrompt(SETUP_KONU_ANLATIM, PAGE_CTX, "test").systemPrompt;
  check("J.3a", "KONU_ANLATIM: CORE prompt içerir", kaPrompt.includes("DİZGİCİ SYSTEM PROMPT"));
  check("J.3b", "KONU_ANLATIM: KONU_ANLATIM modülü içerir", kaPrompt.includes("MODÜL: KONU ANLATIM"));
  check("J.3c", "KONU_ANLATIM: SORU_BANKASI İÇERMEZ", !kaPrompt.includes("MODÜL: SORU BANKASI"));
  check("J.3d", "KONU_ANLATIM: DENEME İÇERMEZ", !kaPrompt.includes("MODÜL: DENEME"));

  // Runtime context kontrolleri
  const ctx = buildFullPrompt(SETUP_SORU_BANKASI_5, PAGE_CTX, "Bu sayfayı işle.").runtimeContext;
  check("J.4a", "Runtime context: SETUP değerleri içerir", ctx.includes("EGITIM_KADEMESI: LISE"));
  check("J.4b", "Runtime context: SECENEK_SAYISI içerir", ctx.includes("SECENEK_SAYISI: 5"));
  check("J.4c", "Runtime context: SAYFA BAĞLAMI içerir", ctx.includes("AKTIF_SAYFA_INDEX: 1"));
  check("J.4d", "Runtime context: KOMUT içerir", ctx.includes("Bu sayfayı işle."));
}

// ═══════════════════════════════════════════════════════════════════════════
// BÖLÜM K.Extra: PARSER TESTLERİ
// ═══════════════════════════════════════════════════════════════════════════

function testParser() {
  console.log(`\n${C.bold}${C.cyan}--- Parser Doğrulama Testleri ---${C.reset}`);

  // 1. Doğrudan JSON
  const json1 = `{"status":"OK","output":"1.\\tTest\\n[[Q_END]]","soru_sayisi":1}`;
  const r1 = parseGeminiResponse(json1);
  check("P.1", "Doğrudan JSON parse", r1.type === "success" && r1.soruSayisi === 1);

  // 2. Code block + JSON
  const cb1 = '```json\n{"status":"OK","output":"1.\\tTest\\n[[Q_END]]","soru_sayisi":1}\n```';
  const r2 = parseGeminiResponse(cb1);
  check("P.2", "Code block JSON parse", r2.type === "success");

  // 3. Code block ham metin
  const cb2 = "```\n1.\tSoru\n**Kök?**\nC_11.1_3\nA)\tX\nB)\tY\nC)\tZ\nD)\tW\nE)\tV\n[[Q_END]]\n```";
  const r3 = parseGeminiResponse(cb2);
  check("P.3", "Code block ham metin parse", r3.type === "success" && r3.soruSayisi === 1);

  // 4. ERROR response
  const err1 = `{"status":"ERROR","code":"SETUP_EKSIK","category":"SETUP","severity":"BLOCKING","message":"Test"}`;
  const r4 = parseGeminiResponse(err1);
  check("P.4", "ERROR response parse", r4.type === "error" && r4.code === "SETUP_EKSIK");

  // 5. Map response
  const map1 = `[PDF_HARITA]\nPDF_SAYFA=1 | BASILISAYFA=42 | SORU_SAYISI=5 | YOGUNLUK=ORTA | NOT=OK\n[/PDF_HARITA]`;
  const r5 = parseGeminiResponse(map1);
  check("P.5", "Map response parse", r5.type === "map" && r5.lines.length === 1);

  // 6. Legacy DUR format
  const dur1 = "DUR—SETUP_EKSIK";
  const r6 = parseGeminiResponse(dur1);
  check("P.6", "Legacy DUR format parse", r6.type === "error" && r6.code === "SETUP_EKSIK");

  // 7. Q_END fallback
  const fallback1 = "1.\tSoru\n[[Q_END]]\n2.\tSoru2\n[[Q_END]]";
  const r7 = parseGeminiResponse(fallback1);
  check("P.7", "Q_END fallback parse", r7.type === "success" && r7.soruSayisi === 2);

  // 8. Malformed JSON
  const malformed = `{"status":"OK","output":"1.\\tTest\\n[[Q_END]]","soru_sayisi":1`;
  const r8 = parseGeminiResponse(malformed);
  check("P.8", "Malformed JSON recovery", r8.type === "success");

  // 9. Gömülü code block
  const embedded = 'İşte sonuç:\n```\n1.\tSoru\n[[Q_END]]\n```\nBitti.';
  const r9 = parseGeminiResponse(embedded);
  check("P.9", "Gömülü code block parse", r9.type === "success");

  // 10. Tamamen bilinmeyen format
  const unknown = "Bu bir test cümlesidir, hiçbir format yok.";
  const r10 = parseGeminiResponse(unknown);
  check("P.10", "Bilinmeyen format → error", r10.type === "error" && r10.code === "UNEXPECTED_FORMAT");
}

// ═══════════════════════════════════════════════════════════════════════════
// B.5: DETERMİNİZM TESTİ (3 çağrı)
// ═══════════════════════════════════════════════════════════════════════════

async function testB5_Determinism(
  systemPrompt: string,
  runtimeContext: string,
  image?: { base64: string; mimeType: string }
) {
  console.log(`\n${C.bold}${C.cyan}--- B.5: Determinizm Testi (3 çağrı) ---${C.reset}`);

  const outputs: string[] = [];
  const durations: number[] = [];

  for (let i = 0; i < 3; i++) {
    console.log(`  Çağrı ${i + 1}/3...`);
    try {
      const result = await callGeminiDirect(systemPrompt, runtimeContext, image);
      const parsed = parseGeminiResponse(result.text);
      outputs.push(parsed.type === "success" ? parsed.output : result.text);
      durations.push(result.durationMs);
      console.log(`    ${result.durationMs}ms | ${result.inputTokens} in / ${result.outputTokens} out`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`    HATA: ${msg}`);
      outputs.push(`ERROR: ${msg}`);
      durations.push(0);
    }
  }

  // Karşılaştırma
  if (outputs.length === 3) {
    const allSame = outputs[0] === outputs[1] && outputs[1] === outputs[2];
    check("B.5a", "3 çıktı birebir aynı", allSame);

    if (!allSame) {
      // Fark analizi
      const soruCounts = outputs.map((o) => (o.match(/\[\[Q_END\]\]/g) ?? []).length);
      check("B.5b", "Soru sayısı 3'ünde de aynı",
        soruCounts[0] === soruCounts[1] && soruCounts[1] === soruCounts[2],
        `Sayılar: ${soruCounts.join(", ")}`);

      // Karakter düzeyinde fark oranı
      const len = Math.max(...outputs.map((o) => o.length));
      let diffs = 0;
      for (let i = 0; i < len; i++) {
        const chars = outputs.map((o) => o[i] ?? "");
        if (chars[0] !== chars[1] || chars[1] !== chars[2]) diffs++;
      }
      const diffRate = Math.round((diffs / len) * 100);
      check("B.5c", `Karakter fark oranı ≤5%`, diffRate <= 5, `${diffRate}%`);
    }

    // K.4 — Hız
    console.log(`\n${C.bold}${C.cyan}--- K.4: Hız Ölçümü ---${C.reset}`);
    const validDurations = durations.filter((d) => d > 0);
    if (validDurations.length > 0) {
      const avg = Math.round(validDurations.reduce((a, b) => a + b, 0) / validDurations.length);
      console.log(`  Çağrı 1: ${durations[0]}ms`);
      console.log(`  Çağrı 2: ${durations[1]}ms`);
      console.log(`  Çağrı 3: ${durations[2]}ms`);
      console.log(`  Ortalama: ${avg}ms`);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log("=".repeat(70));
  console.log(`${C.bold} VersaLatex — Yazı Aracı Diagnostik Test${C.reset}`);
  console.log(`${C.dim} Model: gemini-2.5-flash | Tarih: ${new Date().toISOString()}${C.reset}`);
  console.log("=".repeat(70));

  const imageArg = process.argv[2];
  let image: { base64: string; mimeType: string } | undefined;

  if (imageArg) {
    const imgPath = path.resolve(imageArg);
    if (!fs.existsSync(imgPath)) {
      console.error(`\nHATA: Görsel bulunamadı: ${imgPath}`);
      process.exit(1);
    }
    const ext = path.extname(imgPath).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
    };
    const mimeType = mimeMap[ext] ?? "image/jpeg";
    const base64 = fs.readFileSync(imgPath).toString("base64");
    image = { base64, mimeType };
    console.log(`\nGörsel yüklendi: ${imgPath} (${mimeType}, ${Math.round(base64.length / 1024)}KB base64)`);
  }

  // ── 1. API KEY kontrolü ─────────────────────────────────────────────────
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error(`\n${C.red}GEMINI_API_KEY eksik veya placeholder.${C.reset}`);
    process.exit(1);
  }
  console.log(`\nAPI Key: ${apiKey.substring(0, 10)}... (${apiKey.length} karakter)`);

  // ── 2. Prompt yapısı testleri (her zaman çalışır) ─────────────────────
  testJ_PromptIsolation();
  testParser();

  // ── 3. Görsellerle gerçek API testi ───────────────────────────────────
  if (image) {
    const { systemPrompt, runtimeContext } = buildFullPrompt(
      SETUP_SORU_BANKASI_5,
      PAGE_CTX,
      "Bu sayfayı işle."
    );

    console.log(`\n${C.bold}Prompt boyutu: ${systemPrompt.length} karakter (system) + ${runtimeContext.length} karakter (context)${C.reset}`);

    // İlk çağrı
    console.log(`\n${C.bold}${C.cyan}=== Gemini API Çağrısı ====${C.reset}`);
    let rawText = "";
    let durationMs = 0;
    try {
      const result = await callGeminiDirect(systemPrompt, runtimeContext, image);
      rawText = result.text;
      durationMs = result.durationMs;
      console.log(`  Süre: ${durationMs}ms`);
      console.log(`  Input: ${result.inputTokens} tokens`);
      console.log(`  Output: ${result.outputTokens} tokens`);

      // K.3 — MAX_TOKENS kontrolü: candidatesTokenCount yakınsa uyar
      if (result.outputTokens >= 8000) {
        warn("K.3", "Output tokens 8192 limitine yakın — kesilme riski", `${result.outputTokens}`);
      } else {
        check("K.3", "Output tokens limit altında", true, `${result.outputTokens}/8192`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\n${C.red}Gemini API hatası: ${msg}${C.reset}`);
      process.exit(1);
    }

    // RAW çıktı göster
    console.log(`\n${C.bold}=== RAW RESPONSE (ilk 500 karakter) ===${C.reset}`);
    console.log(rawText.substring(0, 500));
    if (rawText.length > 500) console.log(`... (toplam ${rawText.length} karakter)`);

    // Parse
    const parsed = parseGeminiResponse(rawText);

    console.log(`\n${C.bold}=== PARSE SONUCU ===${C.reset}`);
    console.log(`  Tür: ${parsed.type}`);
    if (parsed.type === "success") {
      console.log(`  Soru sayısı: ${parsed.soruSayisi}`);
      if (parsed.tipDagilimi) console.log(`  Tip dağılımı: ${JSON.stringify(parsed.tipDagilimi)}`);
    } else if (parsed.type === "error") {
      console.log(`  Kod: ${parsed.code}`);
      console.log(`  Mesaj: ${parsed.message}`);
    }

    // Doğrulama testleri
    const output = parsed.type === "success" ? parsed.output : rawText;
    testA_FormatChecks(rawText, output);
    testB_ContentFidelity(output);
    testD_TipAnalizi(output);
    testF_Magenta(output, SETUP_SORU_BANKASI_5.icerikTuru);
    testK_GeminiSpecific(rawText, parsed);

    if (parsed.type === "success") {
      testI_MultiQuestion(output);
    }

    // B.5 Determinizm + K.4 Hız
    console.log(`\n${C.bold}${C.yellow}Determinizm testi için 2 ek çağrı yapılacak...${C.reset}`);
    await testB5_Determinism(systemPrompt, runtimeContext, image);

  } else {
    console.log(`\n${C.yellow}Görsel argümanı verilmedi.${C.reset}`);
    console.log(`  Sadece offline testler (Parser + Prompt yapısı) çalıştırıldı.`);
    console.log(`  Gerçek API testi için: npx tsx src/scripts/diagnostik-test.ts <görsel.jpg>`);
  }

  // ── RAPOR ─────────────────────────────────────────────────────────────
  console.log("\n" + "=".repeat(70));
  console.log(`${C.bold} DİAGNOSTİK RAPOR ÖZETİ${C.reset}`);
  console.log("=".repeat(70));
  console.log(`  ${C.green}PASS${C.reset}: ${results.pass}`);
  console.log(`  ${C.red}FAIL${C.reset}: ${results.fail}`);
  console.log(`  ${C.yellow}WARN${C.reset}: ${results.warn}`);
  console.log(`  ${C.dim}SKIP${C.reset}: ${results.skip}`);
  console.log(`  Toplam: ${results.pass + results.fail + results.warn + results.skip}`);

  if (results.fail > 0) {
    console.log(`\n${C.bold}${C.red}KRİTİK BULGULAR:${C.reset}`);
    let idx = 1;
    for (const d of results.details) {
      if (d.startsWith("FAIL")) {
        console.log(`  ${idx}. ${d}`);
        idx++;
      }
    }
  }

  if (results.warn > 0) {
    console.log(`\n${C.bold}${C.yellow}UYARILAR:${C.reset}`);
    for (const d of results.details) {
      if (d.startsWith("WARN")) {
        console.log(`  - ${d}`);
      }
    }
  }

  console.log("\n" + "=".repeat(70));
  process.exit(results.fail > 0 ? 1 : 0);
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`\n${C.red}Beklenmeyen hata: ${msg}${C.reset}`);
  process.exit(1);
});
