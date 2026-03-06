"use client";

import SeverityBadge from "./SeverityBadge";
import { Badge } from "@/components/ui/badge";
import type { Finding } from "@/lib/editor/types";

interface FindingCardProps {
  finding: Finding;
  layer?: string;
}

export default function FindingCard({ finding, layer }: FindingCardProps) {
  return (
    <div className="border rounded-lg p-4 space-y-3 bg-card">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={finding.severity} />
        <Badge variant="secondary" className="text-xs font-mono">
          {finding.id}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {finding.phase}
        </Badge>
        {finding.location && (
          <span className="text-xs text-muted-foreground">
            {finding.location}
          </span>
        )}
        {finding.questionNo != null && (
          <span className="text-xs text-muted-foreground">
            Soru {finding.questionNo}
          </span>
        )}
      </div>

      {/* Alıntı */}
      {finding.quote && (
        <div className="bg-muted rounded-md px-3 py-2">
          <p className="text-sm font-mono whitespace-pre-wrap">
            &ldquo;{finding.quote}&rdquo;
          </p>
        </div>
      )}

      {/* Sorun */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">Sorun</p>
        <p className="text-sm">{finding.issue}</p>
      </div>

      {/* Öneri */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">
          Editör Talimatı
        </p>
        <p className="text-sm">{finding.suggestion}</p>
      </div>

      {/* Kanıt */}
      {finding.evidence && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1">
            Kanıt
          </p>
          <p className="text-sm text-muted-foreground">{finding.evidence}</p>
        </div>
      )}

      {/* K2 extras */}
      {layer === "K2" && (finding.bloomLevel || finding.visualTag) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {finding.bloomLevel && (
            <Badge variant="outline" className="text-xs">
              Bloom: {finding.bloomLevel}
              {finding.bloomVerb ? ` (${finding.bloomVerb})` : ""}
            </Badge>
          )}
          {finding.d13Level && (
            <Badge variant="outline" className="text-xs">
              D13: {finding.d13Level}
            </Badge>
          )}
          {finding.visualTag && (
            <Badge variant="outline" className="text-xs">
              Görsel: {finding.visualTag}
            </Badge>
          )}
        </div>
      )}

      {/* K3 extras */}
      {layer === "K3" &&
        (finding.overflowType || finding.measurement) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {finding.overflowType && (
              <Badge variant="outline" className="text-xs">
                Taşma: {finding.overflowType}
              </Badge>
            )}
            {finding.measurement && (
              <Badge variant="outline" className="text-xs">
                Ölçüm: {finding.measurement}
                {finding.threshold ? ` / Eşik: ${finding.threshold}` : ""}
              </Badge>
            )}
          </div>
        )}

      {/* K4 extras */}
      {layer === "K4" &&
        (finding.magentaCode || finding.expectedAnswer) && (
          <div className="space-y-1 pt-1">
            {finding.magentaCode && (
              <p className="text-xs">
                <span className="text-muted-foreground">Magenta:</span>{" "}
                <span className="font-mono">{finding.magentaCode}</span>
              </p>
            )}
            {finding.expectedAnswer && (
              <p className="text-xs">
                <span className="text-muted-foreground">Beklenen:</span>{" "}
                <span className="font-mono">{finding.expectedAnswer}</span>
                {finding.givenAnswer && (
                  <>
                    {" → "}
                    <span className="text-muted-foreground">Verilen:</span>{" "}
                    <span className="font-mono">{finding.givenAnswer}</span>
                  </>
                )}
              </p>
            )}
            {finding.trace && (
              <p className="text-xs text-muted-foreground">
                İz: {finding.trace}
              </p>
            )}
          </div>
        )}
    </div>
  );
}
