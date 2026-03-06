import { prisma } from "@/lib/db";
import UserManagement from "@/components/admin/UserManagement";

export const dynamic = "force-dynamic";

export default async function KullanicilarPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      company: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Kullanıcı Yönetimi</h1>
      <UserManagement initialUsers={users} />
    </div>
  );
}
