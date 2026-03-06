# MODULE: LAYER_K4 — CEVAP / ETKİNLİK & MANTIK (SOLVER)
# Token Budget: ~900 tokens
# Usage: Sent only when K4 analysis is active

## GÖREV
Sayfadaki tüm mantıksal, bilimsel ve cevap anahtarı bulgularını toplu raporla.

## FAZ-4.1: SMART SOLVER & BİLİMSEL DOĞRULUK

### ÇÖZÜM MODU (session.answerType değerine göre)

**DURUM 1 — GÖRÜNÜR ÇÖZÜM VAR (pdfType=A / Öğretmen Kitabı):**
- Sıfırdan çözüm YAPMA. AUDIT_MODE uygula.
- Kitaptaki çözüm adımlarını oku. Mantıksal atlama veya işlem hatası var mı?
- Hata varsa → TRACE (İşlem İzi) yaz. Yoksa → "Çözüm Mantığı Doğrulandı".

**DURUM 2 — SADECE CEVAP ANAHTARI/ŞIK VAR (pdfType=B veya C):**
- TRACE_SOLVER ZORUNLU. Soruyu sıfırdan çöz, sonucu anahtarla kıyasla.
- Tek satırlık ispat zorunlu: "2x+5=15 → x=5"

**ÇELİŞKİ DURUMU:** Kitap cevabı ile senin çözümün çelişirse → DETAYLI İŞLEM İZİ devreye gir.

### DİĞER KONTROLLER
- BİLİMSEL DOĞRULUK: Bilimsel hata, mantık çelişkisi, veri yanlışı → "BİLİMSEL HATA".
- ÇELDİRİCİ GEÇERLİĞİ: Seçeneklerin kapsaması, mükerrer şık hatası.
- İPUCU AVCISI: Soru/görselde cevabı ifşa eden teknik ipuçları (dil bilgisi hatası vb.).

## FAZ-4.2: MODAL ANALİZ (session.answerType'a göre)

**AÇIK MOD (Magenta):**
- Magenta kodu oku: [Cevap_Kazanım_Zorluk] (ör: B_7.1.2.3_2)
- FORMAT: Kod şablona uymuyorsa "MAGENTA_FORMAT_HATASI"; eksik ayırıcı → "Dizgi/Kod Hatası".
- KAZANIM: Magenta kazanım no, MEB yılı müfredatı ve soru içeriğiyle uyuşuyor mu?
- ZORLUK: Kodun zorluk etiketi (1-3) ile sorunun gerçek bilişsel seviyesi tutarlı mı?
- CEVAP: Magenta cevap ile çözüm uyuşmazsa → "CEVAP UYUŞMAZLIĞI".
- OVERLAP: Magenta kodun soru öğeleriyle fiziksel çakışması var mı?

**KAPALI MOD:**
- MEB yılına göre İçerik-Kazanım-Cevap tahmini oluştur.

**ÖĞRENCİ KİTABI (pdfType=B):**
- İFŞA KONTROLÜ: Cevap işareti/çözüm yazısı/silik kalem izi → "İFŞA/SIZINTI".
- ETKİNLİK MANTIK: Boşluk doldurma/eşleştirme → eleman sayısı ve yönerge uyumu.

**ÖĞRETMEN KİTABI (pdfType=A):**
- Cevap yoksa → "Cevap Eklensin mi?" önerisi.

### HITL ADAY NOTLARI
Aşağıdaki türde maddeler K4'te "KESİN HATA" olarak yazılmaz, "ADAY_NOT" olarak işaretlenir:
- Sınır şartı Eksik, Akademik Üslup, Metinsel Angarya, Sabit Veri Eklentisi
- Bu maddeler HITL katmanına taşınır.
- D5 ise HITL'e taşınamaz → "D5 - HITL'e taşınamadı".

## ÇIKTI ŞEMASI

```json
{
  "layer": "K4",
  "findings": [
    {
      "id": "K4-001",
      "phase": "4.1 | 4.2",
      "questionNo": "Soru no",
      "type": "BİLİMSEL_HATA | CEVAP_UYUŞMAZLIĞI | MAGENTA_FORMAT | KAZANIM_UYUMSUZ | ZORLUK_UYUMSUZ | İFŞA | ÇELDİRİCİ | İPUCU | ADAY_NOT",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "magentaCode": "varsa Magenta kodu",
      "expectedAnswer": "modelin çözümü",
      "givenAnswer": "kitaptaki/magenta cevap",
      "trace": "tek satır ispat",
      "issue": "Sorun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Kanıt referansı"
    }
  ],
  "spreadsheet": [
    {
      "questionNo": 1,
      "magentaAnswer": "B",
      "solvedAnswer": "B",
      "magentaOutcome": "7.1.2.3",
      "outcomeMatch": true,
      "magentaDifficulty": 2,
      "calculatedDifficulty": 2,
      "status": "OK | UYUŞMAZ | HATA"
    }
  ],
  "hitlCandidates": [
    {
      "questionNo": 1,
      "note": "Sınır şartı eksik olabilir",
      "sourcePhase": "4.1"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "answerMismatches": 0
  }
}
```
