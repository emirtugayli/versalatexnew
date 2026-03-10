import type { AnalysisLayerName, BufferLayerKey } from '../types';

export const ANALYSIS_LAYERS: AnalysisLayerName[] = ['K1', 'K2', 'K3', 'K4', 'K5'];

export const POST_ANALYSIS_LAYERS = ['GROA', 'ANK', 'HITL'] as const;

export const ALL_BUFFER_KEYS: BufferLayerKey[] = ['k1', 'k2', 'k3', 'k4', 'k5', 'groa', 'ank', 'hitl', 'solve', 'comparison', 'soru_iyilestirme'];

export const LAYER_MODULE_MAP: Record<string, string> = {
  'DOC_MAP': '10_DOC_MAP',
  'K1': '01_LAYER_K1_TDK',
  'K2': '02_LAYER_K2_PEDAGOGY',
  'K3': '03_LAYER_K3_LAYOUT',
  'K4': '04_LAYER_K4_ANSWER',
  'K5': '05_LAYER_K5_VERIFY',
  'GROA': '06_GROA',
  'ANK': '08_ANK',
  'HITL': '07_HITL',
  'SOLVE': '11_SOLVE',
  'COMPARISON': '12_COMPARISON',
  'SORU_IYILESTIRME': '13_SORU_IYILESTIRME',
  'DUMP': '09_DUMP',
};

/** reportMode → ilk görünür katman eşleştirmesi */
export const REPORT_MODE_GATE: Record<number, AnalysisLayerName> = {
  1: 'K1',
  2: 'K2',
  3: 'K3',
  4: 'K4',
  5: 'K5',
};

/** Layer name → buffer key dönüşümü */
export function layerToBufferKey(layer: string): BufferLayerKey {
  return layer.toLowerCase() as BufferLayerKey;
}

/** Katmanın hangi önceki buffer'lara ihtiyaç duyduğu */
export function getLayerContextDependencies(layer: string): BufferLayerKey[] {
  switch (layer) {
    case 'K4': return ['k1'];          // çeldirici analizi için K1 summary
    case 'K5': return ['k4'];          // kazanım doğrulama için K4 summary
    case 'SOLVE': return ['k4'];           // çözüm yazımı için K4 summary
    case 'COMPARISON': return ['k4', 'k5']; // kıyas için K4 spreadsheet + K5 summary
    case 'SORU_IYILESTIRME': return ['k1', 'k2', 'k4', 'k5']; // soru iyileştirme için K1+K2+K4+K5
    case 'HITL': return ['k1', 'k2', 'k3', 'k4', 'k5']; // tüm özetler
    case 'DUMP': return ['k1', 'k2', 'k3', 'k4', 'k5', 'groa', 'ank', 'hitl', 'soru_iyilestirme']; // tüm buffer'lar
    default: return [];
  }
}

/** Katman sırasında verilen layer'ın indeksini döndürür */
export function getLayerIndex(layer: string): number {
  const order = ['K1', 'K2', 'K3', 'K4', 'K5', 'GROA', 'ANK', 'SORU_IYILESTIRME', 'HITL', 'SOLVE', 'COMPARISON', 'DUMP'];
  return order.indexOf(layer);
}

/** DUMP sections sırası (GROA dahil) */
export const DUMP_SECTION_ORDER: { key: string; bufferKey: BufferLayerKey }[] = [
  { key: 'A_K1', bufferKey: 'k1' },
  { key: 'B_K2', bufferKey: 'k2' },
  { key: 'C_K3', bufferKey: 'k3' },
  { key: 'D_K4', bufferKey: 'k4' },
  { key: 'E_K5', bufferKey: 'k5' },
  { key: 'F_GROA', bufferKey: 'groa' },
  { key: 'G_ANK', bufferKey: 'ank' },
  { key: 'H_SORU_IYILESTIRME', bufferKey: 'soru_iyilestirme' },
  { key: 'I_HITL', bufferKey: 'hitl' },
];
