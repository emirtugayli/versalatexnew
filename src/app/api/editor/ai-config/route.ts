import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";

export async function GET() {
  const auth = await getAuthSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Yetkilendirme gerekli" }, { status: 401 });
  }

  return NextResponse.json({
    geminiAvailable: !!process.env.GEMINI_API_KEY,
    gptAvailable: !!process.env.OPENAI_API_KEY,
  });
}
