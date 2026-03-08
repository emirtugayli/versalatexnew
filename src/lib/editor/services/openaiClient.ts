import OpenAI from 'openai';
import type { GeminiCallResult } from '../types';
import type { EditorImageInput } from './geminiClient';

const GPT_MODEL = 'gpt-4.1';

// Lazy initialization — only create client when needed
let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY ortam degiskeni tanimli degil. GPT modeli kullanilamaz.');
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

/**
 * Editor-specific OpenAI client.
 * callEditorGemini ile ayni imza ve donus tipi.
 */
export async function callEditorOpenAI(
  systemPrompt: string,
  userMessage: string,
  image?: EditorImageInput
): Promise<GeminiCallResult> {
  const client = getOpenAI();

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
  ];

  if (image) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: userMessage },
        {
          type: 'image_url',
          image_url: {
            url: `data:${image.mimeType};base64,${image.base64}`,
            detail: 'high',
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: userMessage });
  }

  return await callWithRetry(client, messages);
}

// Retry logic mirroring geminiClient.ts pattern
async function callWithRetry(
  client: OpenAI,
  messages: OpenAI.ChatCompletionMessageParam[],
  maxRetries = 3
): Promise<GeminiCallResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: GPT_MODEL,
        messages,
        response_format: { type: 'json_object' },
        max_tokens: 12288,
        temperature: 0.1,
      });

      const choice = response.choices[0];
      const finishReason = choice.finish_reason;

      return {
        text: choice.message.content || '',
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        finishReason: finishReason === 'length' ? 'MAX_TOKENS' : finishReason === 'stop' ? 'STOP' : finishReason ?? undefined,
      };
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // 429 Rate limit → exponential backoff
      if (error instanceof OpenAI.APIError && error.status === 429 && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // 500 Server error → 1 retry
      if (error instanceof OpenAI.APIError && error.status === 500 && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      // Other errors → no retry
      if (attempt >= maxRetries) break;
      throw lastError;
    }
  }

  throw lastError || new Error('OpenAI API cagrisi basarisiz');
}
