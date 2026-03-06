import type { CvpMode, StyleFreedom, StyleCategory, CompositionType } from '../types';

/**
 * Kademeye gore CVP modu:
 * LISE → COMPOSITION (farkli yerlesiim/perspektif)
 * Diger → DENSITY (ayni sahne, farkli yogunluk)
 */
export function getCvpMode(level: string): CvpMode {
  return level === 'LISE' ? 'COMPOSITION' : 'DENSITY';
}

/**
 * Kademeye gore stil serbestligi:
 * LISE → RESTRICTED (bilimsel/teknik okunurluk oncelikli)
 * ORTAOKUL → LIMITED (stil bilgiyi golgeleyemez)
 * Diger → FREE (bilgi kaybi yaratmadikca stil serbest)
 */
export function getStyleFreedom(level: string): StyleFreedom {
  switch (level) {
    case 'LISE': return 'RESTRICTED';
    case 'ORTAOKUL': return 'LIMITED';
    default: return 'FREE';
  }
}

/**
 * Kademe + stil kategorisi + compositionType kombinasyonuna gore uyari.
 * Null donerse sorun yok.
 */
export function getGradeStyleWarning(
  level: string,
  styleCategory: StyleCategory,
  compositionType: CompositionType
): string | null {
  const freedom = getStyleFreedom(level);

  if (freedom === 'RESTRICTED') {
    // LISE: Karakter/Sahne/Sanatsal stiller schema/single_object ile uyumsuz
    if (
      compositionType !== 'TYPE_SCENE' &&
      (styleCategory === 'CHARACTER' || styleCategory === 'SCENE')
    ) {
      return `Lise kademesinde ${styleCategory} kategorisi teknik icerikle (${compositionType}) sinirli uyumludur. Teknik stil onerilir.`;
    }
    // LISE: Sanatsal stiller teknik icerikte ipucu verebilir
    if (styleCategory === 'ARTISTIC' && compositionType === 'TYPE_SCHEMA') {
      return 'Lise kademesinde sanatsal stil sema icin ipucu riski tasir.';
    }
  }

  if (freedom === 'LIMITED') {
    // ORTAOKUL: Sahne stilleri schema ile uyumsuz
    if (styleCategory === 'SCENE' && compositionType === 'TYPE_SCHEMA') {
      return `Ortaokul kademesinde sahne stili sema icerigiyle sinirli uyumludur.`;
    }
  }

  return null;
}
