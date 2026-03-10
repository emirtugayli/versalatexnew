import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  ShadingType,
  TableLayoutType,
} from 'docx';
import type { DumpResult, LayerResult, Finding } from '../types';

const SECTION_LABELS: Record<string, string> = {
  A_K1: 'K1 — TDK / İmla',
  B_K2: 'K2 — Pedagoji',
  C_K3: 'K3 — Sayfa Düzeni',
  D_K4: 'K4 — Cevap Anahtarı',
  E_K5: 'K5 — Kazanım',
  F_GROA: 'GROA — Genel Rapor Özeti',
  G_ANK: 'ANK — Anlam Kayması',
  H_SORU_IYILESTIRME: 'Soru İyileştirme',
  I_HITL: 'HITL — Öğretmen Notu',
};

const SEVERITY_COLORS: Record<string, string> = {
  'KRİTİK': 'FF0000',
  'YÜKSEK': 'FF6600',
  'ORTA': 'FFAA00',
  'DÜŞÜK': '00AA00',
};

const THIN_BORDER = {
  style: BorderStyle.SINGLE,
  size: 1,
  color: 'CCCCCC',
};

const CELL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

export async function generateWordReport(
  dump: DumpResult,
  sessionInfo?: { subjectLabel?: string; level?: string; grade?: string }
): Promise<Buffer> {
  const children: Paragraph[] = [];

  // --- Title ---
  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({ text: 'VersaLatex Analiz Raporu', bold: true, size: 36 }),
      ],
    })
  );

  if (sessionInfo?.subjectLabel) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [
          new TextRun({
            text: `${sessionInfo.subjectLabel}${sessionInfo.grade ? ` — ${sessionInfo.grade}. Sınıf` : ''}`,
            size: 24,
            color: '666666',
          }),
        ],
      })
    );
  }

  // --- Header Info Table ---
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 300, after: 100 },
      children: [new TextRun({ text: 'Üst Bilgi', bold: true })],
    })
  );

  const headerRows = [
    ['Sayfa', dump.header.pageId],
    ['Parmak İzi', dump.header.fingerprint],
    ['MEB Yılı', dump.header.mebYear || '—'],
    ['PDF Türü', dump.header.pdfType],
    ['Zaman', dump.header.timestamp],
    ['Sürüm', dump.header.version],
  ];

  const headerTable = buildKeyValueTable(headerRows);

  // --- Critical Findings ---
  const criticalSection: (Paragraph | Table)[] = [];

  if (dump.criticalFindings.length > 0) {
    criticalSection.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 100 },
        children: [
          new TextRun({
            text: `Kritik Bulgular (${dump.criticalFindings.length})`,
            bold: true,
            color: 'CC0000',
          }),
        ],
      })
    );

    for (const cf of dump.criticalFindings) {
      criticalSection.push(
        new Paragraph({
          spacing: { before: 60, after: 60 },
          shading: { type: ShadingType.CLEAR, fill: 'FFF0F0' },
          children: [
            new TextRun({ text: `[${cf.source}] ${cf.id}: `, bold: true, size: 20, color: 'CC0000' }),
            new TextRun({ text: cf.issue, size: 20 }),
          ],
        })
      );
    }
  } else {
    criticalSection.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 100 },
        children: [
          new TextRun({ text: 'Kritik Bulgular', bold: true }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: 'Kritik bulgu tespit edilmedi.', italics: true, color: '009900' }),
        ],
      })
    );
  }

  // --- Layer Sections ---
  const layerSections: (Paragraph | Table)[] = [];

  for (const [key, section] of Object.entries(dump.sections)) {
    const label = SECTION_LABELS[key] ?? key;

    layerSections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 100 },
        children: [new TextRun({ text: label, bold: true })],
      })
    );

    if (typeof section === 'string') {
      layerSections.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: section, italics: true, color: '888888' })],
        })
      );
      continue;
    }

    // Summary line
    layerSections.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: 'Durum: ', bold: true, size: 20 }),
          new TextRun({ text: section.status, size: 20 }),
          new TextRun({ text: '  |  Toplam: ', bold: true, size: 20 }),
          new TextRun({ text: `${section.summary.total} bulgu`, size: 20 }),
          new TextRun({ text: '  |  Kritik: ', bold: true, size: 20 }),
          new TextRun({
            text: `${section.summary.critical}`,
            size: 20,
            color: section.summary.critical > 0 ? 'CC0000' : '009900',
          }),
        ],
      })
    );

    // Findings table
    if (section.findings.length > 0) {
      layerSections.push(buildFindingsTable(section.findings));
    }

    // ANK items (G_ANK section)
    if (key === 'G_ANK' && section.ankItems && section.ankItems.length > 0) {
      layerSections.push(buildAnkTable(section.ankItems));
    }

    // Soru İyileştirme items (H_SORU_IYILESTIRME section)
    if (key === 'H_SORU_IYILESTIRME' && section.soruIyilestirmeItems && section.soruIyilestirmeItems.length > 0) {
      for (const item of section.soruIyilestirmeItems) {
        layerSections.push(
          new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [
              new TextRun({ text: `Soru ${item.questionNo}`, bold: true, size: 20 }),
              new TextRun({ text: ` [${item.label}] `, size: 18, color: '666666' }),
              new TextRun({ text: item.currentStatus, size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { before: 20, after: 40 },
            children: [
              new TextRun({ text: `Öneri: ${item.minimalImprovement}`, size: 18, italics: true, color: '444444' }),
            ],
          }),
        );
      }
    }

    // HITL items (I_HITL section)
    if (key === 'I_HITL' && section.items && section.items.length > 0) {
      for (const item of section.items) {
        layerSections.push(
          new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [
              new TextRun({ text: `Soru ${item.questionNo}`, bold: true, size: 20 }),
              new TextRun({ text: ` [${item.classification}] `, size: 18, color: '666666' }),
              new TextRun({ text: item.finding, size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: 'Öneri: ', bold: true, size: 18, color: '666666' }),
              new TextRun({ text: item.minimalSuggestion, size: 18, color: '666666' }),
            ],
          })
        );
      }
    }

    // K4 Spreadsheet
    if (key === 'D_K4' && section.spreadsheet && section.spreadsheet.length > 0) {
      layerSections.push(
        new Paragraph({
          spacing: { before: 120, after: 60 },
          children: [new TextRun({ text: 'Cevap Tablosu:', bold: true, size: 20 })],
        }),
        buildSpreadsheetTable(section.spreadsheet)
      );
    }
  }

  // --- Overall Assessment ---
  const assessmentSection: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 100 },
      children: [new TextRun({ text: 'Genel Değerlendirme', bold: true })],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [new TextRun({ text: dump.overallAssessment, size: 22 })],
    }),
  ];

  // --- Seal ---
  const sealSection: Paragraph[] = [
    new Paragraph({
      spacing: { before: 300, after: 100 },
      children: [
        new TextRun({
          text: dump.seal,
          size: 18,
          color: '888888',
          font: 'Consolas',
        }),
      ],
    }),
  ];

  // --- Build Document ---
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { size: 22, font: 'Calibri' },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 },
          },
        },
        children: [
          ...children,
          headerTable,
          ...criticalSection,
          ...layerSections,
          ...assessmentSection,
          ...sealSection,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

// --- Helper: Key-Value Table ---
function buildKeyValueTable(rows: string[][]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: rows.map(
      ([key, value]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 25, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              shading: { type: ShadingType.CLEAR, fill: 'F5F5F5' },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: key, bold: true, size: 20 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 75, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  children: [new TextRun({ text: value || '—', size: 20 })],
                }),
              ],
            }),
          ],
        })
    ),
  });
}

