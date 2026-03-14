import { prisma } from '@/lib/db';
import type {
  SekilCharacterData,
  CharacterCreateInput,
  CharacterPhysicalTraits,
  CharacterClothing,
} from '../types';

// --- Character CRUD ---

export async function createCharacter(
  input: CharacterCreateInput
): Promise<SekilCharacterData> {
  const promptFragment = buildPromptFragment(input);

  const character = await prisma.sekilCharacter.create({
    data: {
      projectId: input.projectId,
      name: input.name,
      ageRange: input.ageRange ?? null,
      gender: input.gender ?? null,
      physicalTraits: input.physicalTraits ? JSON.stringify(input.physicalTraits) : null,
      clothing: input.clothing ? JSON.stringify(input.clothing) : null,
      accessories: input.accessories ? JSON.stringify(input.accessories) : null,
      personality: input.personality ?? null,
      colorPalette: input.colorPalette ? JSON.stringify(input.colorPalette) : null,
      promptFragment,
    },
  });

  return parseCharacterRow(character);
}

export async function getCharacter(id: string): Promise<SekilCharacterData | null> {
  const character = await prisma.sekilCharacter.findUnique({
    where: { id },
  });
  if (!character) return null;
  return parseCharacterRow(character);
}

export async function getCharactersByProject(projectId: string): Promise<SekilCharacterData[]> {
  const characters = await prisma.sekilCharacter.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
  });
  return characters.map(parseCharacterRow);
}

export async function updateCharacter(
  id: string,
  input: Partial<CharacterCreateInput>
): Promise<SekilCharacterData> {
  // Rebuild prompt fragment if relevant fields change
  const existing = await prisma.sekilCharacter.findUnique({ where: { id } });
  if (!existing) throw new Error('Karakter bulunamadı');

  const mergedInput: CharacterCreateInput = {
    projectId: existing.projectId,
    name: input.name ?? existing.name,
    ageRange: input.ageRange ?? existing.ageRange ?? undefined,
    gender: input.gender ?? existing.gender ?? undefined,
    physicalTraits: input.physicalTraits ?? safeJsonParse<CharacterPhysicalTraits>(existing.physicalTraits),
    clothing: input.clothing ?? safeJsonParse<CharacterClothing>(existing.clothing),
    accessories: input.accessories ?? safeJsonParse<string[]>(existing.accessories),
    personality: input.personality ?? existing.personality ?? undefined,
    colorPalette: input.colorPalette ?? safeJsonParse<string[]>(existing.colorPalette),
  };

  const promptFragment = buildPromptFragment(mergedInput);

  const updated = await prisma.sekilCharacter.update({
    where: { id },
    data: {
      name: mergedInput.name,
      ageRange: mergedInput.ageRange ?? null,
      gender: mergedInput.gender ?? null,
      physicalTraits: mergedInput.physicalTraits ? JSON.stringify(mergedInput.physicalTraits) : null,
      clothing: mergedInput.clothing ? JSON.stringify(mergedInput.clothing) : null,
      accessories: mergedInput.accessories ? JSON.stringify(mergedInput.accessories) : null,
      personality: mergedInput.personality ?? null,
      colorPalette: mergedInput.colorPalette ? JSON.stringify(mergedInput.colorPalette) : null,
      promptFragment,
    },
  });

  return parseCharacterRow(updated);
}

export async function deleteCharacter(id: string): Promise<void> {
  await prisma.sekilCharacter.delete({ where: { id } });
}

// --- Character Sheet ---

export async function saveCharacterSheet(
  id: string,
  sheets: {
    front?: string;
    threeQ?: string;
    profile?: string;
    expressions?: string;
  }
): Promise<void> {
  await prisma.sekilCharacter.update({
    where: { id },
    data: {
      sheetFront: sheets.front ?? undefined,
      sheetThreeQ: sheets.threeQ ?? undefined,
      sheetProfile: sheets.profile ?? undefined,
      sheetExpressions: sheets.expressions ?? undefined,
    },
  });
}

