import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import WorkspaceClient from "@/components/workspace/WorkspaceClient";

export const dynamic = "force-dynamic";

export default async function JobWorkspacePage({
  params,
}: {
  params: Promise<{ id: string; jobId: string }>;
}) {
  const { id, jobId } = await params;

  const job = await prisma.job.findUnique({
    where: { id: jobId, projectId: id },
    include: {
      pages: { orderBy: { sayfaIndex: "asc" } },
      project: { select: { name: true } },
    },
  });

  if (!job) notFound();

  return <WorkspaceClient job={job} projectId={id} />;
}
