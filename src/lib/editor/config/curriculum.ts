// ============================================================
// VersaLatex Editor — MEB Müfredat Konfigürasyonu
// curriculum_config.json'dan TypeScript'e dönüştürülmüş
// ============================================================

export interface GradeOption {
  id: string;
  label: string;
}

export interface SubjectOption {
  id: string;
  label: string;
}

export const LEVELS: Record<string, { label: string; grades: (string | GradeOption)[] }> = {
  OKUL_ONCESI: {
    label: "Okul Öncesi",
    grades: ["Anasınıfı"],
  },
  ILKOKUL: {
    label: "İlkokul (1-4)",
    grades: ["1", "2", "3", "4"],
  },
  ORTAOKUL: {
    label: "Ortaokul (5-8)",
    grades: ["5", "6", "7", "8"],
  },
  LISE: {
    label: "Lise (9-12)",
    grades: ["9", "10", "11", "12"],
  },
  SINAV_HAZIRLIK: {
    label: "Sınav Hazırlık",
    grades: [
      { id: "LGS", label: "LGS (8. Sınıf)" },
      { id: "TYT", label: "TYT-AYT (12 / Mezun)" },
      { id: "KPSS", label: "KPSS" },
      { id: "BURSLULUK", label: "Ara Sınıf Bursluluk" },
    ],
  },
};

/** Sınıf → Branş eşleştirmesi. Anahtarlar virgülle ayrılmış sınıf grupları. */
const SUBJECTS_MAP: Record<string, SubjectOption[]> = {
  "2": [
    { id: "1", label: "Türkçe" },
    { id: "2", label: "Matematik" },
    { id: "3", label: "Hayat Bilgisi" },
    { id: "4", label: "İngilizce" },
    { id: "99", label: "Tüm Dersler (Genel Deneme)" },
  ],
  "3": [
    { id: "1", label: "Türkçe" },
    { id: "2", label: "Matematik" },
    { id: "3", label: "Hayat Bilgisi" },
    { id: "4", label: "Fen Bilimleri" },
    { id: "5", label: "İngilizce" },
    { id: "99", label: "Tüm Dersler (Genel Deneme)" },
  ],
  "4": [
    { id: "1", label: "Türkçe" },
    { id: "2", label: "Matematik" },
    { id: "3", label: "Sosyal Bilgiler" },
    { id: "4", label: "Fen Bilimleri" },
    { id: "5", label: "Din Kültürü" },
    { id: "6", label: "İngilizce" },
    { id: "99", label: "Tüm Dersler (Genel Deneme)" },
  ],
  "5,6,7": [
    { id: "1", label: "Türkçe" },
    { id: "2", label: "Matematik" },
    { id: "3", label: "Fen Bilimleri" },
    { id: "4", label: "Sosyal Bilgiler" },
    { id: "5", label: "İngilizce" },
    { id: "6", label: "Din Kültürü" },
    { id: "7", label: "Bilişim Tek." },
    { id: "99", label: "Tüm Dersler (Kurumsal Deneme)" },
  ],
  "8,LGS": [
    { id: "1", label: "Türkçe (LGS)" },
    { id: "2", label: "Matematik (LGS)" },
    { id: "3", label: "Fen Bilimleri (LGS)" },
    { id: "4", label: "İnkılap Tarihi" },
    { id: "5", label: "İngilizce" },
    { id: "6", label: "Din Kültürü" },
    { id: "99", label: "LGS Genel Deneme (Sözel + Sayısal)" },
  ],
  "9,10,11,12,TYT,KPSS,BURSLULUK": [
    { id: "1", label: "Türkçe / Edebiyat" },
    { id: "2", label: "Matematik / Geometri" },
    { id: "3", label: "Fizik" },
    { id: "4", label: "Kimya" },
    { id: "5", label: "Biyoloji" },
    { id: "6", label: "Tarih" },
    { id: "7", label: "Coğrafya" },
    { id: "8", label: "Felsefe / Din" },
    { id: "9", label: "İngilizce" },
    { id: "99", label: "Genel Deneme (TYT / AYT / Konu Tarama)" },
  ],
};

export const PDF_TYPES = [
  { id: "A", label: "Öğretmen Kitabı", description: "Cevap Anahtarlı / Akıllı Tahta" },
  { id: "B", label: "Öğrenci Kitabı", description: "Soru Bankası / Föy / Yaprak Test" },
  { id: "C", label: "Deneme Sınavı", description: "Simülasyon" },
];

export const REPORT_MODES = [
  { id: 1, label: "Editör", description: "İlk gösterim K1 sonunda" },
  { id: 2, label: "Akademik", description: "İlk gösterim K2 sonunda" },
  { id: 3, label: "Denetim", description: "İlk gösterim K3 sonunda" },
  { id: 4, label: "Rehberlik", description: "İlk gösterim K4 sonunda" },
  { id: 5, label: "Karşılaştırmalı", description: "İlk gösterim K5 sonunda" },
];

export const DIMENSIONS = ["A4", "19x27", "22x24", "Foy", "Z-Kitap"];

// --- Helper Functions ---

export function getGradesForLevel(level: string): GradeOption[] {
  const levelConfig = LEVELS[level];
  if (!levelConfig) return [];
  return levelConfig.grades.map((g) =>
    typeof g === 'string' ? { id: g, label: `${g}. Sınıf` } : g
  );
}

export function getSubjectsForGrade(grade: string): SubjectOption[] {
  for (const [key, subjects] of Object.entries(SUBJECTS_MAP)) {
    const grades = key.split(',');
    if (grades.includes(grade)) {
      return subjects;
    }
  }
  return [];
}

export function shouldAutoActivateTestMode(pdfType: string, subject: string): boolean {
  return pdfType === 'C' || subject === '99';
}
