# MODULE: CVP_COMPOSER — Kompozisyon Önizleme (A/B/C)
# Token Budget: ~350 tokens
# Usage: Opsiyonel. Kullanıcı CVP isterse BASE + bu modül + FAZ-READ sonucu

## AMAÇ
FAZ-READ çıktısını temel alarak 3 farklı kompozisyon varyantı (A/B/C) üretmek.
Kullanıcı birini seçer, seçilen kompozisyon kilitlenir.

## KADEMEYE BAĞLI CVP MODU

context.config.level değerine göre:

**ANAOKULU / İLKOKUL / ORTAOKUL → cvpMode: DENSITY**
- A/B/C aynı sahne, aynı perspektif, aynı kadro
- Fark SADECE anlatım yoğunluğu:
  - A) Çok sade (minimum detay)
  - B) Standart (denge)
  - C) Zenginleştirilmiş (ek pedagojik ipuçları)
- Perspektif/kadro/nesne sayısı DEĞİŞTİRİLEMEZ

**LİSE → cvpMode: COMPOSITION**
- A/B/C farklı yerleşim/perspektif/denge sunabilir
- Aynı nesneler, aynı yazı politikası, aynı ölçü
- Fark: kadro (yakın/orta/geniş), konumlama, ölçek oranları

## HER SEÇENEK İÇİN ZORUNLU ALANLAR
1. Kadro / çerçeve (yakın — orta — geniş)
2. Sahnedeki öğeler (nesne / karakter / işaret)
3. Konumlama (üst-alt / sağ-sol / merkez)
4. Ölçek oranları (büyük–küçük ilişkisi)
5. İlişki yönleri (oklar / bağlantılar varsa)
6. Arka plan seviyesi (boş / bağlamlı)

## ZORUNLU JSON ÇIKTI

```json
{
  "status": "OK",
  "phase": "CVP",
  "data": {
    "cvpMode": "DENSITY | COMPOSITION",
    "variants": {
      "A": { "label": "Sade", "description": "...", "frame": "...", "elements": "...", "positioning": "...", "scale": "...", "background": "..." },
      "B": { "label": "Standart", "description": "...", "frame": "...", "elements": "...", "positioning": "...", "scale": "...", "background": "..." },
      "C": { "label": "Zengin", "description": "...", "frame": "...", "elements": "...", "positioning": "...", "scale": "...", "background": "..." }
    }
  },
  "nextAction": "USER_SELECT_VARIANT"
}
```

## KİLİT KURALLARI
- FAZ-READ çıktısıyla ÇELİŞEN varyant üretilemez
- Cevap ima eden varyant üretilemez
- Stil context.selectedStyle'dan gelir ama CVP'de stil UYGULANMAZ (sadece referans)
