"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, User, Trash2, Wand2, Loader2, ImageIcon } from "lucide-react";
import CharacterPanel from "./CharacterPanel";
import type { SekilCharacterData } from "@/lib/sekil/types";

interface CharacterLibraryProps {
  projectId: string;
  onCharacterSelect?: (character: SekilCharacterData) => void;
  selectedCharacterIds?: string[];
  selectable?: boolean;
  maxSelect?: number;
}

export default function CharacterLibrary({
  projectId,
  onCharacterSelect,
  selectedCharacterIds = [],
  selectable = false,
  maxSelect = 4,
}: CharacterLibraryProps) {
  const [characters, setCharacters] = useState<SekilCharacterData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<SekilCharacterData | null>(null);
  const [generatingSheet, setGeneratingSheet] = useState<string | null>(null);

  const fetchCharacters = useCallback(async () => {
    try {
      const res = await fetch(`/api/sekil/characters?projectId=${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setCharacters(data);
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

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/sekil/characters/${id}`, { method: "DELETE" });
      setCharacters((prev) => prev.filter((c) => c.id !== id));
    } catch {
      // ignore
    }
  }

  async function handleGenerateSheet(characterId: string) {
    setGeneratingSheet(characterId);
    try {
      const res = await fetch(`/api/sekil/characters/${characterId}/generate-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        // Refresh character data to get the new sheets
        await fetchCharacters();
      }
    } catch {
      // ignore
    } finally {
      setGeneratingSheet(null);
    }
  }

  function handleSaved(character: SekilCharacterData) {
    setCharacters((prev) => {
      const exists = prev.find((c) => c.id === character.id);
      if (exists) {
        return prev.map((c) => (c.id === character.id ? character : c));
      }
      return [character, ...prev];
    });
    setShowCreateDialog(false);
    setEditingCharacter(null);
  }

  const isSelected = (id: string) => selectedCharacterIds.includes(id);
  const canSelectMore = selectedCharacterIds.length < maxSelect;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Karakterler</h3>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={() => setShowCreateDialog(true)}
        >
          <Plus className="mr-1 h-3 w-3" />
          Yeni
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : characters.length === 0 ? (
        <div className="text-center py-6">
          <User className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-xs text-gray-500">Henüz karakter yok.</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 text-xs"
            onClick={() => setShowCreateDialog(true)}
          >
            <Plus className="mr-1 h-3 w-3" />
            Karakter Oluştur
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {characters.map((char) => (
            <div
              key={char.id}
              className={`
                flex items-center gap-3 p-2 rounded-lg border transition-colors cursor-pointer
                ${isSelected(char.id) ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}
              `}
              onClick={() => {
                if (selectable && (isSelected(char.id) || canSelectMore)) {
                  onCharacterSelect?.(char);
                }
              }}
            >
              {/* Avatar thumbnail */}
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
                {char.sheetFront ? (
                  <img
                    src={`data:image/png;base64,${char.sheetFront}`}
                    alt={char.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="h-5 w-5 text-gray-400" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{char.name}</p>
                <p className="text-xs text-gray-500 truncate">
                  {[char.ageRange, char.gender, char.personality]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              {/* Sheet indicator */}
              {char.sheetFront && (
                <ImageIcon className="h-3.5 w-3.5 text-green-500 shrink-0" />
              )}

              {/* Actions */}
              <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                {!char.sheetFront && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => handleGenerateSheet(char.id)}
                    disabled={generatingSheet === char.id}
                  >
                    {generatingSheet === char.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-gray-400 hover:text-blue-600"
                  onClick={() => setEditingCharacter(char)}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-gray-400 hover:text-red-600"
                  onClick={() => handleDelete(char.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectable && selectedCharacterIds.length > 0 && (
        <p className="text-xs text-gray-500 text-center">
          {selectedCharacterIds.length}/{maxSelect} karakter seçili
        </p>
      )}

      {/* Create/Edit Dialog */}
      <Dialog
        open={showCreateDialog || !!editingCharacter}
        onOpenChange={(open) => {
          if (!open) {
            setShowCreateDialog(false);
            setEditingCharacter(null);
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCharacter ? "Karakter Düzenle" : "Yeni Karakter"}
            </DialogTitle>
          </DialogHeader>
          <CharacterPanel
            projectId={projectId}
            character={editingCharacter}
            onSaved={handleSaved}
            onGenerateSheet={handleGenerateSheet}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
