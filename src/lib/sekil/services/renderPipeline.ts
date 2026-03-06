import type { FazReadData, FazReadObject, FazReadRelation, SekilSessionState } from '../types';

/**
 * Render Pipeline — Deterministik internal prompt derleme.
 * Gemini CAGIRMAZ. Sadece string birlestirme yapar.
 *
 * 03_RENDER_SCHEMA.md ve 04_RENDER_SCENE.md dosyalarindaki
 * pipeline kurallarini programatik olarak uygular.
 */
export function compileInternalPrompt(
  session: SekilSessionState,
  analysisData: FazReadData,
  composition?: string | null
): string {
  const parts: string[] = [];

  // 1. Perspektif kilidi
  if (session.compositionType !== 'TYPE_SCENE') {
    parts.push('2D flat vector illustration, straight side view');
  } else {
    parts.push('pedagogic scene illustration, clear readable composition');
  }

  // 2. Konu / Sahne aciklamasi
  parts.push(buildSubjectDescription(analysisData));

  // 3. Object Manifest
  const manifestDesc = buildObjectManifest(analysisData.objects, analysisData.relations);
  if (manifestDesc) {
    parts.push(manifestDesc);
  }

  // 4. Fiziksel kanitlar (deney + kapali sistem)
  if (analysisData.sceneType === 'EXPERIMENT' && analysisData.systemType === 'CLOSED') {
    parts.push('airtight sealed connection on ALL containers');
    parts.push('fused glass joints, no open surfaces');
    parts.push('gas exchange ONLY through connection tubes');
  }

  // 5. Kompozisyon (CVP'den veya default)
  if (composition) {
    parts.push(composition);
  }

  // 6. Stil token seti
  parts.push(session.selectedStyleTokenSet || 'clean pedagogic illustration');

  // 7. Arka plan
  if (session.compositionType === 'TYPE_SCENE') {
    parts.push('contextual light background, minimal clutter, pedagogically clean');
  } else {
    parts.push('pure white background, clean, isolated');
  }

  // 8. Yazi politikasi
  switch (session.textPolicy) {
    case 'NO_TEXT':
      parts.push('no text, no letters, no numbers, no labels');
      break;
    case 'SHORT_LABEL':
      parts.push('minimal legible short labels allowed');
      break;
    case 'INSTRUCTION':
      parts.push('instruction text allowed, readable, minimal');
      break;
  }

  // 9. Negatifler
  parts.push('do not mirror, do not flip horizontally');
  if (session.compositionType !== 'TYPE_SCENE') {
    parts.push('no 3D, no perspective, no isometric');
  }

  return parts.join(', ');
}

/**
 * FAZ-READ analizinden konu/sahne aciklamasi olustur
 */
function buildSubjectDescription(analysis: FazReadData): string {
  const segments: string[] = [];

  // Sahne tipi
  const sceneMap: Record<string, string> = {
    'EXPERIMENT': 'scientific experiment setup',
    'GEOMETRIC': 'geometric diagram',
    'EVENT': 'educational event scene',
    'PROCESS': 'process diagram',
    'DIAGRAM': 'educational diagram',
    'OTHER': 'educational illustration',
  };
  segments.push(sceneMap[analysis.sceneType] || 'educational illustration');

  // Nesneler listesi
  if (analysis.objects.length > 0) {
    const objectDescs = analysis.objects.map(obj => {
      let desc = obj.name;
      if (obj.count > 1) desc = `${obj.count}x ${desc}`;
      if (obj.variant) desc += ` (${obj.variant})`;
      return desc;
    });
    segments.push(`containing: ${objectDescs.join(', ')}`);
  }

  // Iliskiler
  if (analysis.relations.length > 0) {
    const relDescs = analysis.relations.map(rel => rel.description);
    segments.push(`relationships: ${relDescs.join('; ')}`);
  }

  // Yonlendirme
  if (analysis.orientation) {
    if (analysis.orientation.viewerLeft) {
      segments.push(`viewer left: ${analysis.orientation.viewerLeft}`);
    }
    if (analysis.orientation.viewerRight) {
      segments.push(`viewer right: ${analysis.orientation.viewerRight}`);
    }
  }

  // Olcek kurallari
  if (analysis.scaleRules && analysis.scaleRules.length > 0) {
    segments.push(`scale rules: ${analysis.scaleRules.join(', ')}`);
  }

  return segments.join(', ');
}

/**
 * Nesne manifesti: adet/yon/olcek kilidi
 */
function buildObjectManifest(
  objects: FazReadObject[],
  relations: FazReadRelation[]
): string {
  if (objects.length === 0) return '';

  const parts: string[] = [];

  // Nesne adetleri (hard-lock)
  const counts = objects.map(obj =>
    `exactly ${obj.count} ${obj.name}${obj.count > 1 ? 's' : ''}`
  );
  parts.push(`object count lock: ${counts.join(', ')}`);

  // Yonler
  const directional = relations.filter(r => r.direction && r.direction !== 'NONE');
  if (directional.length > 0) {
    const dirs = directional.map(r => `${r.description} (${r.direction})`);
    parts.push(`directional relationships: ${dirs.join('; ')}`);
  }

  // Boyut referanslari
  const sized = objects.filter(o => o.size);
  if (sized.length > 0) {
    const sizes = sized.map(o => `${o.name}: ${o.size}`);
    parts.push(`relative sizes: ${sizes.join(', ')}`);
  }

  return parts.join(', ');
}

/**
 * CVP atlandiginda FAZ-READ'den default kompozisyon olustur.
 * Basit bir metin aciklamasi: nesne listesi + yerlesiim + sahne tipi.
 */
export function buildDefaultComposition(analysisData: FazReadData): string {
  const parts: string[] = [];

  // Sahne tipi
  parts.push(`Scene: ${analysisData.sceneType}`);

  // Nesneler
  if (analysisData.objects.length > 0) {
    const objs = analysisData.objects.map(o => `${o.count}x ${o.name}`).join(', ');
    parts.push(`Objects: ${objs}`);
  }

  // Iliskiler
  if (analysisData.relations.length > 0) {
    const rels = analysisData.relations.map(r => r.description).join('; ');
    parts.push(`Relations: ${rels}`);
  }

  // Arka plan
  parts.push(`Background: ${analysisData.backgroundPolicy || 'PURE_WHITE'}`);

  return parts.join('. ');
}
