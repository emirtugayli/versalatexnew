"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import UserMenu from "@/components/layout/UserMenu";

const MODULE_MAP: Record<string, { label: string; href: string }> = {
  yazi: { label: "Yazı Aracı", href: "/panel/yazi" },
  editor: { label: "Editör Motoru", href: "/panel/editor" },
  sekil: { label: "Şekil Motoru", href: "/panel/sekil" },
};

interface AppHeaderProps {
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

export default function AppHeader({ children, actions }: AppHeaderProps) {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean);
  // /panel/yazi/... → moduleSlug = "yazi"
  const moduleSlug = segments[0] === "panel" ? segments[1] : segments[0];
  const moduleInfo = moduleSlug ? MODULE_MAP[moduleSlug] : undefined;

  return (
    <div className="border-b">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/panel" className="text-lg font-bold tracking-tight hover:opacity-80 transition-opacity">
            VersaLatex
          </Link>
          {moduleInfo && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <Link
                href={moduleInfo.href}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {moduleInfo.label}
              </Link>
            </>
          )}
          {children && (
            <>
              <Separator orientation="vertical" className="h-4" />
              {children}
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {actions}
          <UserMenu />
        </div>
      </div>
    </div>
  );
}
