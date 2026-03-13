import { NextResponse } from "next/server";
import { getSession, selectVariant, completePhase } from "@/lib/sekil/services/sessionManager";
import { checkSekilSessionAccess } from "@/lib/auth-helpers";
import type { CVPData } from "@/lib/sekil/types";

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

    if (!session.cvpData) {
      return NextResponse.json(
        { error: "Varyant seçimi için önce CVP (compose) çalıştırılmalı." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { variant } = body;

    if (!variant || !['A', 'B', 'C'].includes(variant)) {
      return NextResponse.json(
        { error: "variant 'A', 'B' veya 'C' olmalıdır." },
        { status: 400 }
      );
    }

    // CVP verisinden secilen varyantin aciklamasini al
    let lockedComposition = '';
    try {
      const cvpData: CVPData = JSON.parse(session.cvpData);
      const selected = cvpData.variants[variant as keyof typeof cvpData.variants];
      if (selected) {
        lockedComposition = selected.description || JSON.stringify(selected);
      }
    } catch {
      lockedComposition = `Variant ${variant}`;
    }

    await selectVariant(id, variant, lockedComposition);

    // CVP secimi tamamlandi — bir sonraki faz RENDER'a hazir
    // (CVP zaten completePhase ile tamamlanmis, burada sadece variant kilitleniyor)

    return NextResponse.json({
      ok: true,
      selectedVariant: variant,
      lockedComposition,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Varyant seçimi başarısız.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
