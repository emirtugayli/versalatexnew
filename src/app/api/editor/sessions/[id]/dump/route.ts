import { NextResponse } from "next/server";
import { getSession } from "@/lib/editor/services/sessionManager";
import { generateDump } from "@/lib/editor/services/layerOrchestrator";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    const dump = await generateDump(id);
    return NextResponse.json(dump);
  } catch (error) {
    const message = error instanceof Error ? error.message : "DUMP üretilemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
