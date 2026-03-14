// ============================================================
// IDML Generator — Şablon klonlama + içerik enjeksiyonu
// ============================================================

import JSZip from "jszip";
import { XMLParser, XMLBuilder } from "fast-xml-parser";
import type {
  ProcessedQuestion,
  ProcessedLine,
  FractionDef,
  StyleMapping,
  MarginDef,
  PageLayout,
  FrameLayout,
} from "./types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  preserveOrder: true,
  allowBooleanAttributes: true,
  parseAttributeValue: false,
  trimValues: false,
});

const xmlBuilder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  preserveOrder: true,
  format: true,
  suppressBooleanAttributes: false,
});

// --- Ana Üretim Fonksiyonu ---

export async function generateIdml(
  templateBuffer: Buffer,
  questions: ProcessedQuestion[],
  styleMapping: StyleMapping,
  options: {
    pageWidth: number;
    pageHeight: number;
    margins: MarginDef;
  }
): Promise<Buffer> {
  const zip = await JSZip.loadAsync(templateBuffer);

  // 1. Mevcut spread ve story dosyalarını kaldır (şablondaki örnek içerik)
  const existingSpreads = Object.keys(zip.files).filter(
    (f) => f.startsWith("Spreads/Spread_") && f.endsWith(".xml")
  );
  const existingStories = Object.keys(zip.files).filter(
    (f) => f.startsWith("Stories/Story_") && f.endsWith(".xml")
  );

  // Sadece şablondaki mevcut içerik spread/story'lerini kaldır
  // MasterSpreads ve Styles korunur
  for (const f of existingSpreads) zip.remove(f);
  for (const f of existingStories) zip.remove(f);

  // 2. Sayfa layoutlarını hesapla
  const layouts = calculatePageLayouts(questions.length, options);

  // 3. Sayaç: Benzersiz ID'ler için
  let storyCounter = 1;
  let frameCounter = 1;

  // 4. Her soru için Story XML üret
  const storyRefs: { storyId: string; fileName: string }[] = [];
  const framesByPage: Map<
    number,
    { frame: FrameLayout; storyId: string; frameId: string }[]
  > = new Map();

  for (let qi = 0; qi < questions.length; qi++) {
    const q = questions[qi];
    const storyId = `story_q${storyCounter}`;
    const storyFileName = `Stories/Story_q${storyCounter}.xml`;

    const storyXml = buildStoryXml(storyId, q, styleMapping);
    zip.file(storyFileName, storyXml);
    storyRefs.push({ storyId, fileName: storyFileName });

    // Frame atama
    for (const layout of layouts) {
      const frame = layout.frames.find((f) => f.questionIndex === qi);
      if (frame) {
        const frameId = `frame_${frameCounter++}`;
        if (!framesByPage.has(layout.pageIndex)) {
          framesByPage.set(layout.pageIndex, []);
        }
        framesByPage.get(layout.pageIndex)!.push({
          frame,
          storyId,
          frameId,
        });
      }
    }

    storyCounter++;
  }

  // 5. Spread XML'leri üret
  const spreadRefs: { spreadId: string; fileName: string }[] = [];

  for (const layout of layouts) {
    const spreadId = `spread_p${layout.pageIndex}`;
    const spreadFileName = `Spreads/Spread_p${layout.pageIndex}.xml`;
    const frames = framesByPage.get(layout.pageIndex) || [];

    const spreadXml = buildSpreadXml(
      spreadId,
      layout,
      frames,
      styleMapping,
      options
    );
    zip.file(spreadFileName, spreadXml);
    spreadRefs.push({ spreadId, fileName: spreadFileName });
  }

  // 6. designmap.xml güncelle
  await updateDesignMap(zip, spreadRefs, storyRefs);

  // 7. ZIP olarak döndür
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer" }));
}

// --- Sayfa Layout Hesaplama ---
// cozumlukesir.jsx satır 393-421

