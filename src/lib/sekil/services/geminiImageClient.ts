import { GoogleGenAI, Modality } from "@google/genai";
import type { GeminiImageResult } from '../types';

const SEKIL_IMAGE_MODEL = 'gemini-2.5-flash-image';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });

/**
 * Sekil Engine gorsel uretim client.
 * RENDER fazi icin. Gemini 2.5 Flash native image generation.
 */
export async function generateSekilImage(
  prompt: string,
  aspectRatio?: string
): Promise<GeminiImageResult> {
  return await callImageWithRetry(prompt, aspectRatio);
}

async function callImageWithRetry(
  prompt: string,
  aspectRatio?: string,
  maxRetries = 3
): Promise<GeminiImageResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: SEKIL_IMAGE_MODEL,
        contents: prompt,
        config: {
          responseModalities: [Modality.TEXT, Modality.IMAGE],
          ...(aspectRatio && aspectRatio !== 'AUTO' ? {} : {}),
        },
      });

      let imageBase64 = "";
      let mimeType = "image/png";
      let textResponse = "";

      const parts = response.candidates?.[0]?.content?.parts ?? [];

      for (const part of parts) {
        if (part.text) {
          textResponse += part.text;
        } else if (part.inlineData) {
          imageBase64 = part.inlineData.data ?? "";
          mimeType = part.inlineData.mimeType ?? "image/png";
        }
      }

      if (!imageBase64) {
        // Gemini sadece text dondu — gorsel uretilemedi
        const reason = textResponse
          ? `Gemini görsel üretemedi. Yanıt: ${textResponse.slice(0, 200)}`
          : 'Gemini yanıtında görsel bulunamadı.';
        throw new Error(reason);
      }

      return {
        imageBase64,
        mimeType,
        textResponse: textResponse || undefined,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const message = lastError.message || '';

      // 429 Rate limit → exponential backoff
      if (message.includes('429') && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // 500 Server error → 1 retry
      if (message.includes('500') && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      // Gorsel uretim hatasi — text-only response
      if (message.includes('görsel üretemedi') || message.includes('görsel bulunamadı')) {
        throw lastError;
      }

      if (attempt >= maxRetries) break;
    }
  }

  throw lastError || new Error('Gemini Image API çağrısı başarısız');
}
