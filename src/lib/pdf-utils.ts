"use client";

// Polyfill: pdfjs-dist 5.5+ requires Map.getOrInsertComputed (Chrome 133+)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (typeof (Map.prototype as any).getOrInsertComputed !== "function") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (Map.prototype as any).getOrInsertComputed = function <K, V>(
    this: Map<K, V>,
    key: K,
    callbackInsert: (key: K) => V,
  ): V {
    if (this.has(key)) return this.get(key) as V;
    const value = callbackInsert(key);
    this.set(key, value);
    return value;
  };
}

import * as pdfjs from "pdfjs-dist";

let workerConfigured = false;

function ensureWorker() {
  if (!workerConfigured && typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    workerConfigured = true;
  }
}

export async function getPdfPageCount(file: File): Promise<number> {
  ensureWorker();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  return pdf.numPages;
}

export async function extractPageAsBase64(
  file: File,
  pageNumber: number,
  scale = 2.0
): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  ensureWorker();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(pageNumber);

  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  // pdfjs-dist v5: 'canvas' property, not 'canvasContext'
  await page.render({ canvas, viewport } as Parameters<typeof page.render>[0]).promise;

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  const base64 = dataUrl.split(",")[1];

  return { base64, mimeType: "image/jpeg", dataUrl };
}

export async function extractAllPagesAsDataUrls(
  file: File,
  scale = 1.5
): Promise<string[]> {
  ensureWorker();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const dataUrls: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({ canvas, viewport } as Parameters<typeof page.render>[0]).promise;
    dataUrls.push(canvas.toDataURL("image/jpeg", 0.85));
  }

  return dataUrls;
}
