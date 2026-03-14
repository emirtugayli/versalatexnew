"use client";

import { useState } from "react";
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
import { Loader2, Save, Wand2 } from "lucide-react";
import type {
  SekilCharacterData,
  CharacterCreateInput,
  CharacterPhysicalTraits,
  CharacterClothing,
} from "@/lib/sekil/types";

interface CharacterPanelProps {
  projectId: string;
  character?: SekilCharacterData | null;
  onSaved?: (character: SekilCharacterData) => void;
  onGenerateSheet?: (characterId: string) => void;
}

export default function CharacterPanel({
  projectId,
  character,
  onSaved,
  onGenerateSheet,
}: CharacterPanelProps) {
  const isEdit = !!character;

  const [name, setName] = useState(character?.name || "");
  const [ageRange, setAgeRange] = useState(character?.ageRange || "");
  const [gender, setGender] = useState(character?.gender || "");
  const [personality, setPersonality] = useState(character?.personality || "");

  // Physical traits
  const [hair, setHair] = useState(character?.physicalTraits?.hair || "");
  const [hairColor, setHairColor] = useState(character?.physicalTraits?.hairColor || "");
  const [eyeColor, setEyeColor] = useState(character?.physicalTraits?.eyeColor || "");
  const [skinTone, setSkinTone] = useState(character?.physicalTraits?.skinTone || "");
  const [height, setHeight] = useState(character?.physicalTraits?.height || "");
  const [distinguishing, setDistinguishing] = useState(
    character?.physicalTraits?.distinguishingFeatures?.join(", ") || ""
  );

  // Clothing
  const [top, setTop] = useState(character?.clothing?.top || "");
  const [topColor, setTopColor] = useState(character?.clothing?.topColor || "");
  const [bottom, setBottom] = useState(character?.clothing?.bottom || "");
  const [bottomColor, setBottomColor] = useState(character?.clothing?.bottomColor || "");
  const [shoes, setShoes] = useState(character?.clothing?.shoes || "");
  const [shoesColor, setShoesColor] = useState(character?.clothing?.shoesColor || "");

  // Accessories
  const [accessories, setAccessories] = useState(
    character?.accessories?.join(", ") || ""
  );

  // Color palette
  const [palette, setPalette] = useState(
    character?.colorPalette?.join(", ") || ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!name.trim()) {
      setError("Karakter adı zorunludur.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const physicalTraits: CharacterPhysicalTraits = {
        hair,
        hairColor: hairColor || undefined,
        eyeColor: eyeColor || undefined,
        skinTone: skinTone || undefined,
        height: height || undefined,
        distinguishingFeatures: distinguishing
          ? distinguishing.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
      };

      const clothing: CharacterClothing = {
        top: top || undefined,
        topColor: topColor || undefined,
        bottom: bottom || undefined,
        bottomColor: bottomColor || undefined,
        shoes: shoes || undefined,
        shoesColor: shoesColor || undefined,
      };

      const input: CharacterCreateInput = {
        projectId,
        name: name.trim(),
        ageRange: ageRange || undefined,
        gender: gender || undefined,
        physicalTraits,
        clothing,
        accessories: accessories
          ? accessories.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
        personality: personality || undefined,
        colorPalette: palette
          ? palette.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
      };

      const url = isEdit
        ? `/api/sekil/characters/${character.id}`
        : "/api/sekil/characters";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Kayıt başarısız");
      }

      const saved = await res.json();
      onSaved?.(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">
        {isEdit ? "Karakter Düzenle" : "Yeni Karakter"}
      </h3>

      {error && (
        <div className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Karakter Adı *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ahmet"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <Label className="text-xs">Yaş Aralığı</Label>
          <Input
            value={ageRange}
            onChange={(e) => setAgeRange(e.target.value)}
            placeholder="8-10"
            className="h-8 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Cinsiyet</Label>
          <Select value={gender} onValueChange={setGender}>
            <SelectTrigger className="h-8 text-sm">
              <SelectValue placeholder="Seçin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Erkek">Erkek</SelectItem>
              <SelectItem value="Kız">Kız</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Kişilik</Label>
          <Input
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            placeholder="Neşeli, meraklı"
            className="h-8 text-sm"
          />
        </div>
      </div>

      {/* Physical Traits */}
      <div>
        <Label className="text-xs font-medium text-gray-700">Fiziksel Özellikler</Label>
        <div className="grid grid-cols-2 gap-2 mt-1">
          <Input value={hair} onChange={(e) => setHair(e.target.value)} placeholder="Saç (kısa, kıvırcık)" className="h-8 text-xs" />
          <Input value={hairColor} onChange={(e) => setHairColor(e.target.value)} placeholder="Saç rengi (#8B6F47)" className="h-8 text-xs" />
          <Input value={eyeColor} onChange={(e) => setEyeColor(e.target.value)} placeholder="Göz rengi" className="h-8 text-xs" />
          <Input value={skinTone} onChange={(e) => setSkinTone(e.target.value)} placeholder="Ten rengi" className="h-8 text-xs" />
          <Input value={height} onChange={(e) => setHeight(e.target.value)} placeholder="Boy (kısa/orta/uzun)" className="h-8 text-xs" />
          <Input value={distinguishing} onChange={(e) => setDistinguishing(e.target.value)} placeholder="Ayırt edici (virgülle)" className="h-8 text-xs" />
        </div>
      </div>

      {/* Clothing */}
      <div>
        <Label className="text-xs font-medium text-gray-700">Kıyafet</Label>
        <div className="grid grid-cols-2 gap-2 mt-1">
          <Input value={top} onChange={(e) => setTop(e.target.value)} placeholder="Üst (tişört)" className="h-8 text-xs" />
          <Input value={topColor} onChange={(e) => setTopColor(e.target.value)} placeholder="Renk (#4A90D9)" className="h-8 text-xs" />
          <Input value={bottom} onChange={(e) => setBottom(e.target.value)} placeholder="Alt (şort)" className="h-8 text-xs" />
          <Input value={bottomColor} onChange={(e) => setBottomColor(e.target.value)} placeholder="Renk" className="h-8 text-xs" />
          <Input value={shoes} onChange={(e) => setShoes(e.target.value)} placeholder="Ayakkabı" className="h-8 text-xs" />
          <Input value={shoesColor} onChange={(e) => setShoesColor(e.target.value)} placeholder="Renk" className="h-8 text-xs" />
        </div>
      </div>

      {/* Accessories */}
      <div>
        <Label className="text-xs">Aksesuarlar (virgülle ayırın)</Label>
        <Input
          value={accessories}
          onChange={(e) => setAccessories(e.target.value)}
          placeholder="Kırmızı sırt çantası, gözlük"
          className="h-8 text-sm"
        />
      </div>

      {/* Color Palette */}
      <div>
        <Label className="text-xs">Renk Paleti (HEX kodları, virgülle)</Label>
        <Input
          value={palette}
          onChange={(e) => setPalette(e.target.value)}
          placeholder="#8B6F47, #4A90D9, #D2A679"
          className="h-8 text-sm"
        />
        {palette && (
          <div className="flex gap-1 mt-1">
            {palette.split(",").map((c, i) => {
              const color = c.trim();
              if (!color.startsWith("#")) return null;
              return (
                <div
                  key={i}
                  className="w-5 h-5 rounded border border-gray-200"
                  style={{ backgroundColor: color }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button
          onClick={handleSave}
          disabled={saving || !name.trim()}
          size="sm"
          className="flex-1"
        >
          {saving ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="mr-1.5 h-3.5 w-3.5" />
          )}
          {isEdit ? "Güncelle" : "Kaydet"}
        </Button>

        {isEdit && character.id && (
          <Button
            onClick={() => onGenerateSheet?.(character.id)}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <Wand2 className="mr-1.5 h-3.5 w-3.5" />
            Karakter Kartı Üret
          </Button>
        )}
      </div>
    </div>
  );
}
