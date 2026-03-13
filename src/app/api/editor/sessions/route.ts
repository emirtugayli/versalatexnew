import { NextResponse } from "next/server";
import { createSession } from "@/lib/editor/services/sessionManager";
import { shouldAutoActivateTestMode } from "@/lib/editor/config/curriculum";
import { getAuthSession } from "@/lib/auth-helpers";
import type { EditorSessionConfig } from "@/lib/editor/types";

export async function POST(request: Request) {
  const auth = await getAuthSession();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Yetkilendirme gerekli" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Validation
    const { level, grade, subject, subjectLabel, pdfType, pdfTypeLabel, reportMode, dimension, aiModel, projectId } = body;

    if (!level || !grade || !subject || !pdfType) {
      return NextResponse.json(
        { error: "level, grade, subject ve pdfType zorunludur." },
        { status: 400 }
      );
    }

    // testMode auto-activate
    const testMode = shouldAutoActivateTestMode(pdfType, subject)
      ? 'AKTIF'
      : (body.testMode || 'PASIF');

    const config: EditorSessionConfig = {
      level,
      grade,
      subject,
      subjectLabel: subjectLabel || '',
      pdfType,
      pdfTypeLabel: pdfTypeLabel || '',
      testMode,
      reportMode: reportMode || 1,
      dimension: dimension || 'A4',
      aiModel: ['gemini', 'gpt', 'hybrid'].includes(aiModel) ? aiModel : 'gemini',
    };

    const session = await createSession(config, projectId, auth.userId!);

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session oluşturulamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
