import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import SekilStudio from "@/components/sekil/SekilStudio";

export const dynamic = "force-dynamic";

export default async function SekilStudioPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  const session = await prisma.sekilSession.findUnique({
    where: { id: sessionId },
    include: {
      buffers: true,
      images: { orderBy: { version: "desc" } },
    },
  });

  if (!session) notFound();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <SekilStudio session={session as any} />;
}
