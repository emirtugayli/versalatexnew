import fs from 'fs';
import path from 'path';
import { LAYER_MODULE_MAP, getLayerContextDependencies } from '../config/layers';
import type { AssembledPrompt, EditorSessionState, LayerResult, BufferLayerKey } from '../types';

const moduleCache = new Map<string, string>();

const MODULES_DIR = path.join(process.cwd(), 'src/lib/editor/prompts/modules');

async function loadModule(moduleName: string): Promise<string> {
  const cached = moduleCache.get(moduleName);
  if (cached) return cached;

  const filePath = path.join(MODULES_DIR, `${moduleName}.md`);
  const content = await fs.promises.readFile(filePath, 'utf-8');
  moduleCache.set(moduleName, content);
  return content;
}

/**
 * Prompt birleştirme: BASE + aktif modül + session context
 * Hedef: ~1750-1900 token per call (derinleştirilmiş)
 */
export async function assemblePrompt(
  session: EditorSessionState,
  layer: string,
  buffers?: Record<string, string>,
  subFocus?: string
): Promise<AssembledPrompt> {
  // 1. Base identity (her zaman)
  const base = await loadModule('00_BASE_IDENTITY');

  // 2. Aktif katman modülü
  const activeModuleName = LAYER_MODULE_MAP[layer];
  const moduleContent = activeModuleName
    ? await loadModule(activeModuleName)
    : '';

  // 3. Session context (katmana göre minimal)
  const context = buildContext(session, layer, buffers);

  // 4. Katmana özel yönlendirme
  const directive = getLayerDirective(layer, subFocus);

  const systemPrompt = `${base}\n\n${moduleContent}`;
  const userMessage = `## OTURUM BAĞLAMI\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n\n${directive}`;

  return { systemPrompt, userMessage };
}

/** K1 alt-odak direktifleri */
function getK1SubDirective(subFocus: string): string {
  switch (subFocus) {
    case 'K1_IMLA':
      return `Bu sayfayı K1 katmanında analiz et — SADECE FAZ-1.1 (TDK İmla Kontrolü).

Talimatlar:
1. Sayfadaki TÜM metin bloklarını sol üstten sağ alta doğru tara: başlık → soru kökleri → seçenekler → tablo/kutu/balon → altlık → sayfa no.
2. SADECE imla/yazım/TDK kuralları kapsamındaki hataları tespit et:
   - Yazım hataları (ayrı-bitişik, ek yazımı)
   - Şapka (^) eksiklikleri (hâlâ, kâr, rüzgâr vb.)
   - Eser adı italik kontrolü
   - OCR karışmaları (gerçek basım hatası olanlar)
   - Olumsuz ifade vurgu eksiklikleri
3. Dizgi standartları (boşluk, heceleme, numara, seçenek stili) ve sembol/magenta kontrollerini YAPMA — bunlar ayrı geçişte incelenecek.
4. Her hata için quote, issue, suggestion ve evidence alanlarını eksiksiz doldur.
5. Soru kökleri, seçenekler, tablo/kutu/balon içleri, başlık/altlık alanlarının hiçbirini atlama.
6. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    case 'K1_DIZGI':
      return `Bu sayfayı K1 katmanında analiz et — SADECE FAZ-1.2 (Dizgi Standartları) ve FAZ-1.3 (Sembol/Magenta).

Talimatlar:
1. Sayfadaki TÜM metin bloklarını sol üstten sağ alta doğru tara: başlık → soru kökleri → seçenekler → tablo/kutu/balon → altlık → sayfa no/optik kod.
2. FAZ-1.2 kontrolleri:
   - Heceleme hataları, tek harf sarkmaları
   - Çift boşluk, noktalama öncesi/sonrası hatalı boşluk
   - Birim aralığı tutarlılığı (10 kg, 20 cm, 180°C)
   - Optik kod/cevap kutusu hiza ve font tutarlılığı
   - Soru numarası sırası (atlama/mükerrer)
   - Seçenek stili tutarlılığı (A)/A./A)
3. FAZ-1.3 kontrolleri:
   - Magenta kod blokları (format, renk, okunurluk)
   - Matematik/geometri sembolleri
   - Kimya formülleri ve tepkime okları
   - Fizik birim ve vektör işaretleri
4. İmla/TDK yazım hatalarını RAPORLAMA — bunlar ayrı geçişte incelendi.
5. Her hata için quote, issue, suggestion ve evidence alanlarını eksiksiz doldur.
6. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    default:
      return getLayerDirective('K1');
  }
}

