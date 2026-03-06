"use client";

import { useRouter } from "next/navigation";
import { useSekilStore } from "@/store/sekilStore";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function StyleMismatchDialog() {
  const router = useRouter();
  const warning = useSekilStore((s) => s.styleMismatchWarning);
  const setWarning = useSekilStore((s) => s.setStyleMismatchWarning);

  if (!warning) return null;

  return (
    <Dialog open={!!warning} onOpenChange={() => setWarning(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stil Uyumsuzluğu Uyarısı</DialogTitle>
          <DialogDescription>{warning}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 pt-2">
          <Button onClick={() => setWarning(null)}>Devam Et</Button>
          <Button
            variant="outline"
            onClick={() => {
              setWarning(null);
              router.push("/panel/sekil");
            }}
          >
            Stili Değiştir
          </Button>
          <Button variant="ghost" onClick={() => setWarning(null)}>
            İptal
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