function calculatePageLayouts(
  questionCount: number,
  opts: {
    pageWidth: number;
    pageHeight: number;
    margins: MarginDef;
  }
): PageLayout[] {
  const { margins } = opts;
  const capacity = margins.columnCount === 1 ? 2 : 4;
  const layouts: PageLayout[] = [];

  let pageIndex = 0;
  let pageSlot = 0;

  const usableWidth =
    opts.pageWidth - margins.left - margins.right;
  const usableHeight =
    opts.pageHeight - margins.top - margins.bottom;
  const rowHeight =
    (usableHeight - margins.columnGutter) / 2;

  for (let qi = 0; qi < questionCount; qi++) {
    if (pageSlot >= capacity) {
      pageIndex++;
      pageSlot = 0;
    }

    if (!layouts[pageIndex]) {
      layouts[pageIndex] = { pageIndex, frames: [] };
    }

    let x1: number, x2: number, y1: number;

    if (margins.columnCount === 1) {
      x1 = margins.left;
      x2 = margins.left + usableWidth;
      y1 = margins.top + pageSlot * (rowHeight + margins.columnGutter);
    } else {
      const colWidth =
        (usableWidth - margins.columnGutter) / 2;
      const col = pageSlot < 2 ? 0 : 1;
      const row = pageSlot % 2;
      x1 =
        col === 0
          ? margins.left
          : opts.pageWidth - margins.right - colWidth;
      x2 = x1 + colWidth;
      y1 = margins.top + row * (rowHeight + margins.columnGutter);
    }

    layouts[pageIndex].frames.push({
      questionIndex: qi,
      x1,
      y1,
      x2,
      y2: y1 + rowHeight,
    });

    pageSlot++;
  }

  return layouts;
}

// --- Story XML Üretimi ---

