"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editorStore";
import FindingCard from "./FindingCard";
import SpreadsheetTable from "./SpreadsheetTable";
import type { LayerResult } from "@/lib/editor/types";

const LAYER_LABELS: Record<string, string> = {
  K1: "TDK / İmla",
  K2: "Pedagoji",
  K3: "Sayfa Düzeni",
  K4: "Cevap Anahtarı",
  K5: "Kazanım",
};

export default function ResultsAccordion() {
  const { visibleResults } = useEditorStore();

  const entries = Object.entries(visibleResults);
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Henüz görüntülenecek sonuç yok.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">Analiz Sonuçları</h3>
      <Accordion type="multiple" className="space-y-2">
        {entries.map(([layer, result]: [string, LayerResult]) => {
          const hasCritical = result.summary.critical > 0;
          return (
            <AccordionItem
              key={layer}
              value={layer}
              className="border rounded-lg px-4"
            >
              <AccordionTrigger className="text-sm py-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium">{layer}</span>
                  <span className="text-muted-foreground">
                    {LAYER_LABELS[layer] ?? layer}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs ml-2",
                      hasCritical &&
                        "text-red-700 border-red-200 dark:text-red-400 dark:border-red-800"
                    )}
                  >
                    {result.summary.total} bulgu
                    {hasCritical && ` (${result.summary.critical} kritik)`}
                  </Badge>
                  {result.status === "ERROR" && (
                    <Badge variant="destructive" className="text-xs">
                      HATA
                    </Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                {/* K4 Spreadsheet */}
                {layer === "K4" &&
                  result.spreadsheet &&
                  result.spreadsheet.length > 0 && (
                    <SpreadsheetTable rows={result.spreadsheet} />
                  )}

                {/* Findings */}
                {result.findings.length > 0 ? (
                  result.findings.map((finding) => (
                    <FindingCard
                      key={finding.id}
                      finding={finding}
                      layer={layer}
                    />
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Bu katmanda bulgu yok.
                  </p>
                )}

                {/* Error info */}
                {result.error && (
                  <p className="text-sm text-destructive">{result.error}</p>
                )}

                {/* Ham Gemini yanıtı (debug) */}
                {result.raw && (
                  <Collapsible>
                    <CollapsibleTrigger className="text-xs text-muted-foreground underline cursor-pointer hover:text-foreground">
                      Ham yanıtı göster (debug)
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <pre className="mt-2 p-3 bg-muted rounded-md text-xs font-mono whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
                        {result.raw}
                      </pre>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
