import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/giris");
  if (session.user.role !== "ADMIN") redirect("/panel");

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/panel"
              className="text-lg font-bold tracking-tight hover:opacity-80 transition-opacity"
            >
              VersaLatex
            </Link>
            <Separator orientation="vertical" className="h-4" />
            <span className="text-sm text-muted-foreground">
              Yönetim Paneli
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/admin/kullanicilar"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Kullanıcılar
            </Link>
            <Link
              href="/admin/token-usage"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Token Kullanımı
            </Link>
            <Separator orientation="vertical" className="h-4" />
            <Link
              href="/panel"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              &larr; Panele Dön
            </Link>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-6 py-8">{children}</div>
    </div>
  );
}
