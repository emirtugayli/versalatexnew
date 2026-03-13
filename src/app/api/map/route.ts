import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { callGeminiTextOnly } from "@/lib/gemini/client";
import { parseGeminiResponse } from "@/lib/gemini/parser";
import { MAP_ANALYSIS_PROMPT } from "@/lib/prompts/modules";
import { checkJobAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";

export const maxDuration = 300;

interface MapItem {
  sayfaIndex: number;
  imageBase64: string;
  imageMimeType: string;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      jobId?: string;
      items?: MapItem[];
    };

    if (!body.jobId || !body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: "jobId ve items zorunludur." },
        { status: 400 }
      );
    }

    const access = await checkJobAccess(body.jobId);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    const results: Array<{
      sayfaIndex: number;
      status: "ok" | "error";
      soruSayisi?: number;
      yogunluk?: string;
      basiliSayfaNo?: string | null;
      not?: string;
      error?: string;
      inputTokens?: number;
      outputTokens?: number;
    }> = [];

    for (const item of body.items) {
      try {
        // Kullanıcı mesajına sayfaIndex'i yerleştir
        const userMessage = MAP_ANALYSIS_PROMPT.replace(
          "{{sayfa_index}}",
          String(item.sayfaIndex)
        );

        const geminiResult = await callGeminiTextOnly(userMessage, {
          base64: item.imageBase64,
          mimeType: item.imageMimeType,
        });

        const parsed = parseGeminiResponse(geminiResult.text);

        if (parsed.type === "map" && parsed.lines.length > 0) {
          const line = parsed.lines[0];

          // Page upsert
          await prisma.page.upsert({
            where: {
              jobId_sayfaIndex: {
                jobId: body.jobId,
                sayfaIndex: item.sayfaIndex,
              },
            },
            update: {
              soruSayisi: line.soruSayisi,
              yogunluk: line.yogunluk,
              basiliSayfaNo: line.basiliSayfaNo,
              haritaNotu: line.not === "SUPHELI" ? "SUPHELI" : "OK",
            },
            create: {
              jobId: body.jobId,
              sayfaIndex: item.sayfaIndex,
              soruSayisi: line.soruSayisi,
              yogunluk: line.yogunluk,
              basiliSayfaNo: line.basiliSayfaNo,
              haritaNotu: line.not === "SUPHELI" ? "SUPHELI" : "OK",
              onizlemeDurumu: "BEKLIYOR",
              islemeDurumu: "BEKLIYOR",
            },
          });

          results.push({
            sayfaIndex: item.sayfaIndex,
            status: "ok",
            soruSayisi: line.soruSayisi,
            yogunluk: line.yogunluk,
            basiliSayfaNo: line.basiliSayfaNo,
            not: line.not,
            inputTokens: geminiResult.inputTokens,
            outputTokens: geminiResult.outputTokens,
          });
        } else {
          results.push({
            sayfaIndex: item.sayfaIndex,
            status: "error",
            error: "Harita yanıtı parse edilemedi.",
          });
        }
      } catch (err: unknown) {
        results.push({
          sayfaIndex: item.sayfaIndex,
          status: "error",
          error: err instanceof Error ? err.message : "Harita hatası",
        });
      }
    }

    const totalInputTokens = results.reduce(
      (sum, r) => sum + (r.inputTokens ?? 0),
      0
    );
    const totalOutputTokens = results.reduce(
      (sum, r) => sum + (r.outputTokens ?? 0),
      0
    );

    if (totalInputTokens > 0 || totalOutputTokens > 0) {
      void trackTokenUsage({
        userId: access.userId!,
        module: "YAZI",
        operation: "map",
        model: "gemini-2.5-flash",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        jobId: body.jobId,
      });
    }

    return NextResponse.json({
      results,
      totalInputTokens,
      totalOutputTokens,
    });
  } catch {
    return NextResponse.json(
      { error: "Harita oluşturulamadı." },
      { status: 500 }
    );
  }
}
