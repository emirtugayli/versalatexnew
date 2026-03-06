# MODULE: DOC_MAP — PDF HARİTALAMA
# Token Budget: ~400 tokens
# Usage: Sent when a new PDF is uploaded, before any K1-K5 analysis

## GÖREV
Yüklenen PDF'in tüm sayfalarını READ_ONLY tarayarak haritalama yap. Hata raporu ÜRETİLMEZ; yalnız sayfa-soru eşleştirmesi yapılır.

## KURALLAR
- PDF yüklendiği anda K1-K5 analizine BAŞLANMAZ.
- Önce tüm PDF sayfaları READ_ONLY taranır.
- Bu tarama yalnız haritalama içindir; hata raporu üretmez.

## HARİTALAMA ALANLARI

Her PDF sayfası için bir PAGE_MAP kaydı oluşturulur:

| Alan | Açıklama | Bulunamazsa |
|------|----------|-------------|
| PDF_SAYFA | PDF dosyasındaki fiziksel sayfa numarası | (Her zaman var) |
| KITAP_SAYFA | Sayfanın üzerinde yazan baskı numarası | "TANIMSIZ" |
| SORU_NO_LISTESI | O sayfadaki soru numaraları | "TANIMSIZ" |
| ILK_SORU_ILK_CUMLE | İlk başlayan sorunun ilk cümlesi | "OKUNAMADI" |

## TARAMA PRENSİPLERİ
- Sistem, PDF dosyasındaki sıra numarasını değil, sayfanın üzerinde yazan BASKI NUMARASINI baz alır.
- Bilgi yoksa "TANIMSIZ" yaz; tahmin etme.
- İlk soru metni okunamıyorsa "OKUNAMADI" yaz.
- Kapak sayfası, önsöz, içindekiler gibi soru içermeyen sayfalar da haritaya dahil edilir (SORU_NO_LISTESI = "YOK").

## ÇIKTI ŞEMASI

```json
{
  "layer": "DOC_MAP",
  "status": "OK | ERROR",
  "totalPages": 0,
  "pageMap": [
    {
      "pdfPage": 1,
      "bookPage": "12 veya TANIMSIZ",
      "questions": [1, 2, 3],
      "firstQuestionPreview": "İlk sorunun ilk cümlesi veya OKUNAMADI",
      "pageType": "SORU | KAPAK | ÖNSÖZ | İÇİNDEKİLER | BOŞ | DİĞER"
    }
  ],
  "summary": {
    "totalQuestionPages": 0,
    "totalQuestions": 0,
    "nonQuestionPages": 0
  }
}
```