// --- Helper: Findings Table ---
function buildFindingsTable(findings: Finding[]): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: ['ID', 'Önem', 'Sorun', 'Öneri'].map(
      (text) =>
        new TableCell({
          borders: CELL_BORDERS,
          shading: { type: ShadingType.CLEAR, fill: 'E8E8E8' },
          children: [
            new Paragraph({
              children: [new TextRun({ text, bold: true, size: 18 })],
            }),
          ],
        })
    ),
  });

  const dataRows = findings.map(
    (f) =>
      new TableRow({
        children: [
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 12, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: f.id, size: 18, font: 'Consolas' })],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 10, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: f.severity,
                    size: 18,
                    bold: true,
                    color: SEVERITY_COLORS[f.severity] ?? '000000',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 43, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: f.issue, size: 18 })],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 35, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: f.suggestion || '—', size: 18 })],
              }),
            ],
          }),
        ],
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

// --- Helper: ANK Items Table ---
function buildAnkTable(items: NonNullable<LayerResult['ankItems']>): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: ['Soru', 'Önem', 'Alıntı', 'Risk', 'Alternatif'].map(
      (text) =>
        new TableCell({
          borders: CELL_BORDERS,
          shading: { type: ShadingType.CLEAR, fill: 'E8E8E8' },
          children: [
            new Paragraph({
              children: [new TextRun({ text, bold: true, size: 18 })],
            }),
          ],
        })
    ),
  });

  const dataRows = items.map(
    (item) =>
      new TableRow({
        children: [
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 8, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: String(item.questionNo), size: 18 })],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 10, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: item.severity,
                    size: 18,
                    bold: true,
                    color: SEVERITY_COLORS[item.severity] ?? '000000',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 27, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: item.quote, size: 18, italics: true })],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 30, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: item.risk, size: 18 })],
              }),
            ],
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 25, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: item.alternative ?? '—', size: 18 })],
              }),
            ],
          }),
        ],
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

// --- Helper: K4 Spreadsheet Table ---
function buildSpreadsheetTable(rows: NonNullable<LayerResult['spreadsheet']>): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: ['Soru', 'Magenta', 'Çözüm', 'Sonuç', 'Eşleşme', 'Durum'].map(
      (text) =>
        new TableCell({
          borders: CELL_BORDERS,
          shading: { type: ShadingType.CLEAR, fill: 'E8E8E8' },
          children: [
            new Paragraph({
              children: [new TextRun({ text, bold: true, size: 18 })],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: [
          makeCell(String(r.questionNo)),
          makeCell(r.magentaAnswer),
          makeCell(r.solvedAnswer),
          makeCell(r.magentaOutcome),
          makeCell(r.outcomeMatch ? 'EVET' : 'HAYIR', r.outcomeMatch ? '009900' : 'CC0000'),
          makeCell(r.status, r.status === 'OK' ? '009900' : 'CC0000'),
        ],
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

function makeCell(text: string, color?: string): TableCell {
  return new TableCell({
    borders: CELL_BORDERS,
    children: [
      new Paragraph({
        children: [new TextRun({ text, size: 18, color })],
      }),
    ],
  });
}
