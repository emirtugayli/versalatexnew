import { prisma } from '@/lib/db';
import type {
  SekilSessionConfig,
  SekilSessionState,
  SekilBufferPhase,
} from '../types';
import { getStyleTokenSet } from '../config/styles';

// --- Session CRUD ---

export async function createSession(config: SekilSessionConfig, projectId?: string, userId?: string): Promise<SekilSessionState> {
  const selectedStyleTokenSet = config.selectedStyleId
    ? getStyleTokenSet(config.selectedStyleId) ?? null
    : null;

  const session = await prisma.sekilSession.create({
    data: {
      projectId: projectId || null,
      userId: userId || '',
      level: config.level,
      subject: config.subject,
      subjectLabel: config.subjectLabel,
      textPolicy: config.textPolicy || 'NO_TEXT',
      minFontSize: config.minFontSize ?? null,
      aspectRatio: config.aspectRatio || '1:1',
      layoutType: config.layoutType || 'SINGLE_COLUMN',
      usage: config.usage || 'SCREEN',
      selectedStyleId: config.selectedStyleId ?? null,
      selectedStyleTokenSet,
      styleSource: config.styleSource ?? null,
      userStylePrompt: config.userStylePrompt ?? null,
      compositionInput: config.compositionInput,
      currentPhase: 'SETUP',
      completedPhases: JSON.stringify([]),
    },
    include: { buffers: true, images: true },
  });

  return session as unknown as SekilSessionState;
}

export async function getSession(id: string): Promise<SekilSessionState | null> {
  const session = await prisma.sekilSession.findUnique({
    where: { id },
    include: {
      buffers: true,
      images: { orderBy: { version: 'desc' } },
    },
  });

  return session as unknown as SekilSessionState | null;
}

export async function deleteSession(id: string): Promise<void> {
  await prisma.sekilSession.delete({ where: { id } });
}

// --- Analiz ---

export async function updateAnalysis(
  id: string,
  data: {
    analysisData: string;
    compositionType: string;
    systemType: string;
    experimentCheckPassed?: boolean;
    inputText?: string;
    inputImageData?: string;
  }
): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data,
  });
}

// --- Phase Tracking ---

export async function updatePhase(id: string, phase: string): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data: { currentPhase: phase },
  });
}

export async function completePhase(id: string, phase: string): Promise<void> {
  const session = await prisma.sekilSession.findUnique({
    where: { id },
    select: { completedPhases: true },
  });

  let completed: string[] = [];
  try {
    completed = JSON.parse(session?.completedPhases || '[]');
  } catch { /* empty */ }

  if (!completed.includes(phase)) {
    completed.push(phase);
  }

  await prisma.sekilSession.update({
    where: { id },
    data: {
      currentPhase: phase,
      completedPhases: JSON.stringify(completed),
    },
  });
}

export function isPhaseCompleted(session: SekilSessionState, phase: string): boolean {
  try {
    const completed: string[] = JSON.parse(session.completedPhases || '[]');
    return completed.includes(phase);
  } catch {
    return false;
  }
}

// --- Buffers ---

export async function saveBuffer(
  id: string,
  phase: SekilBufferPhase,
  data: object
): Promise<void> {
  await prisma.sekilBuffer.upsert({
    where: { sessionId_phase: { sessionId: id, phase } },
    create: { sessionId: id, phase, data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  });
}

export async function getBuffer(
  id: string,
  phase: SekilBufferPhase
): Promise<object | null> {
  const buffer = await prisma.sekilBuffer.findUnique({
    where: { sessionId_phase: { sessionId: id, phase } },
  });

  if (!buffer) return null;
  try {
    return JSON.parse(buffer.data);
  } catch {
    return null;
  }
}

export async function getAllBuffers(
  id: string
): Promise<Record<string, string>> {
  const buffers = await prisma.sekilBuffer.findMany({
    where: { sessionId: id },
  });

  const result: Record<string, string> = {};
  for (const b of buffers) {
    result[b.phase] = b.data;
  }
  return result;
}

// --- CVP ---

export async function saveCvpData(id: string, cvpData: string): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data: { cvpData },
  });
}

export async function selectVariant(
  id: string,
  variant: string,
  lockedComposition: string
): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data: { selectedVariant: variant, lockedComposition },
  });
}

// --- Render ---

export async function saveInternalPrompt(id: string, prompt: string): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data: { internalPrompt: prompt },
  });
}

export async function saveRender(
  id: string,
  imageData: string,
  mimeType: string,
  internalPrompt: string
): Promise<string> {
  // Mevcut en yuksek versiyonu bul
  const latest = await prisma.sekilImage.findFirst({
    where: { sessionId: id },
    orderBy: { version: 'desc' },
    select: { version: true },
  });

  const nextVersion = (latest?.version ?? 0) + 1;

  const image = await prisma.sekilImage.create({
    data: {
      sessionId: id,
      version: nextVersion,
      imageData,
      imageMimeType: mimeType,
      internalPrompt,
    },
  });

  return image.id;
}

export async function getLatestImage(
  id: string
): Promise<{ imageData: string; mimeType: string; internalPrompt: string | null; id: string } | null> {
  const image = await prisma.sekilImage.findFirst({
    where: { sessionId: id },
    orderBy: { version: 'desc' },
  });

  if (!image?.imageData) return null;
  return {
    id: image.id,
    imageData: image.imageData,
    mimeType: image.imageMimeType || 'image/png',
    internalPrompt: image.internalPrompt,
  };
}

// --- Reset Render (yeni uretim) ---

export async function resetRender(id: string): Promise<void> {
  await prisma.sekilSession.update({
    where: { id },
    data: {
      internalPrompt: null,
      currentPhase: 'RENDER',
    },
  });

  // Eval ve GROA buffer'larini temizle
  await prisma.sekilBuffer.deleteMany({
    where: {
      sessionId: id,
      phase: { in: ['eval', 'groa'] },
    },
  });
}
