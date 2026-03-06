"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { LogOut, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function PanelHeader() {
  const { data: session } = useSession();

  return (
    <div className="border-b">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/panel"
            className="text-lg font-bold tracking-tight hover:opacity-80 transition-opacity"
          >
            VersaLatex
          </Link>
          {session?.user.company && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-sm text-muted-foreground">
                {session.user.company}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {session?.user.role === "ADMIN" && (
            <Link href="/admin">
              <Button variant="ghost" size="sm">
                <Shield className="h-4 w-4 mr-1" />
                Admin
              </Button>
            </Link>
          )}
          <span className="text-sm text-muted-foreground">
            {session?.user.name}
          </span>
          <Badge variant="secondary" className="text-xs">
            {session?.user.role}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => signOut({ callbackUrl: "/" })}
          >
            <LogOut className="h-4 w-4 mr-1" />
            Çıkış
          </Button>
        </div>
      </div>
    </div>
  );
}
