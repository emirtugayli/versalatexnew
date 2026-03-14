"use client";

import { useState } from "react";
import { STYLES } from "@/lib/sekil/config/styles";
import type { StyleCategory } from "@/lib/sekil/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
          <button
            key={style.id}
            type="button"
            className={cn(
              "text-left rounded-xl border transition-all overflow-hidden",
              selectedStyleId === style.id
                ? "border-gray-900 bg-gray-50 ring-1 ring-gray-900"
                : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
            )}
            onClick={() => onSelect(style.id)}
          >
            <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={style.thumbnailPath}
                alt={style.displayName}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="p-2.5 space-y-1">
              <span className="text-xs font-medium text-gray-900 leading-snug block">
                {style.displayName}
              </span>
              <Badge
                variant="secondary"
                className="text-[10px] px-1.5 py-0"
              >
                {CATEGORY_LABELS[style.category]}
              </Badge>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
