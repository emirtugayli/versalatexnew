"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useWorkspaceStore, PageState } from "@/store/workspaceStore";
// pdf-utils dinamik import edilmeli — pdfjs-dist SSR'da DOMMatrix hatası verir
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Eye,
  EyeOff,
  Upload,
  Play,
  Map as MapIcon,
  FileCode,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// ---- Tipler ----
interface DbPage {
  id: string;
  sayfaIndex: number;
  basiliSayfaNo: string | null;
  onizlemeDurumu: string;
  islemeDurumu: string;
  output: string | null;
  errorCode: string | null;
  errorDetails: string | null;
  soruSayisi: number | null;
  yogunluk: string | null;
  haritaNotu: string | null;
}

interface JobWithPages {
  id: string;
  mebKaynak: string;
  egitimKademesi: string;
  icerikTuru: string;
  sinifDuzeyi: number;
  mebKazanimYili: string;
  projeKodu: string;
  secenekSayisi: number | null;
  magentaOtomatik: boolean;
  imlaDuzeltme: boolean;
  acikUcluOtomatikCevap: boolean;
  sirkumfleksDuzeltme: boolean;
  dereceOtomatikEkle: boolean;
  greekFontmap: boolean;
  project: { name: string };
  pages: DbPage[];
}

interface WorkspaceClientProps {
  job: JobWithPages;
  projectId: string;
}

// ---- Durum ikonları ----
function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "TAMAMLANDI":
      return <span title="Tamamlandı"><CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0" /></span>;
    case "ISLENIYOR":
      return <span title="İşleniyor"><Loader2 className="h-3.5 w-3.5 text-yellow-500 animate-spin shrink-0" /></span>;
    case "HATA":
      return <span title="Hata"><XCircle className="h-3.5 w-3.5 text-red-600 shrink-0" /></span>;
    default:
      return <span title="Bekliyor"><Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" /></span>;
  }
}

function PreviewIcon({ status }: { status: string }) {
  return status === "TAMAMLANDI"
    ? <span title="Önizleme onaylandı"><Eye className="h-3.5 w-3.5 text-blue-500 shrink-0" /></span>
    : <span title="Önizleme bekleniyor"><EyeOff className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" /></span>;
}

