import { GoogleGenAI, Modality } from "@google/genai";
import type { GeminiImageResult, SekilImageGenerationOptions } from '../types';

const SEKIL_IMAGE_MODEL = 'gemini-3.1-flash-image-preview';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });

/**
 * Sekil Engine görsel üretim client.
 * RENDER fazı için. Gemini 3.1 Flash native image generation.
 *
 * Karakter referans görselleri ve stil referans görseli desteği:
 * - Max 4 karakter referans görseli
 * - Max 1 stil referans görseli
 * - Negatif prompt desteği
 */
export async function generateSekilImage(
  prompt: string,
  options?: SekilImageGenerationOptions
): Promise<GeminiImageResult> {
  return await callImageWithRetry(prompt, options);
}

async function callImageWithRetry(
  prompt: string,
  options?: SekilImageGenerationOptions,
  maxRetries = 3
): Promise<GeminiImageResult> {
  let lastError: Error | null = null;

  // Build contents with reference images
  const contents = buildContents(prompt, options);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: SEKIL_IMAGE_MODEL,
        contents,
        config: {
          responseModalities: [Modality.TEXT, Modality.IMAGE],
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

      // Görsel üretim hatası — text-only response
      if (message.includes('görsel üretemedi') || message.includes('görsel bulunamadı')) {
        throw lastError;
      }

      if (attempt >= maxRetries) break;
    }
  }

  throw lastError || new Error('Gemini Image API çağrısı başarısız');
}

/**
 * Build Gemini contents array with text prompt and optional reference images.
 * Reference images are passed as inline data parts alongside the text prompt.
 */
function buildContents(
  prompt: string,
  options?: SekilImageGenerationOptions
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  const hasRefs = (options?.characterRefs && options.characterRefs.length > 0) ||
                  options?.styleRef;

  if (!hasRefs) {
    // Simple text-only prompt (backward compatible)
    return prompt;
  }

  // Build multimodal content parts
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const parts: any[] = [];

  // Add character reference images first
  if (options?.characterRefs) {
    for (const ref of options.characterRefs.slice(0, 4)) {
      parts.push({
        text: `[Character Reference: ${ref.description}]`,
      });
      parts.push({
        inlineData: {
          data: ref.image,
          mimeType: 'image/png',
        },
      });
    }
  }

  // Add style reference image
  if (options?.styleRef) {
    parts.push({
      text: `[Style Reference: ${options.styleRef.description}]`,
    });
    parts.push({
      inlineData: {
        data: options.styleRef.image,
        mimeType: 'image/png',
      },
    });
  }

  // Add the main prompt text (with negative prompt appended)
  let fullPrompt = prompt;
  if (options?.negativePrompt) {
    fullPrompt += `\n\nNEGATIVE (do NOT include): ${options.negativePrompt}`;
  }
  parts.push({ text: fullPrompt });

  return [{ role: 'user', parts }];
}
