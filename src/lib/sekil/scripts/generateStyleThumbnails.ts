/**
 * Tek seferlik script: Her stil için Gemini ile örnek thumbnail üretir.
 * Çalıştırma: npx tsx src/lib/sekil/scripts/generateStyleThumbnails.ts
 */

import { config } from "dotenv";
config();

import { GoogleGenAI, Modality } from "@google/genai";
import * as fs from "fs";
import * as path from "path";

const MODEL = "gemini-3.1-flash-image-preview";
const OUTPUT_DIR = path.resolve(process.cwd(), "public/images/styles");

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("GEMINI_API_KEY ortam değişkeni tanımlı değil.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

interface StyleEntry {
  id: string;
  displayName: string;
  token_set_en: string;
}

const STYLES: StyleEntry[] = [
  { id: "STIL_001", displayName: "Sade Işık", token_set_en: "soft ambient light, consistent illumination, no hard shadows, simplified semi-flat surfaces, clean homogeneous textures, print-ready clarity" },
  { id: "STIL_002", displayName: "Yumuşak Pastel", token_set_en: "soft pedagogic illustration, pastel colors, medium-weight clean contours, low saturation, matte surfaces, child-book aesthetic" },
  { id: "STIL_003", displayName: "Teknik Sade", token_set_en: "clean contour, uniform line weight, technical clarity, minimal shading, matte surfaces, high legibility" },
  { id: "STIL_004", displayName: "Sevimli Karakter", token_set_en: "rounded child-friendly characters, warm balanced palette, soft shading, clean readable expressions, simplified proportions, pedagogic clarity" },
  { id: "STIL_005", displayName: "El Boyama", token_set_en: "hand-painted feel, warm natural tones, brush stroke texture, paper grain, pastel earth colors, calm pedagogic atmosphere" },
  { id: "STIL_006", displayName: "Günlük Yaşam", token_set_en: "clean modern lines, warm natural tones, realistic softened proportions, calm daylight, organized composition, everyday life clarity" },
  { id: "STIL_007", displayName: "Canlı Karikatür", token_set_en: "bold outlines, vibrant saturated colors, large expressive eyes, cheerful iconic style, smooth digital surfaces, high readability" },
  { id: "STIL_008", displayName: "Hikâye Sahnesi", token_set_en: "storybook scene, contextual light background, narrative clarity, child-friendly proportions, warm daylight, readable forms" },
  { id: "STIL_009", displayName: "Sporcu Çocuk", token_set_en: "dynamic poses, fluid action lines, fresh cool tones, energetic sports atmosphere, clean digital surfaces, motion clarity" },
  { id: "STIL_010", displayName: "Sıcak Mutfak", token_set_en: "warm kitchen scene, rounded friendly characters, earth tones, soft indoor lighting, family warmth, organized cooking environment" },
  { id: "STIL_011", displayName: "Dramatik Sahne", token_set_en: "dramatic pedagogic disaster scene, controlled tension, informative not scary, muted dramatic tones, clear visual hierarchy" },
  { id: "STIL_012", displayName: "Düzenli Sınıf", token_set_en: "classroom setting, organized composition, pedagogic clarity, clean lines, calm palette, minimal clutter" },
  { id: "STIL_013", displayName: "Akademik Ciddi", token_set_en: "academic serious tone, classroom instruction focus, professional illustration, muted scholarly palette, structured layout" },
  { id: "STIL_014", displayName: "Modern Genç", token_set_en: "bright modern youth style, dynamic digital aesthetic, vivid colors, clean sharp lines, contemporary character design" },
  { id: "STIL_015", displayName: "Dijital Portre", token_set_en: "detailed character portrait, soft digital painting, expressive faces, warm skin tones, personality-driven illustration" },
  { id: "STIL_016", displayName: "Teknoloji Çocuk", token_set_en: "tech-themed cute children, modern device integration, bright clean colors, friendly digital world, simplified gadgets" },
  { id: "STIL_017", displayName: "Klasik Sevimli", token_set_en: "classic digital portrait, soft cute characters, warm nostalgic feel, gentle shading, timeless illustration style" },
  { id: "STIL_018", displayName: "Gıda İllüstrasyon", token_set_en: "warm food illustration, appetizing colors, product-focused, kitchen atmosphere, soft overhead lighting, clean plating" },
  { id: "STIL_019", displayName: "Dinamik Spor", token_set_en: "dynamic sports action, modern athletic illustration, energetic motion blur hints, bold color accents, powerful poses" },
  { id: "STIL_020", displayName: "Laboratuvar", token_set_en: "scientific laboratory illustration, controlled experiment setup, clean technical lines, precise equipment, educational diagram clarity" },
  { id: "STIL_021", displayName: "Eğitsel Röportaj", token_set_en: "warm educational interview scene, human interaction focus, gentle storytelling, soft ambient light, relatable characters" },
  { id: "STIL_022", displayName: "Teknik Akvarel", token_set_en: "educational cross-section, hand-drawn technical feel, watercolor texture, scientific illustration, labeled diagram style, warm earth wash" },
];

async function generateThumbnail(style: StyleEntry): Promise<void> {
  const outPath = path.join(OUTPUT_DIR, `${style.id}.webp`);

  if (fs.existsSync(outPath)) {
    console.log(`[SKIP] ${style.id} — zaten mevcut`);
    return;
  }

  const prompt = `Generate a small sample illustration thumbnail showcasing this art style. The image should contain a simple educational scene (a child reading a book near a desk). Style tokens: ${style.token_set_en}. No text in the image.`;

  console.log(`[GEN] ${style.id} (${style.displayName})...`);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseModalities: [Modality.IMAGE],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  let imageBase64 = "";

  for (const part of parts) {
    if (part.inlineData?.data) {
      imageBase64 = part.inlineData.data;
      break;
    }
  }

  if (!imageBase64) {
    console.error(`[FAIL] ${style.id} — görsel üretilemedi`);
    return;
  }

  const buffer = Buffer.from(imageBase64, "base64");
  fs.writeFileSync(outPath, buffer);
  console.log(`[OK] ${style.id} → ${outPath} (${(buffer.length / 1024).toFixed(1)} KB)`);
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  console.log(`\n22 stil için thumbnail üretimi başlıyor...\n`);

  for (const style of STYLES) {
    try {
      await generateThumbnail(style);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[ERROR] ${style.id}: ${msg}`);

      // Rate limit durumunda bekle
      if (msg.includes("429")) {
        console.log("  → Rate limit, 10 saniye bekleniyor...");
        await new Promise((r) => setTimeout(r, 10000));
        // Tekrar dene
        try {
          await generateThumbnail(style);
        } catch (retryErr) {
          console.error(`[RETRY FAIL] ${style.id}: ${retryErr instanceof Error ? retryErr.message : String(retryErr)}`);
        }
      }
    }

    // Her istek arasında kısa bekleme (rate limit koruması)
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log("\nTamamlandı!");
}

main();
