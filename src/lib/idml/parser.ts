// ============================================================
// IDML Template Parser
// Şablon .idml dosyasını (ZIP) açıp stil tanımlarını çıkarır
// ============================================================

import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import type {
  ParsedTemplate,
  StyleDef,
  MarginDef,
  StyleMapping,
  DEFAULT_STYLE_NAMES,
} from "./types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  allowBooleanAttributes: true,
  parseAttributeValue: false,
});

// --- Ana parse fonksiyonu ---

export async function parseIdmlTemplate(
  buffer: Buffer
): Promise<ParsedTemplate> {
  const zip = await JSZip.loadAsync(buffer);

  // 1. Stilleri parse et
  const stylesXml = await readZipFile(zip, "Resources/Styles.xml");
  const { paragraphStyles, characterStyles, objectStyles } =
    parseStyles(stylesXml);

  // 2. Belge ayarlarını parse et
  const designmapXml = await readZipFile(zip, "designmap.xml");
  const { pageWidth, pageHeight } = parseDocumentPreferences(designmapXml);

  // 3. Spread'lerden margin bilgisi al
  const spreadFiles = Object.keys(zip.files).filter(
    (f) => f.startsWith("Spreads/") && f.endsWith(".xml")
  );
  const margins = await parseMargins(zip, spreadFiles);

  // 4. Master spread dosya isimleri
  const masterSpreads = Object.keys(zip.files).filter(
    (f) => f.startsWith("MasterSpreads/") && f.endsWith(".xml")
  );

  return {
    paragraphStyles,
    characterStyles,
    objectStyles,
    pageWidth,
    pageHeight,
    margins,
    masterSpreads,
  };
}

// --- Stil parse ---

function parseStyles(xml: string): {
  paragraphStyles: StyleDef[];
  characterStyles: StyleDef[];
  objectStyles: StyleDef[];
} {
  const doc = xmlParser.parse(xml);
  const root =
    doc["idPkg:Styles"] ||
    doc["document"] ||
    doc;

  const paragraphStyles: StyleDef[] = [];
  const characterStyles: StyleDef[] = [];
  const objectStyles: StyleDef[] = [];

  // Paragraf stilleri — düz ve gruplar içinde
  extractParagraphStyles(root, null, paragraphStyles);

  // Karakter stilleri
  extractCharacterStyles(root, characterStyles);

  // Obje stilleri
  extractObjectStyles(root, objectStyles);

  return { paragraphStyles, characterStyles, objectStyles };
}

function extractParagraphStyles(
  node: Record<string, unknown>,
  groupName: string | null,
  result: StyleDef[]
): void {
  // Doğrudan ParagraphStyle elemanları
  const styles = ensureArray(node["ParagraphStyle"]);
  for (const s of styles) {
    if (!s || typeof s !== "object") continue;
    const rec = s as Record<string, unknown>;
    const selfId = String(rec["@_Self"] ?? "");
    const name = String(rec["@_Name"] ?? "");
    if (!selfId || name.startsWith("[")) continue; // [No paragraph style] atla

    result.push({
      selfId,
      name,
      group: groupName,
      properties: extractStyleProperties(rec),
    });
  }

  // ParagraphStyleGroup → iç içe stiller
  const groups = ensureArray(node["ParagraphStyleGroup"]);
  for (const g of groups) {
    if (!g || typeof g !== "object") continue;
    const rec = g as Record<string, unknown>;
    const gName = String(rec["@_Name"] ?? "");
    extractParagraphStyles(rec, gName, result);
  }
}

function extractCharacterStyles(
  node: Record<string, unknown>,
  result: StyleDef[]
): void {
  const styles = ensureArray(node["CharacterStyle"]);
  for (const s of styles) {
    if (!s || typeof s !== "object") continue;
    const rec = s as Record<string, unknown>;
    const selfId = String(rec["@_Self"] ?? "");
    const name = String(rec["@_Name"] ?? "");
    if (!selfId || name.startsWith("[")) continue;

    result.push({
      selfId,
      name,
      group: null,
      properties: extractStyleProperties(rec),
    });
  }

  // CharacterStyleGroup
  const groups = ensureArray(node["CharacterStyleGroup"]);
  for (const g of groups) {
    if (!g || typeof g !== "object") continue;
    const rec = g as Record<string, unknown>;
    extractCharacterStyles(rec, result);
  }
}

function extractObjectStyles(
  node: Record<string, unknown>,
  result: StyleDef[]
): void {
  const styles = ensureArray(node["ObjectStyle"]);
  for (const s of styles) {
    if (!s || typeof s !== "object") continue;
    const rec = s as Record<string, unknown>;
    const selfId = String(rec["@_Self"] ?? "");
    const name = String(rec["@_Name"] ?? "");
    if (!selfId || name.startsWith("[")) continue;

    result.push({
      selfId,
      name,
      group: null,
      properties: extractStyleProperties(rec),
    });
  }

  // ObjectStyleGroup
  const groups = ensureArray(node["ObjectStyleGroup"]);
  for (const g of groups) {
    if (!g || typeof g !== "object") continue;
    const rec = g as Record<string, unknown>;
    const gName = String(rec["@_Name"] ?? "");
    const innerStyles = ensureArray(rec["ObjectStyle"]);
    for (const s of innerStyles) {
      if (!s || typeof s !== "object") continue;
      const sRec = s as Record<string, unknown>;
      const selfId = String(sRec["@_Self"] ?? "");
      const name = String(sRec["@_Name"] ?? "");
      if (!selfId || name.startsWith("[")) continue;

      result.push({
        selfId,
        name,
        group: gName,
        properties: extractStyleProperties(sRec),
      });
    }
  }
}

