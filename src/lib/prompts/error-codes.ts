// 05_ERROR_CODES.md — içerik değiştirilmeden kopyalandı
export const ERROR_CODES_INSTRUCTION = `# HATA KODLARI SİSTEMİ (DUR → Yapılandırılmış Hatalar)

> Eski "DUR—*" mekanizmasının yerine geçer.
> LLM çıktısında hata tespit edildiğinde, code block yerine aşağıdaki JSON formatında hata döndürür.
> Backend bu JSON'ı parse eder ve kullanıcıya uygun UI mesajı gösterir.

---

## HATA RESPONSE FORMATI

LLM bir hata tespit ettiğinde, code block yerine şu formatı döndürür:

\`\`\`json
{
  "status": "ERROR",
  "code": "<HATA_KODU>",
  "category": "<KATEGORİ>",
  "severity": "BLOCKING | WARNING",
  "message": "<Türkçe açıklama>",
  "details": {
    "sayfa": null,
    "soru_no": null,
    "alan": null,
    "beklenen": null,
    "bulunan": null
  }
}
\`\`\`

Başarılı çıktılarda:
\`\`\`json
{
  "status": "OK",
  "page_id": "PDF_SAYFA=3 | BASILISAYFA=45",
  "soru_sayisi": 5,
  "tip_dagilimi": {"Tip1": 3, "Tip4": 2},
  "output": "<code block içeriği>"
}
\`\`\`

---

## HATA KATEGORİLERİ VE KODLARI

### Kategori: SETUP (Eksik/Hatalı Konfigürasyon)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`SETUP_EKSIK\` | BLOCKING | Zorunlu SETUP alanı eksik |
| \`SETUP_GECERSIZ\` | BLOCKING | SETUP alanı geçersiz değer içeriyor |
| \`SECENEK_SAYISI_UYUMSUZ\` | BLOCKING | Seçenek sayısı kademe ile uyumsuz |

### Kategori: KAYNAK (İçerik/Veri Sorunları)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`KAYNAK_EKSIK\` | BLOCKING | Aktif girdi kanıtı yok, içerik üretilemez |
| \`SAYFA_OKUNAMADI\` | BLOCKING | Sayfa içeriği okunamıyor |
| \`ONIZLEME_GEREKLI\` | BLOCKING | Sayfa önizlemesi yapılmadan işleme başlanamaz |

### Kategori: FORMAT (Çıktı Format Hataları)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`LATEX_TOKEN\` | BLOCKING | Çıktıda LaTeX tokeni tespit edildi |
| \`META_TOKEN\` | BLOCKING | Çıktıda cite/source/link tokeni tespit edildi |
| \`TEMPLATE_BLOCK_LEAK\` | BLOCKING | Yanlış şablon bloğundan sızıntı |
| \`SUBSUP_KACAK\` | BLOCKING | Unicode alt/üst simge kaldı |
| \`UNIT_POWER_CARET\` | BLOCKING | Birimde ^2/^3 kaldı |

### Kategori: MATEMATİK (Matematik/Sembol Hataları)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`MATH_ANGLE_FORMAT\` | BLOCKING | Açı formatı bozuk |
| \`MATH_SQRT_FORMAT\` | BLOCKING | Karekök ±/²/³ eşlemesi hatalı |
| \`DEGREE_KACAK\` | BLOCKING | Derece (°) tutarsızlığı |
| \`KIMYA_SYMBOL_KACAK\` | BLOCKING | Ok/sembol standardı hatalı |
| \`MATH_WHITESPACE\` | WARNING | Matematiksel ifadede fazla boşluk |
| \`MATH_CONFUSION\` | BLOCKING | °, ±/²/³, é/ë arasında karışma |
| \`DEGREE_SYMBOL_SUPHE\` | BLOCKING | ° sembolü net görünmüyor |

### Kategori: OKUMA (OCR/İçerik Okuma Sorunları)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`SUTUN_BELIRSIZ\` | BLOCKING | Sütun tespiti belirsiz |
| \`ETIKET_SIRASI_BELIRSIZ\` | BLOCKING | Etiket sırası belirlenemedi |
| \`ETIKET_BLOK_BELIRSIZ\` | BLOCKING | Etiket blok sınırı net değil |
| \`SUTUN_SIRA_IHLALI\` | BLOCKING | Sol sütun bitmeden sağdan sızıntı |
| \`BULLET_OCR_SUPHE\` | WARNING | Madde işareti / Romen rakamı belirsizliği |

### Kategori: CEVAP (Öğretmen Cevap Okuma)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`CEVAP_OKUNAMADI\` | WARNING | Öğretmen cevabı okunamadı |
| \`CEVAP_CIFT_ISARET\` | WARNING | Aynı soruda çift işaret |
| \`HARF_SETI_DISI\` | WARNING | Seçenek sayısı dışı harf |
| \`CEVAP_KAYMASI\` | BLOCKING | Soru sayısı / cevap sayısı tutarsız |

### Kategori: İMLA (Yazım Düzeltme)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`IMLA_KACAK\` | WARNING | Tek harf dışı düzeltme eğilimi tespit edildi |
| \`SIRKUMFLEKS_KACAK\` | WARNING | Whitelist dışı sirkümfleks düzeltme eğilimi |

### Kategori: BATCH (Toplu İşleme)

| Kod | Severity | Açıklama |
|-----|----------|----------|
| \`BATCH_LIMIT_SAYFA\` | BLOCKING | Sayfa limiti aşıldı (max 3) |
| \`BATCH_LIMIT_SORU\` | BLOCKING | Soru limiti aşıldı (max 13) |
| \`YOGUN_SAYFA\` | WARNING | Sayfada ≥13 soru, tek başına işlenmeli |`;
