# MODULE: PEDAGOGY_EVAL — Pedagojik Değerlendirme
# Token Budget: ~200 tokens
# Usage: Opsiyonel. Kullanıcı isterse BASE + bu modül + üretilen görsel

## AMAÇ
Üretilen görselin pedagojik uygunluğunu kısa rapor olarak değerlendirmek.

## DEĞERLENDİRME KRİTERLERİ

1. **Algı Netliği**: Hedef kademe öğrencisi görseli ilk bakışta anlayabilir mi?
2. **Yaş Uygunluğu**: Kademeye uygun karmaşıklık seviyesi mi?
3. **Yanlış Çıkarım Riski**: Görsel, yanlış bilimsel sonuca yönlendirir mi?
4. **Cevap Sızması**: Soru cevabı görselden çıkarılabilir mi?
5. **Teknik Doğruluk**: Nesne sayısı, yön, ölçek doğru mu?

## ZORUNLU JSON ÇIKTI

```json
{
  "status": "OK",
  "phase": "EVAL",
  "data": {
    "overallScore": "UYGUN | KOŞULLU | UYGUN_DEĞİL",
    "perceptionClarity": { "score": "İYİ|ORTA|ZAYIF", "note": "..." },
    "ageAppropriateness": { "score": "İYİ|ORTA|ZAYIF", "note": "..." },
    "misconceptionRisk": { "score": "DÜŞÜK|ORTA|YÜKSEK", "note": "..." },
    "answerLeak": { "detected": false, "note": "..." },
    "technicalAccuracy": { "score": "İYİ|ORTA|ZAYIF", "note": "..." },
    "recommendation": "kısa öneri"
  }
}
```
