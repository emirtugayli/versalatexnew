import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
];

export interface GeminiImageInput {
  base64: string;
  mimeType: string;
}

export interface GeminiCallResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export async function callGemini(
  systemPrompt: string,
  userContext: string,
  image?: GeminiImageInput
): Promise<GeminiCallResult> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 65536,
      responseMimeType: "application/json",
      // @ts-expect-error — thinkingConfig henüz SDK type'larında tanımlı olmayabilir
      thinkingConfig: { thinkingBudget: 8192 },
    },
    safetySettings: SAFETY_SETTINGS,
  });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          { text: userContext },
          ...(image
            ? [{ inlineData: { mimeType: image.mimeType, data: image.base64 } }]
            : []),
        ],
      },
    ],
  });

  const response = result.response;

  if (response.promptFeedback?.blockReason) {
    throw new Error(
      `Gemini içerik engellendi: ${response.promptFeedback.blockReason}`
    );
  }

  const text = response.text();
  const usage = response.usageMetadata;

  return {
    text,
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: usage?.candidatesTokenCount ?? 0,
  };
}

// Sadece metin tabanlı çağrı (harita analizi gibi)
export async function callGeminiTextOnly(
  userMessage: string,
  image?: GeminiImageInput,
  systemInstruction?: string
): Promise<GeminiCallResult> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 65536,
      // @ts-expect-error — thinkingConfig henüz SDK type'larında tanımlı olmayabilir
      thinkingConfig: { thinkingBudget: 8192 },
    },
    safetySettings: SAFETY_SETTINGS,
    ...(systemInstruction ? { systemInstruction } : {}),
  });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          { text: userMessage },
          ...(image
            ? [{ inlineData: { mimeType: image.mimeType, data: image.base64 } }]
            : []),
        ],
      },
    ],
  });

  const response = result.response;

  if (response.promptFeedback?.blockReason) {
    throw new Error(
      `Gemini içerik engellendi: ${response.promptFeedback.blockReason}`
    );
  }

  const text = response.text();
  const usage = response.usageMetadata;

  return {
    text,
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: usage?.candidatesTokenCount ?? 0,
  };
}
