"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, X, ChevronDown, ChevronUp } from "lucide-react";
import type { SekilCharacterData } from "@/lib/sekil/types";

interface CharacterSelectorProps {
  projectId: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  maxSelect?: number;
}

export default function CharacterSelector({
  projectId,
  selectedIds,
  onChange,
  maxSelect = 4,
}: CharacterSelectorProps) {
  const [characters, setCharacters] = useState<SekilCharacterData[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchCharacters = useCallback(async () => {
    try {
      const res = await fetch(`/api/sekil/characters?projectId=${projectId}`);
      if (res.ok) {
        setCharacters(await res.json());
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchCharacters();
  }, [fetchCharacters]);

  function toggleCharacter(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else if (selectedIds.length < maxSelect) {
      onChange([...selectedIds, id]);
    }
  }

  const selectedChars = characters.filter((c) => selectedIds.includes(c.id));

  if (loading || characters.length === 0) return null;

  return (
    <div className="space-y-2">
      <button
        className="flex items-center justify-between w-full text-left"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-gray-500" />
          <span className="text-xs font-medium text-gray-700">
            Sahne Karakterleri
          </span>
          {selectedIds.length > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {selectedIds.length}
            </Badge>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-gray-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
        )}
      </button>

      {/* Selected characters (always visible) */}
      {selectedChars.length > 0 && !expanded && (
        <div className="flex flex-wrap gap-1">
          {selectedChars.map((char) => (
            <Badge
              key={char.id}
              variant="outline"
              className="text-[10px] pl-1 pr-0.5 py-0 flex items-center gap-1"
            >
              {char.sheetFront && (
                <img
                  src={`data:image/png;base64,${char.sheetFront}`}
                  alt=""
                  className="w-3.5 h-3.5 rounded-sm object-cover"
                />
              )}
              {char.name}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 ml-0.5"
                onClick={() => toggleCharacter(char.id)}
              >
                <X className="h-2.5 w-2.5" />
              </Button>
            </Badge>
          ))}
        </div>
      )}

      {/* Expanded selection grid */}
      {expanded && (
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {characters.map((char) => {
            const isSelected = selectedIds.includes(char.id);
            const canSelect = isSelected || selectedIds.length < maxSelect;

            return (
              <button
                key={char.id}
                onClick={() => canSelect && toggleCharacter(char.id)}
                disabled={!canSelect}
                className={`
                  flex items-center gap-2 p-1.5 rounded-lg border text-left transition-colors
                  ${isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}
                  ${!canSelect ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
                `}
              >
                <div className="w-7 h-7 rounded bg-gray-100 shrink-0 overflow-hidden flex items-center justify-center">
                  {char.sheetFront ? (
                    <img
                      src={`data:image/png;base64,${char.sheetFront}`}
                      alt={char.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-gray-400" />
                  )}
                </div>
                <span className="text-xs truncate">{char.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {expanded && (
        <p className="text-[10px] text-gray-400 text-center">
          Sahne başına max {maxSelect} karakter
        </p>
      )}
    </div>
  );
}
