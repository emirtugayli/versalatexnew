"use client";

import { useSekilStore } from "@/store/sekilStore";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface ActionBarProps {
  sessionId: string;
}

export default function ActionBar({ sessionId }: ActionBarProps) {
  const flowState = useSekilStore((s) => s.flowState);
  const session = useSekilStore((s) => s.session);
  const inputText = useSekilStore((s) => s.inputText);
  const inputImageBase64 = useSekilStore((s) => s.inputImageBase64);
  const inputImageMimeType = useSekilStore((s) => s.inputImageMimeType);
  const groaReferenceBase64 = useSekilStore((s) => s.groaReferenceBase64);
  const groaReferenceMimeType = useSekilStore((s) => s.groaReferenceMimeType);
  const loading = useSekilStore((s) => s.loading);
  const totalInputTokens = useSekilStore((s) => s.totalInputTokens);
  const totalOutputTokens = useSekilStore((s) => s.totalOutputTokens);

  const setFlowState = useSekilStore((s) => s.setFlowState);
  const setLoading = useSekilStore((s) => s.setLoading);
  const setError = useSekilStore((s) => s.setError);
  const setAnalysis = useSekilStore((s) => s.setAnalysis);
  const setExperimentCheckPassed = useSekilStore(
    (s) => s.setExperimentCheckPassed
  );
  const setStyleMismatchWarning = useSekilStore(
    (s) => s.setStyleMismatchWarning
  );
  const setCvpVariants = useSekilStore((s) => s.setCvpVariants);
  const setRenderedImage = useSekilStore((s) => s.setRenderedImage);
  const setSession = useSekilStore((s) => s.setSession);
  const setEvalResult = useSekilStore((s) => s.setEvalResult);
  const setGroaResult = useSekilStore((s) => s.setGroaResult);
  const addTokens = useSekilStore((s) => s.addTokens);
  const resetForNewRender = useSekilStore((s) => s.resetForNewRender);

  const base = `/api/sekil/sessions/${sessionId}`;

  // --- Handlers ---

  async function handleAnalyze() {
    if (!session) return;
    setLoading(true);
    setError(null);
    setFlowState("ANALYZING");

    try {
      const body: Record<string, string | undefined> = {};
      if (session.compositionInput === "TEXT") {
        body.text = inputText;
      } else {
        body.imageData = inputImageBase64 ?? undefined;
        body.imageMimeType = inputImageMimeType ?? undefined;
      }

      const res = await fetch(`${base}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Analiz başarısız.");
        setFlowState("READY");
        return;
      }

      const data = await res.json();
      setAnalysis(data.analysis);
      if (data.experimentCheckPassed !== undefined) {
        setExperimentCheckPassed(data.experimentCheckPassed);
      }
      if (data.warning) {
        setStyleMismatchWarning(data.warning);
      }
      if (data.tokenUsage) {
        addTokens(data.tokenUsage.inputTokens, data.tokenUsage.outputTokens);
      }
      setFlowState("ANALYSIS_DONE");
    } catch {
      setError("Ağ hatası.");
      setFlowState("READY");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompose() {
    setLoading(true);
    setError(null);
    setFlowState("COMPOSING");

    try {
      const res = await fetch(`${base}/compose`, { method: "POST" });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Kompozisyon oluşturulamadı.");
        setFlowState("ANALYSIS_DONE");
        return;
      }

      const data = await res.json();
      setCvpVariants(data.cvpResult.data);
      if (data.tokenUsage) {
        addTokens(data.tokenUsage.inputTokens, data.tokenUsage.outputTokens);
      }
      setFlowState("SELECTING_VARIANT");
    } catch {
      setError("Ağ hatası.");
      setFlowState("ANALYSIS_DONE");
    } finally {
      setLoading(false);
    }
  }

  async function handleRender() {
    setLoading(true);
    setError(null);
    setFlowState("RENDERING");

    try {
      const res = await fetch(`${base}/render`, { method: "POST" });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Görsel üretilemedi.");
        setFlowState("CVP_READY");
        return;
      }

      const renderData = await res.json();
      if (renderData.tokenUsage) {
        addTokens(
          renderData.tokenUsage.inputTokens,
          renderData.tokenUsage.outputTokens
        );
      }

      // Fetch session to get the latest image data
      const sessionRes = await fetch(base);
      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        setSession(sessionData);
        const latestImage = sessionData.images?.[0];
        if (latestImage?.imageData) {
          setRenderedImage(
            latestImage.imageData,
            latestImage.imageMimeType ?? "image/png",
            latestImage.id
          );
        }
      }

      setFlowState("RENDERED");
    } catch {
      setError("Ağ hatası.");
      setFlowState("CVP_READY");
    } finally {
      setLoading(false);
    }
  }

  async function handleEvaluate() {
    setLoading(true);
    setError(null);
    setFlowState("EVALUATING");

    try {
      const res = await fetch(`${base}/evaluate`, { method: "POST" });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Değerlendirme başarısız.");
        setFlowState("RENDERED");
        return;
      }

      const data = await res.json();
      setEvalResult(data.evalResult);
      if (data.tokenUsage) {
        addTokens(data.tokenUsage.inputTokens, data.tokenUsage.outputTokens);
      }
      setFlowState("EVALUATED");
    } catch {
      setError("Ağ hatası.");
      setFlowState("RENDERED");
    } finally {
      setLoading(false);
    }
  }

  async function handleGroa() {
    setLoading(true);
    setError(null);
    setFlowState("GROA_RUNNING");

    try {
      const body: Record<string, string | undefined> = {};
      if (groaReferenceBase64) {
        body.referenceImage = groaReferenceBase64;
        body.referenceMimeType = groaReferenceMimeType ?? "image/jpeg";
      }

      const res = await fetch(`${base}/groa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "GROA başarısız.");
        setFlowState("RENDERED");
        return;
      }

      const data = await res.json();
      setGroaResult(data.groaResult);
      if (data.tokenUsage) {
        addTokens(data.tokenUsage.inputTokens, data.tokenUsage.outputTokens);
      }
      setFlowState("GROA_DONE");
    } catch {
      setError("Ağ hatası.");
      setFlowState("RENDERED");
    } finally {
      setLoading(false);
    }
  }

  async function handleNewRender() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${base}/new-render`, { method: "POST" });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Yeni üretim hazırlanamadı.");
        return;
      }

      resetForNewRender();
    } catch {
      setError("Ağ hatası.");
    } finally {
      setLoading(false);
    }
  }

  // --- Determine buttons ---

  const isProcessing = [
    "ANALYZING",
    "COMPOSING",
    "RENDERING",
    "EVALUATING",
    "GROA_RUNNING",
  ].includes(flowState);

  const canAnalyze =
    flowState === "READY" &&
    (session?.compositionInput === "TEXT"
      ? inputText.trim().length > 0
      : !!inputImageBase64);

  return (
    <div className="border-t bg-gray-50/50 px-4 py-3 flex items-center gap-3">
      {/* Primary actions */}
      {flowState === "READY" && (
        <Button
          onClick={handleAnalyze}
          disabled={!canAnalyze || loading}
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        >
          Analiz Et
        </Button>
      )}

      {flowState === "ANALYZING" && (
        <Button disabled className="rounded-xl">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Analiz Ediliyor...
        </Button>
      )}

      {flowState === "ANALYSIS_DONE" && (
        <Button
          onClick={handleCompose}
          disabled={loading}
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        >
          Kompozisyon Oluştur
        </Button>
      )}

      {flowState === "COMPOSING" && (
        <Button disabled className="rounded-xl">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Oluşturuluyor...
        </Button>
      )}

      {flowState === "CVP_READY" && (
        <Button
          onClick={handleRender}
          disabled={loading}
          className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
        >
          Görsel Üret
        </Button>
      )}

      {flowState === "RENDERING" && (
        <Button disabled className="rounded-xl">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Üretiliyor...
        </Button>
      )}

      {flowState === "RENDERED" && (
        <>
          <Button
            onClick={handleEvaluate}
            disabled={loading}
            className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
          >
            Değerlendir
          </Button>
          <Button variant="outline" onClick={handleGroa} disabled={loading} className="rounded-xl">
            GROA
          </Button>
          <Button
            variant="outline"
            onClick={handleNewRender}
            disabled={loading}
            className="rounded-xl"
          >
            Yeni Üretim
          </Button>
        </>
      )}

      {flowState === "EVALUATING" && (
        <Button disabled className="rounded-xl">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Değerlendiriliyor...
        </Button>
      )}

      {flowState === "EVALUATED" && (
        <>
          <Button
            onClick={handleGroa}
            disabled={loading}
            className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl"
          >
            GROA
          </Button>
          <Button
            variant="outline"
            onClick={handleNewRender}
            disabled={loading}
            className="rounded-xl"
          >
            Yeni Üretim
          </Button>
        </>
      )}

      {flowState === "GROA_RUNNING" && (
        <Button disabled className="rounded-xl">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          GROA Çalışıyor...
        </Button>
      )}

      {flowState === "GROA_DONE" && (
        <Button
          variant="outline"
          onClick={handleNewRender}
          disabled={loading}
          className="rounded-xl"
        >
          Yeni Üretim
        </Button>
      )}

      {/* Token counter */}
      <div className="ml-auto flex items-center gap-2 text-xs text-gray-500 font-mono">
        <span>Giriş: {totalInputTokens.toLocaleString("tr-TR")}</span>
        <span>Çıkış: {totalOutputTokens.toLocaleString("tr-TR")}</span>
      </div>
    </div>
  );
}