// --- Character References for Gemini ---

export async function getCharacterReferences(
  characterIds: string[]
): Promise<{ image: string; description: string }[]> {
  if (characterIds.length === 0) return [];

  const characters = await prisma.sekilCharacter.findMany({
    where: { id: { in: characterIds } },
  });

  const refs: { image: string; description: string }[] = [];

  for (const char of characters) {
    const parsed = parseCharacterRow(char);
    // Prefer front sheet as primary reference
    if (parsed.sheetFront) {
      refs.push({
        image: parsed.sheetFront,
        description: parsed.promptFragment || `Character: ${parsed.name}`,
      });
    }
    // Add 3/4 view as secondary reference if available
    if (parsed.sheetThreeQ && refs.length < 4) {
      refs.push({
        image: parsed.sheetThreeQ,
        description: `${parsed.name} - 3/4 view`,
      });
    }
  }

  // Max 4 character references (Gemini limit)
  return refs.slice(0, 4);
}

// --- Prompt Fragment Builder ---

export function buildPromptFragment(input: CharacterCreateInput): string {
  const parts: string[] = [];

  parts.push(`Character name: ${input.name}`);

  if (input.ageRange) {
    parts.push(`Age: ${input.ageRange}`);
  }
  if (input.gender) {
    parts.push(`Gender: ${input.gender}`);
  }

  // Physical traits
  if (input.physicalTraits) {
    const t = input.physicalTraits;
    const traits: string[] = [];
    if (t.hair) traits.push(`${t.hair} hair`);
    if (t.hairColor) traits.push(`hair color: ${t.hairColor}`);
    if (t.eyeColor) traits.push(`${t.eyeColor} eyes`);
    if (t.skinTone) traits.push(`${t.skinTone} skin`);
    if (t.height) traits.push(`${t.height} height`);
    if (t.headRatio) traits.push(`proportions: ${t.headRatio}`);
    if (t.distinguishingFeatures) {
      traits.push(`distinguishing features: ${t.distinguishingFeatures.join(', ')}`);
    }
    if (traits.length > 0) {
      parts.push(`Physical: ${traits.join(', ')}`);
    }
  }

  // Clothing
  if (input.clothing) {
    const c = input.clothing;
    const clothes: string[] = [];
    if (c.top) clothes.push(`${c.top}${c.topColor ? ` (${c.topColor})` : ''}`);
    if (c.bottom) clothes.push(`${c.bottom}${c.bottomColor ? ` (${c.bottomColor})` : ''}`);
    if (c.shoes) clothes.push(`${c.shoes}${c.shoesColor ? ` (${c.shoesColor})` : ''}`);
    if (c.additional) clothes.push(c.additional);
    if (clothes.length > 0) {
      parts.push(`Clothing: ${clothes.join(', ')}`);
    }
  }

  // Accessories
  if (input.accessories && input.accessories.length > 0) {
    parts.push(`Accessories: ${input.accessories.join(', ')}`);
  }

  // Personality
  if (input.personality) {
    parts.push(`Personality: ${input.personality}`);
  }

  return parts.join('. ') + '.';
}

// --- Helpers ---

function safeJsonParse<T>(str: string | null | undefined): T | undefined {
  if (!str) return undefined;
  try {
    return JSON.parse(str) as T;
  } catch {
    return undefined;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseCharacterRow(row: any): SekilCharacterData {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    ageRange: row.ageRange,
    gender: row.gender,
    physicalTraits: safeJsonParse(row.physicalTraits) ?? null,
    clothing: safeJsonParse(row.clothing) ?? null,
    accessories: safeJsonParse(row.accessories) ?? null,
    personality: row.personality,
    sheetFront: row.sheetFront,
    sheetThreeQ: row.sheetThreeQ,
    sheetProfile: row.sheetProfile,
    sheetExpressions: row.sheetExpressions,
    colorPalette: safeJsonParse(row.colorPalette) ?? null,
    promptFragment: row.promptFragment,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
