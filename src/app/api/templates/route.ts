import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { parseIdmlTemplate, autoMapStyles } from "@/lib/idml/parser";
import { DEFAULT_STYLE_NAMES } from "@/lib/idml/types";

// --- GET: Şablonları listele ---

export async function GET() {
  const auth = await getAuthSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Giriş yapmalısınız." },
      { status: 401 }
    );
  }

  const templates = await prisma.indesignTemplate.findMany({
    where: { userId: auth.userId! },
    select: {
      id: true,
      name: true,
      fileName: true,
      pageWidth: true,
      pageHeight: true,
      margins: true,
      styleMapping: true,
      paragraphStyles: true,
      characterStyles: true,
      objectStyles: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ templates });
}

// --- POST: Yeni şablon yükle ---

export async function POST(request: Request) {
  const auth = await getAuthSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Giriş yapmalısınız." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const name = formData.get("name") as string | null;

    if (!file) {
      return NextResponse.json(
        { error: "Dosya gerekli." },
        { status: 400 }
      );
    }

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Şablon adı gerekli." },
        { status: 400 }
      );
    }

    // Dosya uzantı kontrolü
    if (!file.name.toLowerCase().endsWith(".idml")) {
      return NextResponse.json(
        { error: "Sadece .idml dosyaları kabul edilir." },
        { status: 400 }
      );
    }

    // Boyut kontrolü (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Dosya boyutu 10MB'ı aşamaz." },
        { status: 400 }
      );
    }

    // Dosyayı Buffer'a çevir
    const buffer = Buffer.from(await file.arrayBuffer());

    // IDML'i parse et
    const parsed = await parseIdmlTemplate(buffer);

    // Otomatik stil eşleştirme
    const autoMapping = autoMapStyles(parsed, DEFAULT_STYLE_NAMES);

    // DB'ye kaydet
    const template = await prisma.indesignTemplate.create({
      data: {
        userId: auth.userId!,
        name: name.trim(),
        fileName: file.name,
        paragraphStyles: parsed.paragraphStyles as unknown as object[],
        characterStyles: parsed.characterStyles as unknown as object[],
        objectStyles: parsed.objectStyles as unknown as object[],
        pageWidth: parsed.pageWidth,
        pageHeight: parsed.pageHeight,
        margins: parsed.margins as unknown as object,
        styleMapping: autoMapping as unknown as object,
        templateData: buffer,
      },
    });

    return NextResponse.json({
      id: template.id,
      name: template.name,
      fileName: template.fileName,
      paragraphStyleCount: parsed.paragraphStyles.length,
      characterStyleCount: parsed.characterStyles.length,
      objectStyleCount: parsed.objectStyles.length,
      autoMapping,
    });
  } catch (error) {
    console.error("Template upload error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Şablon yüklenirken hata oluştu.",
      },
      { status: 500 }
    );
  }
}

// --- DELETE: Şablon sil ---

export async function DELETE(request: Request) {
  const auth = await getAuthSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Giriş yapmalısınız." },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "id parametresi gerekli." },
      { status: 400 }
    );
  }

  // Şablonun kullanıcıya ait olduğunu doğrula
  const template = await prisma.indesignTemplate.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!template) {
    return NextResponse.json(
      { error: "Şablon bulunamadı." },
      { status: 404 }
    );
  }

  if (template.userId !== auth.userId) {
    return NextResponse.json(
      { error: "Bu şablonu silme yetkiniz yok." },
      { status: 403 }
    );
  }

  await prisma.indesignTemplate.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
