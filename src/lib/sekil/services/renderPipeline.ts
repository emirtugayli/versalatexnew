import type {
  FazReadData,
  FazReadObject,
  FazReadRelation,
  SekilSessionState,
  SekilCharacterData,
  SekilStyleProfileData,
  SekilImageGenerationOptions,
  CharacterReference,
} from '../types';

/**
 * Render Pipeline — Deterministik internal prompt derleme.
 * Gemini CAGIRMAZ. Sadece string birlestirme yapar.
 *
 * v2: Katmanlı prompt mimarisi
 * KATMAN 1 — Karakter Kimliği (sabit)
 * KATMAN 2 — Stil Kimliği (kitap boyunca sabit)
 * KATMAN 3 — Sahne Açıklaması (her görselde değişir)
 * KATMAN 4 — Teknik Ayarlar (otomatik)
 */
export function compileInternalPrompt(
  session: SekilSessionState,
  analysisData: FazReadData,
  composition?: string | null,
  characters?: SekilCharacterData[],
  styleProfile?: SekilStyleProfileData | null,
): string {
  const parts: string[] = [];

  // === KATMAN 1: KARAKTER KİMLİĞİ ===
  if (characters && characters.length > 0) {
    const characterDescs = characters
      .filter(c => c.promptFragment)
      .map(c => c.promptFragment!)
      .join('\n');
    if (characterDescs) {
      parts.push(`[CHARACTERS]\n${characterDescs}`);
    }
  }

  // === KATMAN 2: STİL KİMLİĞİ ===
  const styleTokens = buildStyleTokens(session, styleProfile);
  parts.push(`[STYLE]\n${styleTokens}`);

  // Add negative prompt if style profile has one
  if (styleProfile?.negativeTokens) {
    parts.push(`[NEGATIVE]\nDo NOT include: ${styleProfile.negativeTokens}`);
  }

  // === KATMAN 3: SAHNE AÇIKLAMASI ===
  const sceneParts: string[] = [];

  // Perspektif kilidi
  if (session.compositionType !== 'TYPE_SCENE') {
    sceneParts.push('2D flat vector illustration, straight side view');
  } else {
    sceneParts.push('pedagogic scene illustration, clear readable composition');
  }

  // Konu / Sahne açıklaması
  sceneParts.push(buildSubjectDescription(analysisData));

  // Object Manifest
  const manifestDesc = buildObjectManifest(analysisData.objects, analysisData.relations);
  if (manifestDesc) {
    sceneParts.push(manifestDesc);
  }

  // Fiziksel kanıtlar (deney + kapalı sistem)
  if (analysisData.sceneType === 'EXPERIMENT' && analysisData.systemType === 'CLOSED') {
    sceneParts.push('airtight sealed connection on ALL containers');
    sceneParts.push('fused glass joints, no open surfaces');
    sceneParts.push('gas exchange ONLY through connection tubes');
  }

  // Kompozisyon (CVP'den veya default)
  if (composition) {
    sceneParts.push(composition);
  }

  parts.push(`[SCENE]\n${sceneParts.join(', ')}`);

  // === KATMAN 4: TEKNİK AYARLAR ===
  const techParts: string[] = [];

  // Arka plan
  if (session.compositionType === 'TYPE_SCENE') {
    techParts.push('contextual light background, minimal clutter, pedagogically clean');
  } else {
    techParts.push('pure white background, clean, isolated');
  }

  // Yazı politikası
  switch (session.textPolicy) {
    case 'NO_TEXT':
      techParts.push('no text, no letters, no numbers, no labels');
      break;
    case 'SHORT_LABEL':
      techParts.push('minimal legible short labels allowed');
      break;
    case 'INSTRUCTION':
      techParts.push('instruction text allowed, readable, minimal');
      break;
  }

  // Negatifler
  techParts.push('do not mirror, do not flip horizontally');
  if (session.compositionType !== 'TYPE_SCENE') {
    techParts.push('no 3D, no perspective, no isometric');
  }

  parts.push(`[TECHNICAL]\n${techParts.join(', ')}`);

  return parts.join('\n\n');
}

/**
 * Build image generation options with character references and style reference.
 */
