"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSekilStore } from "@/store/sekilStore";
import StilGallery from "./StilGallery";
import CharacterSelector from "./CharacterSelector";
import StyleProfileEditor from "./StyleProfileEditor";
import {
  SEKIL_LEVELS,
  getSekilSubjects,
} from "@/lib/sekil/config/sekilCurriculum";
import type {
  Level,
  TextPolicy,
  CompositionInput,
  StyleSource,
} from "@/lib/sekil/types";
import { cn } from "@/lib/utils";
import { ImagePlus, X, ChevronDown, ChevronRight } from "lucide-react";

const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.85;

function resizeImage(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          const scale = MAX_DIMENSION / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context not available"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        const base64 = dataUrl.split(",")[1];
        resolve({ base64, mimeType: "image/jpeg" });
      };
      img.onerror = () => reject(new Error("Görsel yüklenemedi"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Dosya okunamadı"));
    reader.readAsDataURL(file);
  });
}

interface StudioConfigPanelProps {
  sessionId: string;
}

export default function StudioConfigPanel({
  sessionId,
}: StudioConfigPanelProps) {
  const session = useSekilStore((s) => s.session);
  const flowState = useSekilStore((s) => s.flowState);
  const inputText = useSekilStore((s) => s.inputText);
  const inputImageBase64 = useSekilStore((s) => s.inputImageBase64);
  const inputImageMimeType = useSekilStore((s) => s.inputImageMimeType);
  const setInputText = useSekilStore((s) => s.setInputText);
  const setInputImage = useSekilStore((s) => s.setInputImage);
  const clearInputImage = useSekilStore((s) => s.clearInputImage);
  const updateSessionConfig = useSekilStore((s) => s.updateSessionConfig);
  const resetFromAnalyze = useSekilStore((s) => s.resetFromAnalyze);
  const resetFromRender = useSekilStore((s) => s.resetFromRender);
  const setError = useSekilStore((s) => s.setError);
  const selectedCharacterIds = useSekilStore((s) => s.selectedCharacterIds);
  const toggleCharacter = useSekilStore((s) => s.toggleCharacter);
  const setActiveStyleProfile = useSekilStore((s) => s.setActiveStyleProfile);
  const activeStyleProfile = useSekilStore((s) => s.activeStyleProfile);

  // Local config state
  const [kademe, setKademe] = useState<Level>("LISE");
  const [ders, setDers] = useState("1");
  const [dersLabel, setDersLabel] = useState("");
  const [yaziKullanimi, setYaziKullanimi] = useState<TextPolicy>("NO_TEXT");
  const [punto, setPunto] = useState("12");
  const [uretimBoyutu, setUretimBoyutu] = useState("1:1");
  const [yayinOlcusu, setYayinOlcusu] = useState("SINGLE_COLUMN");
  const [kullanim, setKullanim] = useState("SCREEN");
  const [kompozisyonGirisi, setKomozisyonGirisi] =
    useState<CompositionInput>("TEXT");
  const [stilBelirleme, setStilBelirleme] =
    useState<StyleSource>("SYSTEM_MENU");
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null);
  const [userStylePrompt, setUserStylePrompt] = useState("");

  const [settingsOpen, setSettingsOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const initializedRef = useRef(false);

  // Hydrate from session
  useEffect(() => {
    if (!session || initializedRef.current) return;
    initializedRef.current = true;

    setKademe((session.level as Level) || "LISE");
    setDers(session.subject || "1");
    setDersLabel(session.subjectLabel || "");
    setYaziKullanimi((session.textPolicy as TextPolicy) || "NO_TEXT");
    setPunto(session.minFontSize?.toString() || "12");
    setUretimBoyutu(session.aspectRatio || "1:1");
    setYayinOlcusu(session.layoutType || "SINGLE_COLUMN");
    setKullanim(session.usage || "SCREEN");
    setKomozisyonGirisi(
      (session.compositionInput as CompositionInput) || "TEXT"
    );
    setStilBelirleme((session.styleSource as StyleSource) || "SYSTEM_MENU");
    setSelectedStyleId(session.selectedStyleId || null);
    setUserStylePrompt(session.userStylePrompt || "");
  }, [session]);

  // Subjects derived from kademe
  const subjects = getSekilSubjects(kademe);

  // Auto-save config changes with debounce
  const saveConfig = useCallback(
    async (updates: Record<string, unknown>) => {
      setSaving(true);
      try {
        const res = await fetch(`/api/sekil/sessions/${sessionId}/config`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });

        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "Ayar güncellemesi başarısız.");
          return;
        }

        const data = await res.json();
        if (data.session) {
          updateSessionConfig(data.session);
        }

        // Reset store based on what changed
        if (data.resetLevel === "ANALYZE") {
          resetFromAnalyze();
        } else if (data.resetLevel === "RENDER") {
          resetFromRender();
        }
      } catch {
        setError("Ağ hatası.");
      } finally {
        setSaving(false);
      }
    },
    [sessionId, updateSessionConfig, resetFromAnalyze, resetFromRender, setError]
  );

  const debouncedSave = useCallback(
    (updates: Record<string, unknown>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => saveConfig(updates), 800);
    },
    [saveConfig]
  );

  // Config change handlers
  function handleKademeChange(v: Level) {
    setKademe(v);
    const newSubjects = getSekilSubjects(v);
    const newDers = newSubjects[0]?.id || "1";
    const newLabel = newSubjects[0]?.label || "";
    setDers(newDers);
    setDersLabel(newLabel);
    debouncedSave({
      level: v,
      subject: newDers,
      subjectLabel: newLabel,
    });
  }

  function handleDersChange(v: string) {
    setDers(v);
    const found = subjects.find((s) => s.id === v);
    const label = found?.label || "";
    setDersLabel(label);
    debouncedSave({ subject: v, subjectLabel: label });
  }

  function handleYaziChange(v: TextPolicy) {
    setYaziKullanimi(v);
    debouncedSave({ textPolicy: v });
  }

  function handlePuntoChange(v: string) {
    setPunto(v);
    debouncedSave({ minFontSize: parseInt(v, 10) || null });
  }

  function handleBoyutChange(v: string) {
    setUretimBoyutu(v);
    debouncedSave({ aspectRatio: v });
  }

  function handleOlcuChange(v: string) {
    setYayinOlcusu(v);
    debouncedSave({ layoutType: v });
  }

  function handleKullanimChange(v: string) {
    setKullanim(v);
    debouncedSave({ usage: v });
  }

  function handleKompozisyonGirisiChange(v: CompositionInput) {
    setKomozisyonGirisi(v);
    debouncedSave({ compositionInput: v });
  }

  function handleStilBelirlemeChange(v: StyleSource) {
    setStilBelirleme(v);
    if (v === "SYSTEM_MENU") {
      debouncedSave({ styleSource: v });
    } else if (v === "USER_PROMPT") {
      debouncedSave({
        styleSource: v,
        selectedStyleId: null,
      });
      setSelectedStyleId(null);
    }
  }

  function handleStyleSelect(id: string | null) {
    setSelectedStyleId(id);
    if (id) {
      debouncedSave({ selectedStyleId: id, styleSource: "SYSTEM_MENU" });
    }
  }

  function handleUserStylePromptChange(v: string) {
    setUserStylePrompt(v);
    debouncedSave({ userStylePrompt: v });
  }

  // File upload handler
  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { base64, mimeType } = await resizeImage(file);
        setInputImage(base64, mimeType);
      } catch {
        // ignore
      }
      e.target.value = "";
    },
    [setInputImage]
  );

  const isInputDisabled =
    flowState !== "READY" && flowState !== "ANALYSIS_DONE";

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto">
        {/* Settings section — collapsible */}
        <div className="border-b">
          <button
            type="button"
            className="w-full px-4 py-2.5 flex items-center gap-2 text-sm font-semibold text-gray-900 hover:bg-gray-50 transition-colors"
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            {settingsOpen ? (
              <ChevronDown className="h-4 w-4 text-gray-500" />
            ) : (
              <ChevronRight className="h-4 w-4 text-gray-500" />
            )}
            Ayarlar
            {saving && (
              <span className="ml-auto text-[10px] text-gray-400 font-normal">
                Kaydediliyor...
              </span>
            )}
          </button>

          {settingsOpen && (
            <div className="px-4 pb-4 space-y-3">
              {/* Kademe */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Kademe</Label>
                <Select
                  value={kademe}
                  onValueChange={(v) => handleKademeChange(v as Level)}
                >
                  <SelectTrigger className="w-full h-8 text-xs rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEKIL_LEVELS.map((l) => (
                      <SelectItem key={l.id} value={l.id} className="text-xs">
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Ders */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Ders</Label>
                <Select value={ders} onValueChange={handleDersChange}>
                  <SelectTrigger className="w-full h-8 text-xs rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id} className="text-xs">
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Yazı Kullanımı */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Yazı Kullanımı</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { value: "NO_TEXT" as TextPolicy, label: "Yok" },
                      {
                        value: "SHORT_LABEL" as TextPolicy,
                        label: "Kısa etiket",
                      },
                      {
                        value: "INSTRUCTION" as TextPolicy,
                        label: "Yönerge",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleYaziChange(opt.value)}
                      className={cn(
                        "px-3 py-1 text-xs rounded-lg border transition-all",
                        yaziKullanimi === opt.value
                          ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Punto */}
              {yaziKullanimi !== "NO_TEXT" && (
                <div className="space-y-1">
                  <Label className="text-xs text-gray-600">Punto</Label>
                  <Input
                    type="number"
                    min={6}
                    max={72}
                    value={punto}
                    onChange={(e) => handlePuntoChange(e.target.value)}
                    className="w-20 h-8 text-xs rounded-lg"
                  />
                </div>
              )}

              <Separator />

              {/* Üretim Boyutu */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Boyut</Label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { value: "1:1", label: "1:1" },
                    { value: "16:9", label: "16:9" },
                    { value: "9:16", label: "9:16" },
                    { value: "AUTO", label: "Oto" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleBoyutChange(opt.value)}
                      className={cn(
                        "px-3 py-1 text-xs rounded-lg border transition-all",
                        uretimBoyutu === opt.value
                          ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Yayın Ölçüsü */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Yayın Ölçüsü</Label>
                <Select value={yayinOlcusu} onValueChange={handleOlcuChange}>
                  <SelectTrigger className="w-full h-8 text-xs rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SINGLE_COLUMN" className="text-xs">
                      Tek Sütun
                    </SelectItem>
                    <SelectItem value="DOUBLE_COLUMN" className="text-xs">
                      Çift Sütun
                    </SelectItem>
                    <SelectItem value="BOX_SPOT" className="text-xs">
                      Kutu-Spot
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Kullanım */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Kullanım</Label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { value: "SCREEN", label: "Ekran" },
                    { value: "PRINT", label: "Baskı" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleKullanimChange(opt.value)}
                      className={cn(
                        "px-3 py-1 text-xs rounded-lg border transition-all",
                        kullanim === opt.value
                          ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Kompozisyon Girişi */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Giriş Tipi</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { value: "TEXT" as CompositionInput, label: "Metin" },
                      { value: "IMAGE" as CompositionInput, label: "Görsel" },
                      {
                        value: "HANDWRITING" as CompositionInput,
                        label: "El Yazısı",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        handleKompozisyonGirisiChange(opt.value)
                      }
                      className={cn(
                        "px-3 py-1 text-xs rounded-lg border transition-all",
                        kompozisyonGirisi === opt.value
                          ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Stil Belirleme */}
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Stil</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      {
                        value: "SYSTEM_MENU" as StyleSource,
                        label: "Menü",
                      },
                      {
                        value: "USER_PROMPT" as StyleSource,
                        label: "Prompt",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleStilBelirlemeChange(opt.value)}
                      className={cn(
                        "px-3 py-1 text-xs rounded-lg border transition-all",
                        stilBelirleme === opt.value
                          ? "border-gray-900 bg-gray-50 font-medium text-gray-900"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* StilGallery */}
              {stilBelirleme === "SYSTEM_MENU" && (
                <StilGallery
                  selectedStyleId={selectedStyleId}
                  onSelect={handleStyleSelect}
                />
              )}

              {/* User prompt */}
              {stilBelirleme === "USER_PROMPT" && (
                <div className="space-y-1">
                  <Label className="text-xs text-gray-600">
                    Stil Açıklaması
                  </Label>
                  <Textarea
                    value={userStylePrompt}
                    onChange={(e) =>
                      handleUserStylePromptChange(e.target.value)
                    }
                    placeholder="İstediğiniz stili tarif edin..."
                    rows={2}
                    className="text-xs rounded-lg"
                  />
                </div>
              )}

              <Separator />

              {/* Karakter Seçimi */}
              {session?.projectId && (
                <CharacterSelector
                  projectId={session.projectId}
                  selectedIds={selectedCharacterIds}
                  onChange={(ids) => {
                    // Toggle each changed character
                    const added = ids.filter((id) => !selectedCharacterIds.includes(id));
                    const removed = selectedCharacterIds.filter((id) => !ids.includes(id));
                    for (const id of removed) {
                      const char = { id } as import("@/lib/sekil/types").SekilCharacterData;
                      toggleCharacter(char);
                    }
                    for (const id of added) {
                      const char = { id, name: id } as import("@/lib/sekil/types").SekilCharacterData;
                      toggleCharacter(char);
                    }
                  }}
                  maxSelect={4}
                />
              )}

              {/* Stil Profili */}
              {session?.projectId && (
                <StyleProfileEditor
                  projectId={session.projectId}
                  selectedProfileId={activeStyleProfile?.id || null}
                  onProfileSelect={(profile) => {
                    setActiveStyleProfile(profile);
                    debouncedSave({ styleProfileId: profile.id });
                  }}
                />
              )}
            </div>
          )}
        </div>

        {/* Composition Input section */}
        <div className="p-4 flex-1 flex flex-col gap-3">
          <Label className="text-sm font-semibold text-gray-900">
            {kompozisyonGirisi === "TEXT"
              ? "Kompozisyon Metni"
              : kompozisyonGirisi === "HANDWRITING"
                ? "El Yazısı Görseli"
                : "Soru Görseli"}
          </Label>

          {kompozisyonGirisi === "TEXT" ? (
            <>
              <Textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Soru metnini buraya girin..."
                rows={8}
                disabled={isInputDisabled}
                className="flex-1 resize-none rounded-xl text-sm"
              />
              <p className="text-xs text-gray-400">
                {inputText.length} karakter
              </p>
            </>
          ) : inputImageBase64 ? (
            <div className="relative flex-1 flex items-center justify-center bg-gray-50 rounded-2xl overflow-hidden border border-gray-200 min-h-[150px]">
              <img
                src={`data:${inputImageMimeType};base64,${inputImageBase64}`}
                alt="Yüklenen görsel"
                className="max-w-full max-h-full object-contain"
              />
              {!isInputDisabled && (
                <Button
                  size="icon"
                  className="absolute top-2 right-2 h-7 w-7 bg-gray-900 text-white hover:bg-gray-800"
                  onClick={clearInputImage}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ) : (
            <label
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-300 rounded-2xl min-h-[150px] transition-colors",
                isInputDisabled
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer hover:bg-gray-50"
              )}
            >
              <ImagePlus className="h-8 w-8 text-gray-400" />
              <span className="text-xs text-gray-500">
                Görsel yüklemek için tıklayın
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={isInputDisabled}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
