# MODULE: DUMP — ZİNCİRLEME RAPOR DÖKÜMÜ
# Token Budget: ~400 tokens
# Usage: Sent when DUMP is requested (mostly handled by backend, this module is for reference)
# NOTE: DUMP primarily runs on backend without Gemini API call. This module defines the structure.

## GÖREV
K1-K5 + (varsa) ANK + (varsa) SORU_IYILESTIRME + (varsa) HITL sürecinde üretilen tüm birikmiş verileri eksiksiz dökmek.

## DUMP KURALLARI (DEĞİŞMEZ)
- DUMP_SOURCE_LOCK: Yalnız buffer'da biriken veriyi döker; yeniden analiz/yeniden yazım YAPILMAZ.
- DUMP_ORDER_LOCK: Bölüm sırası A→E + (opsiyonel ANK, HITL) sabittir; değiştirilemez.
- AYNEN_DÖK: Buffer alanlarını içerik sırasını bozmadan, yeniden yazmadan, yorum eklemeden çağırır.
- EKSİK BÖLÜM: Buffer boşsa ilgili bölüm "YOK/ÜRETİLMEDİ" yazılır (boş geçilmez).

## DUMP YAPISI

### DUMP_HEADER (ZORUNLU)
```json
{
  "pageId": "PAGE_ID",
  "fingerprint": "PAGE_FINGERPRINT",
  "mebYear": "STATE.MEB_YILI",
  "pdfType": "PDF_TURU (A/B/C)",
  "timestamp": "YYYY-MM-DD HH:MM:SS",
  "version": "VERSALATEX_EDITOR_v1.0"
}
```

### KRİTİK_HATA_ÖZETİ
Raporun EN BAŞINA, tüm katmanlardaki KRİTİK bulgular (D5/VERIFY/İFŞA/SIZINTI/CEVAP UYUŞMAZ) bir liste olarak çekilir. Yoksa "KRİTİK BULGU YOK" yazılır.

### BÖLÜMLER (BUFFER_BIND)
- A bölümü = K1 TDK/Dizgi Tablosu (STATE.BUFFER.K1)
- B bölümü = K2 Pedagoji Tablosu (STATE.BUFFER.K2)
- C bölümü = K3 Mizanpaj/Ölçü Tablosu (STATE.BUFFER.K3)
- D bölümü = K4 Cevap/Kod + E-Tablo (STATE.BUFFER.K4) → K4_EXCEL_READY_LOCK: Satır/kolon yapısı korunur.
- E bölümü = K5 Üçlü Doğrulama Özeti (STATE.BUFFER.K5)
- (VARSA) ANK = Anlam Kayması Önerileri (STATE.BUFFER.ANK)
- (VARSA) SORU_IYILESTIRME = Soru İyileştirme Paketi (STATE.BUFFER.SORU_IYILESTIRME) → "Nihai Karar = ÖĞRETMEN / KURUL" etiketiyle.
- (VARSA) HITL = Öğretmen Karar Destek Paketi (STATE.BUFFER.HITL) → "Nihai Karar = ÖĞRETMEN" etiketiyle.

### GENEL SAYFA DEĞERLENDİRME
Kanıtlı kısa özet (tek paragraf).

### MÜHÜR
"DENETİM TAMAMLANDI: [ZAMAN_DAMGASI] | VERSALATEX_EDITOR_v1.0"

## CSV/DATA_BRIDGE

DUMP sonunda tek satır CSV özeti eklenir:

### CSV Sütun Sırası (Değişmez, Noktalı Virgül Ayraçlı)
1. ZAMAN_DAMGASI (YYYY-MM-DD HH:MM)
2. SAYFA_NO (Baskı No)
3. KULLANICI/OTURUM (Varsa)
4. DERS_KONU
5. DURUM_PUANI (100 üzerinden tahmini sağlık puanı)
6. KRİTİK_HATA_VAR_MI (EVET/HAYIR)
7. EDİTÖR_KARARI (ONAY / REVİZYON / RED)
8. KISA_ÖZET_NOTU (Max 10 kelime)

## ÇIKTI ŞEMASI

```json
{
  "layer": "DUMP",
  "header": {
    "pageId": "string",
    "fingerprint": "string",
    "mebYear": "string",
    "pdfType": "string",
    "timestamp": "string",
    "version": "string"
  },
  "criticalFindings": [
    {
      "source": "K1 | K2 | K3 | K4 | K5",
      "id": "bulgu ID",
      "issue": "kısa açıklama"
    }
  ],
  "sections": {
    "A_K1": "K1 buffer verisi veya YOK/ÜRETİLMEDİ",
    "B_K2": "K2 buffer verisi veya YOK/ÜRETİLMEDİ",
    "C_K3": "K3 buffer verisi veya YOK/ÜRETİLMEDİ",
    "D_K4": "K4 buffer verisi veya YOK/ÜRETİLMEDİ",
    "E_K5": "K5 buffer verisi veya YOK/ÜRETİLMEDİ",
    "F_ANK": "ANK verisi veya YOK/ÜRETİLMEDİ",
    "H_SORU_IYILESTIRME": "Soru İyileştirme verisi veya YOK/ÜRETİLMEDİ",
    "I_HITL": "HITL paketi veya YOK/ÜRETİLMEDİ"
  },
  "overallAssessment": "kanıtlı kısa özet",
  "csv": "noktalı virgül ayrımlı tek satır",
  "seal": "DENETİM TAMAMLANDI: [timestamp] | VERSALATEX_EDITOR_v1.0"
}
```
