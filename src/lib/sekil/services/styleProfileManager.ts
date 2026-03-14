import { prisma } from '@/lib/db';
import type { SekilStyleProfileData, StyleProfileCreateInput } from '../types';

// --- Style Profile CRUD ---

export async function createStyleProfile(
  input: StyleProfileCreateInput
): Promise<SekilStyleProfileData> {
  const profile = await prisma.sekilStyleProfile.create({
    data: {
      projectId: input.projectId,
      name: input.name,
      baseStyleId: input.baseStyleId ?? null,
      colorPalette: input.colorPalette ? JSON.stringify(input.colorPalette) : null,
      lineWeight: input.lineWeight ?? null,
      shadingStyle: input.shadingStyle ?? null,
      backgroundStyle: input.backgroundStyle ?? null,
      texture: input.texture ?? null,
      styleTokens: input.styleTokens ?? null,
      negativeTokens: input.negativeTokens ?? null,
    },
  });
  return parseProfileRow(profile);
}

export async function getStyleProfile(id: string): Promise<SekilStyleProfileData | null> {
  const profile = await prisma.sekilStyleProfile.findUnique({
    where: { id },
  });
  if (!profile) return null;
  return parseProfileRow(profile);
}

export async function getStyleProfilesByProject(
  projectId: string
): Promise<SekilStyleProfileData[]> {
  const profiles = await prisma.sekilStyleProfile.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
  });
  return profiles.map(parseProfileRow);
}

export async function updateStyleProfile(
  id: string,
  data: Partial<StyleProfileCreateInput> & { referenceImage?: string }
): Promise<SekilStyleProfileData> {
  const profile = await prisma.sekilStyleProfile.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.baseStyleId !== undefined && { baseStyleId: data.baseStyleId }),
      ...(data.colorPalette !== undefined && { colorPalette: JSON.stringify(data.colorPalette) }),
      ...(data.lineWeight !== undefined && { lineWeight: data.lineWeight }),
      ...(data.shadingStyle !== undefined && { shadingStyle: data.shadingStyle }),
      ...(data.backgroundStyle !== undefined && { backgroundStyle: data.backgroundStyle }),
      ...(data.texture !== undefined && { texture: data.texture }),
      ...(data.styleTokens !== undefined && { styleTokens: data.styleTokens }),
      ...(data.negativeTokens !== undefined && { negativeTokens: data.negativeTokens }),
      ...(data.referenceImage !== undefined && { referenceImage: data.referenceImage }),
    },
  });
  return parseProfileRow(profile);
}

export async function deleteStyleProfile(id: string): Promise<void> {
  await prisma.sekilStyleProfile.delete({ where: { id } });
}

export async function setStyleReferenceImage(
  id: string,
  imageBase64: string
): Promise<void> {
  await prisma.sekilStyleProfile.update({
    where: { id },
    data: { referenceImage: imageBase64 },
  });
}

// --- Helpers ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseProfileRow(row: any): SekilStyleProfileData {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    baseStyleId: row.baseStyleId,
    colorPalette: safeJsonParse(row.colorPalette),
    lineWeight: row.lineWeight,
    shadingStyle: row.shadingStyle,
    backgroundStyle: row.backgroundStyle,
    texture: row.texture,
    styleTokens: row.styleTokens,
    negativeTokens: row.negativeTokens,
    referenceImage: row.referenceImage,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function safeJsonParse<T>(str: string | null | undefined): T | null {
  if (!str) return null;
  try {
    return JSON.parse(str) as T;
  } catch {
    return null;
  }
}