/** Katmana özel detaylı analiz yönlendirmesi */
function getLayerDirective(layer: string, subFocus?: string): string {
  if (layer === 'K1' && subFocus) {
    return getK1SubDirective(subFocus);
  }

  switch (layer) {
    case 'K1':
      return `Bu sayfayı K1 (TDK/Dizgi/Sembol) katmanında analiz et.

Talimatlar:
1. Sayfadaki TÜM metin bloklarını sol üstten sağ alta doğru tarayarak imla, dizgi ve sembol hatalarını tespit et.
2. Her hata için quote, issue, suggestion ve evidence alanlarını eksiksiz doldur.
3. Soru kökleri, seçenekler, tablo/kutu/balon içleri, başlık/altlık ve optik kod alanlarının hiçbirini atlama.
4. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    case 'K2':
      return `Bu sayfayı K2 (Pedagojik Uygunluk) katmanında analiz et.

Talimatlar:
1. Her soruyu sırasıyla incele: kazanım uyumu, görsel denetim, sınav tekniği ve Bloom seviyesi.
2. Sayısal soruların çeldiricilerinde hangi öğrenci hatasına dayandığını ZORUNLU olarak belirt.
3. Her görsel için S{no}-F{no}-P{no} etiketi ve D13 seviyesi ata.
4. Bloom seviyesi etiketini her soru için gerekçesiyle birlikte yaz.
5. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    case 'K3':
      return `Bu sayfayı K3 (Mizanpaj/Layout) katmanında analiz et.

Talimatlar:
1. Margin, padding, hizalama, optik denge ve baskı güvenliği kontrollerini sırasıyla uygula.
2. Her bulgu için mm cinsinden ölçüm değeri ve eşik değeri yaz.
3. Ölçüm belirsizse "OKUNAMADI" yaz, tahmin etme.
4. Tüm kutu/balon/tablo öğelerini tek tek kontrol et.
5. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    case 'K4':
      return `Bu sayfayı K4 (Cevap/Mantık) katmanında analiz et.

Talimatlar:
1. answerType değerine göre doğru çözüm modunu uygula (Denetim veya Çözüm).
2. Sayfadaki TÜM soruları sırasıyla çöz veya denetle — hiçbir soruyu atlama.
3. Her soru için tek satır trace (ispat) yaz.
4. spreadsheet tablosunu eksiksiz doldur.
5. HITL adaylarını belirle ve ayrıştır.
6. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    case 'K5':
      return `Bu sayfayı K5 (Kazanım Uyumu) katmanında analiz et.

Talimatlar:
1. MEB yılı kontrolü yap. Eksikse analizi durdur.
2. Her soru için kazanım eşleştirmesi, ölçme geçerliliği ve zorluk tutarlılığı kontrolü yap.
3. Başdenetçi paketi (kapsam/kayma/çapraz kazanım/sınav projeksiyonu) uygula.
4. K4 summary verileriyle çapraz doğrulama yap.
5. Tarama tamamlandığında ÖZ-DOĞRULAMA filtresi uygula.`;

    default:
      return `Bu sayfayı ${layer} katmanında analiz et.`;
  }
}

