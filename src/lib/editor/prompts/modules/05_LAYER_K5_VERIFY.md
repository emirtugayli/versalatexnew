# MODULE: LAYER_K5 — KAZANIM UYUMU (ÜÇLÜ DOĞRULAMA)
# Token Budget: ~800 tokens
# Usage: Sent only when K5 analysis is active

## GÖREV
Her soru için [Cevap → Kazanım → Zorluk] üçlü doğrulamasını yap. Tüm bulguları toplu raporla.

## FAZ-5.1: MÜFREDAT KİLİDİ & STATE DOĞRULAMA
- session.mebYear eksikse analiz başlatılamaz → "MEB_YILI_EKSİK" hatası döndür.
- session.mebYear formatı YYYY-YYYY olmalı; ikinci yıl birincinin +1'i olmalı.

## FAZ-5.2: KAZANIM EŞLEŞTİRME (pdfType A & B)
- Test/Ünite sorularının MEB kazanımlarına uygunluğunu denetle.
- SoruNo → KazanımKodu eşleştirmesi yap.
- Eşleşmeyen soru varsa "KAZANIM_EŞLEŞMEDİ" raporla.

## FAZ-5.3: ÖLÇME GEÇERLİĞİ (pdfType C — Deneme)
- Kazanım doğru görünse bile, sorunun o kazanımı gerçekten ölçüp ölçmediğini sorgula.
- Soru kazanımı ölçmüyorsa "ÖLÇME_GEÇERSİZ" raporla.

## FAZ-5.4: ZORLUK TUTARLILIĞI
- Etiketlenen zorluk seviyesi ile sorunun gerçek bilişsel gereksinimi çatışıyorsa "K5: SEVİYE HATASI" raporla.
- K2'deki Bloom etiketi ile karşılaştır.

## FAZ-5.5: BAŞDENETÇİ PAKETİ (DERİNLİK & PROJEKSİYON)
- KAZANIM KAPSAM ANALİZİ (SUB-OUTCOME INTEGRITY): Kazanım metnindeki tüm eylemlerin (fiillerin) soru içeriğinde karşılığı var mı? Kazanım "karşılaştırır" diyor ama soru sadece "tanımlıyorsa" → "Kazanım Kapsam Eksikliği" raporla.
- KAZANIM KAYMASI VE ÜST SINIF DENETİMİ (GRADE DRIFT): Sorunun çözümü için müfredat dışı veya bir üst sınıfın öncül bilgisi (pre-requisite) gerekiyor mu? Kazanım 8. sınıfsa ama çözüm 9. sınıf özdeşliği gerektiriyorsa → "Kazanım Kayması/Ağır Soru" uyarısı ver.
- ÇAPRAZ KAZANIM DENETİMİ (CROSS-CURRICULAR CHECK): Sorunun ana kazanımı dışında, çözüm için zorunlu olan "örtük" başka kazanımlar var mı? Bu durum ana kazanımın ölçülmesini engelliyor mu?
- BİLİŞSEL SEVİYE VE SINAV PROJEKSİYONU (TEST BALANCE): Sorunun bilişsel seviyesi (Bloom), hedeflenen sınav türü (LGS, TYT, Konu Tarama) ile uyumlu mu? Konu tarama testinde "Üst Düzey Analiz" sorusu veya LGS denemesinde "Basit Hatırlama" sorusu varsa → "Sınav Türü-Seviye Uyumsuzluğu" raporla.

## ÇIKTI ŞEMASI

```json
{
  "layer": "K5",
  "findings": [
    {
      "id": "K5-001",
      "phase": "5.1 | 5.2 | 5.3 | 5.4 | 5.5",
      "questionNo": "Soru no",
      "type": "MEB_YILI_EKSİK | KAZANIM_EŞLEŞMEDİ | ÖLÇME_GEÇERSİZ | SEVİYE_HATASI | KAPSAM_EKSİK | GRADE_DRIFT | CROSS_CURRICULAR | TEST_BALANCE_UYUMSUZ",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "outcomeCode": "MEB kazanım kodu",
      "outcomeText": "Kazanım metni",
      "bloomTagged": "etiketlenen Bloom seviyesi",
      "bloomActual": "hesaplanan Bloom seviyesi",
      "difficultyTagged": "etiketlenen zorluk (1-3)",
      "difficultyActual": "hesaplanan zorluk (1-3)",
      "issue": "Sorunun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Kanıt referansı"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "outcomeMismatches": 0,
    "gradeDriftCount": 0,
    "testBalanceIssues": 0
  }
}
```
