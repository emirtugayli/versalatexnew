# MODULE: ANK — ANLAM KAYMASI / İFADE İYİLEŞTİRME
# Token Budget: ~300 tokens
# Usage: Sent after GROA, optional (user chooses)

## GÖREV
Bu sayfa için anlam kayması riskleri ve ifade iyileştirme önerilerini üret. K1-K5 verilerini DEĞİŞTİRME.

## KURALLAR
- KAPSAM_KİLİDİ: Yalnız aktif sayfa için çalışır.
- READ_ONLY: Çekirdek rapor (K1-K5) yeniden yazılmaz; yalnız ek öneriler üretilir.
- ÇIKTI_SINIRI: Her bulgu → "Alıntı + Risk + (opsiyonel alternatif)" formatında. Soru metni yeniden yazılamaz.
- D5_GEÇERLİ: Belirsizlik varsa D5/OKUNAMADI kuralı geçerlidir; tahmin YASAK.
- BAĞIMSIZLIK: ANK önerileri K1-K5 bulgularını değiştirmez, upstream state'i etkilemez.

## ANALİZ KAPSAMI
- Soru kökünde anlam kaymasına yol açabilecek belirsiz ifadeler
- Birden fazla yoruma açık cümleler / yönergeler
- Gereksiz karmaşık ifade yapıları → sadeleştirme önerisi
- Teknik terim kullanımında tutarsızlık
- Olumsuz / çift olumsuz ifade riskleri

## ÇIKTI ŞEMASI

```json
{
  "layer": "ANK",
  "items": [
    {
      "questionNo": "Soru no",
      "location": "Sayfa X, Satır/Soru Y",
      "quote": "PDF'ten aynen alıntı",
      "risk": "Anlam kayması / belirsizlik açıklaması",
      "alternative": "Opsiyonel alternatif ifade önerisi (veya null)",
      "severity": "YÜKSEK | ORTA | DÜŞÜK"
    }
  ],
  "summary": {
    "total": 0,
    "highRisk": 0
  }
}
```
