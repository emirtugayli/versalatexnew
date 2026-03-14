"use client";

import { useCallback } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useSekilStore } from "@/store/sekilStore";
import { ImagePlus, X, Lock } from "lucide-react";

const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.85;

interface CompositionPanelProps {
  compositionInput: string;
}

function resizeImage(file: File): Promise<{ base64: string; mimeType: string }> {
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

export default function CompositionPanel({
  compositionInput,
}: CompositionPanelProps) {
  const inputText = useSekilStore((s) => s.inputText);
  const inputImageBase64 = useSekilStore((s) => s.inputImageBase64);
  const inputImageMimeType = useSekilStore((s) => s.inputImageMimeType);
  const setInputText = useSekilStore((s) => s.setInputText);
  const setInputImage = useSekilStore((s) => s.setInputImage);
  const clearInputImage = useSekilStore((s) => s.clearInputImage);
  const flowState = useSekilStore((s) => s.flowState);

  const isDisabled = flowState !== "READY" && flowState !== "ANALYSIS_DONE";

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const { base64, mimeType } = await resizeImage(file);
        setInputImage(base64, mimeType);
      } catch {
        // Silently ignore resize errors
      }
      e.target.value = "";
    },
    [setInputImage]
  );

  if (compositionInput === "TEXT") {
    return (
      <div className="flex flex-col h-full p-4 gap-3">
        <Label className="text-sm font-semibold text-gray-900">Kompozisyon Metni</Label>
        {isDisabled && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            İşlem sürerken metin düzenlenemez. &quot;Tekrar Üret&quot; ile yeni üretim başlatabilirsiniz.
          </div>
        )}
        <Textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Soru metnini buraya girin..."
          rows={12}
          disabled={isDisabled}
          className="flex-1 resize-none rounded-xl"
        />
        <p className="text-xs text-gray-500">
          {inputText.length} karakter
        </p>
      </div>
    );
  }

  // IMAGE or HANDWRITING
  const label =
    compositionInput === "HANDWRITING" ? "El Yazısı Görseli" : "Soru Görseli";

  return (
    <div className="flex flex-col h-full p-4 gap-3">
      <Label className="text-sm font-semibold text-gray-900">{label}</Label>
      {isDisabled && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          İşlem sürerken görsel değiştirilemez. &quot;Tekrar Üret&quot; ile yeni üretim başlatabilirsiniz.
        </div>
      )}

      {inputImageBase64 ? (
        <div className="relative flex-1 flex items-center justify-center bg-gray-50 rounded-2xl overflow-hidden border border-gray-200">
          <img
            src={`data:${inputImageMimeType};base64,${inputImageBase64}`}
            alt="Yüklenen görsel"
            className="max-w-full max-h-full object-contain"
          />
          {!isDisabled && (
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
        <label className="flex-1 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:bg-gray-50 transition-colors">
          <ImagePlus className="h-10 w-10 text-gray-400" />
          <span className="text-sm text-gray-500">
            Görsel yüklemek için tıklayın
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={isDisabled}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
}
