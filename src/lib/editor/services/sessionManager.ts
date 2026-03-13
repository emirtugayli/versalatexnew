import { prisma } from '@/lib/db';
import type {
  EditorSessionConfig,
  EditorSessionState,
  EditorBufferRecord,
  EditorPageHistoryRecord,
  BufferLayerKey,
  LayerResult,
  PageMapEntry,
} from '../types';
import { REPORT_MODE_GATE } from '../config/layers';

// --- Session CRUD ---

export async function createSession(config: EditorSessionConfig, projectId?: string, userId?: string): Promise<EditorSessionState> {
  const firstReportGate = `L${config.reportMode}`;

  const session = await prisma.editorSession.create({
    data: {
      projectId: projectId || null,
      userId: userId || '',
      level: config.level,
      grade: config.grade,
      subject: config.subject,
      subjectLabel: config.subjectLabel,
      pdfType: config.pdfType,
      pdfTypeLabel: config.pdfTypeLabel,
      testMode: config.testMode,
      reportMode: config.reportMode,
      dimension: config.dimension || 'A4',
      aiModel: config.aiModel || 'gemini',
      firstReportGate,
      currentLayer: 'SETUP',
      completedLayers: JSON.stringify([]),
    },
    include: { buffers: true, pageHistory: true, pages: true },
  });

  return session as unknown as EditorSessionState;
}

export async function getSession(id: string): Promise<EditorSessionState | null> {
  const session = await prisma.editorSession.findUnique({
    where: { id },
    include: {
      buffers: true,
      pageHistory: { orderBy: { timestamp: 'desc' } },
      pages: { orderBy: { pageIndex: 'asc' } },
    },
  });

  return session as unknown as EditorSessionState | null;
}

export async function deleteSession(id: string): Promise<void> {
  await prisma.editorSession.delete({ where: { id } });
}

// --- Progress ---

export async function updateProgress(
  id: string,
  layer: string,
  phase: string
): Promise<void> {
  const session = await prisma.editorSession.findUnique({
    where: { id },
    select: { completedLayers: true },
  });

  let completed: string[] = [];
  try {
    completed = JSON.parse(session?.completedLayers || '[]');
  } catch { /* empty */ }

  if (phase === 'COMPLETED' && !completed.includes(layer)) {
    completed.push(layer);
  }

  await prisma.editorSession.update({
    where: { id },
    data: {
      currentLayer: layer,
      currentPhase: phase,
      completedLayers: JSON.stringify(completed),
    },
  });
}

// --- Buffers ---

