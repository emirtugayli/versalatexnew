import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { generateDump } from "@/lib/editor/services/layerOrchestrator";
import { generateWordReport } from "@/lib/editor/services/wordReportGenerator";
import { checkEditorSessionAccess } from "@/lib/auth-helpers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const access = await checkEditorSessionAccess(id);
  if (!access.authorized) {
    return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
  }

  try {
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    const dump = await generateDump(id);

    const buffer = await generateWordReport(dump, {
      subjectLabel: session.subjectLabel,
      level: session.level,
      grade: session.grade,
    });

    const pageId = dump.header.pageId || 'sayfa';
    const ts = dump.header.timestamp.replace(/[: ]/g, '-');
    const fileName = `rapor_${pageId}_${ts}.docx`;

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Word raporu üretilemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
