import { NextResponse } from "next/server";
import {
  getSession,
  updateAnalysis,
  saveBuffer,
  completePhase,
} from "@/lib/sekil/services/sessionManager";
import { assemblePrompt } from "@/lib/sekil/prompts/assembler";
import { callSekilTextGemini } from "@/lib/sekil/services/geminiTextClient";
import { parseFazReadResponse, parseFazHWResponse } from "@/lib/sekil/services/responseParser";
import { checkStyleMismatch } from "@/lib/sekil/config/styles";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";
import { trackTokenUsage } from "@/lib/token-tracker";
import type { CompositionType, FazReadData } from "@/lib/sekil/types";

export const maxDuration = 120;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const access = await checkSekilSessionAccess(id);
    if (!access.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: access.userId ? 403 : 401 });
    }

    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session bulunamadı." }, { status: 404 });
    }

    if (session.currentPhase !== 'SETUP' && session.currentPhase !== 'ANALYZE') {
      return NextResponse.json(
        { error: "Analiz yalnızca SETUP veya ANALYZE fazında çalıştırılabilir." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { text, imageData, imageMimeType } = body;

    // Faz belirle: TEXT/IMAGE → ANALYZE, HANDWRITING → ANALYZE_HW
    const isHandwriting = session.compositionInput === 'HANDWRITING';
    const phase = isHandwriting ? 'ANALYZE_HW' : 'ANALYZE';

    // Prompt birle
    const { systemPrompt, userMessage } = await assemblePrompt(session, phase);

    // Gemini cagrisi
    let finalUserMessage = userMessage;
    if (text) {
      finalUserMessage += `\n\n## SORU METNİ\n${text}`;
    }

    const geminiImage = (imageData && imageMimeType)
      ? { base64: imageData, mimeType: imageMimeType }
      : undefined;

    const geminiResult = await callSekilTextGemini(
      systemPrompt,
      finalUserMessage,
      geminiImage
    );

    // Parse
    let analysisData: FazReadData;
    let compositionType: string;
    let systemType: string;
    let bufferPhase: 'faz_read' | 'faz_hw';
    let parsedResult: object;

    if (isHandwriting) {
      const hwResult = parseFazHWResponse(geminiResult.text);
      // FAZ-HW'de compositionType yoksa default ata
      analysisData = {
        sceneType: 'OTHER',
        systemType: 'N/A',
        compositionType: 'TYPE_SCHEMA',
        objects: hwResult.data.objects || [],
        relations: hwResult.data.relations || [],
        orientation: hwResult.data.orientation,
      };
      compositionType = 'TYPE_SCHEMA';
      systemType = 'N/A';
      bufferPhase = 'faz_hw';
      parsedResult = hwResult;
    } else {
      const fazResult = parseFazReadResponse(geminiResult.text);
      analysisData = fazResult.data;
      compositionType = fazResult.data.compositionType || 'TYPE_SCHEMA';
      systemType = fazResult.data.systemType || 'N/A';
      bufferPhase = 'faz_read';
      parsedResult = fazResult;
    }

    // Experiment check (backend validation — ikinci Gemini cagrisi YOK)
    let experimentCheckPassed: boolean | undefined;
    if (analysisData.sceneType === 'EXPERIMENT' && analysisData.systemType === 'CLOSED') {
      experimentCheckPassed = validateExperimentCheck(analysisData);
    }

    // Kaydet
    await updateAnalysis(id, {
      analysisData: JSON.stringify(analysisData),
      compositionType,
      systemType,
      experimentCheckPassed,
      ...(text ? { inputText: text } : {}),
      ...(imageData ? { inputImageData: imageData } : {}),
    });

    await saveBuffer(id, bufferPhase, parsedResult);
    await completePhase(id, 'ANALYZE');

    // Stil mismatch kontrolu (compositionType artik belli)
    let warning: string | undefined;
    if (session.selectedStyleId) {
      const mismatch = checkStyleMismatch(
        session.selectedStyleId,
        compositionType as CompositionType
      );
      if (!mismatch.compatible) {
        warning = mismatch.warning;
      }
    }

    void trackTokenUsage({
      userId: access.userId!,
      module: "SEKIL",
      operation: "analyze",
      model: "gemini-3-flash-preview",
      inputTokens: geminiResult.inputTokens,
      outputTokens: geminiResult.outputTokens,
      sessionId: id,
    });

    return NextResponse.json({
      analysis: parsedResult,
      experimentCheckPassed,
      warning,
      tokenUsage: {
        inputTokens: geminiResult.inputTokens,
        outputTokens: geminiResult.outputTokens,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analiz başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * 05_EXPERIMENT_CHECK kurallarina gore backend validation.
 * Gemini'ye gonderilmez — programatik kontrol.
 */
function validateExperimentCheck(analysis: FazReadData): boolean {
  // Kural 1: Tum kaplar kapali mi? (objects'te container varsa)
  // Kural 2: Acik yuzey yok olmali
  // Kural 3: Gaz alisverisi sadece borulardan olmali
  // Kural 4: Sistem tipi korunuyor mu (zaten CLOSED olarak geldi)
  // Kural 5: Dis CO2 girisi imasi yok olmali

  // answerLeakCheck ile kontrol
  if (analysis.answerLeakCheck === 'RISK_DETECTED') {
    return false;
  }

  // systemType CLOSED olmali
  if (analysis.systemType !== 'CLOSED') {
    return false;
  }

  return true;
}
