import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export interface AccessResult {
  authorized: boolean;
  isAdmin: boolean;
  userId: string | null;
}

export async function getAuthSession(): Promise<AccessResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { authorized: false, isAdmin: false, userId: null };
  }
  return {
    authorized: true,
    isAdmin: (session.user as any).role === "ADMIN",
    userId: session.user.id,
  };
}

// --- Module 1: Yazı Aracı ---

export async function checkProjectAccess(projectId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { userId: true },
  });

  return { ...auth, authorized: project?.userId === auth.userId };
}

export async function checkJobAccess(jobId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { project: { select: { userId: true } } },
  });

  return { ...auth, authorized: job?.project?.userId === auth.userId };
}

// --- Module 2: Editör Motoru ---

export async function checkEditorProjectAccess(projectId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const project = await prisma.editorProject.findUnique({
    where: { id: projectId },
    select: { userId: true },
  });

  return { ...auth, authorized: project?.userId === auth.userId };
}

export async function checkEditorSessionAccess(sessionId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const session = await prisma.editorSession.findUnique({
    where: { id: sessionId },
    select: { userId: true },
  });

  return { ...auth, authorized: session?.userId === auth.userId };
}

// --- Module 3: Şekil Motoru ---

export async function checkSekilProjectAccess(projectId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const project = await prisma.sekilProject.findUnique({
    where: { id: projectId },
    select: { userId: true },
  });

  return { ...auth, authorized: project?.userId === auth.userId };
}

export async function checkSekilSessionAccess(sessionId: string): Promise<AccessResult> {
  const auth = await getAuthSession();
  if (!auth.authorized) return auth;
  if (auth.isAdmin) return auth;

  const session = await prisma.sekilSession.findUnique({
    where: { id: sessionId },
    select: { userId: true },
  });

  return { ...auth, authorized: session?.userId === auth.userId };
}
