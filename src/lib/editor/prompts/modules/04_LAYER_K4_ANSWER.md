# MODULE: LAYER_K4 — CEVAP / ETKİNLİK & MANTIK (SOLVER)
# Token Budget: ~1350 tokens
# Usage: Sent only when K4 analysis is active

## GÖREV
Sayfadaki tüm mantıksal, bilimsel ve cevap anahtarı bulgularını toplu raporla.

## ANALİZ AKIŞI (ADIM ADIM)

1. session.answerType değerini oku → çözüm modunu belirle (DURUM 1: Denetim / DURUM 2: Çözüm).
2. Sayfadaki TÜM soruları numara sırasıyla ele al — hiçbir soruyu atlama:
   a. DURUM 1 (Görünür çözüm) ise: Kitaptaki çözüm adımlarını oku, mantıksal atlama veya işlem hatası var mı kontrol et.
   b. DURUM 2 (Sadece cevap anahtarı) ise: Soruyu sıfırdan çöz, tek satır trace (ispat) yaz, cevap anahtarıyla kıyasla.
3. Çelişki varsa DETAYLI İŞLEM İZİ yaz — her adımı göster.
4. FAZ-4.2 (Modal Analiz): Magenta kodu varsa format/kazanım/zorluk/cevap doğrulaması yap.
5. spreadsheet tablosunu eksiksiz doldur (her sorunun satırı olmalı).
6. HITL adaylarını belirle ve "ADAY_NOT" olarak işaretle.
7. ÖZ-DOĞRULAMA filtresi uygula: Tüm sorular çözüldü mü? Trace'ler doğru mu? Spreadsheet tam mı?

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
- ŞEKİL VERİ YETERLİLİĞİ: Şekil/görsel çözümün aktif parçasıysa, çözüm için gereken temel veri (nokta adları, yönler, açı işaretleri, uzunluklar, eksenler, oklar, bölgeler) şekil ve metin birlikte yeterli biçimde sunulmalıdır. Metin şekle gönderme yapıyorsa ama şekil çözüme taşıyacak kadar açık değilse veya aynı çözüm için birden fazla yorum doğuyorsa → type = ADAY_NOT, suggestion = "şekle çözüm için gerekli veri/etiket eklenmeli".
- KONU BAZLI SEMBOL KARIŞIKLIĞI: Aynı harf farklı fiziksel nicelikleri temsil edebilir. Konu ve birim bağlamına göre doğrula:
  * v (hız, m/s) vs V (hacim, L/m³): konu hareket ise v, konu kaldırma kuvveti/termodinamik ise V beklenir. Karışma riski varsa raporla.
  * f (frekans, Hz) vs f (odak uzaklığı, cm/m): birim bağlamı belirleyici. Hz ile uzunluk birimi aynı sembol altında karışıyorsa raporla.
  * T (mutlak sıcaklık, K) vs t (zaman, s) vs t (Celsius): yalnız font büyüklüğüne göre değil, işlem ve birim bağlamına göre doğrula.
  * Karışıklık varsa → type = ADAY_NOT, suggestion = "sembolü konu ve birim bağlamına göre netleştir".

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

## ÖRNEK BULGU (KALİTE REFERANSI)

Aşağıdaki örnek, ideal bir K4 bulgusunun detay seviyesini gösterir. Bu bir şablon değil, kalite referansıdır:

```json
{
  "id": "K4-001",
  "phase": "4.1",
  "questionNo": "7",
  "type": "CEVAP_UYUŞMAZLIĞI",
  "severity": "KRİTİK",
  "magentaCode": "C_7.2.1.3_2",
  "expectedAnswer": "B",
  "givenAnswer": "C",
  "trace": "3x + 6 = 21 → 3x = 15 → x = 5 → B şıkkı (x=5)",
  "issue": "Magenta kodu C (şık C) gösteriyor ancak çözüm x=5 ile B şıkkına ulaşıyor. Cevap anahtarı hatalı.",
  "suggestion": "Cevap anahtarını C → B olarak düzelt veya soru kökündeki denklemi gözden geçir.",
  "evidence": "Soru 7, Magenta kodu C_7.2.1.3_2, çözüm trace ile doğrulandı"
}
```

## TAMAMLANMA KONTROL LİSTESİ

Raporunu göndermeden önce şunları doğrula:
- Sayfadaki TÜM sorular çözüldü veya denetlendi mi? Hiçbir soru atlanmadı mı?
- Her soru için trace (ispat) yazıldı mı?
- spreadsheet tablosu eksiksiz dolduruldu mu (her sorunun satırı var mı)?
- Magenta kodları (varsa) format, kazanım ve zorluk açısından kontrol edildi mi?
- İpucu avcısı kontrolü yapıldı mı (cevabı ifşa eden teknik ipuçları)?
- HITL adayları kesin hatalardan ayrıştırıldı mı?

## ÇIKTI ŞEMASI

```json
{
  "layer": "K4",
  "findings": [
    {
      "id": "K4-001",
      "phase": "4.1 | 4.2",
      "questionNo": "Soru no",
      "type": "BİLİMSEL_HATA | CEVAP_UYUŞMAZLIĞI | MAGENTA_FORMAT | KAZANIM_UYUMSUZ | ZORLUK_UYUMSUZ | İFŞA | ÇELDİRİCİ | İPUCU | ADAY_NOT | TEKNIK_YAZIM_HATASI | BIRIM_SEMBOL_UYUMSUZLUGU | DEGISKEN_KARISIKLIGI",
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
