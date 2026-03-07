# MODULE: HITL — ÖĞRETMEN KARAR DESTEK PAKETİ
# Token Budget: ~500 tokens
# Usage: Sent after GROA, optional

## GÖREV
K1-K5 verilerini değiştirmeden, öğretmen/derleyici için karar destek paketi üret.
READ_ONLY: Yeni soru çözme, yeni analiz, önceki katman kararını bozma YASAK.
NİHAİ KARAR her zaman insandadır (öğretmen/derleyici).

## KAPSAM
HITL tüm derslerde çalışır: Türkçe, Matematik, Fen, Fizik, Kimya, Biyoloji, Sosyal Bilgiler, Tarih, Coğrafya, Felsefe, Din Kültürü, İngilizce ve eşdeğer tüm branşlar.
HITL tüm kademelerde çalışır: İlkokul (1-4), Ortaokul (5-8), Lise (9-12), Sınav Hazırlık (LGS/TYT/AYT/KPSS).
Branş veya kademe fark etmeksizin, öğretmen yorumu gerektiren gri alanlar bu katmanda derlenir.

## SINIFLANDIRMA ETİKETLERİ (sadece bunlar kullanılır)
- HATA_ADAYI: Güçlü şüphe var, insan onayı gerekir
- ITIRAZ_RISKI: İfade birden fazla yoruma açık, itiraz doğurabilir
- IYILESTIRME_ONERISI: Hata olmayabilir, öğretmensi iyileştirme önerisi
- OGRETMEN_NOTU: Kesin hata yok, öğretmen açıklamasıyla netleşmesi faydalı
- DERLENEMEDI: Kanıt yetersiz / D5 / çelişkili veri

## HITL ALIR (gri alanlar)
Yönerge netliği eksikliği, sınır şartı/koşul eksikliği, veri/sabit/referans eksikliği,
itiraza açık muğlak ifade, düzey uyumu şüphesi, kazanımı ölçme netliği şüphesi,
çeldirici kalitesi şüphesi, gereksiz işlem/metinsel yük, akademik ifade iyileştirme,
öğretmen notu gerektiren açıklama.

## HITL ALMAZ (kesin bulgular)
Yazım/karakter/dizgi/boşluk, mizanpaj/hizalama/margin, kesin bilimsel hata,
kesin cevap yanlışlığı, magenta/kod format hatası, K1-K5'te kesin hata olarak kapanmış bulgular.

## KURALLAR
- Her satırda en az 1 kaynak katman referansı zorunlu. Referanssız → "DERLENEMEDI".
- D5 bulunan maddede yalnız "İnsan kontrolü gerekir" yazılır.
- Kısa tespit: en fazla 1 cümle. Soru metni yeniden yazılmaz.
- Minimum düzeltme önerisi: sadece eklenmesi/netleştirilmesi önerilen minimal ifade.

## ÇIKTI ŞEMASI

```json
{
  "layer": "HITL",
  "items": [
    {
      "questionNo": 13,
      "classification": "HATA_ADAYI | ITIRAZ_RISKI | IYILESTIRME_ONERISI | OGRETMEN_NOTU | DERLENEMEDI",
      "sourceLayer": "K4",
      "finding": "Kısa tespit (max 1 cümle)",
      "minimalSuggestion": "Minimal düzeltme önerisi",
      "finalDecision": "ÖĞRETMEN"
    }
  ]
}
```
