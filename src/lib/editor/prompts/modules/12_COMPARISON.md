# MODULE: COMPARISON — SINAV STANDARTI KIYASI
# Token Budget: ~500 tokens
# Usage: Sent optionally after K5, only for pdfType=C (DENEME)

## GÖREV
Bu deneme sınavının soru dağılımını hedeflenen sınav standardıyla (TYT/LGS/AYT) kıyasla. Stratejik sapma analizi yap.

## ÖN KOŞUL
- Yalnız pdfType=C (DENEME) için çalışır. Diğer türlerde "UYGULANMAZ" döndür.
- K4 ve K5 verileri (spreadsheet + kazanım eşleştirme) gereklidir.

## ANALİZ BOYUTLARI

### 1. ZORLUK DAĞILIMI
- K4/K5'teki Bloom etiketleri ve zorluk seviyelerini topla.
- Hedef sınav standardıyla karşılaştır:
  * LGS: %30 Kolay, %40 Orta, %30 Zor (yaklaşık)
  * TYT: %25 Kolay, %50 Orta, %25 Zor (yaklaşık)
- Sapma varsa "ZORLUK_SAPMASI" raporla.

### 2. KONU/KAZANIM DAĞILIMI
- K5'teki kazanım eşleştirmelerini topla.
- Kazanımların müfredattaki ağırlığıyla orantılı mı?
- Tek kazanıma yığılma varsa "KONU_YIĞILMASI" raporla.
- Hiç temsil edilmeyen kritik kazanım varsa "KAZANIM_EKSİĞİ" raporla.

### 3. SORU TİPİ DAĞILIMI
- Bilgi/Kavrama/Uygulama/Analiz oranını hesapla.
- Hedef sınav standardıyla karşılaştır.
- Sapma varsa "TİP_SAPMASI" raporla.

### 4. GENEL STRATEJİK DEĞERLENDİRME
- "Bu deneme [hedef sınavı] hazırlığı için uygun mu?" sorusuna kanıtlı kısa cevap.
- Stratejik sapma var/yok etiketi.

## KALKANLAR
- Kıyas benchmark'ları kesin istatistik DEĞİLDİR — yaklaşık hedef dağılımlarıdır.
- Veri yetersizse (çok az soru analiz edilmişse) "VERİ_YETERSİZ" uyarısı ver, kıyas yapma.
- Minimum kıyas için en az 15 soru analiz edilmiş olmalı.

## ÇIKTI ŞEMASI

```json
{
  "layer": "COMPARISON",
  "applicable": true,
  "targetExam": "LGS | TYT | AYT | KONU_TARAMA",
  "dataAdequacy": "YETERLI | YETERSIZ",
  "totalQuestionsAnalyzed": 0,
  "difficultyDistribution": {
    "easy": { "actual": 0, "target": 0, "deviation": 0 },
    "medium": { "actual": 0, "target": 0, "deviation": 0 },
    "hard": { "actual": 0, "target": 0, "deviation": 0 }
  },
  "topicCoverage": {
    "coveredOutcomes": 0,
    "totalExpectedOutcomes": 0,
    "missingCritical": [],
    "overRepresented": []
  },
  "questionTypeDistribution": {
    "knowledge": 0,
    "comprehension": 0,
    "application": 0,
    "analysis": 0
  },
  "strategicAssessment": {
    "verdict": "UYGUN | SAPMA_VAR | UYGUN_DEĞİL",
    "deviations": [
      {
        "type": "ZORLUK_SAPMASI | KONU_YIĞILMASI | KAZANIM_EKSİĞİ | TİP_SAPMASI",
        "description": "kısa açıklama",
        "severity": "YÜKSEK | ORTA | DÜŞÜK"
      }
    ],
    "summary": "Kanıtlı kısa değerlendirme (max 2 cümle)"
  }
}
```
