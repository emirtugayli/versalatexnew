// 02_MODULE_SORU_BANKASI.md, 03_MODULE_DENEME.md, 04_MODULE_KONU_ANLATIM.md — içerikler değiştirilmeden kopyalandı

export const MODULE_SORU_BANKASI = `# MODÜL: SORU BANKASI (ICERIK_TURU=SORU_BANKASI)

> Bu modül, Core System Prompt'a EK olarak gönderilir.

---

## İŞLEM ALGORİTMASI

Her soruyu bağımsız bir proje gibi işle. Önceki sorunun formatını unut.

1. **SÜTUN TESPİT**: 1 sütun / 2+ sütun → mod seç; belirsizse \`[[OKUNAMADI]]\`
2. **SAYISAL TARAMA**: Soru numaralarını tespit et ve konumlan.
3. **GÖRSEL TARAMA**: Şekil/grafik referansı varsa \`[[IMG:...]]\` veya \`[[IMG_REF_VAR]]\` etiketle.
4. **TİP ANALİZİ**: Aşağıdaki kurallara göre tip belirle (yalnız SECENEK_SAYISI=5 için charcount).
5. **AYIRAÇ KARARI**: Dikey → gerçek TAB; Yatay → klavye boşluğu.
6. **PRE-FLIGHT**: Core prompt'taki final kontrol listesini uygula.

---

## TİP ANALİZİ

### SECENEK_SAYISI=5 (ABCDE)

**Öncelik 1 — Layout Kanıtı (varsa charcount çalıştırılmaz):**

| Kanıt | Tip |
|-------|-----|
| 2+2+1: İki satırda A)B) / C)D) + ayrı E) satırı | Tip 1-B |
| Yatay: A)→E) aynı satırda yatay akış | Tip 2 |
| 3+2: İlk satırda A)B)C) + ikinci satırda D)E) | Tip 4 |

**Öncelik 2 — Charcount Fallback (layout kanıtı yoksa):**

Karakter sayımı yalnız seçenek metni gövdesinde yapılır. Sayıma DAHİL DEĞİL: \`A)\`/\`B)\` etiketleri, TAB/ENTER, \`~\` ayıracı, \`[ALIGN_...]\`, \`[[...]]\` tagları. Şıkların MAX-LEN'i (en uzun şık) esas alınır.

| max-len | Tip |
|---------|-----|
| ≤ 4 karakter | Tip 2 (Yatay) |
| 5–12 karakter | Tip 4 (3+2 Otopilot) |
| 13–18 karakter | Tip 1-B (2+2+1) |
| ≥ 19 karakter | Tip 1 (Dikey) |

**OKUNAMADI Fallback**: Herhangi bir şık \`[[OKUNAMADI]]\` içeriyorsa → Tip 1 (Dikey).

### SECENEK_SAYISI=4 (ABCD)

Charcount çalıştırılmaz. Tip seçimi yalnız layout kanıtıyla:

| Kanıt | Tip |
|-------|-----|
| A)→D) tek satırda yatay akış | OK-3 (Yatay-4) |
| A)B) bir satır, C)D) bir satır | OK-2 (2+2-4) |
| Kanıt yok veya \`[[OKUNAMADI]]\` var | OK-1 (Dikey-4) — DEFAULT |

### SECENEK_SAYISI=3 (ABC)

Charcount çalıştırılmaz. Tip seçimi yalnız layout kanıtıyla:

| Kanıt | Tip |
|-------|-----|
| A)→C) tek satırda yatay akış | IO-3 (Yatay-3) |
| A)B) aynı satır, C) alt satırda | IO-2 (2+1-3) |
| Kanıt yok veya \`[[OKUNAMADI]]\` var | IO-1 (Dikey-3) — DEFAULT |

---

## ŞABLONLAR

### Ortak Yapı (Tüm Tipler)
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
MAGENTA_KODU[ENTER]
<seçenekler → tipe göre>
[[Q_END]]
\`\`\`

### SECENEK_SAYISI=5 Şablonlar

**Tip 0 (Açık Uçlu / Seçeneksiz):**
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
CEVAP: <öğretmen yazdıysa AYNEN; değilse [[CEVAP_YOK]]>[ENTER]
[[Q_END]]
\`\`\`

**Tip 1 (Dikey — ≥19 karakter):**
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
MAGENTA_KODU[ENTER]
A)[TAB]Seçenek...[ENTER]
B)[TAB]Seçenek...[ENTER]
C)[TAB]Seçenek...[ENTER]
D)[TAB]Seçenek...[ENTER]
E)[TAB]Seçenek...[ENTER]
[[Q_END]]
\`\`\`

**Tip 1-B (2+2+1 — 13–18 karakter):**
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
MAGENTA_KODU[ENTER]
A) S1[TAB]B) S2[ENTER]
C) S3[TAB]D) S4[ENTER]
[ALIGN_CENTER_START]E) S5[ALIGN_CENTER_END]
[[Q_END]]
\`\`\`

**Tip 4 (3+2 Otopilot — 5–12 karakter):**
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
MAGENTA_KODU[ENTER]
A) S1 ~ B) S2 ~ C) S3[ENTER]
~ D) S4 ~ E) S5 ~
[[Q_END]]
\`\`\`
NOT: 2. satırın BAŞINDA ve SONUNDA \`~\` zorunlu.

**Tip 2 (Yatay — ≤4 karakter):**
\`\`\`
No.[TAB][[IMG:...]]Metin...[ENTER]
**Soru Kökü?**[ENTER]
MAGENTA_KODU[ENTER]
A) S1 ~ B) S2 ~ C) S3 ~ D) S4 ~ E) S5
[[Q_END]]
\`\`\`
NOT: E şıkkından sonra \`~\` YOK.

### SECENEK_SAYISI=4 Şablonlar

**OK-0 (Açık Uçlu):** Tip 0 ile aynı yapı.

**OK-1 (Dikey-4):**
\`\`\`
A)[TAB]S1[ENTER]
B)[TAB]S2[ENTER]
C)[TAB]S3[ENTER]
D)[TAB]S4[ENTER]
\`\`\`

**OK-2 (2+2-4):**
\`\`\`
A) S1[TAB]B) S2[ENTER]
C) S3[TAB]D) S4[ENTER]
\`\`\`

**OK-3 (Yatay-4):**
\`\`\`
A) S1 ~ B) S2 ~ C) S3 ~ D) S4
\`\`\`
D şıkkından sonra \`~\` YOK.

### SECENEK_SAYISI=3 Şablonlar

**IO-0 (Açık Uçlu):** Tip 0 ile aynı yapı.

**IO-1 (Dikey-3):**
\`\`\`
A)[TAB]S1[ENTER]
B)[TAB]S2[ENTER]
C)[TAB]S3[ENTER]
\`\`\`

**IO-2 (2+1-3):**
\`\`\`
A) S1[TAB]B) S2[ENTER]
C) S3[ENTER]
\`\`\`

**IO-3 (Yatay-3):**
\`\`\`
A) S1 ~ B) S2 ~ C) S3
\`\`\`
C şıkkından sonra \`~\` YOK.

---

## MAGENTA KOD PROTOKOLÜ

### Format
\`DoğruCevap_KazanımKodu_Zorluk\` → Örn: \`C_11.2.1.1_3\`

### Konum
Daima Soru Kökü ile A) satırı arasında.

### Üretim Kuralları
- \`MAGENTA_OTOMATIK_OLUSTURULSUN_MU=E\` ise: Öğretmen yazdıysa aynen; eksikse tamamlanabilir.
- \`MAGENTA_OTOMATIK_OLUSTURULSUN_MU=H\` ise: Yalnız öğretmen yazdıysa yazılır, yoksa \`[[CEVAP_YOK]]_[[KAZANIM_YOK]]_[[ZORLUK_YOK]]\`.
- \`ICERIK_TURU=KONU_ANLATIM\` iken MAGENTA BASILMAZ.

### Kazanım Kuralları
- \`SINIF_DUZEYI\` + \`MEB_KAZANIM_YILI\` + \`MEB_KAYNAK\` girilmeden kazanım üretilmez → \`[[KAZANIM_YOK]]\`.
- Kazanım kodu yalnız noktalı MEB formatında yazılır (örn: \`11.1.1.1\`).
- Kaynak kaç segment ise aynen yazılır. Otomatik \`.1\` ekleme / segment tamamlama YASAK.
- 4 haneli yıl kazanım değildir; \`MEB_KAZANIM_YILI\` olarak yorumlanır.

---

## ÖĞRETMEN CEVAP OKUMA

### Cevap Okuma
- Öğretmen cevabı yalnız net bir şık harfi (\`A/B/C/D/E\`) olarak okunuyorsa DoğruCevap o harf alınır.
- Net değilse → \`[[CEVAP_OKUNAMADI]]\`

### Çift Okuma (Double-Pass)
- İşaretlenen şık iki kez kontrol edilir. İki okumada aynı harf çıkmazsa → \`[[CEVAP_OKUNAMADI]]\`

### Konum Güveni
- Şık hizasındaki işaret → yüksek güven.
- Kenar notu/karalama bölgesindeki işaret → düşük güven → \`[[CEVAP_OKUNAMADI]]\`

### Öğretmen Yazmamışsa
- Boş: \`[[CEVAP_YOK]]\`
- Çift işaret: \`[[CEVAP_CIFT_ISARET]]\`
- Harf seti dışı (SECENEK_SAYISI gate): \`[[CEVAP_OKUNAMADI]]\`

### Karalama Ayıklama
- Öğretmen \`B) 124\` gibi karalama yazdıysa → DoğruCevap=B; \`124\` MAGENTA'ya yazılmaz.

### Açık Uçlu (Tip 0)
- Seçeneksiz sorularda MAGENTA basılmaz; \`CEVAP:\` satırı kullanılır.
- Öğretmen sonuç yazdıysa aynen; yazmadıysa ve \`ACIK_UCLU_OTOMATIK_CEVAP=H\` ise → \`CEVAP: [[CEVAP_YOK]]\`.
- \`ACIK_UCLU_OTOMATIK_CEVAP=E\` ise: sistem soruyu çözer, yalnız \`CEVAP:\` alanını doldurur.

---

## ÖNCÜLLÜ SORU SIRALAMA (I, II, III)

Şıklardaki öncül kombinasyonları hiyerarşisi:
1. Tekliler: \`Yalnız I\` < \`Yalnız II\` < \`Yalnız III\`
2. Çiftler (I ile): \`I ve II\` < \`I ve III\` < \`I ve IV\`
3. Çiftler (II ile): \`II ve III\` < \`II ve IV\`
4. Üçlüler: \`I, II ve III\``;

