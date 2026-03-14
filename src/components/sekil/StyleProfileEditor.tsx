"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Save, Loader2, Palette, Trash2, ImageIcon } from "lucide-react";
import { STYLES } from "@/lib/sekil/config/styles";
import type { SekilStyleProfileData } from "@/lib/sekil/types";

interface StyleProfileEditorProps {
  projectId: string;
  onProfileSelect?: (profile: SekilStyleProfileData) => void;
  selectedProfileId?: string | null;
}

export default function StyleProfileEditor({
  projectId,
  onProfileSelect,
  selectedProfileId,
}: StyleProfileEditorProps) {
  const [profiles, setProfiles] = useState<SekilStyleProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [baseStyleId, setBaseStyleId] = useState("");
  const [colorPalette, setColorPalette] = useState("");
  const [lineWeight, setLineWeight] = useState("");
  const [shadingStyle, setShadingStyle] = useState("");
  const [backgroundStyle, setBackgroundStyle] = useState("");
  const [texture, setTexture] = useState("");
  const [styleTokens, setStyleTokens] = useState("");
  const [negativeTokens, setNegativeTokens] = useState("");

  const fetchProfiles = useCallback(async () => {
    try {
      const res = await fetch(`/api/sekil/style-profiles?projectId=${projectId}`);
      if (res.ok) {
        setProfiles(await res.json());
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  // When base style changes, auto-fill style tokens
  useEffect(() => {
    if (baseStyleId) {
      const style = STYLES.find((s) => s.id === baseStyleId);
      if (style && !styleTokens) {
        setStyleTokens(style.token_set_en);
      }
    }
  }, [baseStyleId, styleTokens]);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);

    try {
      const res = await fetch("/api/sekil/style-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: name.trim(),
          baseStyleId: baseStyleId || undefined,
          colorPalette: colorPalette
            ? colorPalette.split(",").map((s) => s.trim()).filter(Boolean)
            : undefined,
          lineWeight: lineWeight || undefined,
          shadingStyle: shadingStyle || undefined,
          backgroundStyle: backgroundStyle || undefined,
          texture: texture || undefined,
          styleTokens: styleTokens || undefined,
          negativeTokens: negativeTokens || undefined,
        }),
      });

      if (res.ok) {
        const saved = await res.json();
        setProfiles((prev) => [saved, ...prev]);
        setShowDialog(false);
        resetForm();
      }
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/sekil/style-profiles/${id}`, { method: "DELETE" });
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  }

  function resetForm() {
    setName("");
    setBaseStyleId("");
    setColorPalette("");
    setLineWeight("");
    setShadingStyle("");
    setBackgroundStyle("");
    setTexture("");
    setStyleTokens("");
    setNegativeTokens("");
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Stil Profilleri</h3>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={() => setShowDialog(true)}
        >
          <Plus className="mr-1 h-3 w-3" />
          Yeni Profil
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
        </div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-4">
          <Palette className="h-6 w-6 text-gray-300 mx-auto mb-1" />
          <p className="text-xs text-gray-500">Henüz özel stil profili yok.</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className={`
                flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors
                ${selectedProfileId === profile.id ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}
              `}
              onClick={() => onProfileSelect?.(profile)}
            >
              <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
                {profile.referenceImage ? (
                  <img
                    src={`data:image/png;base64,${profile.referenceImage}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Palette className="h-4 w-4 text-gray-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{profile.name}</p>
                {profile.baseStyleId && (
                  <p className="text-[10px] text-gray-500">
                    {STYLES.find((s) => s.id === profile.baseStyleId)?.displayName}
                  </p>
                )}
              </div>
              {profile.referenceImage && (
                <ImageIcon className="h-3 w-3 text-green-500 shrink-0" />
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-gray-400 hover:text-red-600 shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(profile.id);
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Color preview for selected profile */}
      {selectedProfileId && (() => {
        const sel = profiles.find((p) => p.id === selectedProfileId);
        if (sel?.colorPalette && sel.colorPalette.length > 0) {
          return (
            <div className="flex gap-1">
              {sel.colorPalette.map((color, i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded border border-gray-200"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          );
        }
        return null;
      })()}

      {/* Create dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Yeni Stil Profili</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label className="text-xs">Profil Adı *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sıcak Suluboya"
                className="h-8 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs">Temel Stil</Label>
              <Select value={baseStyleId} onValueChange={setBaseStyleId}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Sistem stilinden başla" />
                </SelectTrigger>
                <SelectContent>
                  {STYLES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.displayName} ({s.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Renk Paleti (HEX, virgülle)</Label>
              <Input
                value={colorPalette}
                onChange={(e) => setColorPalette(e.target.value)}
                placeholder="#FFD93D, #6BCB77, #4D96FF"
                className="h-8 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Çizgi Kalınlığı</Label>
                <Select value={lineWeight} onValueChange={setLineWeight}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ince">İnce</SelectItem>
                    <SelectItem value="orta">Orta</SelectItem>
                    <SelectItem value="kalın">Kalın</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Gölgelendirme</Label>
                <Select value={shadingStyle} onValueChange={setShadingStyle}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="düz">Düz renk</SelectItem>
                    <SelectItem value="gradyan">Yumuşak gradyan</SelectItem>
                    <SelectItem value="çapraz">Çapraz çizgi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Arka Plan</Label>
                <Select value={backgroundStyle} onValueChange={setBackgroundStyle}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beyaz">Beyaz</SelectItem>
                    <SelectItem value="minimal">Minimal</SelectItem>
                    <SelectItem value="detaylı">Detaylı</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Doku</Label>
                <Select value={texture} onValueChange={setTexture}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="temiz dijital">Temiz Dijital</SelectItem>
                    <SelectItem value="kağıt doku">Kağıt Doku</SelectItem>
                    <SelectItem value="grenli">Grenli</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Stil Token Seti (Gemini için İngilizce)</Label>
              <Textarea
                value={styleTokens}
                onChange={(e) => setStyleTokens(e.target.value)}
                placeholder="soft watercolor, warm tones, paper texture..."
                className="text-xs min-h-[60px]"
              />
            </div>

            <div>
              <Label className="text-xs">Negatif Prompt (olmaması gerekenler)</Label>
              <Textarea
                value={negativeTokens}
                onChange={(e) => setNegativeTokens(e.target.value)}
                placeholder="photorealistic, 3D render, harsh shadows..."
                className="text-xs min-h-[40px]"
              />
            </div>

            <Button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              size="sm"
              className="w-full"
            >
              {saving ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-3.5 w-3.5" />
              )}
              Profil Oluştur
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
