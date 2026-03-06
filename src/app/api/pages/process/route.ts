import { NextResponse } from "next/server";
import { processPage } from "@/lib/gemini/processor";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      jobId?: string;
      sayfaIndex?: number;
      imageBase64?: string;
      imageMimeType?: string;
    };

    if (
      !body.jobId ||
      body.sayfaIndex == null ||
      !body.imageBase64 ||
      !body.imageMimeType
    ) {
      return NextResponse.json(
        { error: "jobId, sayfaIndex, imageBase64 ve imageMimeType zorunludur." },
        { status: 400 }
      );
    }

    const result = await processPage(
      body.jobId,
      body.sayfaIndex,
      body.imageBase64,
      body.imageMimeType
    );

    return NextResponse.json({
      page: result.page,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "İşleme hatası";
    console.error("Process error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