function buildStoryXml(
  storyId: string,
  question: ProcessedQuestion,
  mapping: StyleMapping
): string {
  const lines = question.lines;
  const paragraphs: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const pStyleId = resolveStyleId(line.styleKey, mapping);

    // Kesir bulunan satırda, kesir kısımlarını inline frame ile değiştir
    const lineFractions = question.fractions.filter(
      (f) => f.lineIndex === i
    );

    if (lineFractions.length > 0) {
      paragraphs.push(
        buildParagraphWithFractions(line, lineFractions, pStyleId, mapping, question.isSolution)
      );
    } else {
      // Özel sembol karakter stili
      const hasSpecialChars = /[ñpπ\u03C0αβθδΔ^éòóôë]/.test(line.text);
      const charStyle = hasSpecialChars
        ? mapping.carpma
        : "CharacterStyle/$ID/[No character style]";

      paragraphs.push(
        `<ParagraphStyleRange AppliedParagraphStyle="${pStyleId}">` +
          `<CharacterStyleRange AppliedCharacterStyle="${charStyle}">` +
          `<Content>${escapeXml(line.text)}</Content>` +
          `</CharacterStyleRange>` +
          `</ParagraphStyleRange>`
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<idPkg:Story xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" DOMVersion="16.0">\n` +
    `<Story Self="${storyId}" AppliedTOCStyle="n" TrackChanges="false" StoryTitle="" AppliedNamedGrid="n">\n` +
    paragraphs.join("\n<Br/>\n") +
    `\n</Story>\n` +
    `</idPkg:Story>`
  );
}

function buildParagraphWithFractions(
  line: ProcessedLine,
  fractions: FractionDef[],
  pStyleId: string,
  mapping: StyleMapping,
  isSolution: boolean
): string {
  const text = line.text;
  let result = `<ParagraphStyleRange AppliedParagraphStyle="${pStyleId}">`;

  // Metin segmentlerini fractionlar arası böl
  let lastEnd = 0;

  for (const frac of fractions) {
    // Kesirden önceki metin
    if (frac.startOffset > lastEnd) {
      const segment = text.substring(lastEnd, frac.startOffset);
      result +=
        `<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">` +
        `<Content>${escapeXml(segment)}</Content>` +
        `</CharacterStyleRange>`;
    }

    // Inline kesir frame
    result += buildInlineFractionFrame(frac, mapping, isSolution);

    lastEnd = frac.endOffset;
  }

  // Kesirden sonraki metin
  if (lastEnd < text.length) {
    const segment = text.substring(lastEnd);
    result +=
      `<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">` +
      `<Content>${escapeXml(segment)}</Content>` +
      `</CharacterStyleRange>`;
  }

  result += `</ParagraphStyleRange>`;
  return result;
}

function buildInlineFractionFrame(
  frac: FractionDef,
  mapping: StyleMapping,
  isSolution: boolean
): string {
  const fracStoryId = `story_frac_${frac.lineIndex}_${frac.startOffset}`;

  // Pay ve payda stillerini belirle
  let payStyle: string;
  let paydaStyle: string;

  if (isSolution || frac.isSolution) {
    payStyle = mapping.kesirPayMagenta || mapping.kesirPay;
    paydaStyle = mapping.kesirPaydaMagenta || mapping.kesirPayda;
  } else if (frac.isBold) {
    payStyle = mapping.kesirPayBold || mapping.kesirPay;
    paydaStyle = mapping.kesirPaydaBold || mapping.kesirPayda;
  } else {
    payStyle = mapping.kesirPay;
    paydaStyle = mapping.kesirPayda;
  }

  // Inline frame — kesir kutusu
  // Boyutlar yaklaşık: genişlik=metin uzunluğuna bağlı, yükseklik=sabit
  const width = Math.max(12, Math.max(frac.numerator.length, frac.denominator.length) * 5);
  const height = 14;

  return (
    `<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">` +
    `<TextFrame Self="${fracStoryId}_frame" ParentStory="${fracStoryId}" ContentType="TextType"` +
    ` AppliedObjectStyle="${mapping.kesirKutusu || "ObjectStyle/$ID/[None]"}">` +
    `<Properties>` +
    `<PathGeometry>` +
    `<GeometryPathType PathOpen="false">` +
    `<PathPointArray>` +
    `<PathPointType Anchor="0 0" LeftDirection="0 0" RightDirection="0 0"/>` +
    `<PathPointType Anchor="0 ${height}" LeftDirection="0 ${height}" RightDirection="0 ${height}"/>` +
    `<PathPointType Anchor="${width} ${height}" LeftDirection="${width} ${height}" RightDirection="${width} ${height}"/>` +
    `<PathPointType Anchor="${width} 0" LeftDirection="${width} 0" RightDirection="${width} 0"/>` +
    `</PathPointArray>` +
    `</GeometryPathType>` +
    `</PathGeometry>` +
    `</Properties>` +
    `<AnchoredObjectSetting AnchoredPosition="InlinePosition"/>` +
    `<TextFramePreference InsetSpacing="0 0 0 0"/>` +
    // İç içerik: Pay + Payda
    `<ParagraphStyleRange AppliedParagraphStyle="${payStyle}">` +
    `<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">` +
    `<Content>${escapeXml(frac.numerator)}</Content>` +
    `</CharacterStyleRange>` +
    `</ParagraphStyleRange>` +
    `<Br/>` +
    `<ParagraphStyleRange AppliedParagraphStyle="${paydaStyle}">` +
    `<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">` +
    `<Content>${escapeXml(frac.denominator)}</Content>` +
    `</CharacterStyleRange>` +
    `</ParagraphStyleRange>` +
    `</TextFrame>` +
    `</CharacterStyleRange>`
  );
}

// --- Spread XML Üretimi ---

function buildSpreadXml(
  spreadId: string,
  layout: PageLayout,
  frames: { frame: FrameLayout; storyId: string; frameId: string }[],
  mapping: StyleMapping,
  opts: { pageWidth: number; pageHeight: number }
): string {
  const textFrames = frames
    .map(({ frame, storyId, frameId }) => {
      const objStyle =
        mapping.soruKutusu || "ObjectStyle/$ID/[Normal Text Frame]";

      // IDML koordinatlar: ItemTransform ile sayfa konumu belirlenir
      // Geometrik sınırlar: y1 x1 y2 x2 (InDesign sırası)
      return (
        `<TextFrame Self="${frameId}" ParentStory="${storyId}"` +
        ` ContentType="TextType"` +
        ` AppliedObjectStyle="${objStyle}"` +
        ` ItemTransform="1 0 0 1 ${frame.x1} ${frame.y1}">` +
        `<Properties>` +
        `<PathGeometry>` +
        `<GeometryPathType PathOpen="false">` +
        `<PathPointArray>` +
        `<PathPointType Anchor="0 0" LeftDirection="0 0" RightDirection="0 0"/>` +
        `<PathPointType Anchor="0 ${frame.y2 - frame.y1}" LeftDirection="0 ${frame.y2 - frame.y1}" RightDirection="0 ${frame.y2 - frame.y1}"/>` +
        `<PathPointType Anchor="${frame.x2 - frame.x1} ${frame.y2 - frame.y1}" LeftDirection="${frame.x2 - frame.x1} ${frame.y2 - frame.y1}" RightDirection="${frame.x2 - frame.x1} ${frame.y2 - frame.y1}"/>` +
        `<PathPointType Anchor="${frame.x2 - frame.x1} 0" LeftDirection="${frame.x2 - frame.x1} 0" RightDirection="${frame.x2 - frame.x1} 0"/>` +
        `</PathPointArray>` +
        `</GeometryPathType>` +
        `</PathGeometry>` +
        `</Properties>` +
        `</TextFrame>`
      );
    })
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<idPkg:Spread xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" DOMVersion="16.0">\n` +
    `<Spread Self="${spreadId}" PageCount="1" BindingLocation="1">\n` +
    `<Page Self="page_${layout.pageIndex}" GeometricBounds="0 0 ${opts.pageHeight} ${opts.pageWidth}"` +
    ` ItemTransform="1 0 0 1 0 0" AppliedMaster="n"/>\n` +
    textFrames +
    `\n</Spread>\n` +
    `</idPkg:Spread>`
  );
}

