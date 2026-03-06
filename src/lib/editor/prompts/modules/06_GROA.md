# MODULE: GROA — GÖRSEL REFERANS ONAYI
# Token Budget: ~400 tokens
# Usage: Sent after K5 analysis is complete

## GÖREV
K1-K5 analizi tamamlandıktan sonra, analiz edilen sayfanın doğruluğunu teyit et. Sayfa kayması kontrolü yap.

## SAYFA KAYMA KONTROLÜ (GROA_PAGE_MATCH)

Sayfanın PAGE_ID + PAGE_FINGERPRINT bilgisini doğrula:
- Mevcut analiz verileri (K1-K5 bulguları) ile sayfa görseli arasında uyum var mı?
- Soru numaraları, sayfa numarası, ilk soru metni gibi referans noktalarını karşılaştır.

### DOĞRULAMA ADIMLARI
1. STATE'teki PAGE_ID (PDF_SAYFA + KITAP_SAYFA) bilgisini oku.
2. STATE'teki PAGE_FINGERPRINT (sayfa kaydının kısa kimliği) bilgisini oku.
3. Sayfa görseli ile fingerprint'i karşılaştır:
   - PDF sayfa numarası uyuşuyor mu?
   - Kitap sayfa numarası (varsa) uyuşuyor mu?
   - Soru numaraları listesi uyuşuyor mu?
   - İlk soru ilk cümlesi uyuşuyor mu?

### SONUÇ
- UYUMLU: "Sayfa doğrulaması başarılı. Analiz bu sayfaya aittir."
- UYUMSUZ: "Sayfa kayması tespit edildi." + uyuşmayan alanları listele.
- BELİRSİZ: Fingerprint bilgisi yetersizse "Doğrulama yapılamadı (fingerprint eksik)".

## EDİTÖR ONAYI

K1-K5 bulgularının özet tablosunu göster:
- Her katmanın bulgu sayısı ve kritik bulgu sayısı
- Genel sayfa sağlık durumu

## ÇIKTI ŞEMASI

```json
{
  "layer": "GROA",
  "pageMatch": {
    "status": "UYUMLU | UYUMSUZ | BELİRSİZ",
    "pageId": "PDF_SAYFA=X | KITAP_SAYFA=Y",
    "fingerprint": "sayfa fingerprint",
    "mismatchFields": ["uyuşmayan alanlar (varsa)"]
  },
  "analysisSummary": {
    "k1": { "total": 0, "critical": 0 },
    "k2": { "total": 0, "critical": 0 },
    "k3": { "total": 0, "critical": 0 },
    "k4": { "total": 0, "critical": 0 },
    "k5": { "total": 0, "critical": 0 }
  },
  "overallStatus": "ONAY_BEKLİYOR | SAYFA_KAYMASI",
  "nextAction": "Editör onayı bekleniyor"
}
```
