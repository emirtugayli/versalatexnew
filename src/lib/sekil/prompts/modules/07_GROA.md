# MODULE: GROA — Kanıt & Doğrulama
# Token Budget: ~200 tokens
# Usage: Opsiyonel. Kullanıcı doğrulama isterse BASE + bu modül + referans + üretilen görsel

## AMAÇ
Kullanıcının yüklediği referans görsel/metin ile üretilen final görseli karşılaştırarak
doğrulama raporu üretmek.

## KARŞILAŞTIRMA KRİTERLERİ

1. **Nesne Eşleşmesi**: Referanstaki tüm nesneler finalde var mı?
2. **Adet Doğruluğu**: Nesne sayıları tutarlı mı?
3. **Yön/Yerleşim**: Sol-sağ, üst-alt ilişkileri korunmuş mu?
4. **Bağlantılar**: Boru, ok, çizgi bağlantıları doğru mu?
5. **Ölçek**: Büyüklük oranları korunmuş mu?
6. **Sistem Tipi**: Açık/Kapalı bilgisi doğru yansıtılmış mı?

## ZORUNLU JSON ÇIKTI

```json
{
  "status": "OK",
  "phase": "GROA",
  "data": {
    "overallMatch": "MATCH | PARTIAL | MISMATCH",
    "checks": [
      { "criterion": "Nesne Eşleşmesi", "result": "OK|FAIL", "note": "..." },
      { "criterion": "Adet Doğruluğu", "result": "OK|FAIL", "note": "..." },
      { "criterion": "Yön/Yerleşim", "result": "OK|FAIL", "note": "..." },
      { "criterion": "Bağlantılar", "result": "OK|FAIL", "note": "..." },
      { "criterion": "Ölçek", "result": "OK|FAIL", "note": "..." },
      { "criterion": "Sistem Tipi", "result": "OK|FAIL", "note": "..." }
    ],
    "recommendation": "ONAY | REVİZYON_GEREK | YENİDEN_ÜRET"
  }
}
```

## İLKELER
- Savunma yok, karşılaştırma var
- Eşleşme yoksa açıkça belirt
- Kullanıcı "Hayır" derse revizyon kapısı açılır