export function buildImageGenerationOptions(
  characters?: SekilCharacterData[],
  styleProfile?: SekilStyleProfileData | null,
  sessionAspectRatio?: string,
): SekilImageGenerationOptions {
  const options: SekilImageGenerationOptions = {};

  // Character references (max 4 images from character sheets)
  if (characters && characters.length > 0) {
    const refs: CharacterReference[] = [];
    for (const char of characters) {
      if (char.sheetFront && refs.length < 4) {
        refs.push({
          image: char.sheetFront,
          description: char.promptFragment || `Character: ${char.name}`,
        });
      }
      if (char.sheetThreeQ && refs.length < 4) {
        refs.push({
          image: char.sheetThreeQ,
          description: `${char.name} - 3/4 view`,
        });
      }
    }
    if (refs.length > 0) {
      options.characterRefs = refs;
    }
  }

  // Style reference
  if (styleProfile?.referenceImage) {
    options.styleRef = {
      image: styleProfile.referenceImage,
      description: styleProfile.styleTokens || styleProfile.name,
    };
  }

  // Negative prompt from style profile
  if (styleProfile?.negativeTokens) {
    options.negativePrompt = styleProfile.negativeTokens;
  }

  // Aspect ratio
  if (sessionAspectRatio && sessionAspectRatio !== 'AUTO') {
    options.aspectRatio = sessionAspectRatio;
  }

  return options;
}

/**
 * Build style tokens from session + optional style profile
 */
function buildStyleTokens(
  session: SekilSessionState,
  styleProfile?: SekilStyleProfileData | null,
): string {
  // Priority: styleProfile > session style tokens > default
  if (styleProfile?.styleTokens) {
    return styleProfile.styleTokens;
  }
  return session.selectedStyleTokenSet || 'clean pedagogic illustration';
}

/**
 * FAZ-READ analizinden konu/sahne açıklaması oluştur
 */
function buildSubjectDescription(analysis: FazReadData): string {
  const segments: string[] = [];

  const sceneMap: Record<string, string> = {
    'EXPERIMENT': 'scientific experiment setup',
    'GEOMETRIC': 'geometric diagram',
    'EVENT': 'educational event scene',
    'PROCESS': 'process diagram',
    'DIAGRAM': 'educational diagram',
    'OTHER': 'educational illustration',
  };
  segments.push(sceneMap[analysis.sceneType] || 'educational illustration');

  if (analysis.objects.length > 0) {
    const objectDescs = analysis.objects.map(obj => {
      let desc = obj.name;
      if (obj.count > 1) desc = `${obj.count}x ${desc}`;
      if (obj.variant) desc += ` (${obj.variant})`;
      return desc;
    });
    segments.push(`containing: ${objectDescs.join(', ')}`);
  }

  if (analysis.relations.length > 0) {
    const relDescs = analysis.relations.map(rel => rel.description);
    segments.push(`relationships: ${relDescs.join('; ')}`);
  }

  if (analysis.orientation) {
    if (analysis.orientation.viewerLeft) {
      segments.push(`viewer left: ${analysis.orientation.viewerLeft}`);
    }
    if (analysis.orientation.viewerRight) {
      segments.push(`viewer right: ${analysis.orientation.viewerRight}`);
    }
  }

  if (analysis.scaleRules && analysis.scaleRules.length > 0) {
    segments.push(`scale rules: ${analysis.scaleRules.join(', ')}`);
  }

  return segments.join(', ');
}

/**
 * Nesne manifesti: adet/yön/ölçek kilidi
 */
function buildObjectManifest(
  objects: FazReadObject[],
  relations: FazReadRelation[]
): string {
  if (objects.length === 0) return '';

  const parts: string[] = [];

  const counts = objects.map(obj =>
    `exactly ${obj.count} ${obj.name}${obj.count > 1 ? 's' : ''}`
  );
  parts.push(`object count lock: ${counts.join(', ')}`);

  const directional = relations.filter(r => r.direction && r.direction !== 'NONE');
  if (directional.length > 0) {
    const dirs = directional.map(r => `${r.description} (${r.direction})`);
    parts.push(`directional relationships: ${dirs.join('; ')}`);
  }

  const sized = objects.filter(o => o.size);
  if (sized.length > 0) {
    const sizes = sized.map(o => `${o.name}: ${o.size}`);
    parts.push(`relative sizes: ${sizes.join(', ')}`);
  }

  return parts.join(', ');
}

/**
 * CVP atlandığında FAZ-READ'den default kompozisyon oluştur.
 */
export function buildDefaultComposition(analysisData: FazReadData): string {
  const parts: string[] = [];

  parts.push(`Scene: ${analysisData.sceneType}`);

  if (analysisData.objects.length > 0) {
    const objs = analysisData.objects.map(o => `${o.count}x ${o.name}`).join(', ');
    parts.push(`Objects: ${objs}`);
  }

  if (analysisData.relations.length > 0) {
    const rels = analysisData.relations.map(r => r.description).join('; ');
    parts.push(`Relations: ${rels}`);
  }

  parts.push(`Background: ${analysisData.backgroundPolicy || 'PURE_WHITE'}`);

  return parts.join('. ');
}
