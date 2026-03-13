import { prisma } from "@/lib/db";

interface TrackTokenParams {
  userId: string;
  module: "YAZI" | "EDITOR" | "SEKIL";
  operation: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  sessionId?: string;
  jobId?: string;
}

/**
 * Token kullanımını DB'ye kaydeder.
 * Fire-and-forget olarak çağrılmalı: `void trackTokenUsage({...})`
 */
export async function trackTokenUsage(params: TrackTokenParams): Promise<void> {
  try {
    await prisma.tokenUsage.create({
      data: {
        userId: params.userId,
        module: params.module,
        operation: params.operation,
        model: params.model,
        inputTokens: params.inputTokens,
        outputTokens: params.outputTokens,
        totalTokens: params.inputTokens + params.outputTokens,
        sessionId: params.sessionId,
        jobId: params.jobId,
      },
    });
  } catch (error) {
    console.error("[TokenTracker] Kayıt hatası:", error);
  }
}

// Model bazlı fiyatlandırma ($/1M token)
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "gemini-2.5-flash":       { input: 0.15, output: 0.60 },
  "gemini-3-flash-preview": { input: 0.15, output: 0.60 },
  "gemini-2.5-flash-image": { input: 0.15, output: 0.60 },
  "gpt-4.1":                { input: 2.00, output: 8.00 },
  "mixed":                  { input: 1.00, output: 4.00 }, // hybrid ortalama tahmini
};

export function calculateCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[model] ?? { input: 0.15, output: 0.60 };
  return (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000;
}
