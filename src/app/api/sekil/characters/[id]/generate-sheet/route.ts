import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { getCharacter, saveCharacterSheet, buildPromptFragment } from "@/lib/sekil/services/characterManager";
import { generateSekilImage } from "@/lib/sekil/services/geminiImageClient";
import { trackTokenUsage } from "@/lib/token-tracker";

/**
 * Karakter kartı (character sheet) üretimi.
 * Karakter tanımından ön görünüm, 3/4 görünüm, profil ve ifade sayfası üretir.
 * Gemini'nin görsel üretim API'si kullanılır.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Erişim yetkiniz yok" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const styleTokens: string = body.styleTokens || 'clean pedagogic illustration, child-friendly, soft colors';

    const character = await getCharacter(id);
    if (!character) {
      return NextResponse.json({ error: "Karakter bulunamadı." }, { status: 404 });
    }

    const charDesc = character.promptFragment || buildPromptFragment({
      projectId: character.projectId,
      name: character.name,
      ageRange: character.ageRange ?? undefined,
      gender: character.gender ?? undefined,
      physicalTraits: character.physicalTraits ?? undefined,
      clothing: character.clothing ?? undefined,
      accessories: character.accessories ?? undefined,
      personality: character.personality ?? undefined,
      colorPalette: character.colorPalette ?? undefined,
    });

    let totalInput = 0;
    let totalOutput = 0;

    // Generate front view
    const frontPrompt = `Character design sheet - FRONT VIEW, full body, neutral standing pose, arms slightly away from body. ${charDesc}\nStyle: ${styleTokens}\nPure white background, no text, character reference sheet style.`;
    const frontResult = await generateSekilImage(frontPrompt);
    totalInput += frontResult.inputTokens;
    totalOutput += frontResult.outputTokens;

    // Generate 3/4 view
    const threeQPrompt = `Character design sheet - THREE QUARTER VIEW (3/4 angle), full body, same character as reference. ${charDesc}\nStyle: ${styleTokens}\nPure white background, no text, character reference sheet style.`;
    const threeQResult = await generateSekilImage(threeQPrompt, {
      characterRefs: [{ image: frontResult.imageBase64, description: charDesc }],
    });
    totalInput += threeQResult.inputTokens;
    totalOutput += threeQResult.outputTokens;

    // Generate profile view
    const profilePrompt = `Character design sheet - SIDE PROFILE VIEW, full body, same character as reference. ${charDesc}\nStyle: ${styleTokens}\nPure white background, no text, character reference sheet style.`;
    const profileResult = await generateSekilImage(profilePrompt, {
      characterRefs: [{ image: frontResult.imageBase64, description: charDesc }],
    });
    totalInput += profileResult.inputTokens;
    totalOutput += profileResult.outputTokens;

    // Generate expression sheet
    const exprPrompt = `Character expression sheet - 6 facial expressions in a grid (happy, sad, surprised, angry, thinking, neutral). Same character as reference, head/face close-ups only. ${charDesc}\nStyle: ${styleTokens}\nPure white background, character expression reference sheet.`;
    const exprResult = await generateSekilImage(exprPrompt, {
      characterRefs: [{ image: frontResult.imageBase64, description: charDesc }],
    });
    totalInput += exprResult.inputTokens;
    totalOutput += exprResult.outputTokens;

    // Save all sheets
    await saveCharacterSheet(id, {
      front: frontResult.imageBase64,
      threeQ: threeQResult.imageBase64,
      profile: profileResult.imageBase64,
      expressions: exprResult.imageBase64,
    });

    // Track token usage
    await trackTokenUsage({
      userId: auth.userId!,
      module: 'SEKIL',
      operation: 'generate-character-sheet',
      model: 'gemini-3.1-flash-image-preview',
      inputTokens: totalInput,
      outputTokens: totalOutput,
    });

    return NextResponse.json({
      ok: true,
      sheets: {
        front: { mimeType: frontResult.mimeType },
        threeQ: { mimeType: threeQResult.mimeType },
        profile: { mimeType: profileResult.mimeType },
        expressions: { mimeType: exprResult.mimeType },
      },
      tokenUsage: { inputTokens: totalInput, outputTokens: totalOutput },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Karakter kartı üretilemedi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
