/**
 * Gemini API entegrasyon test scripti
 * Çalıştır: npx tsx src/scripts/test-gemini.ts
 *
 * callGemini() image zorunlu tuttuğu için SDK direkt kullanılır.
 * Aynı model/ayarlar (client.ts ile özdeş).
 */

import "dotenv/config";
import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import { buildFullPrompt } from "@/lib/prompts/builder";
import { parseGeminiResponse } from "@/lib/gemini/parser";

// ─── Test Config ────────────────────────────────────────────────────────────

const TEST_SETUP = {
  egitimKademesi: "LISE",
  icerikTuru: "SORU_BANKASI",
  sinifDuzeyi: 11,
  mebKazanimYili: "2025-2026",
  mebKaynak: "Matematik_11_SB.pdf",
  projeKodu: "SORU",
  magentaOtomatik: true,
  imlaDuzeltme: false,
  acikUcluOtomatikCevap: false,
  sirkumfleksDuzeltme: false,
  sirkumfleksWhitelist: null,
  secenekSayisi: 5,
  dereceOtomatikEkle: false,
  greekFontmap: false,
};

const TEST_PAGE = {
  sayfaIndex: 1,
  basiliSayfaNo: "42",
  onizlemeDurumu: "TAMAMLANDI",
  batchAralik: null as null,
};

const TEST_USER_MSG = `Test mesajı. Lütfen şu formatı döndür:
\`\`\`
1.\tTest soru metni
**Soru kökü?**
C_11.1.1.1_3
A)\tBirinci seçenek
B)\tİkinci seçenek
C)\tÜçüncü seçenek
D)\tDördüncü seçenek
E)\tBeşinci seçenek
[[Q_END]]
\`\`\``;

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("=".repeat(60));
  console.log("VersaLatex — Gemini API Entegrasyon Testi");
  console.log("=".repeat(60));

  // 1. API key kontrolü
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error(
      "\n✗ GEMINI_API_KEY eksik veya placeholder.\n  .env dosyasına gerçek API anahtarını girin."
    );
    process.exit(1);
  }
  console.log(`✓ GEMINI_API_KEY mevcut (${apiKey.length} karakter)`);

  // 2. Prompt oluştur
  const { systemPrompt, runtimeContext } = buildFullPrompt(
    TEST_SETUP,
    TEST_PAGE,
    TEST_USER_MSG
  );

  console.log(`\n=== SYSTEM PROMPT (ilk 200 karakter) ===`);
  console.log(systemPrompt.substring(0, 200) + "...");
  console.log(`[Toplam: ${systemPrompt.length} karakter]`);

  console.log(`\n=== RUNTIME CONTEXT ===`);
  console.log(runtimeContext);

  // 3. Gemini çağrısı (client.ts ile özdeş ayarlar)
  console.log("\n=== Gemini API çağrısı yapılıyor... ===");
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2048,
    },
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
      },
    ],
  });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [{ text: runtimeContext }],
      },
    ],
  });

  const response = result.response;

  if (response.promptFeedback?.blockReason) {
    console.error(`\n✗ Gemini içerik engellendi: ${response.promptFeedback.blockReason}`);
    process.exit(1);
  }

  const rawText = response.text();
  const usage = response.usageMetadata;

  console.log("\n=== RAW RESPONSE ===");
  console.log(rawText);

  console.log("\n=== TOKEN KULLANIMI ===");
  console.log(`  Input  tokens : ${usage?.promptTokenCount ?? "?"}`);
  console.log(`  Output tokens : ${usage?.candidatesTokenCount ?? "?"}`);

  // 4. Parse
  const parsed = parseGeminiResponse(rawText);

  console.log("\n=== PARSED RESULT ===");
  console.log(JSON.stringify(parsed, null, 2));

  // 5. Sonuç değerlendirmesi
  console.log("\n" + "=".repeat(60));
  if (parsed.type === "success") {
    console.log("✓ Gemini bağlantısı OK");
    console.log(`✓ Parser OK  (type: success, soruSayisi: ${parsed.soruSayisi})`);
  } else if (parsed.type === "error") {
    console.log("✓ Gemini bağlantısı OK  (yanıt alındı)");
    console.log(`⚠ Parser sonucu: error  [${parsed.code}] ${parsed.message}`);
  } else if (parsed.type === "map") {
    console.log("✓ Gemini bağlantısı OK  (yanıt alındı)");
    console.log(`⚠ Parser sonucu: map  (${parsed.lines.length} satır) — beklenmedik format`);
  }
  console.log("=".repeat(60));
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error("\n✗ Hata:", msg);
  process.exit(1);
});
