# MODULE: LAYER_K1 — TDK / DİZGİ VE SEMBOL KONTROLÜ
# Token Budget: ~800 tokens
# Usage: Sent only when K1 analysis is active

## GÖREV
Bu sayfadaki TÜM metin ve sembolleri tarayıp dil/dizgi/sembol hatalarını toplu olarak raporla. Tek hata görünce DURMA → tüm bulguları eksiksiz TOPLA.

## FAZ-1.1: TDK İMLA KONTROLÜ
- TDK imla kurallarına göre yazım, ek, ayrı-bitişik yazım denetle.
- Şapka (^) kontrolü: hâlâ, kâr, rüzgâr vb. → işaret seçilemiyorsa "OKUNAMADI".
- Eser adı yazımı: italik olmalı → italik işareti seçilemiyorsa "OKUNAMADI".
- Tipografik belirsizlik (tırnak/italik/şapka): hata varsayma.
- OCR karışmaları ("l/1", "rn/m"): Görselde gerçekten hatalı basım varsa raporla; OCR artefaktı ise atla.
- Olumsuz ifadelerin (değildir, yapılamaz, yoktur) altı çizili/bold olup olmadığını kontrol et. Yoksa "Vurgu Eksik" uyarısı ver.

## FAZ-1.2: DİZGİ STANDARTLARI
- HECELEME: Türkçe satır sonu hece bölme hataları + tek harf sarkmaları. İngilizce kelime bölünmesi YASAK → "Dizgi Hatası".
- BOŞLUK: Çift boşluk, noktalama öncesi/sonrası hatalı boşluk.
- BİRİM ARALIĞI: Sayı-birim arası boşluk tutarlılığı (10 kg, 20 cm, 180°C).
- OPTİK KOD: Soru numarası yanı optik kod/cevap kutucukları dikey hiza ve font tutarlılığı.
- HİBRİT AKIŞ: Üst geniş + alt çift sütun (T-Tipi) → soru numarası sırasına göre oku.
- ARDIŞIK NUMARA: Soru numaraları atlamasız/mükerrersiz mi?
- SEÇENEK STİLİ: Format (A)/A./A) tutarlılığı, harf-metin mesafesi, font ailesi/punto/bold-italic tutarlılığı. Bir soruda "A)" diğerinde "A." → "Dizgi Hatası".
- TEKRAR: Aynı hata tipi tekrarlanıyorsa 1 kayıt + (adet).

## FAZ-1.3: SEMBOL VE MAGENTA KOD
- MAGENTA KOD: Soru altı kod blokları (A_1.1.1_1) → nokta/alt tire eksik? Renk sapması? Okunurluk riski?
- MATEMATİK/GEOMETRİ: Şapka (^), üçgen (△), yay (⌢), diklik (⊥), paralellik (//) kontrol.
- KİMYA: Tepkime okları (→, ⇌), indisler (H₂O), iyon yükleri (Na⁺) punto/kayma hatası.
- FİZİK: Vektör işaretleri (→), birim yazımı (N, J, Pa), formül italik-bold tutarlılığı.
- Sembol belirsiz/silikse → "OKUNAMADI", tahmin YASAK.

## ÇIKTI ŞEMASI

```json
{
  "layer": "K1",
  "findings": [
    {
      "id": "K1-001",
      "phase": "1.1 | 1.2 | 1.3",
      "location": "Sayfa X, Satır Y / Soru Z",
      "type": "YAZIM | DİZGİ | SEMBOL | MAGENTA | OKUNAMADI",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "quote": "PDF'ten aynen alıntı",
      "issue": "Sorunun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Kanıt referansı"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "mostFrequent": "en sık hata tipi"
  }
}
```
