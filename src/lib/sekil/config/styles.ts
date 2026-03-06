import type { StyleDefinition, StyleCategory, CompositionType, StyleMismatchResult } from '../types';

// --- 22 Stil Tanimi ---

export const STYLES: StyleDefinition[] = [
  {
    id: 'STIL_001',
    label: 'Işık / Doku Temelli Sade Stil',
    category: 'TECHNICAL',
    description_tr: 'Işık kaynağı belirsiz ama tutarlı. Sert gölgeler yok. Hacim yumuşak ışık-gölge geçişiyle. Doku gerçekçi değil, sadeleştirilmiş yarı-düz yüzeyler.',
    token_set_en: 'soft ambient light, consistent illumination, no hard shadows, simplified semi-flat surfaces, clean homogeneous textures, print-ready clarity',
  },
  {
    id: 'STIL_002',
    label: 'Yumuşak Pedagojik Sade İllüstrasyon',
    category: 'ILLUSTRATION',
    description_tr: 'Yumuşak hatlar, çocuk kitabı estetiği. Pastel, düşük-orta doygunluk. Konturlar sabit orta kalınlık.',
    token_set_en: 'soft pedagogic illustration, pastel colors, medium-weight clean contours, low saturation, matte surfaces, child-book aesthetic',
  },
  {
    id: 'STIL_003',
    label: 'Sade Pedagojik Teknik İllüstrasyon',
    category: 'TECHNICAL',
    description_tr: 'Net temiz konturlar, sadeleştirilmiş çizgi dili. Açık tonlu düşük-orta doygunluk. Düz renk alanları.',
    token_set_en: 'clean contour, uniform line weight, technical clarity, minimal shading, matte surfaces, high legibility',
  },
  {
    id: 'STIL_004',
    label: 'Yumuşak Karakter Odaklı Pedagojik',
    category: 'CHARACTER',
    description_tr: 'Yuvarlatılmış formlar, güven verici çocuk odaklı. Sadeleştirilmiş karikatürize oranlar.',
    token_set_en: 'rounded child-friendly characters, warm balanced palette, soft shading, clean readable expressions, simplified proportions, pedagogic clarity',
  },
  {
    id: 'STIL_005',
    label: 'El Boyaması Hissi Olan Pedagojik',
    category: 'ARTISTIC',
    description_tr: 'Yuvarlak yumuşak hatlar, el çizimi hissi. Doğal sıcak tonlar, pastel-toprak renkler.',
    token_set_en: 'hand-painted feel, warm natural tones, brush stroke texture, paper grain, pastel earth colors, calm pedagogic atmosphere',
  },
  {
    id: 'STIL_006',
    label: 'Temiz Sıcak Günlük Yaşam Odaklı',
    category: 'SCENE',
    description_tr: 'Net düzgün konturlar, modern okunabilir çizgi. Sıcak doğal tonlar, pastel-orta doygunluk.',
    token_set_en: 'clean modern lines, warm natural tones, realistic softened proportions, calm daylight, organized composition, everyday life clarity',
  },
  {
    id: 'STIL_007',
    label: 'Parlak Karikatürize Çocuk İkonik',
    category: 'CHARACTER',
    description_tr: 'Kalın belirgin konturlar, yüksek okunabilirlik. Canlı doygun renkler. Büyük parlak gözler, neşeli ifadeler.',
    token_set_en: 'bold outlines, vibrant saturated colors, large expressive eyes, cheerful iconic style, smooth digital surfaces, high readability',
  },
  {
    id: 'STIL_008',
    label: 'Sahneli Hikâye Anlatımlı Eğitim',
    category: 'SCENE',
    description_tr: 'Temiz kontrollü konturlar, çocuk kitabı estetiği. Canlı ama dengeli renkler.',
    token_set_en: 'storybook scene, contextual light background, narrative clarity, child-friendly proportions, warm daylight, readable forms',
  },
  {
    id: 'STIL_009',
    label: 'Dinamik Spor Odaklı Çocuk',
    category: 'CHARACTER',
    description_tr: 'Net akıcı konturlar, hareket vurgulayan çizgi. Canlı taze renkler, mavi-yeşil ferah tonlar.',
    token_set_en: 'dynamic poses, fluid action lines, fresh cool tones, energetic sports atmosphere, clean digital surfaces, motion clarity',
  },
  {
    id: 'STIL_010',
    label: 'Mutfak Odaklı Sıcak Aile',
    category: 'SCENE',
    description_tr: 'Temiz yuvarlatılmış konturlar, sempatik karakterler. Sıcak doğal tonlar, bej-kahve-yeşil.',
    token_set_en: 'warm kitchen scene, rounded friendly characters, earth tones, soft indoor lighting, family warmth, organized cooking environment',
  },
  {
    id: 'STIL_011',
    label: 'Felaket Temalı Dramatik Pedagojik',
    category: 'SCENE',
    description_tr: 'Dramatik ama pedagojik uygun. Doğal afet sahneleri, kontrollü gerilim.',
    token_set_en: 'dramatic pedagogic disaster scene, controlled tension, informative not scary, muted dramatic tones, clear visual hierarchy',
  },
  {
    id: 'STIL_012',
    label: 'Sınıf Ortamı Düzenli Pedagojik',
    category: 'SCENE',
    description_tr: 'Sınıf ortamı, düzenli ve öğretici. Temiz çizgiler, sakin palet.',
    token_set_en: 'classroom setting, organized composition, pedagogic clarity, clean lines, calm palette, minimal clutter',
  },
  {
    id: 'STIL_013',
    label: 'Akademik Ciddi Sınıf İçi Öğretim',
    category: 'SCENE',
    description_tr: 'Akademik ve ciddi ton. Sınıf içi öğretim odaklı. Profesyonel çizgi dili.',
    token_set_en: 'academic serious tone, classroom instruction focus, professional illustration, muted scholarly palette, structured layout',
  },
  {
    id: 'STIL_014',
    label: 'Parlak Modern Genç Odaklı Karakter',
    category: 'CHARACTER',
    description_tr: 'Parlak modern renkler, genç hedef kitle. Dinamik ama kontrollü.',
    token_set_en: 'bright modern youth style, dynamic digital aesthetic, vivid colors, clean sharp lines, contemporary character design',
  },
  {
    id: 'STIL_015',
    label: 'Detaylı Portre Yumuşak Dijital',
    category: 'CHARACTER',
    description_tr: 'Detaylı karakter portreleri. Yumuşak dijital boyama. Kişilik ve ifade ön planda.',
    token_set_en: 'detailed character portrait, soft digital painting, expressive faces, warm skin tones, personality-driven illustration',
  },
  {
    id: 'STIL_016',
    label: 'Teknoloji Odaklı Sevimli Modern Çocuk',
    category: 'CHARACTER',
    description_tr: 'Teknoloji temalı, sevimli çocuk karakterler. Modern dijital cihaz entegrasyonu.',
    token_set_en: 'tech-themed cute children, modern device integration, bright clean colors, friendly digital world, simplified gadgets',
  },
  {
    id: 'STIL_017',
    label: 'Yumuşak Sevimli Klasik Dijital Portre',
    category: 'CHARACTER',
    description_tr: 'Klasik dijital portre stili. Yumuşak sevimli karakterler. Sıcak nostaljik his.',
    token_set_en: 'classic digital portrait, soft cute characters, warm nostalgic feel, gentle shading, timeless illustration style',
  },
  {
    id: 'STIL_018',
    label: 'Sıcak Mutfak Ürün Odaklı Gıda',
    category: 'SCENE',
    description_tr: 'Mutfak ve gıda odaklı. Sıcak iştah açıcı renkler. Ürün detayı ön planda.',
    token_set_en: 'warm food illustration, appetizing colors, product-focused, kitchen atmosphere, soft overhead lighting, clean plating',
  },
  {
    id: 'STIL_019',
    label: 'Dinamik Spor Hareket Modern',
    category: 'CHARACTER',
    description_tr: 'Spor ve hareket odaklı modern stil. Dinamik açılar. Enerji hissi yüksek.',
    token_set_en: 'dynamic sports action, modern athletic illustration, energetic motion blur hints, bold color accents, powerful poses',
  },
  {
    id: 'STIL_020',
    label: 'Bilimsel Kontrollü Eğitim Laboratuvar',
    category: 'TECHNICAL',
    description_tr: 'Laboratuvar ortamı, bilimsel kontrollü. Temiz teknik çizim. Deney düzeneği odaklı.',
    token_set_en: 'scientific laboratory illustration, controlled experiment setup, clean technical lines, precise equipment, educational diagram clarity',
  },
  {
    id: 'STIL_021',
    label: 'Sıcak İllüstratif Eğitsel Röportaj',
    category: 'SCENE',
    description_tr: 'Günlük yaşam sahnesi, röportaj/etkileşim. Sıcak eğitsel atmosfer.',
    token_set_en: 'warm educational interview scene, human interaction focus, gentle storytelling, soft ambient light, relatable characters',
  },
  {
    id: 'STIL_022',
    label: 'Eğitsel Kesit / Teknik El Çizimi + Akvarel',
    category: 'TECHNICAL',
    description_tr: 'Kesit ve teknik el çizimi hissi. Akvarel doku. Eğitsel bilimsel illüstrasyon.',
    token_set_en: 'educational cross-section, hand-drawn technical feel, watercolor texture, scientific illustration, labeled diagram style, warm earth wash',
  },
];

