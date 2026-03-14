import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/sekil/services/sessionManager";
import { getStyleTokenSet } from "@/lib/sekil/config/styles";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";

// Fields that trigger reset from ANALYZE (everything downstream clears)
const ANALYZE_RESET_FIELDS = ["compositionInput", "level", "subject", "subjectLabel"];

// Fields that trigger reset from RENDER only
const RENDER_RESET_FIELDS = [
  "selectedStyleId", "styleSource", "userStylePrompt",
  "aspectRatio", "layoutType", "textPolicy", "usage", "minFontSize",
];

const ALLOWED_FIELDS = [...ANALYZE_RESET_FIELDS, ...RENDER_RESET_FIELDS];

function determineResetLevel(changedFields: string[]): "ANALYZE" | "RENDER" | null {
  if (changedFields.some((f) => ANALYZE_RESET_FIELDS.includes(f))) return "ANALYZE";
  if (changedFields.some((f) => RENDER_RESET_FIELDS.includes(f))) return "RENDER";
  return null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const access = await checkSekilSessionAccess(id);
    if (!access.authorized) {
      return NextResponse.json(
        { error: "Erişim yetkiniz yok" },
        { status: access.userId ? 403 : 401 }
      );
    }

    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    const body = await request.json();

    // Filter to only allowed fields that actually changed
    const updates: Record<string, unknown> = {};
    const changedFields: string[] = [];

    for (const field of ALLOWED_FIELDS) {
      if (field in body && body[field] !== (session as unknown as Record<string, unknown>)[field]) {
        updates[field] = body[field];
        changedFields.push(field);
      }
    }

    if (changedFields.length === 0) {
      return NextResponse.json(session);
    }

    // If style changed, also update token set
    if ("selectedStyleId" in updates) {
      updates.selectedStyleTokenSet = updates.selectedStyleId
        ? getStyleTokenSet(updates.selectedStyleId as string) ?? null
        : null;
    }

    // Determine reset level
    const resetLevel = determineResetLevel(changedFields);

    // Parse current completed phases
    let completed: string[] = [];
    try {
      completed = JSON.parse(session.completedPhases || "[]");
    } catch { /* empty */ }

    if (resetLevel === "ANALYZE") {
      // Reset everything from ANALYZE onwards
      updates.analysisData = null;
      updates.compositionType = null;
      updates.systemType = null;
      updates.experimentCheckPassed = null;
      updates.cvpData = null;
      updates.selectedVariant = null;
      updates.lockedComposition = null;
      updates.internalPrompt = null;
      updates.currentPhase = "SETUP";
      updates.completedPhases = JSON.stringify([]);

      // Delete eval/groa buffers
      await prisma.sekilBuffer.deleteMany({
        where: { sessionId: id, phase: { in: ["eval", "groa"] } },
      });
    } else if (resetLevel === "RENDER") {
      // Reset from RENDER onwards, keep analysis and CVP
      updates.internalPrompt = null;
      const keepPhases = completed.filter((p) => ["ANALYZE", "CVP"].includes(p));
      updates.completedPhases = JSON.stringify(keepPhases);
      updates.currentPhase = keepPhases.length > 0
        ? keepPhases[keepPhases.length - 1]
        : "SETUP";

      // Delete eval/groa buffers
      await prisma.sekilBuffer.deleteMany({
        where: { sessionId: id, phase: { in: ["eval", "groa"] } },
      });
    }

    // Apply updates
    await prisma.sekilSession.update({
      where: { id },
      data: updates,
    });

    // Return updated session
    const updated = await getSession(id);
    return NextResponse.json({ session: updated, resetLevel });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ayar güncellemesi başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
