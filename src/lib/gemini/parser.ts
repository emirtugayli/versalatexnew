export interface SuccessResult {
  type: "success";
  output: string;
  soruSayisi: number;
  pageId?: string;
  tipDagilimi?: Record<string, number>;
}

export interface ErrorResult {
  type: "error";
  code: string;
  category: string;
  severity: "BLOCKING" | "WARNING";
  message: string;
  details?: Record<string, unknown>;
}

export interface MapResult {
  type: "map";
  raw: string;
  lines: MapLine[];
}

export interface MapLine {
  sayfaIndex: number;
  basiliSayfaNo: string | null;
  soruSayisi: number;
  yogunluk: "AZ" | "ORTA" | "YUKSEK" | string;
  not: "OK" | "SUPHELI" | string;
}

export type ParsedResult = SuccessResult | ErrorResult | MapResult;

const LEGACY_ERROR_MAP: Record<string, string> = {
  "SETUP_EKSIK": "SETUP_EKSIK",
  "SETUP_GECERSIZ": "SETUP_GECERSIZ",
  "KAYNAK_EKSIK": "KAYNAK_EKSIK",
  "LATEX_TOKEN": "LATEX_TOKEN",
  "META_TOKEN": "META_TOKEN",
};

// --- Helper: JSON metnini parse edip SuccessResult veya ErrorResult döndür ---
function tryParseJsonResult(text: string): ParsedResult | null {
  try {
    const parsed = JSON.parse(text) as {
      status?: string;
      code?: string;
      category?: string;
      severity?: string;
      message?: string;
      details?: Record<string, unknown>;
      output?: string;
      soru_sayisi?: number;
      page_id?: string;
      tip_dagilimi?: Record<string, number>;
    };

    if (parsed.status === "ERROR") {
      return {
        type: "error",
        code: parsed.code ?? "UNKNOWN_ERROR",
        category: parsed.category ?? "UNKNOWN",
        severity:
          parsed.severity === "WARNING" ? "WARNING" : "BLOCKING",
        message: parsed.message ?? "Bilinmeyen hata",
        details: parsed.details,
      };
    }

    if (parsed.status === "OK" && parsed.output) {
      const output = parsed.output;
      const soruSayisi = (output.match(/\[\[Q_END\]\]/g) ?? []).length;
      return {
        type: "success",
        output,
        soruSayisi: parsed.soru_sayisi ?? soruSayisi,
        pageId: parsed.page_id,
        tipDagilimi: parsed.tip_dagilimi,
      };
    }

    // status alanı yok ama output var → yine de kabul et
    if (parsed.output && typeof parsed.output === "string") {
      const output = parsed.output;
      const soruSayisi = (output.match(/\[\[Q_END\]\]/g) ?? []).length;
      return {
        type: "success",
        output,
        soruSayisi: parsed.soru_sayisi ?? soruSayisi,
        pageId: parsed.page_id,
        tipDagilimi: parsed.tip_dagilimi,
      };
    }
  } catch {
    // JSON parse başarısız
  }
  return null;
}

// --- Helper: Regex ile malformed JSON'dan output field'ını çıkar ---
function tryExtractOutputFromMalformedJson(text: string): ParsedResult | null {
  // "output" : "..." patternini bul — son "output" key-value'yu yakala
  const outputMatch = text.match(/"output"\s*:\s*"([\s\S]*)$/);
  if (!outputMatch) return null;

  // Açılan tırnaktan sonra, escape edilmemiş kapanan tırnağı bul
  const rest = outputMatch[1];
  let end = -1;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "\\") {
      i++; // escape sequence, skip
      continue;
    }
    if (rest[i] === '"') {
      end = i;
      break;
    }
  }

  if (end <= 0) return null;

  const rawOutput = rest.substring(0, end);
  // JSON string escape'lerini çöz
  try {
    const output = JSON.parse(`"${rawOutput}"`) as string;
    const soruSayisi = (output.match(/\[\[Q_END\]\]/g) ?? []).length;

    // soru_sayisi field'ını da regex ile çıkarmayı dene
    const soruMatch = text.match(/"soru_sayisi"\s*:\s*(\d+)/);
    const pageIdMatch = text.match(/"page_id"\s*:\s*"([^"]*)"/);

    return {
      type: "success",
      output,
      soruSayisi: soruMatch ? parseInt(soruMatch[1], 10) : soruSayisi,
      pageId: pageIdMatch ? pageIdMatch[1] : undefined,
    };
  } catch {
    return null;
  }
}