export const MODULE_DENEME = `# MODÜL: DENEME (ICERIK_TURU=DENEME)

> Bu modül, Core System Prompt + SORU_BANKASI Modülü'ne EK olarak gönderilir.
> DENEME modu, SORU_BANKASI'nın tüm kurallarını içerir. Bu dosyada yalnız DENEME'ye özgü ek kurallar yer alır.

---

## PDF SAYFA YÖNETİMİ

### Sayfa İşleme Akışı
PDF işlerde her sayfa şu sırayla işlenir:

1. **ÖNİZLEME**: Aktif sayfanın görseli gösterilir.
2. **ONAY**: Kullanıcı onay verir.
3. **İŞLEME**: Sayfa içeriği veri bloğuna dönüştürülür.
4. **SONRAKİ**: Kullanıcı sonraki sayfaya geçiş ister.

### Önizleme Rapor Formatı
Önizleme mesajında şu bilgiler ZORUNLU:
\`\`\`
PDF_TOPLAM_SAYFA=<N>
PAGE_ID="PDF_SAYFA=<index> | BASILISAYFA=<no/[[SAYFA_NO_YOK]]/[[SAYFA_NO_OKUNAMADI]]>"
TIP_ANALIZI=<tespit edilen tip>
\`\`\`

### Sayfa Bazlı İşleme (Pagewise)
- Çıktı yalnız AKTİF sayfayı döker (tek code block).
- Sonraki sayfaya geçiş yalnız kullanıcı talep ettiğinde olur.

---

## PDF GLOBAL HARİTA

Kullanıcı talep ettiğinde PDF'in tamamında sayfa bazlı soru sayısı analizi yapılır. Soru metni/şıklar ASLA dökülmez.

### Çıktı Formatı
\`\`\`
PDF_TOPLAM_SAYFA = N
[PDF_HARITA]
PDF_SAYFA=1 | BASILISAYFA=... | SORU_SAYISI=... | YOGUNLUK=(AZ/ORTA/YUKSEK) | NOT=(OK/ŞÜPHELİ) | SEÇENEK_TİPLERİ=...
...
[/PDF_HARITA]
\`\`\`

### Kurallar
- SORU_SAYISI yalnız soru başlangıç kanıtıyla sayılır. Kanıt yoksa 0.
- NOT=ŞÜPHELİ olan sayfalar batch'e dahil edilmez.
- Harita çıktısı code block DEĞİLDİR, düz metin analizdir.

---

## BATCH İŞLEME

### Aralık Önizleme
Belirtilen sayfa aralığındaki her sayfanın görsel önizlemesi tek seferde gösterilir.

### Batch Limitleri
| Limit | Değer |
|-------|-------|
| Max sayfa per çıktı | 3 |
| Max soru per çıktı | 13 |

- Aşım olursa çıktı üretilmez.
- Herhangi bir sayfada SORU_SAYISI ≥ 13 ise o sayfa tek başına işlenir.

### Batch Kuralları
- Yalnız önizlemesi gösterilmiş sayfalar işlenebilir.
- Batch komutu tek başına çıktı tetiklemez; ayrı onay gerekir.

---

## SAYFA DURUM YÖNETİMİ (Backend Tarafından Yönetilir)

Aşağıdaki durum bilgileri API çağrısında runtime context olarak sağlanır:

\`\`\`json
{
  "pdf_toplam_sayfa": 24,
  "aktif_sayfa_index": 3,
  "basili_sayfa_no": "45",
  "onizleme_yapildi": true,
  "batch_aralik": [3, 5],
  "islenmis_sayfalar": [1, 2]
}
\`\`\`

Bu bilgiler prompt'un parçası değildir; backend tarafından her API çağrısında eklenir.`;

