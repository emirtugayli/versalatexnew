import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    geminiAvailable: !!process.env.GEMINI_API_KEY,
    gptAvailable: !!process.env.OPENAI_API_KEY,
  });
}
