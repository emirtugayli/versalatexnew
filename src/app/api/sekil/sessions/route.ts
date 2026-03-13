import { NextResponse } from "next/server";
import { createSession } from "@/lib/sekil/services/sessionManager";
import { getAuthSession } from "@/lib/auth-helpers";
import type { SekilSessionConfig } from "@/lib/sekil/types";

export async function POST(request: Request) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const body = await request.json();

    const { level, subject, subjectLabel, compositionInput } = body;

    if (!level || !subject || !compositionInput) {
      return NextResponse.json(
        { error: "level, subject ve compositionInput zorunludur." },
        { status: 400 }
      );
    }

    const config: SekilSessionConfig = {
      level,
      subject,
      subjectLabel: subjectLabel || '',
      textPolicy: body.textPolicy,
      minFontSize: body.minFontSize ?? null,
      aspectRatio: body.aspectRatio,
      layoutType: body.layoutType,
      usage: body.usage,
      selectedStyleId: body.selectedStyleId ?? null,
      styleSource: body.styleSource ?? null,
      userStylePrompt: body.userStylePrompt ?? null,
      compositionInput,
    };

    const session = await createSession(config, body.projectId, auth.userId!);

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session oluşturulamadı.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