// --- Kategori → CompositionType Uyumluluk ---

const CATEGORY_SUITABLE_FOR: Record<StyleCategory, CompositionType[]> = {
  TECHNICAL: ['TYPE_SCHEMA', 'TYPE_SINGLE_OBJECT'],
  ILLUSTRATION: ['TYPE_SCHEMA', 'TYPE_SINGLE_OBJECT', 'TYPE_SCENE'],
  CHARACTER: ['TYPE_SCENE', 'TYPE_SINGLE_OBJECT'],
  SCENE: ['TYPE_SCENE'],
  ARTISTIC: ['TYPE_SCENE', 'TYPE_SINGLE_OBJECT'],
};

// --- Helper Functions ---

export function getStyleById(id: string): StyleDefinition | undefined {
  return STYLES.find(s => s.id === id);
}

export function getStyleTokenSet(id: string): string | undefined {
  return STYLES.find(s => s.id === id)?.token_set_en;
}

export function getStylesByCategory(category: StyleCategory): StyleDefinition[] {
  return STYLES.filter(s => s.category === category);
}

export function checkStyleMismatch(
  styleId: string,
  compositionType: CompositionType
): StyleMismatchResult {
  const style = getStyleById(styleId);
  if (!style) return { compatible: true };

  const suitable = CATEGORY_SUITABLE_FOR[style.category];
  if (!suitable) return { compatible: true };

  const compatible = suitable.includes(compositionType);
  if (compatible) return { compatible: true };

  return {
    compatible: false,
    warning: `Stil "${style.label}" (${style.category}) ile kompozisyon tipi ${compositionType} uyumsuz. Önerilen kategoriler: ${suitable.join(', ')}`,
  };
}
