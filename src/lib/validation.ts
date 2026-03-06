export interface SetupData {
  egitimKademesi?: string;
  icerikTuru?: string;
  sinifDuzeyi?: number;
  mebKazanimYili?: string;
  mebKaynak?: string;
  secenekSayisi?: number | null;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const SINIF_RANGE: Record<string, number[]> = {
  ILKOKUL: [1, 2, 3, 4],
  ORTAOKUL: [5, 6, 7, 8],
  LISE: [9, 10, 11, 12],
};

export function validateSetup(data: SetupData): ValidationResult {
  const errors: string[] = [];

  if (!data.egitimKademesi) errors.push("Eğitim kademesi zorunludur.");
  if (!data.icerikTuru) errors.push("İçerik türü zorunludur.");
  if (!data.mebKazanimYili) errors.push("MEB kazanım yılı zorunludur.");
  if (!data.mebKaynak) errors.push("MEB kaynak zorunludur.");

  if (data.sinifDuzeyi == null) {
    errors.push("Sınıf düzeyi zorunludur.");
  } else if (data.egitimKademesi && SINIF_RANGE[data.egitimKademesi]) {
    const range = SINIF_RANGE[data.egitimKademesi];
    if (!range.includes(data.sinifDuzeyi)) {
      errors.push(
        `${data.egitimKademesi} kademesi için sınıf düzeyi ${range[0]}-${range[range.length - 1]} arasında olmalıdır.`
      );
    }
  }

  if (data.icerikTuru === "KONU_ANLATIM") {
    if (data.secenekSayisi != null) {
      errors.push("Konu anlatım modunda seçenek sayısı belirtilmemelidir.");
    }
  } else if (
    data.icerikTuru === "SORU_BANKASI" ||
    data.icerikTuru === "DENEME"
  ) {
    if (
      data.secenekSayisi != null &&
      ![3, 4, 5].includes(data.secenekSayisi)
    ) {
      errors.push("Seçenek sayısı yalnızca 3, 4 veya 5 olabilir.");
    }
  }

  return { valid: errors.length === 0, errors };
}

export function getDefaultSecenekSayisi(kademe: string): number | null {
  switch (kademe) {
    case "ILKOKUL":
      return 3;
    case "ORTAOKUL":
      return 4;
    case "LISE":
      return 5;
    default:
      return null;
  }
}

export interface PageForBatch {
  sayfaIndex: number;
  onizlemeDurumu: string;
  soruSayisi?: number | null;
}

export function validateBatch(pages: PageForBatch[]): ValidationResult {
  const errors: string[] = [];

  if (!pages || pages.length === 0) {
    errors.push("En az bir sayfa seçilmelidir.");
    return { valid: false, errors };
  }

  if (pages.length > 3) {
    errors.push("Toplu işlemde en fazla 3 sayfa seçilebilir.");
  }

  const notPreviewed = pages.filter(
    (p) => p.onizlemeDurumu !== "TAMAMLANDI"
  );
  if (notPreviewed.length > 0) {
    errors.push(
      `${notPreviewed.length} sayfanın önizlemesi onaylanmamış. Lütfen önce önizlemeleri onaylayın.`
    );
  }

  const totalSoru = pages.reduce((sum, p) => sum + (p.soruSayisi ?? 0), 0);
  if (totalSoru > 13) {
    errors.push(
      `Toplu işlemde toplam soru sayısı 13'ü geçemez (şu an: ${totalSoru}).`
    );
  }

  const heavyPages = pages.filter((p) => (p.soruSayisi ?? 0) >= 13);
  if (heavyPages.length > 0 && pages.length > 1) {
    errors.push(
      "13 veya daha fazla sorulu sayfalar tek başına işlenmelidir."
    );
  }

  return { valid: errors.length === 0, errors };
}