function extractStyleProperties(
  node: Record<string, unknown>
): Record<string, unknown> {
  const props: Record<string, unknown> = {};

  // Temel özellikler
  const propsNode = node["Properties"] as Record<string, unknown> | undefined;
  if (propsNode) {
    if (propsNode["AppliedFont"])
      props.font = String(propsNode["AppliedFont"]);
    if (propsNode["BasedOn"])
      props.basedOn = String(propsNode["BasedOn"]);
  }

  // Doğrudan attribute özellikler
  if (node["@_PointSize"]) props.pointSize = node["@_PointSize"];
  if (node["@_FontStyle"]) props.fontStyle = node["@_FontStyle"];
  if (node["@_Justification"]) props.justification = node["@_Justification"];
  if (node["@_SpaceBefore"]) props.spaceBefore = node["@_SpaceBefore"];
  if (node["@_SpaceAfter"]) props.spaceAfter = node["@_SpaceAfter"];
  if (node["@_Leading"]) props.leading = node["@_Leading"];
  if (node["@_FillColor"]) props.fillColor = node["@_FillColor"];

  return props;
}

// --- Belge Ayarları ---

function parseDocumentPreferences(xml: string): {
  pageWidth: number;
  pageHeight: number;
} {
  const doc = xmlParser.parse(xml);

  // designmap.xml'de DocumentPreference elemanını bul
  const prefs = findNested(doc, "DocumentPreference");
  if (prefs) {
    return {
      pageWidth: parseFloat(String(prefs["@_PageWidth"] ?? "595.276")),
      pageHeight: parseFloat(String(prefs["@_PageHeight"] ?? "841.89")),
    };
  }

  // Varsayılan A4 (pt)
  return { pageWidth: 595.276, pageHeight: 841.89 };
}

async function parseMargins(
  zip: JSZip,
  spreadFiles: string[]
): Promise<MarginDef> {
  // İlk spread'den margin bilgisini al
  for (const f of spreadFiles) {
    const xml = await readZipFile(zip, f);
    const doc = xmlParser.parse(xml);

    const page = findNested(doc, "Page");
    if (!page) continue;

    const prefs = page["MarginPreference"] as Record<string, unknown> | undefined;
    if (prefs) {
      return {
        top: parseFloat(String(prefs["@_Top"] ?? "36")),
        bottom: parseFloat(String(prefs["@_Bottom"] ?? "36")),
        left: parseFloat(String(prefs["@_Left"] ?? "36")),
        right: parseFloat(String(prefs["@_Right"] ?? "36")),
        columnCount: parseInt(String(prefs["@_ColumnCount"] ?? "1"), 10),
        columnGutter: parseFloat(String(prefs["@_ColumnGutter"] ?? "12")),
      };
    }
  }

  // Varsayılan margin'ler (pt)
  return {
    top: 36,
    bottom: 36,
    left: 36,
    right: 36,
    columnCount: 1,
    columnGutter: 12,
  };
}

// --- Otomatik Stil Eşleştirme ---

export function autoMapStyles(
  parsed: ParsedTemplate,
  knownNames: Record<string, string[]>
): Partial<StyleMapping> {
  const mapping: Partial<StyleMapping> = {};

  const allStyles = [
    ...parsed.paragraphStyles,
    ...parsed.characterStyles,
    ...parsed.objectStyles,
  ];

  for (const [key, names] of Object.entries(knownNames)) {
    for (const name of names) {
      const found = allStyles.find(
        (s) => s.name === name || s.name.toLowerCase() === name.toLowerCase()
      );
      if (found) {
        (mapping as Record<string, string>)[key] = found.selfId;
        break;
      }
    }
  }

  return mapping;
}

// --- Yardımcı fonksiyonlar ---

async function readZipFile(zip: JSZip, path: string): Promise<string> {
  const file = zip.file(path);
  if (!file) {
    throw new Error(`IDML dosyasında '${path}' bulunamadı.`);
  }
  return file.async("string");
}

function ensureArray(val: unknown): unknown[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  return [val];
}

function findNested(
  obj: unknown,
  key: string
): Record<string, unknown> | null {
  if (!obj || typeof obj !== "object") return null;

  const rec = obj as Record<string, unknown>;
  if (key in rec) {
    const val = rec[key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      return val as Record<string, unknown>;
    }
    if (Array.isArray(val) && val.length > 0) {
      return val[0] as Record<string, unknown>;
    }
  }

  for (const v of Object.values(rec)) {
    const found = findNested(v, key);
    if (found) return found;
  }

  return null;
}
