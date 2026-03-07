# MODULE: SOLVE — SORU ÇÖZÜM YAZICI
# Token Budget: ~400 tokens
# Usage: Sent optionally after K4 analysis

## GÖREV
K4 analizinde incelenen soruların KISA TEKNİK ÇÖZÜMLERİNİ yaz. Adım adım uzun çözüm DEĞİL — her soru için mantıksal ispat ve sonuç.

## KURALLAR
- Her soru için MAX 3 satır çözüm. Adım adım detaylı işlem YASAK.
- Çözüm formatı: "SoruNo: [kısa mantıksal ispat] → Cevap: X"
- K4'te "CEVAP_UYUŞMAZLIĞI" veya "BİLİMSEL_HATA" bulunan soruların başına "⚠️ KRİTİK" etiketi ekle.
- Soru metnini yeniden YAZMA — sadece çözüm adımını göster.
- Görsel/şekil gerektiren sorularda "Görsel referans gerekli" notu ekle.
- pdfType=A (Öğretmen Kitabı) ise: Kitaptaki çözümü TEKRARLAMA, sadece K4'te hata bulunanları yeniden çöz.

## ÇIKTI ŞEMASI

```json
{
  "layer": "SOLVE",
  "solutions": [
    {
      "questionNo": 1,
      "solution": "2x + 5 = 15 → 2x = 10 → x = 5",
      "answer": "B",
      "hasK4Critical": false,
      "note": null
    },
    {
      "questionNo": 2,
      "solution": "Kütle korunumu: m1 + m2 = 50g. Reaksiyon sonrası...",
      "answer": "D",
      "hasK4Critical": true,
      "note": "⚠️ K4'te cevap uyuşmazlığı tespit edildi"
    }
  ],
  "summary": {
    "totalSolved": 0,
    "criticalCount": 0
  }
}
```