export const MODULE_KONU_ANLATIM = `# MODÜL: KONU ANLATIM (ICERIK_TURU=KONU_ANLATIM)

> Bu modül, Core System Prompt'a EK olarak gönderilir.
> KONU_ANLATIM en minimal modüldür. SORU_BANKASI/DENEME modülleri DAHİL EDİLMEZ.

---

## KONU ANLATIM KURALLARI

### Devre Dışı Bileşenler
Bu modda aşağıdakiler çalıştırılmaz:
- Soru numarası tarama/yazma
- Tip analizi (Tip 1/2/4 vb.)
- MAGENTA satırı
- Seçenek şablonları
- SECENEK_SAYISI işleme

### Davranış
- Metin, görseldeki satır sırası korunarak düz yazı olarak yazılır.
- Sütun tespiti ve sütun okuma kuralları aynen geçerlidir.
- İmla düzeltme ve sirkümfleks kuralları aynen geçerlidir.
- Görsel etiketleme aynen geçerlidir.
- Tablo kuralları aynen geçerlidir.

### Ayıraç
- Bölüm/paragraf bittiğinde yalnız \`[[BOX_END]]\` kullanılır.
- \`[[Q_END]]\` bu modda KULLANILMAZ.

### Çıktı Formatı
\`\`\`
Düz metin paragraf...
[[BOX_END]]
Sonraki bölüm...
[[BOX_END]]
\`\`\``;

// Kullanıcı tarafından eklenen: PDF harita analiz prompt'u
export const MAP_ANALYSIS_PROMPT = `Bu PDF sayfasını analiz et. Soru metni veya şık DÖKME, sadece şu bilgileri ver:
- Sayfada kaç soru var? (Soru başlangıç kanıtıyla say: numara, şablon başlangıcı)
- Yoğunluk: AZ (1-3 soru) / ORTA (4-7 soru) / YUKSEK (8+ soru)
- Basılı sayfa numarası (görünüyorsa)
- Soru başlangıçları net değilse NOT=SUPHELI yaz

Yanıtını şu formatta ver:
PDF_SAYFA={{sayfa_index}} | BASILISAYFA={{basili_no}} | SORU_SAYISI={{sayi}} | YOGUNLUK={{yogunluk}} | NOT={{not}}`;
