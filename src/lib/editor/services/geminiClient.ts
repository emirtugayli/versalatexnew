import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import type { GeminiCallResult } from '../types';

const EDITOR_MODEL = 'gemini-3-flash-preview';
const API_CALL_TIMEOUT_MS = 60_000; // 60 saniye timeout per API call

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

export interface EditorImageInput {
  base64: string;
  mimeType: string;
}

/**
 * Editor-specific Gemini client.
 * Differences from yazı aracı client:
 * - maxOutputTokens: 12288 (detaylı analiz için artırıldı)
 * - responseMimeType: 'application/json' (JSON mode)
 * - Retry with exponential backoff
 */
export async function callEditorGemini(
  systemPrompt: string,
  userMessage: string,
  image?: EditorImageInput,
  modelOverride?: string
): Promise<GeminiCallResult> {
  const model = genAI.getGenerativeModel({
    model: modelOverride || EDITOR_MODEL,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 12288,
      responseMimeType: 'application/json',
    },
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    ],
  });

  const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: userMessage },
  ];

  if (image) {
    userParts.push({
      inlineData: { mimeType: image.mimeType, data: image.base64 },
    });
  }

  return await callWithRetry(model, userParts);
}

async function callWithRetry(
  model: ReturnType<InstanceType<typeof GoogleGenerativeAI>['getGenerativeModel']>,
  userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>,
  maxRetries = 3
): Promise<GeminiCallResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await Promise.race([
        model.generateContent({
          contents: [{ role: "user", parts: userParts }],
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API timeout (60s)')), API_CALL_TIMEOUT_MS)
        ),
      ]);

      const response = result.response;

      if (response.promptFeedback?.blockReason) {
        throw new Error(`Gemini içerik engellendi: ${response.promptFeedback.blockReason}`);
      }

      const text = response.text();
      const usage = response.usageMetadata;
      const finishReason = response.candidates?.[0]?.finishReason;

      return {
        text,
        inputTokens: usage?.promptTokenCount ?? 0,
        outputTokens: usage?.candidatesTokenCount ?? 0,
        finishReason: finishReason ?? undefined,
      };
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const message = lastError.message || '';

      // 429 Rate limit → exponential backoff (max 3 retries)
      if (message.includes('429') && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // 500/503 Server error → exponential backoff (max 3 retries)
      if ((message.includes('500') || message.includes('503')) && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // Timeout → 1 retry with delay
      if (message.includes('timeout') && attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }

      // Content blocked → no retry
      if (message.includes('engellendi')) {
        throw lastError;
      }

      // Other errors → no retry
      break;
    }
  }

  throw lastError || new Error('Gemini API çağrısı başarısız');
}
