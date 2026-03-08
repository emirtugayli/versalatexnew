"use client";

import { useEffect } from "react";
import { useSekilStore, type SekilFlowState } from "@/store/sekilStore";
import type { SekilSessionState } from "@/lib/sekil/types";
import AppHeader from "@/components/layout/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import CompositionPanel from "./CompositionPanel";
import AnalysisView from "./AnalysisView";
import CVPSelector from "./CVPSelector";
import RenderView from "./RenderView";
import EvalPanel from "./EvalPanel";
import GroaPanel from "./GroaPanel";
import ActionBar from "./ActionBar";
import StyleMismatchDialog from "./StyleMismatchDialog";
import { Loader2 } from "lucide-react";

interface SekilStudioProps {
  session: SekilSessionState;
}

const TEXT_POLICY_LABELS: Record<string, string> = {
  NO_TEXT: "Yazısız",
  SHORT_LABEL: "Kısa Etiket",
  INSTRUCTION: "Yönerge",
};

const LEVEL_LABELS: Record<string, string> = {
  ANAOKULU: "Anaokulu",
  ILKOKUL: "İlkokul",
  ORTAOKUL: "Ortaokul",
  LISE: "Lise",
};

const FLOW_STATES_ORDER: SekilFlowState[] = [
  "READY",
  "ANALYZING",
  "ANALYSIS_DONE",
  "COMPOSING",
  "SELECTING_VARIANT",
  "CVP_READY",
  "RENDERING",
  "RENDERED",
  "EVALUATING",
  "EVALUATED",
  "GROA_RUNNING",
  "GROA_DONE",
];

function flowStateGte(current: SekilFlowState, target: SekilFlowState): boolean {
  return FLOW_STATES_ORDER.indexOf(current) >= FLOW_STATES_ORDER.indexOf(target);
}