export async function saveBuffer(
  id: string,
  layer: BufferLayerKey,
  data: LayerResult
): Promise<void> {
  await prisma.editorBuffer.upsert({
    where: { sessionId_layer: { sessionId: id, layer } },
    create: { sessionId: id, layer, data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  });
}

export async function getBuffer(
  id: string,
  layer: BufferLayerKey
): Promise<LayerResult | null> {
  const buffer = await prisma.editorBuffer.findUnique({
    where: { sessionId_layer: { sessionId: id, layer } },
  });

  if (!buffer) return null;
  try {
    return JSON.parse(buffer.data) as LayerResult;
  } catch {
    return null;
  }
}

export async function getAllBuffers(
  id: string
): Promise<Record<string, string>> {
  const buffers = await prisma.editorBuffer.findMany({
    where: { sessionId: id },
  });

  const result: Record<string, string> = {};
  for (const b of buffers) {
    result[b.layer] = b.data;
  }
  return result;
}

export async function resetPageBuffers(id: string): Promise<void> {
  await prisma.editorBuffer.deleteMany({
    where: { sessionId: id },
  });
}

// --- Document ---

export async function updateDocument(
  id: string,
  data: {
    fileName?: string;
    totalPages?: number;
    docMapData?: string;
    docMapLocked?: boolean;
    docId?: string;
  }
): Promise<void> {
  await prisma.editorSession.update({
    where: { id },
    data,
  });
}

export async function confirmMap(
  id: string,
  docMap: PageMapEntry[]
): Promise<void> {
  await prisma.editorSession.update({
    where: { id },
    data: {
      docMapData: JSON.stringify(docMap),
      docMapLocked: true,
      currentLayer: 'PAGE_LOCK',
    },
  });
}

// --- Pages (images) ---

export async function savePage(
  id: string,
  pageIndex: number,
  imageData: string,
  mimeType: string
): Promise<void> {
  await prisma.editorPage.upsert({
    where: { sessionId_pageIndex: { sessionId: id, pageIndex } },
    create: { sessionId: id, pageIndex, imageData, imageMimeType: mimeType },
    update: { imageData, imageMimeType: mimeType },
  });
}

export async function getPageImage(
  id: string,
  pageIndex: number
): Promise<{ imageData: string; mimeType: string } | null> {
  const page = await prisma.editorPage.findUnique({
    where: { sessionId_pageIndex: { sessionId: id, pageIndex } },
  });

  if (!page?.imageData) return null;
  return { imageData: page.imageData, mimeType: page.imageMimeType || 'image/jpeg' };
}

// --- Page Lock ---

export async function lockPage(
  id: string,
  pageIndex: number,
  mebYear: string,
  answerType: string
): Promise<void> {
  // Fingerprint'i docMap'ten oluştur
  const session = await prisma.editorSession.findUnique({
    where: { id },
    select: { docMapData: true },
  });

  let fingerprint = `PDF_SAYFA=${pageIndex + 1}`;
  if (session?.docMapData) {
    try {
      const docMap: PageMapEntry[] = JSON.parse(session.docMapData);
      const entry = docMap.find(e => e.pdfPage === pageIndex + 1);
      if (entry) {
        const q = Array.isArray(entry.questions) ? entry.questions : [];
        fingerprint = `PDF_SAYFA=${entry.pdfPage} | KITAP_SAYFA=${entry.bookPage} | SORULAR=${q.join(',')} | ILK_SORU='${entry.firstQuestionPreview?.slice(0, 30) ?? ''}'`;
      }
    } catch { /* ignore */ }
  }

  const pageId = `PDF_SAYFA=${pageIndex + 1}`;

  await prisma.editorSession.update({
    where: { id },
    data: {
      currentPageId: pageId,
      currentPageIndex: pageIndex,
      currentFingerprint: fingerprint,
      mebYear,
      answerType,
      pageLocked: true,
      currentLayer: 'K1',
      currentPhase: null,
    },
  });
}

// --- Page History ---

export async function savePageToHistory(
  id: string,
  pageId: string,
  pageIndex: number,
  score: number | null,
  hasCritical: boolean,
  decision: string | null,
  summaryNote: string | null,
  dumpData: string | null
): Promise<void> {
  await prisma.editorPageHistory.create({
    data: {
      sessionId: id,
      pageId,
      pageIndex,
      score,
      hasCritical,
      decision,
      summaryNote,
      dumpData,
    },
  });
}

export async function getPageHistory(id: string): Promise<EditorPageHistoryRecord[]> {
  const history = await prisma.editorPageHistory.findMany({
    where: { sessionId: id },
    orderBy: { timestamp: 'desc' },
  });
  return history as unknown as EditorPageHistoryRecord[];
}

// --- Navigation ---

export async function nextPage(id: string): Promise<void> {
  await resetPageBuffers(id);
  await prisma.editorSession.update({
    where: { id },
    data: {
      pageLocked: false,
      currentLayer: 'PAGE_LOCK',
      currentPhase: null,
      currentPageId: null,
      currentPageIndex: null,
      currentFingerprint: null,
      mebYear: null,
      answerType: null,
    },
  });
}

export async function completeSession(id: string): Promise<void> {
  await prisma.editorSession.update({
    where: { id },
    data: { status: 'COMPLETED', currentLayer: 'COMPLETE' },
  });
}

// --- Report Mode Visibility ---

export function getVisibleLayerStart(reportMode: number): string {
  return REPORT_MODE_GATE[reportMode] || 'K1';
}