// --- designmap.xml Güncelleme ---

async function updateDesignMap(
  zip: JSZip,
  spreadRefs: { spreadId: string; fileName: string }[],
  storyRefs: { storyId: string; fileName: string }[]
): Promise<void> {
  const dmFile = zip.file("designmap.xml");
  if (!dmFile) return;

  let content = await dmFile.async("string");

  // Mevcut spread/story referanslarını kaldır
  content = content.replace(
    /<idPkg:Spread\s+src="Spreads\/Spread_[^"]*"[^/]*\/>/g,
    ""
  );
  content = content.replace(
    /<idPkg:Story\s+src="Stories\/Story_[^"]*"[^/]*\/>/g,
    ""
  );

  // Yeni referansları </Document> öncesine ekle
  const spreadEntries = spreadRefs
    .map(
      (r) =>
        `<idPkg:Spread src="${r.fileName}"/>`
    )
    .join("\n");

  const storyEntries = storyRefs
    .map(
      (r) =>
        `<idPkg:Story src="${r.fileName}"/>`
    )
    .join("\n");

  content = content.replace(
    "</Document>",
    `${spreadEntries}\n${storyEntries}\n</Document>`
  );

  zip.file("designmap.xml", content);
}

// --- Stil Çözümleme ---

function resolveStyleId(
  styleKey: keyof StyleMapping,
  mapping: StyleMapping
): string {
  const id = mapping[styleKey];
  if (id) return id;
  // Fallback: ParagraphStyle isimlendirmesi
  return `ParagraphStyle/$ID/NormalParagraphStyle`;
}

// --- XML Escape ---

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/\t/g, "&#x9;")
    .replace(/\r/g, "&#xD;");
}
