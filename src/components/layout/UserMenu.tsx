"use client";

import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export default function UserMenu() {
  const { data: session } = useSession();
  if (!session) return null;

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground">{session.user.name}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => signOut({ callbackUrl: "/" })}
      >
        <LogOut className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