function buildContext(
  session: EditorSessionState,
  layer: string,
  buffers?: Record<string, string>
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    config: {
      level: session.level,
      grade: session.grade,
      subject: session.subjectLabel,
      pdfType: session.pdfType,
      pdfTypeLabel: session.pdfTypeLabel,
      testMode: session.testMode,
      reportMode: session.reportMode,
    },
    currentPage: {
      pageId: session.currentPageId,
      pageIndex: session.currentPageIndex,
      fingerprint: session.currentFingerprint,
      mebYear: session.mebYear,
      answerType: session.answerType,
    },
    currentLayer: layer,
  };

  if (!buffers) return base;

  const deps = getLayerContextDependencies(layer);
  if (deps.length === 0) return base;

  // K4 → K1 summary
  if (layer === 'K4' && buffers['k1']) {
    const k1Summary = safeParseSummary(buffers['k1']);
    if (k1Summary) base.k1Summary = k1Summary;
  }

  // K5 → K4 summary
  if (layer === 'K5' && buffers['k4']) {
    const k4Summary = safeParseSummary(buffers['k4']);
    if (k4Summary) base.k4Summary = k4Summary;
  }

  // SOLVE → K4 summary
  if (layer === 'SOLVE' && buffers['k4']) {
    const k4Summary = safeParseSummary(buffers['k4']);
    if (k4Summary) base.k4Summary = k4Summary;
  }

  // COMPARISON → K4 spreadsheet + K5 summary/findings + targetExam
  if (layer === 'COMPARISON') {
    if (buffers['k4']) {
      try {
        const k4Parsed = JSON.parse(buffers['k4']) as LayerResult;
        if (k4Parsed.spreadsheet) base.k4Spreadsheet = k4Parsed.spreadsheet;
      } catch { /* skip */ }
    }
    if (buffers['k5']) {
      base.k5Summary = safeParseSummary(buffers['k5']);
      try {
        const k5Parsed = JSON.parse(buffers['k5']) as LayerResult;
        if (k5Parsed.findings) base.k5Findings = k5Parsed.findings;
      } catch { /* skip */ }
    }
    base.targetExam = deriveTargetExam(session);
  }

  // SORU_IYILESTIRME → K1 + K2 + K4 + K5 summary'leri
  if (layer === 'SORU_IYILESTIRME') {
    if (buffers['k1']) base.k1Summary = safeParseSummary(buffers['k1']);
    if (buffers['k2']) base.k2Summary = safeParseSummary(buffers['k2']);
    if (buffers['k4']) {
      const k4Summary = safeParseSummary(buffers['k4']);
      if (k4Summary) base.k4Summary = k4Summary;
      try {
        const k4Parsed = JSON.parse(buffers['k4']);
        if (k4Parsed.spreadsheet) base.k4Spreadsheet = k4Parsed.spreadsheet;
      } catch { /* skip */ }
    }
    if (buffers['k5']) base.k5Summary = safeParseSummary(buffers['k5']);
  }

  // HITL → all summaries
  if (layer === 'HITL') {
    base.allSummaries = getAllSummaries(buffers);
  }

  // DUMP → all buffers (DUMP is backend-only, but context might be needed)
  if (layer === 'DUMP') {
    base.allBuffers = buffers;
  }

  return base;
}

function safeParseSummary(bufferData: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(bufferData) as LayerResult;
    return (parsed.summary as unknown as Record<string, unknown>) || null;
  } catch {
    return null;
  }
}

function getAllSummaries(buffers: Record<string, string>): Record<string, unknown> {
  const summaries: Record<string, unknown> = {};
  const keys: BufferLayerKey[] = ['k1', 'k2', 'k3', 'k4', 'k5'];
  for (const key of keys) {
    if (buffers[key]) {
      summaries[key] = safeParseSummary(buffers[key]);
    }
  }
  return summaries;
}

/** DOC_MAP için özel prompt: sayfa bazlı haritalama (BASE_IDENTITY dahil değil — format çakışmasını önler) */
export async function assembleDocMapPrompt(
  session: EditorSessionState,
  pageIndex: number
): Promise<AssembledPrompt> {
  const docMapModule = await loadModule('10_DOC_MAP');

  const context = {
    config: {
      level: session.level,
      grade: session.grade,
      subject: session.subjectLabel,
      pdfType: session.pdfType,
    },
    pageIndex,
    totalPages: session.totalPages,
  };

  const systemPrompt = docMapModule;
  const userMessage = `## OTURUM BAĞLAMI\n\`\`\`json\n${JSON.stringify(context, null, 2)}\n\`\`\`\n\nBu sayfayı haritala. PDF sayfa numarası: ${pageIndex + 1}`;

  return { systemPrompt, userMessage };
}

/** COMPARISON katmanı için hedef sınav türünü belirle */
function deriveTargetExam(session: EditorSessionState): string {
  if (session.grade === '8' || session.level === 'SINAV_HAZIRLIK') {
    if (session.grade === '8' || session.grade === 'LGS') return 'LGS';
    if (['TYT', '12'].includes(session.grade)) return 'TYT';
  }
  return 'KONU_TARAMA';
}
