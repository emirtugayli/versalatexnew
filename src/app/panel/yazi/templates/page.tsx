"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2, Upload, Trash2, ArrowLeft, FileCode } from "lucide-react";

interface TemplateSummary {
  id: string;
  name: string;
  fileName: string;
  pageWidth: number;
  pageHeight: number;
  paragraphStyles: { name: string }[];
  characterStyles: { name: string }[];
  objectStyles: { name: string }[];
  createdAt: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    try {
      const res = await fetch("/api/templates");
      if (res.ok) {
        const data = await res.json();
        setTemplates(data.templates ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  async function handleUpload() {
    if (!file || !name.trim()) return;
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", name.trim());

      const res = await fetch("/api/templates", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setDialogOpen(false);
        setName("");
        setFile(null);
        loadTemplates();
      } else {
        const data = await res.json();
        setError(data.error ?? "Yükleme başarısız.");
      }
    } catch {
      setError("Ağ hatası.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu şablonu silmek istediğinize emin misiniz?")) return;

    const res = await fetch(`/api/templates?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadTemplates();
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/panel/yazi">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-xl font-semibold">InDesign Şablonları</h1>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl gap-2">
              <Upload className="h-4 w-4" />
              Şablon Yükle
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Yeni InDesign Şablonu</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Şablon Adı</Label>
                <Input
                  placeholder="ör. KD_HGS Şablonu"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <Label>IDML Dosyası</Label>
                <Input
                  type="file"
                  accept=".idml"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-gray-500 mt-1">
                  InDesign&apos;dan File &gt; Export &gt; InDesign Markup (IDML) ile dışa aktarın
                </p>
              </div>
              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}
              <Button
                onClick={handleUpload}
                disabled={!file || !name.trim() || uploading}
                className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
              >
                {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {uploading ? "Analiz ediliyor..." : "Yükle ve Analiz Et"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-3">
            <FileCode className="h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">
              Henüz şablon yüklenmemiş. InDesign&apos;dan .idml dosyası yükleyerek başlayın.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{t.name}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-gray-400 hover:text-red-600"
                    onClick={() => handleDelete(t.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-2">
                  <Badge variant="outline" className="text-xs">
                    {Math.round(t.pageWidth * 0.3528)}x
                    {Math.round(t.pageHeight * 0.3528)} mm
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {Array.isArray(t.paragraphStyles) ? t.paragraphStyles.length : 0} paragraf stili
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {Array.isArray(t.characterStyles) ? t.characterStyles.length : 0} karakter stili
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {Array.isArray(t.objectStyles) ? t.objectStyles.length : 0} obje stili
                  </Badge>
                </div>
                <p className="text-xs text-gray-500">
                  {t.fileName} &middot;{" "}
                  {new Date(t.createdAt).toLocaleDateString("tr-TR")}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
