import { callEditorGemini } from './geminiClient';
import type { EditorImageInput } from './geminiClient';
import type { GeminiCallResult, AIModelChoice } from '../types';

// Hibrit modda GPT kullanacak katmanlar
const HYBRID_GPT_LAYERS = new Set(['K2', 'K4', 'K5']);

// DOC_MAP her zaman gemini-2.5-flash kullanır (maliyet optimizasyonu)
const DOC_MAP_MODEL = 'gemini-2.5-flash';

/**
 * Session'in model tercihine ve aktif katmana gore dogru AI client'i cagirir.
 */
export async function callEditorAI(
  aiModel: AIModelChoice,
  layer: string,
  systemPrompt: string,
  userMessage: string,
  image?: EditorImageInput
): Promise<GeminiCallResult> {
  // DOC_MAP → her zaman gemini-2.5-flash (model seçiminden bağımsız)
  if (layer === 'DOC_MAP') {
    return callEditorGemini(systemPrompt, userMessage, image, DOC_MAP_MODEL);
  }

  // Hangi model kullanilacagini belirle
  let useGpt = false;

  if (aiModel === 'gpt') {
    useGpt = true;
  } else if (aiModel === 'hybrid') {
    useGpt = HYBRID_GPT_LAYERS.has(layer);
  }

  if (useGpt) {
    // Lazy import — OpenAI SDK sadece gerektiginde yuklenir
    const { callEditorOpenAI } = await import('./openaiClient');
    return callEditorOpenAI(systemPrompt, userMessage, image);
  }

  return callEditorGemini(systemPrompt, userMessage, image);
}