// ---- Ana bileşen ----
export default function WorkspaceClient({ job, projectId }: WorkspaceClientProps) {
  const {
    pages, activePageIndex, totalInputTokens, totalOutputTokens,
    pdfFile, pdfTotalPages, pdfDataUrls,
    setJobId, setPages, setActivePage, updatePage, upsertPage,
    togglePageSelection, selectAll, deselectAll,
    setPdfFile, setPdfTotalPages, setPdfDataUrls,
    addTokens, resetStore,
  } = useWorkspaceStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState(1);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [basiliNoInput, setBasiliNoInput] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // InDesign export state
  const [exportTemplates, setExportTemplates] = useState<{ id: string; name: string }[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [exportStartNo, setExportStartNo] = useState("1");
  const [exporting, setExporting] = useState(false);

  // Store başlat
  useEffect(() => {
    resetStore();
    setJobId(job.id);

    // DB'deki sayfaları store'a yükle
    if (job.pages.length > 0) {
      const dbPages: PageState[] = job.pages.map((p) => ({
        id: p.id,
        sayfaIndex: p.sayfaIndex,
        onizlemeDurumu: p.onizlemeDurumu,
        islemeDurumu: p.islemeDurumu,
        output: p.output,
        errorCode: p.errorCode,
        errorDetails: p.errorDetails,
        basiliSayfaNo: p.basiliSayfaNo,
        soruSayisi: p.soruSayisi,
        yogunluk: p.yogunluk,
        selected: false,
      }));
      setPages(dbPages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id]);

  // Şablonları yükle (InDesign export için)
  useEffect(() => {
    fetch("/api/templates")
      .then((r) => (r.ok ? r.json() : { templates: [] }))
      .then((d) => {
        const list = (d.templates ?? []).map((t: { id: string; name: string }) => ({
          id: t.id,
          name: t.name,
        }));
        setExportTemplates(list);
        if (list.length > 0) setSelectedTemplateId(list[0].id);
      })
      .catch(() => {});
  }, []);

  // PDF yükleme — ortak mantık
  const processFile = useCallback(async (file: File) => {
    setPdfFile(file);

    const { getPdfPageCount, extractAllPagesAsDataUrls } = await import("@/lib/pdf-utils");
    const count = await getPdfPageCount(file);
    setPdfTotalPages(count);

    // Tüm sayfaların düşük kaliteli önizlemelerini çıkar
    const urls = await extractAllPagesAsDataUrls(file, 1.2);
    setPdfDataUrls(urls);

    // Store'daki page listesini PDF sayfalarına göre genişlet
    for (let i = 1; i <= count; i++) {
      const existing = pages.find((p) => p.sayfaIndex === i);
      if (!existing) {
        upsertPage({
          id: `local-${i}`,
          sayfaIndex: i,
          onizlemeDurumu: "BEKLIYOR",
          islemeDurumu: "BEKLIYOR",
          selected: false,
        });
      }
    }

    // İlk sayfayı seç
    setActivePage(1);
  }, [pages, setPdfFile, setPdfTotalPages, setPdfDataUrls, upsertPage, setActivePage]);

  // Dosya input'u üzerinden yükleme
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  }, [processFile]);

  // Drag & drop yükleme
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type === "application/pdf") processFile(file);
  }

  const activePage = pages.find((p) => p.sayfaIndex === activePageIndex);
  const activeDataUrl = activePageIndex != null
    ? pdfDataUrls[activePageIndex - 1]
    : undefined;

  const selectedPages = pages.filter((p) => p.selected);
  const completedPages = pages.filter((p) => p.islemeDurumu === "TAMAMLANDI");
  const errorPages = pages.filter((p) => p.islemeDurumu === "HATA");

  // Önizleme onayla
  async function handlePreviewConfirm() {
    if (!activePageIndex || !pdfFile) return;
    try {
      const { extractPageAsBase64 } = await import("@/lib/pdf-utils");
      const { base64, mimeType } = await extractPageAsBase64(pdfFile, activePageIndex, 2.0);

      const res = await fetch("/api/pages/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          sayfaIndex: activePageIndex,
          basiliSayfaNo: basiliNoInput.trim() || null,
        }),
      });

      if (res.ok) {
        const data = await res.json() as { id: string };
        upsertPage({
          id: data.id,
          sayfaIndex: activePageIndex,
          imageBase64: base64,
          mimeType,
          onizlemeDurumu: "TAMAMLANDI",
          islemeDurumu: activePage?.islemeDurumu ?? "BEKLIYOR",
          basiliSayfaNo: basiliNoInput.trim() || null,
          selected: activePage?.selected ?? false,
        });
      }
    } catch (err) {
      console.error("Preview error:", err);
    }
  }

  // Tek sayfa işle
  async function handleProcess() {
    if (!activePageIndex || !pdfFile || !activePage) return;
    if (activePage.onizlemeDurumu !== "TAMAMLANDI") return;

    setProcessing(true);
    updatePage(activePageIndex, { islemeDurumu: "ISLENIYOR" });

    try {
      let base64 = activePage.imageBase64;
      let mimeType = activePage.mimeType ?? "image/jpeg";

      if (!base64) {
        const { extractPageAsBase64 } = await import("@/lib/pdf-utils");
        const extracted = await extractPageAsBase64(pdfFile, activePageIndex, 2.0);
        base64 = extracted.base64;
        mimeType = extracted.mimeType;
      }

      const res = await fetch("/api/pages/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          sayfaIndex: activePageIndex,
          imageBase64: base64,
          imageMimeType: mimeType,
        }),
      });

      if (res.ok) {
        const data = await res.json() as {
          page: DbPage;
          inputTokens: number;
          outputTokens: number;
        };
        upsertPage({
          id: data.page.id,
          sayfaIndex: activePageIndex,
          onizlemeDurumu: data.page.onizlemeDurumu,
          islemeDurumu: data.page.islemeDurumu,
          output: data.page.output,
          errorCode: data.page.errorCode,
          errorDetails: data.page.errorDetails,
          soruSayisi: data.page.soruSayisi,
          yogunluk: data.page.yogunluk,
          selected: activePage.selected,
        });
        addTokens(data.inputTokens, data.outputTokens);
      } else {
        updatePage(activePageIndex, { islemeDurumu: "HATA", errorCode: "API_ERROR" });
      }
    } catch (err) {
      console.error("Process error:", err);
      updatePage(activePageIndex, { islemeDurumu: "HATA", errorCode: "NETWORK_ERROR" });
    } finally {
      setProcessing(false);
    }
  }

  // Toplu işle
  async function handleBatchProcess() {
    if (selectedPages.length === 0 || !pdfFile) return;
    setBatchProcessing(true);
    setBatchProgress(0);

    const items: Array<{ sayfaIndex: number; imageBase64: string; imageMimeType: string }> = [];

    for (const page of selectedPages) {
      const existing = pages.find((p) => p.sayfaIndex === page.sayfaIndex);
      let base64 = existing?.imageBase64;
      let mimeType = existing?.mimeType ?? "image/jpeg";

      if (!base64) {
        const { extractPageAsBase64 } = await import("@/lib/pdf-utils");
        const extracted = await extractPageAsBase64(pdfFile, page.sayfaIndex, 2.0);
        base64 = extracted.base64;
        mimeType = extracted.mimeType;
      }
      items.push({ sayfaIndex: page.sayfaIndex, imageBase64: base64!, imageMimeType: mimeType });
    }

    // Sıralı işle (client-side sequential)
    let done = 0;
    for (const item of items) {
      updatePage(item.sayfaIndex, { islemeDurumu: "ISLENIYOR" });
      try {
        const res = await fetch("/api/pages/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jobId: job.id,
            sayfaIndex: item.sayfaIndex,
            imageBase64: item.imageBase64,
            imageMimeType: item.imageMimeType,
          }),
        });

        if (res.ok) {
          const data = await res.json() as {
            page: DbPage;
            inputTokens: number;
            outputTokens: number;
          };
          const existingPage = pages.find((p) => p.sayfaIndex === item.sayfaIndex);
          upsertPage({
            id: data.page.id,
            sayfaIndex: item.sayfaIndex,
            onizlemeDurumu: data.page.onizlemeDurumu,
            islemeDurumu: data.page.islemeDurumu,
            output: data.page.output,
            errorCode: data.page.errorCode,
            errorDetails: data.page.errorDetails,
            soruSayisi: data.page.soruSayisi,
            yogunluk: data.page.yogunluk,
            selected: existingPage?.selected ?? false,
          });
          addTokens(data.inputTokens, data.outputTokens);
        } else {
          updatePage(item.sayfaIndex, { islemeDurumu: "HATA", errorCode: "API_ERROR" });
        }
      } catch {
        updatePage(item.sayfaIndex, { islemeDurumu: "HATA", errorCode: "NETWORK_ERROR" });
      }
      done++;
      setBatchProgress(Math.round((done / items.length) * 100));
    }

    setBatchProcessing(false);
    deselectAll();
  }

  // Haritala
  async function handleMap() {
    if (!pdfFile) return;
    setMapLoading(true);

    const items: Array<{ sayfaIndex: number; imageBase64: string; imageMimeType: string }> = [];
    const count = pdfTotalPages || pages.length;
    const { extractPageAsBase64 } = await import("@/lib/pdf-utils");

    for (let i = 1; i <= count; i++) {
      const extracted = await extractPageAsBase64(pdfFile, i, 1.5);
      items.push({ sayfaIndex: i, imageBase64: extracted.base64, imageMimeType: extracted.mimeType });
    }

    try {
      const res = await fetch("/api/map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, items }),
      });

      if (res.ok) {
        const data = await res.json() as {
          results: Array<{
            sayfaIndex: number;
            status: "ok" | "error";
            soruSayisi?: number;
            yogunluk?: string;
            basiliSayfaNo?: string | null;
            not?: string;
          }>;
          totalInputTokens: number;
          totalOutputTokens: number;
        };
        addTokens(data.totalInputTokens, data.totalOutputTokens);

        for (const r of data.results) {
          if (r.status === "ok") {
            const existingPage = pages.find((p) => p.sayfaIndex === r.sayfaIndex);
            upsertPage({
              id: existingPage?.id ?? `map-${r.sayfaIndex}`,
              sayfaIndex: r.sayfaIndex,
              onizlemeDurumu: existingPage?.onizlemeDurumu ?? "BEKLIYOR",
              islemeDurumu: existingPage?.islemeDurumu ?? "BEKLIYOR",
              soruSayisi: r.soruSayisi,
              yogunluk: r.yogunluk,
              basiliSayfaNo: r.basiliSayfaNo,
              selected: false,
            });
          }
        }
      }
    } catch (err) {
      console.error("Map error:", err);
    } finally {
      setMapLoading(false);
    }
  }

  // Tümünü birleştir
  function handleMergeAll() {
    const merged = completedPages
      .sort((a, b) => a.sayfaIndex - b.sayfaIndex)
      .map((p) => p.output ?? "")
      .join("\n\n");

    navigator.clipboard.writeText(merged).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  }

  function handleCopyOutput() {
    if (!activePage?.output) return;
    navigator.clipboard.writeText(activePage.output).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  }

  async function handleExportIdml() {
    if (!selectedTemplateId || completedPages.length === 0) return;
    setExporting(true);
    try {
      const startNo = parseInt(exportStartNo, 10) || 1;
      const res = await fetch(
        `/api/jobs/${job.id}/export-idml?templateId=${selectedTemplateId}&startNo=${startNo}`
      );
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "IDML oluşturulamadı.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        res.headers.get("Content-Disposition")?.match(/filename="?(.+?)"?$/)?.[1] ??
        `${job.id}_dizgi.idml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert("IDML indirme hatası.");
    } finally {
      setExporting(false);
    }
  }

  const pageListItems = pdfTotalPages > 0
    ? Array.from({ length: pdfTotalPages }, (_, i) => {
        const stored = pages.find((p) => p.sayfaIndex === i + 1);
        return stored ?? {
          id: `virtual-${i + 1}`,
          sayfaIndex: i + 1,
          onizlemeDurumu: "BEKLIYOR",
          islemeDurumu: "BEKLIYOR",
          selected: false,
        } as PageState;
      })
    : pages.sort((a, b) => a.sayfaIndex - b.sayfaIndex);

  const errorDetails = activePage?.errorDetails
    ? (() => {
        try {
          return JSON.parse(activePage.errorDetails) as Record<string, unknown>;
        } catch {
          return null;
        }
      })()
    : null;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">
      {/* Header */}
      <div className="border-b flex-shrink-0">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href={`/panel/yazi/project/${projectId}`}
              className="text-gray-500 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              ← {job.project.name}
            </Link>
            <Separator orientation="vertical" className="h-4" />
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-gray-900">{job.mebKaynak}</span>
              <Badge variant="outline" className="text-xs rounded-lg">{job.icerikTuru.replace("_", " ")}</Badge>
              <Badge variant="outline" className="text-xs rounded-lg">{job.sinifDuzeyi}. Sınıf</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setMapOpen(true)}
              disabled={!pdfFile}
              className="rounded-lg"
            >
              <MapIcon className="h-3.5 w-3.5 mr-1.5" />
              Haritala
            </Button>
          </div>
        </div>

        {/* Setup özet satırı */}
        <div className="px-4 pb-2.5 flex items-center gap-1.5 flex-wrap bg-gray-50/50">
          <span className="text-xs font-mono text-muted-foreground">{job.projeKodu}</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{job.egitimKademesi}</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{job.mebKazanimYili}</span>
          {job.secenekSayisi != null && (
            <Badge variant="secondary" className="text-xs h-4 px-1">{job.secenekSayisi} şık</Badge>
          )}
          {job.magentaOtomatik && (
            <Badge variant="secondary" className="text-xs h-4 px-1">MAGENTA</Badge>
          )}
          {job.imlaDuzeltme && (
            <Badge variant="secondary" className="text-xs h-4 px-1">İMLA</Badge>
          )}
          {job.sirkumfleksDuzeltme && (
            <Badge variant="secondary" className="text-xs h-4 px-1">SİRKÜMFLEKS</Badge>
          )}
          {job.acikUcluOtomatikCevap && (
            <Badge variant="secondary" className="text-xs h-4 px-1">AÇIK UÇLU</Badge>
          )}
          {job.dereceOtomatikEkle && (
            <Badge variant="secondary" className="text-xs h-4 px-1">DERECE</Badge>
          )}
          {job.greekFontmap && (
            <Badge variant="secondary" className="text-xs h-4 px-1">GREEK</Badge>
          )}
        </div>
      </div>

      {/* 3 Panel */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sol Panel */}
        <div
          className={`w-56 border-r flex flex-col flex-shrink-0 transition-colors relative ${
            isDragOver ? "bg-accent" : ""
          }`}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragEnter={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
        >
          {isDragOver && (
            <div className="absolute inset-0 flex items-center justify-center bg-accent/90 z-10 pointer-events-none rounded-sm">
              <span className="text-sm font-medium text-primary">PDF&apos;i Bırak</span>
            </div>
          )}
          <div className="p-3 border-b">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              size="sm"
              variant="outline"
              className="w-full text-xs rounded-lg"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              PDF Yükle
            </Button>
            {pdfFile && (
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {pdfFile.name}
              </p>
            )}
          </div>

          {pageListItems.length > 0 && (
            <div className="p-2 border-b flex gap-1">
              <Button size="sm" variant="ghost" className="text-xs h-6 flex-1 font-medium" onClick={selectAll}>
                Tümü
              </Button>
              <Button size="sm" variant="ghost" className="text-xs h-6 flex-1 font-medium" onClick={deselectAll}>
                Temizle
              </Button>
            </div>
          )}

          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {pageListItems.map((page) => (
                <div
                  key={page.sayfaIndex}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-all duration-200 ${
                    activePageIndex === page.sayfaIndex
                      ? "bg-gray-100 border-l-2 border-gray-900 pl-1.5"
                      : "hover:bg-gray-50"
                  }`}
                  onClick={() => setActivePage(page.sayfaIndex)}
                >
                  <input
                    type="checkbox"
                    checked={page.selected ?? false}
                    onChange={(e) => {
                      e.stopPropagation();
                      togglePageSelection(page.sayfaIndex);
                    }}
                    className="rounded"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <PreviewIcon status={page.onizlemeDurumu} />
                  <StatusIcon status={page.islemeDurumu} />
                  <span className="flex-1 text-xs">
                    Sayfa {page.sayfaIndex}
                    {page.basiliSayfaNo && (
                      <span className="text-muted-foreground ml-1">
                        ({page.basiliSayfaNo})
                      </span>
                    )}
                  </span>
                  {page.soruSayisi != null && (
                    <span className="text-xs text-muted-foreground">
                      {page.soruSayisi}S
                    </span>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Orta Panel */}
        <div className="flex-1 flex flex-col overflow-hidden border-r">
          {/* Araç çubuğu */}
          <div className="p-3 border-b flex items-center gap-2 flex-wrap flex-shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={handlePreviewConfirm}
              disabled={!pdfFile || activePageIndex == null}
              className="rounded-lg"
            >
              <Eye className="h-3.5 w-3.5 mr-1.5" />
              Önizlemeyi Onayla
            </Button>
            <Button
              size="sm"
              onClick={handleProcess}
              disabled={
                processing ||
                !pdfFile ||
                activePage?.onizlemeDurumu !== "TAMAMLANDI"
              }
              className="bg-gray-900 text-white hover:bg-gray-800 rounded-lg"
            >
              {processing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  İşleniyor...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 mr-1.5" />
                  İşle
                </>
              )}
            </Button>
            {selectedPages.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleBatchProcess}
                disabled={batchProcessing || !pdfFile}
              >
                {batchProcessing
                  ? `Toplu İşle (${batchProgress}%)`
                  : `Toplu İşle (${selectedPages.length} sayfa)`}
              </Button>
            )}

            {/* Basılı sayfa no input */}
            <Input
              placeholder="Basılı Sayfa No"
              value={basiliNoInput}
              onChange={(e) => setBasiliNoInput(e.target.value)}
              className="h-8 w-32 text-xs"
            />

            <div className="ml-auto flex items-center gap-0.5 rounded-lg border border-gray-200 px-1">
              <Button
                size="sm"
                variant="ghost"
                className="text-xs h-7 w-7 p-0"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
              <span className="text-xs text-gray-500 w-10 text-center font-medium">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="text-xs h-7 w-7 p-0"
                onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Sayfa görseli */}
          <ScrollArea className="flex-1 p-3">
            {activeDataUrl ? (
              <div className="flex justify-center">
                <img
                  src={activeDataUrl}
                  alt={`Sayfa ${activePageIndex}`}
                  style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
                  className="max-w-full border shadow-sm rounded transition-transform"
                />
              </div>
            ) : activePageIndex != null ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                {pdfFile
                  ? "Görsel yükleniyor..."
                  : "PDF yüklemek için sol paneldeki butonu kullanın."}
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                Sol panelden sayfa seçin.
              </div>
            )}
          </ScrollArea>

          {/* Sayfa bilgi çubuğu */}
          {activePage && (
            <div className="border-t px-3 py-2 flex items-center gap-3 text-xs text-muted-foreground flex-shrink-0">
              <span>Sayfa {activePage.sayfaIndex}</span>
              {activePage.basiliSayfaNo && (
                <span>Basılı: {activePage.basiliSayfaNo}</span>
              )}
              {activePage.soruSayisi != null && (
                <span>{activePage.soruSayisi} soru</span>
              )}
              {activePage.yogunluk && <span>{activePage.yogunluk}</span>}
              {batchProcessing && (
                <Progress value={batchProgress} className="w-32 h-1.5" />
              )}
            </div>
          )}
        </div>

        {/* Sağ Panel */}
        <div className="w-96 flex flex-col flex-shrink-0 overflow-hidden">
          {/* Çıktı araç çubuğu */}
          <div className="p-3 border-b flex items-center justify-between flex-shrink-0">
            <span className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
              <FileCode className="h-3.5 w-3.5 text-gray-500" />
              Çıktı
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopyOutput}
                disabled={!activePage?.output}
                className="rounded-lg"
              >
                {copySuccess ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-green-600" />
                    Kopyalandı
                  </>
                ) : "Kopyala"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleMergeAll}
                disabled={completedPages.length === 0}
                className="rounded-lg"
              >
                Tümünü Birleştir
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1 min-h-0">
            <div className="p-3">
              {activePage?.output ? (
                <div className="bg-gray-50 rounded-lg p-3">
                  <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed break-words text-gray-800">
                    {activePage.output}
                  </pre>
                </div>
              ) : activePage?.errorCode ? (
                <Card className="border-destructive/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive" className="text-xs">
                        {activePage.errorCode}
                      </Badge>
                      {errorDetails && typeof errorDetails.severity === "string" && (
                        <Badge
                          variant={
                            errorDetails.severity === "WARNING"
                              ? "outline"
                              : "destructive"
                          }
                          className="text-xs"
                        >
                          {errorDetails.severity}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-sm">İşleme Hatası</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-1">
                    {errorDetails && typeof errorDetails.message === "string" && (
                      <p className="text-destructive">{errorDetails.message}</p>
                    )}
                    {errorDetails && typeof errorDetails.category === "string" && (
                      <p className="text-muted-foreground">
                        Kategori: {errorDetails.category}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="text-xs text-muted-foreground py-4 text-center">
                  {activePage?.islemeDurumu === "ISLENIYOR"
                    ? "İşleniyor..."
                    : "Henüz çıktı yok."}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* InDesign Export */}
          {exportTemplates.length > 0 && completedPages.length > 0 && (
            <div className="border-t p-3 space-y-2 flex-shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                  <FileCode className="h-3.5 w-3.5 text-gray-500" />
                  InDesign Export
                </span>
                <Link href="/panel/yazi/templates" className="text-xs text-blue-600 hover:underline">
                  Şablonlar
                </Link>
              </div>
              <div className="flex gap-2 items-end">
                <div className="flex-1 min-w-0">
                  <select
                    className="w-full h-8 text-xs border rounded-lg px-2 bg-white"
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                  >
                    {exportTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="w-16">
                  <Input
                    type="number"
                    min={1}
                    value={exportStartNo}
                    onChange={(e) => setExportStartNo(e.target.value)}
                    className="h-8 text-xs rounded-lg"
                    title="Başlangıç soru numarası"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={handleExportIdml}
                  disabled={exporting || !selectedTemplateId}
                  className="bg-gray-900 text-white hover:bg-gray-800 rounded-lg h-8 text-xs"
                >
                  {exporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "IDML İndir"
                  )}
                </Button>
              </div>
              <p className="text-[10px] text-gray-400">
                {completedPages.length} işlenmiş sayfa · Başlangıç No: {exportStartNo}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t px-4 py-2 flex items-center gap-4 text-xs text-gray-500 flex-shrink-0 bg-gray-50/50">
        <span>Giriş Token: <strong className="text-foreground">{totalInputTokens.toLocaleString()}</strong></span>
        <span>Çıkış Token: <strong className="text-foreground">{totalOutputTokens.toLocaleString()}</strong></span>
        <Separator orientation="vertical" className="h-3" />
        <span>Toplam: <strong className="text-foreground">{pageListItems.length}</strong> sayfa</span>
        <span>Tamamlanan: <strong className="text-green-600">{completedPages.length}</strong></span>
        <span>Hata: <strong className="text-red-600">{errorPages.length}</strong></span>
        {selectedPages.length > 0 && (
          <span className="text-blue-500">{selectedPages.length} seçili</span>
        )}
      </div>

      {/* Harita Modal */}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>PDF Haritası</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {!mapLoading && pages.some((p) => p.soruSayisi != null) ? (
              <div className="overflow-auto max-h-96">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-1.5 px-2">Sayfa</th>
                      <th className="text-left py-1.5 px-2">Basılı No</th>
                      <th className="text-left py-1.5 px-2">Soru</th>
                      <th className="text-left py-1.5 px-2">Yoğunluk</th>
                      <th className="text-left py-1.5 px-2">Durum</th>
                      <th className="text-left py-1.5 px-2">Not</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pages
                      .filter((p) => p.soruSayisi != null)
                      .sort((a, b) => a.sayfaIndex - b.sayfaIndex)
                      .map((page) => {
                        const isSupheli = page.yogunluk === "SUPHELI";
                        return (
                          <tr
                            key={page.sayfaIndex}
                            className={`border-b ${isSupheli ? "bg-yellow-50 dark:bg-yellow-900/20" : ""}`}
                          >
                            <td className="py-1 px-2">{page.sayfaIndex}</td>
                            <td className="py-1 px-2">{page.basiliSayfaNo ?? "—"}</td>
                            <td className="py-1 px-2">{page.soruSayisi}</td>
                            <td className="py-1 px-2">{page.yogunluk}</td>
                            <td className="py-1 px-2">
                              <StatusIcon status={page.islemeDurumu} />
                            </td>
                            <td className="py-1 px-2">
                              {isSupheli && <Badge variant="outline" className="text-xs text-yellow-600">ŞÜPHELİ</Badge>}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground text-sm">
                {mapLoading
                  ? "Harita oluşturuluyor, lütfen bekleyin..."
                  : "Harita oluşturulmamış. Aşağıdaki butona tıklayın."}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setMapOpen(false)}>
                Kapat
              </Button>
              <Button
                onClick={() => {
                  setMapOpen(false);
                  handleMap();
                }}
                disabled={!pdfFile || mapLoading}
              >
                {mapLoading ? "Haritaanıyor..." : "Yeniden Haritala"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