export default function SekilStudio({ session }: SekilStudioProps) {
  const flowState = useSekilStore((s) => s.flowState);
  const error = useSekilStore((s) => s.error);
  const cvpVariants = useSekilStore((s) => s.cvpVariants);
  const analysis = useSekilStore((s) => s.analysis);
  const evalResult = useSekilStore((s) => s.evalResult);
  const groaResult = useSekilStore((s) => s.groaResult);
  const inputText = useSekilStore((s) => s.inputText);
  const inputImageBase64 = useSekilStore((s) => s.inputImageBase64);
  const inputImageMimeType = useSekilStore((s) => s.inputImageMimeType);
  const loading = useSekilStore((s) => s.loading);

  const setSession = useSekilStore((s) => s.setSession);
  const setFlowState = useSekilStore((s) => s.setFlowState);
  const setAnalysis = useSekilStore((s) => s.setAnalysis);
  const setCvpVariants = useSekilStore((s) => s.setCvpVariants);
  const setSelectedVariant = useSekilStore((s) => s.setSelectedVariant);
  const setRenderedImage = useSekilStore((s) => s.setRenderedImage);
  const setEvalResult = useSekilStore((s) => s.setEvalResult);
  const setGroaResult = useSekilStore((s) => s.setGroaResult);
  const setInputText = useSekilStore((s) => s.setInputText);
  const setInputImage = useSekilStore((s) => s.setInputImage);
  const setExperimentCheckPassed = useSekilStore(
    (s) => s.setExperimentCheckPassed
  );
  const setLoading = useSekilStore((s) => s.setLoading);
  const setError = useSekilStore((s) => s.setError);
  const setStyleMismatchWarning = useSekilStore(
    (s) => s.setStyleMismatchWarning
  );
  const addTokens = useSekilStore((s) => s.addTokens);
  const resetStore = useSekilStore((s) => s.resetStore);

  // Hydrate store from session on mount
  useEffect(() => {
    resetStore();
    setSession(session);

    // Hydrate input
    if (session.inputText) setInputText(session.inputText);
    if (session.inputImageData) {
      setInputImage(session.inputImageData, "image/jpeg");
    }

    // Hydrate experiment check
    if (session.experimentCheckPassed !== null) {
      setExperimentCheckPassed(session.experimentCheckPassed);
    }

    // Hydrate analysis
    if (session.analysisData) {
      try {
        const parsed = JSON.parse(session.analysisData);
        setAnalysis({
          status: "OK",
          phase: session.compositionInput === "HANDWRITING" ? "FAZ_HW" : "FAZ_READ",
          data: parsed,
        });
      } catch {
        // ignore parse errors
      }
    }

    // Hydrate CVP
    if (session.cvpData) {
      try {
        setCvpVariants(JSON.parse(session.cvpData));
      } catch {
        // ignore
      }
    }
    if (session.selectedVariant) {
      setSelectedVariant(session.selectedVariant as "A" | "B" | "C");
    }

    // Hydrate rendered image
    if (session.images && session.images.length > 0) {
      const latest = session.images[0];
      if (latest.imageData) {
        setRenderedImage(
          latest.imageData,
          latest.imageMimeType ?? "image/png",
          latest.id
        );
      }
    }

    // Hydrate eval/groa from buffers
    if (session.buffers) {
      for (const buf of session.buffers) {
        try {
          const parsed = JSON.parse(buf.data);
          if (buf.phase === "eval") setEvalResult(parsed);
          if (buf.phase === "groa") setGroaResult(parsed);
        } catch {
          // ignore
        }
      }
    }

    // Determine flowState from completedPhases
    const completed: string[] = (() => {
      try {
        return JSON.parse(session.completedPhases ?? "[]");
      } catch {
        return [];
      }
    })();

    let derivedFlow: SekilFlowState = "READY";

    if (completed.includes("GROA")) {
      derivedFlow = "GROA_DONE";
    } else if (completed.includes("EVALUATE")) {
      derivedFlow = "EVALUATED";
    } else if (completed.includes("RENDER")) {
      derivedFlow = "RENDERED";
    } else if (completed.includes("CVP")) {
      derivedFlow = session.selectedVariant ? "CVP_READY" : "SELECTING_VARIANT";
    } else if (completed.includes("ANALYZE")) {
      derivedFlow = "ANALYSIS_DONE";
    }

    setFlowState(derivedFlow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  // Inline analyze handler for the prominent button
  async function handleInlineAnalyze() {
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

      const res = await fetch(`/api/sekil/sessions/${session.id}/analyze`, {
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

  const canAnalyze =
    flowState === "READY" &&
    (session.compositionInput === "TEXT"
      ? inputText.trim().length > 0
      : !!inputImageBase64);

  // Determine which panels to show
  const showAnalysis = !!analysis && flowStateGte(flowState, "ANALYSIS_DONE");
  const showCVP = !!cvpVariants && flowStateGte(flowState, "SELECTING_VARIANT");
  const showRender = flowStateGte(flowState, "RENDERING");
  const showEval = !!evalResult && flowStateGte(flowState, "EVALUATED");
  const showGroa = !!groaResult && flowStateGte(flowState, "GROA_DONE");
  const showGroaUpload =
    !groaResult &&
    (flowState === "RENDERED" || flowState === "EVALUATED");

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">
      {/* Header */}
      <AppHeader>
        <span className="text-xs text-gray-500 font-mono">
          {session.id.slice(0, 8)}...
        </span>
        <Badge variant="secondary" className="text-xs">
          {LEVEL_LABELS[session.level] ?? session.level}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {session.subjectLabel}
        </Badge>
      </AppHeader>

      {/* Config summary bar */}
      <div className="px-6 py-2 border-b bg-gray-50/50 flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="text-xs">
          {TEXT_POLICY_LABELS[session.textPolicy] ?? session.textPolicy}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {session.aspectRatio}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {session.layoutType}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {session.usage}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {session.compositionInput}
        </Badge>
        {session.selectedStyleId && (
          <Badge variant="secondary" className="text-xs">
            {session.selectedStyleId}
          </Badge>
        )}
        {session.styleSource === "USER_PROMPT" && (
          <Badge variant="secondary" className="text-xs">
            Özel Prompt
          </Badge>
        )}
      </div>

      {/* Error bar */}
      {error && (
        <div className="px-6 py-2 bg-gray-100 text-gray-700 text-sm">
          {error}
        </div>
      )}

      {/* Two-panel body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Composition Panel */}
        <div className="w-[400px] border-r flex flex-col shrink-0 overflow-y-auto">
          <CompositionPanel compositionInput={session.compositionInput} />
        </div>

        {/* Right: Results */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {showAnalysis && (
                <>
                  <AnalysisView />
                  <Separator />
                </>
              )}

              {showCVP && (
                <>
                  <CVPSelector sessionId={session.id} />
                  <Separator />
                </>
              )}

              {showRender && (
                <>
                  <RenderView />
                  <Separator />
                </>
              )}

              {showEval && (
                <>
                  <EvalPanel />
                  <Separator />
                </>
              )}

              {(showGroa || showGroaUpload) && (
                <GroaPanel />
              )}

              {/* Empty state with prominent Analiz Et button */}
              {flowState === "READY" && (
                <div className="flex flex-col items-center justify-center py-16 gap-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 mb-2">
                    <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                  </div>
                  <p className="text-sm text-gray-500">
                    {session.compositionInput === "TEXT"
                      ? "Solda soru metnini girin, ardından analiz başlatın."
                      : "Solda görsel yükleyin, ardından analiz başlatın."}
                  </p>
                  <Button
                    size="lg"
                    className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl px-8 mt-2"
                    onClick={handleInlineAnalyze}
                    disabled={!canAnalyze || loading}
                  >
                    {loading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Analiz Et
                  </Button>
                </div>
              )}

              {/* Analyzing state */}
              {flowState === "ANALYZING" && (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                  <p className="text-sm text-gray-500">Analiz ediliyor...</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* ActionBar */}
      <ActionBar sessionId={session.id} />

      {/* Dialogs */}
      <StyleMismatchDialog />
    </div>
  );
}
