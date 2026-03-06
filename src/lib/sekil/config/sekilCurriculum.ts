// ============================================================
// VersaLatex Sekil Engine — Kademe → Ders Eşlemesi
// editor/config/curriculum.ts SUBJECTS_MAP'ten türetildi
// ============================================================

import type { Level } from '../types';

export interface SekilSubjectOption {
  id: string;
  label: string;
}

export const SEKIL_LEVELS: { id: Level; label: string }[] = [
  { id: 'ANAOKULU', label: 'Anaokulu' },
  { id: 'ILKOKUL', label: 'İlkokul' },
  { id: 'ORTAOKUL', label: 'Ortaokul' },
  { id: 'LISE', label: 'Lise' },
];

const SEKIL_SUBJECTS: Record<Level, SekilSubjectOption[]> = {
  ANAOKULU: [
    { id: 'genel', label: 'Genel' },
  ],
  ILKOKUL: [
    { id: '1', label: 'Türkçe' },
    { id: '2', label: 'Matematik' },
    { id: '3', label: 'Hayat Bilgisi' },
    { id: '4', label: 'Fen Bilimleri' },
    { id: '5', label: 'Sosyal Bilgiler' },
    { id: '6', label: 'İngilizce' },
    { id: '7', label: 'Din Kültürü' },
  ],
  ORTAOKUL: [
    { id: '1', label: 'Türkçe' },
    { id: '2', label: 'Matematik' },
    { id: '3', label: 'Fen Bilimleri' },
    { id: '4', label: 'Sosyal Bilgiler' },
    { id: '5', label: 'İngilizce' },
    { id: '6', label: 'Din Kültürü' },
    { id: '7', label: 'Bilişim Tek.' },
    { id: '8', label: 'İnkılap Tarihi' },
  ],
  LISE: [
    { id: '1', label: 'Türkçe / Edebiyat' },
    { id: '2', label: 'Matematik / Geometri' },
    { id: '3', label: 'Fizik' },
    { id: '4', label: 'Kimya' },
    { id: '5', label: 'Biyoloji' },
    { id: '6', label: 'Tarih' },
    { id: '7', label: 'Coğrafya' },
    { id: '8', label: 'Felsefe / Din' },
    { id: '9', label: 'İngilizce' },
  ],
};

export function getSekilSubjects(level: Level): SekilSubjectOption[] {
  return SEKIL_SUBJECTS[level] ?? [];
}