export function parseGeminiResponse(rawText: string): ParsedResult {
  const trimmed = rawText.trim();

  // 1. JSON parse dene (doğrudan JSON döndüyse)
  if (trimmed.startsWith("{")) {
    const jsonResult = tryParseJsonResult(trimmed);
    if (jsonResult) return jsonResult;

    // JSON.parse başarısız → regex ile output field'ını çıkarmayı dene
    const regexResult = tryExtractOutputFromMalformedJson(trimmed);
    if (regexResult) return regexResult;
  }

  // 2. Markdown code block
  const codeBlockMatch = trimmed.match(/^```[\w]*\n?([\s\S]*?)```\s*$/);
  if (codeBlockMatch) {
    const content = codeBlockMatch[1].trim();

    // Code block içinde JSON varsa parse et
    if (content.startsWith("{")) {
      const jsonResult = tryParseJsonResult(content);
      if (jsonResult) return jsonResult;

      // Malformed JSON → regex fallback
      const regexResult = tryExtractOutputFromMalformedJson(content);
      if (regexResult) return regexResult;
    }

    // JSON değilse ham metin olarak al
    const soruSayisi = (content.match(/\[\[Q_END\]\]/g) ?? []).length;
    return {
      type: "success",
      output: content,
      soruSayisi,
    };
  }

  // 3. Metin içinde gömülü code block (Gemini bazen önce açıklama yazıp sonra code block koyar)
  const embeddedBlockMatch = trimmed.match(/```[\w]*\n?([\s\S]*?)```/);
  if (embeddedBlockMatch) {
    const content = embeddedBlockMatch[1].trim();

    if (content.startsWith("{")) {
      const jsonResult = tryParseJsonResult(content);
      if (jsonResult) return jsonResult;
    }

    const soruSayisi = (content.match(/\[\[Q_END\]\]/g) ?? []).length;
    if (soruSayisi > 0) {
      return {
        type: "success",
        output: content,
        soruSayisi,
      };
    }
  }

  // 4. PDF Harita
  if (trimmed.includes("[PDF_HARITA]")) {
    const haritaMatch = trimmed.match(
      /\[PDF_HARITA\]([\s\S]*?)\[\/PDF_HARITA\]/
    );
    if (haritaMatch) {
      const lines = parseMapLines(haritaMatch[1].trim());
      return {
        type: "map",
        raw: haritaMatch[1].trim(),
        lines,
      };
    }
  }

  // 5. Harita satırı (tek sayfa analiz — PDF_SAYFA= formatında)
  if (trimmed.includes("PDF_SAYFA=") && trimmed.includes("SORU_SAYISI=")) {
    const lines = parseMapLines(trimmed);
    if (lines.length > 0) {
      return {
        type: "map",
        raw: trimmed,
        lines,
      };
    }
  }

  // 6. Eski "DUR—*" formatı
  const durMatch = trimmed.match(/DUR[—–-]+([A-Z_]+)/);
  if (durMatch) {
    const legacyCode = durMatch[1];
    const mappedCode = LEGACY_ERROR_MAP[legacyCode] ?? "LEGACY_ERROR";
    return {
      type: "error",
      code: mappedCode,
      category: "LEGACY",
      severity: "BLOCKING",
      message: `Eski format hata kodu: ${legacyCode}`,
    };
  }

  // 7. [[Q_END]] fallback — format tanınmadı ama işlenebilir çıktı var
  const qEndCount = (trimmed.match(/\[\[Q_END\]\]/g) ?? []).length;
  if (qEndCount > 0) {
    return {
      type: "success",
      output: trimmed,
      soruSayisi: qEndCount,
    };
  }

  // 8. Son çare: regex ile JSON output field çıkarmayı dene
  if (trimmed.includes('"output"')) {
    const regexResult = tryExtractOutputFromMalformedJson(trimmed);
    if (regexResult) return regexResult;
  }

  // 9. Beklenmeyen format
  return {
    type: "error",
    code: "UNEXPECTED_FORMAT",
    category: "FORMAT",
    severity: "BLOCKING",
    message: "Gemini yanıtı beklenen formatta değil.",
    details: { raw: trimmed.substring(0, 500) },
  };
}

function parseMapLines(text: string): MapLine[] {
  const lines: MapLine[] = [];
  const lineRegex =
    /PDF_SAYFA=(\d+)\s*\|\s*BASILISAYFA=([^\|]+)\s*\|\s*SORU_SAYISI=(\d+)\s*\|\s*YOGUNLUK=([^\|]+)\s*\|\s*NOT=([^\n\r]+)/gi;

  let match;
  while ((match = lineRegex.exec(text)) !== null) {
    lines.push({
      sayfaIndex: parseInt(match[1], 10),
      basiliSayfaNo:
        match[2].trim() === "null" || match[2].trim() === "[[SAYFA_NO_YOK]]"
          ? null
          : match[2].trim(),
      soruSayisi: parseInt(match[3], 10),
      yogunluk: match[4].trim() as MapLine["yogunluk"],
      not: match[5].trim() as MapLine["not"],
    });
  }
  return lines;
}
