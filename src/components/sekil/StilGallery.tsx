"use client";

import { useState } from "react";
import { STYLES } from "@/lib/sekil/config/styles";
import type { StyleCategory } from "@/lib/sekil/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface StilGalleryProps {
  selectedStyleId: string | null;
  onSelect: (styleId: string) => void;
}

const CATEGORY_LABELS: Record<"ALL" | StyleCategory, string> = {
  ALL: "Tümü",
  TECHNICAL: "Teknik",
  ILLUSTRATION: "İllüstrasyon",
  CHARACTER: "Karakter",
  SCENE: "Sahne",
  ARTISTIC: "Sanatsal",
};

const CATEGORY_COLORS: Record<StyleCategory, string> = {
  TECHNICAL: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400",
  ILLUSTRATION:
    "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-400",
  CHARACTER:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400",
  SCENE:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400",
  ARTISTIC: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400",
};

export default function StilGallery({
  selectedStyleId,
  onSelect,
}: StilGalleryProps) {
  const [activeCategory, setActiveCategory] = useState<"ALL" | StyleCategory>(
    "ALL"
  );

  const filtered =
    activeCategory === "ALL"
      ? STYLES
      : STYLES.filter((s) => s.category === activeCategory);

  return (
    <div className="space-y-3">
      <Tabs
        value={activeCategory}
        onValueChange={(v) => setActiveCategory(v as "ALL" | StyleCategory)}
      >
        <TabsList className="flex-wrap h-auto">
          {(
            Object.keys(CATEGORY_LABELS) as ("ALL" | StyleCategory)[]
          ).map((key) => (
            <TabsTrigger key={key} value={key} className="text-xs">
              {CATEGORY_LABELS[key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {filtered.map((style) => (
          <Card
            key={style.id}
            className={cn(
              "cursor-pointer transition-all hover:shadow-md py-3 gap-2",
              selectedStyleId === style.id
                ? "ring-2 ring-primary shadow-md"
                : "hover:ring-1 hover:ring-muted-foreground/30"
            )}
            onClick={() => onSelect(style.id)}
          >
            <CardHeader className="pb-0 px-3 gap-1">
              <div className="flex items-start justify-between gap-1">
                <CardTitle className="text-xs leading-snug">
                  {style.label}
                </CardTitle>
              </div>
              <Badge
                variant="secondary"
                className={cn(
                  "text-[10px] px-1.5 py-0 w-fit",
                  CATEGORY_COLORS[style.category]
                )}
              >
                {CATEGORY_LABELS[style.category]}
              </Badge>
            </CardHeader>
            <CardContent className="px-3 pt-0">
              <p className="text-[11px] text-muted-foreground line-clamp-3">
                {style.description_tr}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
