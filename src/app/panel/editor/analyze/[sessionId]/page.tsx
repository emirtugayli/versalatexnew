import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import AnalysisDashboard from "@/components/editor/analyze/AnalysisDashboard";

export const dynamic = "force-dynamic";

export default async function AnalyzePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  const session = await prisma.editorSession.findUnique({
    where: { id: sessionId },
    include: {
      buffers: true,
      pages: { orderBy: { pageIndex: "asc" } },
      pageHistory: { orderBy: { timestamp: "desc" } },
    },
  });

  if (!session) notFound();

  // EditorSessionState tipine dönüştür (Prisma return type uyumlu)
  return <AnalysisDashboard session={session as never} />;
}
