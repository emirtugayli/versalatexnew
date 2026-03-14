import { prisma } from '@/lib/db';
import type {
  SekilBookData,
  SekilChapterData,
  SekilPageData,
  SekilPageVersionData,
  BookStatus,
  PageStatus,
} from '../types';

// --- Book CRUD ---

export async function createBook(input: {
  projectId: string;
  title: string;
  description?: string;
  styleProfileId?: string;
  printConfig?: string;
}): Promise<SekilBookData> {
  const book = await prisma.sekilBook.create({
    data: {
      projectId: input.projectId,
      title: input.title,
      description: input.description ?? null,
      styleProfileId: input.styleProfileId ?? null,
      printConfig: input.printConfig ?? null,
    },
    include: {
      chapters: {
        include: { pages: true },
        orderBy: { order: 'asc' },
      },
      characters: { include: { character: true } },
    },
  });
  return parseBookRow(book);
}

export async function getBook(id: string): Promise<SekilBookData | null> {
  const book = await prisma.sekilBook.findUnique({
    where: { id },
    include: {
      chapters: {
        include: {
          pages: {
            include: { versions: { orderBy: { versionNumber: 'desc' } } },
            orderBy: { pageNumber: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
      characters: { include: { character: true } },
    },
  });
  if (!book) return null;
  return parseBookRow(book);
}

export async function getBooksByProject(projectId: string): Promise<SekilBookData[]> {
  const books = await prisma.sekilBook.findMany({
    where: { projectId },
    include: {
      chapters: {
        include: { pages: true },
        orderBy: { order: 'asc' },
      },
      characters: { include: { character: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return books.map(parseBookRow);
}

export async function updateBook(
  id: string,
  data: {
    title?: string;
    description?: string;
    styleProfileId?: string | null;
    printConfig?: string;
    status?: BookStatus;
  }
): Promise<SekilBookData> {
  const book = await prisma.sekilBook.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.styleProfileId !== undefined && { styleProfileId: data.styleProfileId }),
      ...(data.printConfig !== undefined && { printConfig: data.printConfig }),
      ...(data.status !== undefined && { status: data.status }),
    },
    include: {
      chapters: {
        include: { pages: true },
        orderBy: { order: 'asc' },
      },
      characters: { include: { character: true } },
    },
  });
  return parseBookRow(book);
}

export async function deleteBook(id: string): Promise<void> {
  await prisma.sekilBook.delete({ where: { id } });
}

// --- Book Characters ---

export async function addCharacterToBook(bookId: string, characterId: string): Promise<void> {
  await prisma.sekilBookCharacter.create({
    data: { bookId, characterId },
  });
}

export async function removeCharacterFromBook(bookId: string, characterId: string): Promise<void> {
  await prisma.sekilBookCharacter.delete({
    where: { bookId_characterId: { bookId, characterId } },
  });
}

// --- Chapter CRUD ---

export async function createChapter(input: {
  bookId: string;
  title: string;
  order?: number;
}): Promise<SekilChapterData> {
  // Auto-determine order if not provided
  let order = input.order;
  if (order === undefined) {
    const lastChapter = await prisma.sekilChapter.findFirst({
      where: { bookId: input.bookId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });
    order = (lastChapter?.order ?? 0) + 1;
  }

  const chapter = await prisma.sekilChapter.create({
    data: {
      bookId: input.bookId,
      title: input.title,
      order,
    },
    include: { pages: true },
  });
  return parseChapterRow(chapter);
}

export async function updateChapter(
  id: string,
  data: { title?: string; order?: number }
): Promise<SekilChapterData> {
  const chapter = await prisma.sekilChapter.update({
    where: { id },
    data,
    include: { pages: true },
  });
  return parseChapterRow(chapter);
}

export async function deleteChapter(id: string): Promise<void> {
  await prisma.sekilChapter.delete({ where: { id } });
}

// --- Page CRUD ---

export async function createPage(input: {
  chapterId: string;
  pageNumber?: number;
  prompt?: string;
  characterIds?: string[];
}): Promise<SekilPageData> {
  let pageNumber = input.pageNumber;
  if (pageNumber === undefined) {
    const lastPage = await prisma.sekilPage.findFirst({
      where: { chapterId: input.chapterId },
      orderBy: { pageNumber: 'desc' },
      select: { pageNumber: true },
    });
    pageNumber = (lastPage?.pageNumber ?? 0) + 1;
  }

  const page = await prisma.sekilPage.create({
    data: {
      chapterId: input.chapterId,
      pageNumber,
      prompt: input.prompt ?? null,
      characterIds: input.characterIds ? JSON.stringify(input.characterIds) : null,
    },
    include: { versions: true },
  });
  return parsePageRow(page);
}

export async function updatePage(
  id: string,
  data: {
    prompt?: string;
    characterIds?: string[];
    status?: PageStatus;
    notes?: string;
    pageNumber?: number;
  }
): Promise<SekilPageData> {
  const page = await prisma.sekilPage.update({
    where: { id },
    data: {
      ...(data.prompt !== undefined && { prompt: data.prompt }),
      ...(data.characterIds !== undefined && { characterIds: JSON.stringify(data.characterIds) }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.pageNumber !== undefined && { pageNumber: data.pageNumber }),
    },
    include: { versions: true },
  });
  return parsePageRow(page);
}

export async function deletePage(id: string): Promise<void> {
  await prisma.sekilPage.delete({ where: { id } });
}

// --- Page Versions ---

export async function createPageVersion(input: {
  pageId: string;
  imageData: string;
  imageMimeType: string;
  prompt?: string;
  evalScore?: string;
  revisionNote?: string;
}): Promise<SekilPageVersionData> {
  // Get next version number
  const lastVersion = await prisma.sekilPageVersion.findFirst({
    where: { pageId: input.pageId },
    orderBy: { versionNumber: 'desc' },
    select: { versionNumber: true },
  });
  const versionNumber = (lastVersion?.versionNumber ?? 0) + 1;

  const version = await prisma.sekilPageVersion.create({
    data: {
      pageId: input.pageId,
      versionNumber,
      imageData: input.imageData,
      imageMimeType: input.imageMimeType,
      prompt: input.prompt ?? null,
      evalScore: input.evalScore ?? null,
      revisionNote: input.revisionNote ?? null,
    },
  });
  return parseVersionRow(version);
}

export async function selectPageVersion(versionId: string): Promise<void> {
  const version = await prisma.sekilPageVersion.findUnique({
    where: { id: versionId },
    select: { pageId: true },
  });
  if (!version) throw new Error('Versiyon bulunamadı');

  // Deselect all versions for this page
  await prisma.sekilPageVersion.updateMany({
    where: { pageId: version.pageId },
    data: { selected: false },
  });

  // Select this version
  await prisma.sekilPageVersion.update({
    where: { id: versionId },
    data: { selected: true },
  });
}

// --- Helpers ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseBookRow(row: any): SekilBookData {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    description: row.description,
    styleProfileId: row.styleProfileId,
    printConfig: safeJsonParse(row.printConfig),
    status: row.status as BookStatus,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    characters: row.characters?.map((bc: any) => ({
      id: bc.character.id,
      projectId: bc.character.projectId,
      name: bc.character.name,
      ageRange: bc.character.ageRange,
      gender: bc.character.gender,
      physicalTraits: safeJsonParse(bc.character.physicalTraits),
      clothing: safeJsonParse(bc.character.clothing),
      accessories: safeJsonParse(bc.character.accessories),
      personality: bc.character.personality,
      sheetFront: bc.character.sheetFront,
      sheetThreeQ: bc.character.sheetThreeQ,
      sheetProfile: bc.character.sheetProfile,
      sheetExpressions: bc.character.sheetExpressions,
      colorPalette: safeJsonParse(bc.character.colorPalette),
      promptFragment: bc.character.promptFragment,
      createdAt: bc.character.createdAt,
      updatedAt: bc.character.updatedAt,
    })),
    chapters: row.chapters?.map(parseChapterRow),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseChapterRow(row: any): SekilChapterData {
  return {
    id: row.id,
    bookId: row.bookId,
    title: row.title,
    order: row.order,
    pages: row.pages?.map(parsePageRow),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parsePageRow(row: any): SekilPageData {
  return {
    id: row.id,
    chapterId: row.chapterId,
    pageNumber: row.pageNumber,
    prompt: row.prompt,
    characterIds: safeJsonParse(row.characterIds),
    status: row.status as PageStatus,
    notes: row.notes,
    versions: row.versions?.map(parseVersionRow),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseVersionRow(row: any): SekilPageVersionData {
  return {
    id: row.id,
    pageId: row.pageId,
    versionNumber: row.versionNumber,
    imageData: row.imageData,
    imageMimeType: row.imageMimeType,
    prompt: row.prompt,
    evalScore: row.evalScore,
    revisionNote: row.revisionNote,
    selected: row.selected,
    createdAt: row.createdAt,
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
