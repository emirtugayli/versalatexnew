import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import type { GeminiCallResult } from '../types';

const EDITOR_MODEL = 'gemini-3-flash-preview';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

export interface EditorImageInput {
  base64: string;
  mimeType: string;
}

/**
 * Editor-specific Gemini client.
 * Differences from yazı aracı client:
 * - maxOutputTokens: 4096 (vs 8192)
 * - responseMimeType: 'application/json' (JSON mode)
 * - Retry with exponential backoff
 */
export async function callEditorGemini(
  systemPrompt: string,
  userMessage: string,
  image?: EditorImageInput
): Promise<GeminiCallResult> {
  const model = genAI.getGenerativeModel({
    model: EDITOR_MODEL,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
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
      const result = await model.generateContent({
        contents: [{ role: "user", parts: userParts }],
      });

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

      // 500 Server error → 1 retry
      if (message.includes('500') && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      // Content blocked → no retry
      if (message.includes('engellendi')) {
        throw lastError;
      }

      // Other errors → no retry
      if (attempt >= maxRetries) break;
    }
  }

  throw lastError || new Error('Gemini API çağrısı başarısız');
}
