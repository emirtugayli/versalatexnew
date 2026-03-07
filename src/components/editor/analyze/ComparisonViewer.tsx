"use client";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import SeverityBadge from "./SeverityBadge";
import type { LayerResult } from "@/lib/editor/types";

interface ComparisonViewerProps {
  result: LayerResult;
}

const VERDICT_STYLES: Record<string, string> = {
  UYGUN: "text-green-700 border-green-200 bg-green-50 dark:text-green-400 dark:border-green-800 dark:bg-green-950",
  SAPMA_VAR: "text-yellow-700 border-yellow-200 bg-yellow-50 dark:text-yellow-400 dark:border-yellow-800 dark:bg-yellow-950",
  "UYGUN_DEĞİL": "text-red-700 border-red-200 bg-red-50 dark:text-red-400 dark:border-red-800 dark:bg-red-950",
};

export default function ComparisonViewer({ result }: ComparisonViewerProps) {
  const data = result.comparisonData;
  if (!data) {
    return (
      <div className="border rounded-lg p-4">
        <h4 className="text-sm font-medium">Sınav Standardı Kıyası</h4>
        <p className="text-xs text-muted-foreground mt-2">Kıyas verisi bulunamadı.</p>
      </div>
    );
  }

  if (!data.applicable) {
    return (
      <div className="border rounded-lg p-4">
        <h4 className="text-sm font-medium">Sınav Standardı Kıyası</h4>
        <p className="text-xs text-muted-foreground mt-2">Bu PDF türü için kıyas uygulanmaz.</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Sınav Standardı Kıyası</h4>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Hedef: {data.targetExam}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {data.totalQuestionsAnalyzed} soru
          </Badge>
        </div>
      </div>

      {/* Veri yeterliliği uyarısı */}
      {data.dataAdequacy === "YETERSIZ" && (
        <div className="rounded-md bg-yellow-50 border border-yellow-200 p-3 text-xs text-yellow-800 dark:bg-yellow-950 dark:border-yellow-800 dark:text-yellow-200">
          Analiz edilen soru sayısı kıyas için yetersiz. Sonuçlar güvenilir olmayabilir.
        </div>
      )}

      {/* Zorluk Dağılımı */}
      {data.difficultyDistribution && (
        <>
          <Separator />
          <div className="space-y-2">
            <h5 className="text-xs font-medium text-muted-foreground">Zorluk Dağılımı</h5>
            <div className="grid grid-cols-4 gap-1 text-xs">
              <div className="font-medium">Seviye</div>
              <div className="font-medium text-center">Gerçek</div>
              <div className="font-medium text-center">Hedef</div>
              <div className="font-medium text-center">Sapma</div>

              <div>Kolay</div>
              <div className="text-center">{data.difficultyDistribution.easy?.actual ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.easy?.target ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.easy?.deviation ?? '-'}</div>

              <div>Orta</div>
              <div className="text-center">{data.difficultyDistribution.medium?.actual ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.medium?.target ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.medium?.deviation ?? '-'}</div>

              <div>Zor</div>
              <div className="text-center">{data.difficultyDistribution.hard?.actual ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.hard?.target ?? '-'}</div>
              <div className="text-center">{data.difficultyDistribution.hard?.deviation ?? '-'}</div>
            </div>
          </div>
        </>
      )}

      {/* Konu Kapsamı */}
      {data.topicCoverage && (
        <>
          <Separator />
          <div className="space-y-2">
            <h5 className="text-xs font-medium text-muted-foreground">Konu Kapsamı</h5>
            <div className="flex gap-4 text-xs">
              <span>Kapsanan: {data.topicCoverage.coveredOutcomes}/{data.topicCoverage.totalExpectedOutcomes}</span>
            </div>
            {data.topicCoverage.missingCritical?.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">Eksik Kritik Kazanımlar:</span>
                <ul className="text-xs list-disc list-inside text-muted-foreground">
                  {data.topicCoverage.missingCritical.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {data.topicCoverage.overRepresented?.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">Fazla Temsil Edilen:</span>
                <ul className="text-xs list-disc list-inside text-muted-foreground">
                  {data.topicCoverage.overRepresented.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}

      {/* Soru Tipi Dağılımı */}
      {data.questionTypeDistribution && (
        <>
          <Separator />
          <div className="space-y-2">
            <h5 className="text-xs font-medium text-muted-foreground">Soru Tipi Dağılımı</h5>
            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="text-center">
                <div className="font-medium">Bilgi</div>
                <div>{data.questionTypeDistribution.knowledge}</div>
              </div>
              <div className="text-center">
                <div className="font-medium">Kavrama</div>
                <div>{data.questionTypeDistribution.comprehension}</div>
              </div>
              <div className="text-center">
                <div className="font-medium">Uygulama</div>
                <div>{data.questionTypeDistribution.application}</div>
              </div>
              <div className="text-center">
                <div className="font-medium">Analiz</div>
                <div>{data.questionTypeDistribution.analysis}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stratejik Değerlendirme */}
      {data.strategicAssessment && (
        <>
          <Separator />
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h5 className="text-xs font-medium text-muted-foreground">Stratejik Değerlendirme</h5>
              <Badge
                variant="outline"
                className={`text-xs ${VERDICT_STYLES[data.strategicAssessment.verdict] ?? ''}`}
              >
                {data.strategicAssessment.verdict}
              </Badge>
            </div>
            <p className="text-xs">{data.strategicAssessment.summary}</p>

            {data.strategicAssessment.deviations?.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-medium">Sapmalar:</span>
                {data.strategicAssessment.deviations.map((dev, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs border rounded-md p-2">
                    <SeverityBadge severity={dev.severity} />
                    <div>
                      <span className="font-mono text-xs">{dev.type}</span>
                      <p className="text-muted-foreground">{dev.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
