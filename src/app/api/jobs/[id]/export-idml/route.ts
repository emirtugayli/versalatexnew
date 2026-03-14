import { NextResponse } from "next/server";
import { checkJobAccess } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { processText } from "@/lib/idml/text-processor";
import { generateIdml } from "@/lib/idml/generator";
import type { StyleMapping, TemplateType, MarginDef } from "@/lib/idml/types";

export const maxDuration = 60;

// --- Template → TemplateType eşleştirme ---

function suggestTemplate(job: {
  projeKodu: string;
  icerikTuru: string;
}): TemplateType {
  const code = job.projeKodu.toUpperCase();

  if (["KD_DNM", "KD_HGS", "KD_EXTRA_HSU", "TO_TAR_TSK"].includes(code)) {
    return code as TemplateType;
  }

  if (job.icerikTuru === "DENEME") return "KD_DNM";
  if (code.includes("HSU") || code.includes("EXTRA")) return "KD_EXTRA_HSU";
  if (code.includes("TAR") || code.includes("TSK")) return "TO_TAR_TSK";

  return "KD_HGS";
}

// --- GET: IDML oluştur ve indir ---

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;

  const access = await checkJobAccess(jobId);
  if (!access.authorized) {
    return NextResponse.json(
      { error: "Erişim yetkiniz yok." },
      { status: access.userId ? 403 : 401 }
    );
  }

  try {
    const url = new URL(request.url);
    const templateId = url.searchParams.get("templateId");
    const startNo = parseInt(url.searchParams.get("startNo") ?? "1", 10);

    if (!templateId) {
      return NextResponse.json(
        { error: "templateId parametresi gerekli." },
        { status: 400 }
      );
    }

    // Job + sayfa verilerini al
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        pages: {
          where: { islemeDurumu: "TAMAMLANDI" },
          orderBy: { sayfaIndex: "asc" },
          select: { output: true, sayfaIndex: true },
        },
      },
    });

    if (!job) {
      return NextResponse.json(
        { error: "İş bulunamadı." },
        { status: 404 }
      );
    }

    if (job.pages.length === 0) {
      return NextResponse.json(
        { error: "İşlenmiş sayfa bulunamadı." },
        { status: 400 }
      );
    }

    // Şablonu al
    const template = await prisma.indesignTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return NextResponse.json(
        { error: "Şablon bulunamadı." },
        { status: 404 }
      );
    }

    // Tüm sayfaların çıktısını birleştir
    const mergedText = job.pages
      .map((p) => p.output ?? "")
      .filter((t) => t.length > 0)
      .join("\n\n");

    // Template tipini belirle
    const templateType = suggestTemplate(job);

    // Metin işleme
    const questions = processText(mergedText, startNo, templateType);

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "Hiç soru bulunamadı." },
        { status: 400 }
      );
    }

    // Stil eşleştirmesini al
    const styleMapping = (template.styleMapping ?? {}) as unknown as StyleMapping;
    const margins = template.margins as unknown as MarginDef;

    // IDML üret
    const idmlBuffer = await generateIdml(
      Buffer.from(template.templateData),
      questions,
      styleMapping,
      {
        pageWidth: template.pageWidth,
        pageHeight: template.pageHeight,
        margins,
      }
    );

    // Dosya adı
    const fileName = `${job.mebKaynak?.replace(/\.[^.]+$/, "") ?? jobId}_dizgi.idml`;

    return new Response(new Uint8Array(idmlBuffer), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
        "X-Question-Count": String(questions.length),
        "X-Template-Type": templateType,
      },
    });
  } catch (error) {
    console.error("IDML export error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "IDML oluşturulurken hata oluştu.",
      },
      { status: 500 }
    );
  }
}
