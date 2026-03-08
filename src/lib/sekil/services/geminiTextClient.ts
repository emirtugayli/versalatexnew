import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import type { GeminiTextCallResult, SekilImageInput } from '../types';

const SEKIL_TEXT_MODEL = 'gemini-3-flash-preview';
const API_CALL_TIMEOUT_MS = 60_000;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

/**
 * Sekil Engine text/JSON client.
 * FAZ-READ, CVP, EVAL, GROA fazlari icin.
 * responseMimeType: 'application/json' ile JSON mode.
 */
export async function callSekilTextGemini(
  systemPrompt: string,
  userMessage: string,
  image?: SekilImageInput
): Promise<GeminiTextCallResult> {
  const model = genAI.getGenerativeModel({
    model: SEKIL_TEXT_MODEL,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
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
): Promise<GeminiTextCallResult> {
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

      // 429 Rate limit → exponential backoff
      if (message.includes('429') && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // 500/503 Server error → exponential backoff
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

      break;
    }
  }

  throw lastError || new Error('Gemini API çağrısı başarısız');
}
