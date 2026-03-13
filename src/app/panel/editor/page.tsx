import AppHeader from "@/components/layout/AppHeader";
import EditorProjectList from "@/components/editor/EditorProjectList";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditorPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const userId = session?.user?.id;

  const projects = await prisma.editorProject.findMany({
    where: isAdmin ? {} : { userId: userId! },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { sessions: true } },
    },
  });

  return (
    <main className="min-h-screen bg-white">
      <AppHeader />
      <div className="container mx-auto px-6 py-8">
        <EditorProjectList projects={projects} isAdmin={isAdmin} />
      </div>
    </main>
  );
}
