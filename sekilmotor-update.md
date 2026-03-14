# Şekil Motoru — Büyük Güncelleme Notları (v2.0)

> **Hedef:** Yayınevlerinin kitap görseli üretim sürecini uçtan uca destekleyen, karakter tutarlılığı sağlayan, baskı kalitesinde çıktı üreten profesyonel bir görsel motoru.

---

## MEVCUT DURUM ANALİZİ

### Şu an sahip olduğumuz:
- 22 önceden tanımlanmış stil (5 kategori: TECHNICAL, ILLUSTRATION, CHARACTER, SCENE, ARTISTIC)
- 6 aşamalı pipeline: Analiz → Kompozisyon → Varyant Seçimi → Render → Değerlendirme → GROA
- Gemini 3.1 Flash Image Preview ile görsel üretim
- Pedagojik değerlendirme ve cevap sızması kontrolü
- Tek seferde tek görsel üretimi
- Session bazlı çalışma

### Ana sorunlar:
1. **Karakter tutarlılığı yok** — Aynı karakter farklı görsellerde farklı görünüyor
2. **Stil tutarsızlığı** — Aynı stil seçilse bile sonuçlar arasında farklar oluşabiliyor
3. **Baskı altyapısı eksik** — DPI, CMYK, bleed gibi baskı gereksinimleri karşılanmıyor
4. **Kitap düzeyinde proje yönetimi yok** — Her görsel bağımsız, bir kitabın parçası olarak yönetilemiyor
5. **Toplu üretim yok** — Her görsel tek tek üretiliyor
6. **Referans görsel sistemi yok** — Gemini'nin referans görsel desteği kullanılmıyor

---

## GÜNCELLEME PLANI

---

### 1. KARAKTER MOTORU (Character Engine) — EN KRİTİK

**Sorun:** Bir kitapta "Ahmet tost yerken" ve "Ahmet koşarken" gibi farklı sahnelerde aynı karakterin görsel olarak tutarlı olması gerekiyor. Şu an bu mümkün değil.

**Çözüm: Karakter Kartı (Character Sheet) + Gemini Referans Görsel Sistemi**

#### 1.1 Karakter Tanımlama Paneli
Kullanıcının karakter bilgilerini girdiği yeni bir panel:

```
Karakter Adı: Ahmet
Yaş Aralığı: 8-10
Cinsiyet: Erkek
Saç: Kısa, kıvırcık, kahverengi (#8B6F47)
Göz: Ela
Ten: Buğday (#D2A679)
Boy: Kısa (3.5 baş oranı)
Kıyafet: Mavi tişört (#4A90D9), gri şort, beyaz spor ayakkabı
Ayırt Edici Özellik: Sağ yanağında ben, kırmızı sırt çantası
Kişilik: Neşeli, meraklı
```

#### 1.2 Avatar Oluşturucu (Character Sheet Generator)
Karakter tanımından otomatik karakter kartı üretimi:

- **Ön görünüm** (nötr duruş)
- **3/4 görünüm** (derinlik algısı)
- **Profil görünüm** (yüz hatları)
- **İfade sayfası** (4-6 yüz ifadesi: mutlu, üzgün, şaşkın, kızgın, düşünceli)
- **Renk paleti** (karakter için sabit HEX renk kodları)

Bu karakter kartı Gemini'ye referans görsel olarak gönderilecek.

#### 1.3 Karakter Kütüphanesi
- Her proje için karakter listesi
- Karakterler projeler arasında paylaşılabilir
- Karakter kartları veritabanında saklanır
- Her görsel üretiminde seçilen karakterlerin referans görselleri otomatik olarak Gemini'ye gönderilir

#### 1.4 Teknik Uygulama
- **Gemini 3.1 Flash Image Preview** zaten 4 karakter referans görseli destekliyor
- Her `generateSekilImage()` çağrısında seçili karakterlerin referans görselleri eklenir
- Prompt şablonu 3 katmana ayrılır:
  ```
  [KARAKTER TANIMLARI — sabit, değişmez]
  [SAHNE AÇIKLAMASI — her görselde değişir]
  [STİL TANIMLARI — kitap boyunca sabit]
  ```
- Karakter limiti: Sahne başına max 4 karakter (Gemini referans görsel limiti)

#### 1.5 Veritabanı Değişiklikleri
```prisma
model SekilCharacter {
  id              String   @id @default(cuid())
  projectId       String
  project         SekilProject @relation(fields: [projectId])
  name            String
  description     Json     // Karakter tanımları (yaş, saç, göz, vb.)
  sheetImages     Json     // Karakter kartı görselleri (base64)
  colorPalette    Json     // HEX renk kodları
  promptFragment  String   // Gemini için sabit karakter prompt parçası
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

#### 1.6 UI Bileşenleri
- `CharacterPanel.tsx` — Karakter oluşturma/düzenleme formu
- `CharacterSheetGenerator.tsx` — Karakter kartı üretim UI'ı
- `CharacterLibrary.tsx` — Karakter listesi ve seçim galerisi
- `CharacterSelector.tsx` — Sahne için karakter seçim bileşeni (multi-select, max 4)

---

### 2. STİL TUTARLILIĞI SİSTEMİ (Style Lock)

**Sorun:** Aynı stil seçilse bile görseller arasında stil farkları oluşabiliyor.

**Çözüm: Stil Kilidi + Stil Referans Görseli + Kitap Stil Profili**

#### 2.1 Stil Profili (Style Bible)
Her kitap projesi için oluşturulan sabit stil tanımı:

```
Stil Adı: "Sıcak Suluboya"
Ana Palet: #FFD93D, #6BCB77, #4D96FF, #FF6B6B, #C9B1FF
Çizgi Kalınlığı: Orta, yumuşak kenarlar
Gölgelendirme: Yumuşak gradyan, sert gölge yok
Arka Plan: Krem kağıt dokusu
Doku: Suluboya darbesi görünür
İlham: Beatrix Potter tarzı
```

#### 2.2 Stil Referans Görseli
- Kitabın ilk üretilen ve onaylanan görseli "referans görsel" olarak işaretlenebilir
- Sonraki tüm üretimlerde bu referans görsel Gemini'ye stil referansı olarak gönderilir
- Bu, Gemini'nin aynı estetik çizgiyi korumasını sağlar

#### 2.3 Negatif Prompt Kütüphanesi
Her stil için "olmaması gerekenler" tanımlanır:
```
NEGATİF: fotogerçekçi, 3D render, sert ışık, koyu gölge,
anime, farklı çizim stili, metin, filigran
```

#### 2.4 Mevcut Stil Sistemi İyileştirmeleri
- 22 stilin token_set_en değerleri daha detaylı ve tutarlı hale getirilmeli
- Her stile negatif prompt eklenmeli
- Her stile örnek referans görseli eklenmeli (stil örneklerini kendi üretip kaydedeceğiz)
- Kullanıcı özel stil oluşturabilmeli (mevcut USER_PROMPT genişletilecek)

#### 2.5 Teknik Uygulama
- `renderPipeline.ts`'e negatif prompt desteği eklenmeli
- Stil referans görseli `generateSekilImage()` çağrısına dahil edilmeli
- Proje bazlı stil profili veritabanına kaydedilmeli

---

### 3. KİTAP PROJESİ YÖNETİMİ (Book Project Manager)

**Sorun:** Görseller birbirinden bağımsız üretiliyor, bir kitabın parçası olarak organize edilemiyor.

**Çözüm: Kitap → Bölüm → Sayfa hiyerarşisi**

#### 3.1 Kitap Projesi Yapısı
```
Kitap: "Ahmet'in Maceraları"
├── Stil Profili: Sıcak Suluboya
├── Karakterler: [Ahmet, Zeynep, Köpek Boncuk]
├── Bölüm 1: "Parkta Bir Gün"
│   ├── Sayfa 3: Ahmet parkta koşuyor (onaylandı ✓)
│   ├── Sayfa 5: Ahmet Zeynep ile tanışıyor (üretildi, beklemede)
│   └── Sayfa 8: Ahmet ve Boncuk oynuyor (taslak)
├── Bölüm 2: "Okuldaki Sürpriz"
│   ├── Sayfa 12: Sınıfta derste (taslak)
│   └── ...
└── Baskı Ayarları: 300 DPI, CMYK, 3mm bleed
```

#### 3.2 Sayfa Durumları
- **Taslak** — Prompt girildi, henüz üretilmedi
- **Üretildi** — Görsel üretildi, inceleme bekliyor
- **Revizyon** — Düzeltme istendi
- **Onaylandı** — Baskıya hazır
- **Dışa Aktarıldı** — Baskı dosyası oluşturuldu

#### 3.3 Veritabanı
```prisma
model SekilBook {
  id            String   @id @default(cuid())
  projectId     String
  project       SekilProject @relation(fields: [projectId])
  title         String
  styleProfileId String?
  printConfig   Json     // DPI, color space, bleed, trim
  characters    SekilCharacter[]
  chapters      SekilChapter[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model SekilChapter {
  id        String @id @default(cuid())
  bookId    String
  book      SekilBook @relation(fields: [bookId])
  title     String
  order     Int
  pages     SekilPage[]
}

model SekilPage {
  id            String @id @default(cuid())
  chapterId     String
  chapter       SekilChapter @relation(fields: [chapterId])
  pageNumber    Int
  prompt        String
  characters    Json     // Sayfadaki karakter ID'leri
  status        String   // draft, generated, revision, approved, exported
  sessionId     String?  // Bağlı Sekil session
  session       SekilSession? @relation(fields: [sessionId])
  notes         String?  // Editör notları
}
```

---

### 4. BASKI KALİTESİ ALTYAPISI (Print Pipeline)

**Sorun:** Mevcut sistem ekran gösterimi için optimize. Baskı kalitesi gereksinimleri (DPI, CMYK, bleed) karşılanmıyor.

#### 4.1 Baskı Ayarları Paneli
```
Çözünürlük: 300 DPI (baskı standardı)
Renk Uzayı: CMYK (baskı) / RGB (ekran)
Taşma Payı (Bleed): 3mm / 5mm / Özel
Kesim Alanı (Trim): A4 / A5 / B5 / Özel (mm)
Dosya Formatı: TIFF (baskı) / PNG (ekran) / PDF
```

#### 4.2 Çözünürlük Yükseltme (Upscaling)
- Gemini çıktısı genellikle 1024x1024 veya 1536x1536
- Baskı için 300 DPI'da A4 boyut = 2480x3508 piksel gerekir
- **Real-ESRGAN** veya benzeri AI upscaler entegrasyonu
- Alternatif: Gemini'nin daha büyük çıktı boyutu destekleyen modellerini kullanma

#### 4.3 CMYK Dönüşümü
- RGB → CMYK renk uzayı dönüşümü
- ICC profil desteği (ISO Coated v2, US Web Coated SWOP)
- Renk dönüşüm önizleme (soft proofing)

#### 4.4 Taşma Payı ve Kesim İşaretleri
- Otomatik bleed alanı ekleme
- Crop mark / trim mark oluşturma
- Güvenli alan (safe zone) gösterimi

#### 4.5 Toplu Dışa Aktarım
- Tüm kitabın onaylanmış görselleri tek seferde export
- Her sayfa için ayrı dosya veya tek PDF
- Print-ready PDF oluşturma (PDF/X-4 standardı)

---

### 5. TOPLU ÜRETİM ve KUYRUK SİSTEMİ (Batch Generation)

**Sorun:** Her görsel tek tek üretiliyor. Bir kitap için 20-30 görsel üretmek çok zaman alıyor.

#### 5.1 Toplu Üretim Modu
- Kitaptaki tüm taslak sayfalar için prompt'lar hazırlanır
- "Toplu Üret" butonu ile sıraya alınır
- Arka planda sırayla üretilir
- Kullanıcı gerçek zamanlı ilerleme takibi yapabilir

#### 5.2 Kuyruk Yönetimi
```
Kuyruk Durumu:
[✓] Sayfa 3 — Ahmet parkta koşuyor (tamamlandı)
[▶] Sayfa 5 — Ahmet Zeynep ile tanışıyor (üretiliyor...)
[◻] Sayfa 8 — Ahmet ve Boncuk oynuyor (sırada)
[◻] Sayfa 12 — Sınıfta derste (sırada)
```

#### 5.3 Otomatik Karakter Enjeksiyonu
- Her sayfa için hangi karakterlerin olduğu zaten tanımlı
- Toplu üretimde her sayfanın prompt'una ilgili karakter referansları otomatik eklenir
- Stil profili tüm sayfalara otomatik uygulanır

#### 5.4 Teknik Uygulama
- BullMQ veya benzeri kuyruk sistemi
- WebSocket ile gerçek zamanlı ilerleme bildirimi
- Rate limiting (Gemini API limitlerine uygun)
- Hata durumunda otomatik yeniden deneme

---

### 6. VARYANT ve VERSİYON YÖNETİMİ (Version Control)

**Sorun:** Bir görselin farklı versiyonları arasında karşılaştırma yapılamıyor.

#### 6.1 Yan Yana Karşılaştırma
- Aynı sayfanın farklı versiyonları yan yana gösterilebilir
- Sürükle-bırak karşılaştırma (slider comparison)
- Versiyon geçmişi zaman çizelgesi

#### 6.2 Varyant Galerisi
- Her sayfa için 3-5 varyant üretilebilir
- Varyantlar galeri görünümünde karşılaştırılabilir
- En beğenilen varyant "seçili" olarak işaretlenebilir
- Seçilmeyen varyantlar referans olarak saklanabilir

#### 6.3 Revizyon Notları
- Her versiyon için editör notu eklenebilir
- "Ahmet'in saçı daha kısa olmalı" gibi notlarla revizyon talep edilebilir
- Revizyon notu prompt'a otomatik eklenir

---

### 7. GELİŞMİŞ PROMPT MİMARİSİ (Advanced Prompt System)

**Sorun:** Mevcut prompt sistemi tek katmanlı. Karakter, stil ve sahne bilgileri karışıyor.

#### 7.1 Katmanlı Prompt Mimarisi
```
KATMAN 1 — KARAKTER KİMLİĞİ (sabit)
  "Bu görselde Ahmet var. Ahmet 8 yaşında, kısa kıvırcık
   kahverengi saçlı, ela gözlü, mavi tişörtlü bir çocuk..."
  + [Karakter referans görselleri x3-4]

KATMAN 2 — STİL KİMLİĞİ (kitap boyunca sabit)
  "Yumuşak suluboya tekniği, krem kağıt dokusu, pastel renkler,
   Beatrix Potter estetiği, sert gölge yok..."
  + [Stil referans görseli x1]
  + [Negatif prompt]

KATMAN 3 — SAHNE AÇIKLAMASI (her görselde değişir)
  "Ahmet parkta çimlerin üzerinde oturuyor, elinde bir sandviç
   var, karşısında Boncuk isimli köpeği kuyruk sallıyor..."

KATMAN 4 — TEKNİK AYARLAR (otomatik)
  Perspektif kilidi, oran, arka plan, yazı politikası...
```

#### 7.2 Prompt Şablon Sistemi
- Sık kullanılan sahne türleri için hazır şablonlar
- "Sınıf içi sahne", "Dış mekan macera", "Ev ortamı" gibi kategoriler
- Şablon + karakter + stil = hızlı üretim

#### 7.3 Mevcut renderPipeline.ts Güncellemesi
- `compileInternalPrompt()` fonksiyonu katmanlı yapıya dönüştürülecek
- Karakter prompt parçası otomatik enjekte edilecek
- Stil referans görseli desteği eklenecek
- Negatif prompt desteği eklenecek

---

### 8. GEMİNİ ENTEGRASYONU GÜNCELLEMELERİ

#### 8.1 Referans Görsel Desteği
Mevcut `geminiImageClient.ts` güncellenmeli:

```typescript
// Mevcut: Sadece prompt gönderiliyor
generateSekilImage(prompt: string)

// Yeni: Prompt + referans görseller gönderilecek
generateSekilImage(prompt: string, options: {
  characterRefs?: { image: Buffer; description: string }[]  // max 4
  styleRef?: { image: Buffer; description: string }         // max 1
  aspectRatio?: '1:1' | '16:9' | '9:16' | '3:4' | '4:3'
})
```

#### 8.2 Model Seçimi
- **Karakter kartı üretimi:** Gemini 3.1 Flash Image Preview (referans görsel desteği)
- **Kitap görseli üretimi:** Gemini 3.1 Flash Image Preview (referans + stil)
- **Yüksek kalite finalizasyon:** Imagen 4 (mevcutsa) veya upscale pipeline

#### 8.3 Çoklu Tur Desteği (Multi-Turn)
- Bir sayfanın görseli üretildikten sonra "Bu görselde Ahmet'in saçını daha kısa yap" gibi iteratif düzeltme
- Gemini'nin multi-turn conversation özelliği kullanılacak
- Her düzeltme bir versiyon olarak kaydedilecek

#### 8.4 En Boy Oranı Desteği
Mevcut sistemde aspect ratio tam olarak Gemini'ye iletilmiyor. Güncellenecek:
- Kitap boyutuna göre otomatik en boy oranı
- Tam sayfa, yarım sayfa, spot illüstrasyon seçenekleri
- Özel boyut desteği

---

### 9. KULLANICI DENEYİMİ İYİLEŞTİRMELERİ (UX)

#### 9.1 Kitap Çalışma Alanı (Book Workspace)
- Sol panel: Sayfa listesi (thumbnail'larla)
- Orta panel: Aktif sayfa düzenleyici
- Sağ panel: Karakter/stil/ayarlar
- Sayfalar arası hızlı geçiş
- Drag-and-drop sayfa sıralama

#### 9.2 İlerleme ve Durum Gösterimi
- Her sayfa için durum rozeti (taslak/üretildi/onaylandı)
- Kitap tamamlanma yüzdesi
- Toplu üretim ilerleme çubuğu

#### 9.3 Karşılaştırma Modu
- İki görseli yan yana karşılaştırma
- Slider ile geçiş
- Overlay (üst üste) karşılaştırma

#### 9.4 Hızlı İşlemler
- Bir görseli beğenip "Aynı stilde devam et" butonu
- "Bu karakteri diğer sahnelere uygula" toplu işlem
- "Tüm görselleri bu stile güncelle" toplu revizyon

---

### 10. VERİTABANI ŞEMA GÜNCELLEMELERİ

#### 10.1 Yeni Modeller
```prisma
// Karakter tanımı
model SekilCharacter {
  id              String   @id @default(cuid())
  projectId       String
  project         SekilProject @relation(fields: [projectId])
  name            String
  ageRange        String?
  gender          String?
  physicalTraits  Json     // saç, göz, ten, boy vb.
  clothing        Json     // kıyafet detayları
  accessories     Json     // aksesuar listesi
  personality     String?
  sheetFront      Bytes?   // Ön görünüm görseli
  sheetThreeQ     Bytes?   // 3/4 görünüm
  sheetProfile    Bytes?   // Profil görünüm
  sheetExpressions Bytes?  // İfade sayfası
  colorPalette    Json     // HEX renk kodları
  promptFragment  String   @db.Text  // Sabit karakter prompt parçası
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  books           SekilBook[]
  pages           SekilPage[]
}

// Kitap projesi
model SekilBook {
  id              String   @id @default(cuid())
  projectId       String
  project         SekilProject @relation(fields: [projectId])
  title           String
  description     String?
  styleProfileId  String?  @unique
  styleProfile    SekilStyleProfile? @relation(fields: [styleProfileId])
  printConfig     Json?    // DPI, renk uzayı, bleed, trim boyutları
  characters      SekilCharacter[]
  chapters        SekilChapter[]
  status          String   @default("draft") // draft, in_progress, review, completed
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

// Bölüm
model SekilChapter {
  id        String @id @default(cuid())
  bookId    String
  book      SekilBook @relation(fields: [bookId])
  title     String
  order     Int
  pages     SekilPage[]
}

// Sayfa
model SekilPage {
  id            String   @id @default(cuid())
  chapterId     String
  chapter       SekilChapter @relation(fields: [chapterId])
  pageNumber    Int
  prompt        String   @db.Text
  characterIds  Json     // Bu sayfadaki karakter ID'leri
  status        String   @default("draft")
  sessionId     String?  @unique
  session       SekilSession? @relation(fields: [sessionId])
  notes         String?  @db.Text
  versions      SekilPageVersion[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

// Sayfa versiyonu
model SekilPageVersion {
  id            String   @id @default(cuid())
  pageId        String
  page          SekilPage @relation(fields: [pageId])
  versionNumber Int
  imageData     Bytes
  imageMimeType String
  prompt        String   @db.Text
  evalScore     String?
  revisionNote  String?
  selected      Boolean  @default(false)
  createdAt     DateTime @default(now())
}

// Özel stil profili
model SekilStyleProfile {
  id              String   @id @default(cuid())
  projectId       String
  project         SekilProject @relation(fields: [projectId])
  name            String
  baseStyleId     String?  // Temel alınan sistem stili
  colorPalette    Json     // Ana renk paleti
  lineWeight      String   // ince, orta, kalın
  shadingStyle    String   // düz, gradyan, çapraz çizgi
  backgroundStyle String   // detaylı, minimal, beyaz
  texture         String   // kağıt doku, temiz dijital, grenli
  styleTokens     String   @db.Text  // Gemini'ye gönderilecek stil token seti
  negativeTokens  String   @db.Text  // Negatif prompt
  referenceImage  Bytes?   // Stil referans görseli
  book            SekilBook?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

#### 10.2 Mevcut Model Güncellemeleri
```prisma
// SekilSession'a eklenecek alanlar:
model SekilSession {
  // ... mevcut alanlar
  bookPageId      String?  // Bağlı kitap sayfası
  characterIds    Json?    // Bu session'daki karakter ID'leri
  styleProfileId  String?  // Kullanılan özel stil profili
}
```

---

### 11. API ENDPOINT'LERİ

#### 11.1 Karakter API'leri
```
POST   /api/sekil/characters              — Yeni karakter oluştur
GET    /api/sekil/characters?projectId=x   — Proje karakterlerini listele
GET    /api/sekil/characters/[id]          — Karakter detayı
PATCH  /api/sekil/characters/[id]          — Karakter güncelle
DELETE /api/sekil/characters/[id]          — Karakter sil
POST   /api/sekil/characters/[id]/generate-sheet  — Karakter kartı üret
```

#### 11.2 Kitap API'leri
```
POST   /api/sekil/books                    — Yeni kitap oluştur
GET    /api/sekil/books?projectId=x        — Proje kitaplarını listele
GET    /api/sekil/books/[id]               — Kitap detayı (bölümler + sayfalar)
PATCH  /api/sekil/books/[id]               — Kitap güncelle
DELETE /api/sekil/books/[id]               — Kitap sil
```

#### 11.3 Bölüm ve Sayfa API'leri
```
POST   /api/sekil/books/[id]/chapters      — Bölüm ekle
PATCH  /api/sekil/chapters/[id]            — Bölüm güncelle
POST   /api/sekil/chapters/[id]/pages      — Sayfa ekle
PATCH  /api/sekil/pages/[id]               — Sayfa güncelle (prompt, durum, notlar)
POST   /api/sekil/pages/[id]/generate      — Sayfa görseli üret
POST   /api/sekil/pages/[id]/regenerate    — Revizyon ile yeniden üret
```

#### 11.4 Toplu İşlem API'leri
```
POST   /api/sekil/books/[id]/batch-generate — Toplu görsel üretimi başlat
GET    /api/sekil/books/[id]/batch-status   — Toplu üretim durumu
POST   /api/sekil/books/[id]/export         — Baskı dosyaları dışa aktar
```

#### 11.5 Stil Profili API'leri
```
POST   /api/sekil/style-profiles           — Özel stil profili oluştur
GET    /api/sekil/style-profiles?projectId=x — Stil profillerini listele
PATCH  /api/sekil/style-profiles/[id]      — Stil profili güncelle
POST   /api/sekil/style-profiles/[id]/set-reference — Stil referans görseli ata
```

---

### 12. ÖNCELİK SIRASI ve UYGULAMA AŞAMALARI

#### Aşama 1 — Temel Karakter Sistemi (En Yüksek Öncelik)
1. Veritabanı: SekilCharacter modeli
2. API: Karakter CRUD endpoint'leri
3. UI: CharacterPanel + CharacterLibrary
4. Gemini: Referans görsel desteği (geminiImageClient.ts güncellemesi)
5. Pipeline: renderPipeline.ts katmanlı prompt mimarisi
6. UI: CharacterSelector (sahne için karakter seçimi)
7. Karakter kartı üretici (generate-sheet endpoint)

#### Aşama 2 — Stil Tutarlılığı
1. Stil profili veritabanı modeli
2. Negatif prompt desteği
3. Stil referans görseli sistemi
4. Mevcut 22 stilin token set iyileştirmesi
5. Özel stil oluşturma UI'ı

#### Aşama 3 — Kitap Proje Yönetimi
1. Veritabanı: Book, Chapter, Page modelleri
2. API: Kitap/Bölüm/Sayfa CRUD
3. UI: Kitap çalışma alanı (BookWorkspace)
4. Sayfa durum yönetimi
5. Versiyon takibi

#### Aşama 4 — Baskı Altyapısı
1. DPI ve boyut ayarları
2. Upscaling pipeline
3. CMYK dönüşümü
4. Bleed ve trim mark desteği
5. PDF/X-4 export

#### Aşama 5 — Toplu Üretim
1. Kuyruk sistemi (BullMQ)
2. WebSocket ilerleme bildirimi
3. Toplu üretim UI
4. Hata yönetimi ve yeniden deneme

#### Aşama 6 — İleri Düzey Özellikler
1. Multi-turn düzeltme (iteratif revizyon)
2. Yan yana karşılaştırma
3. Varyant galerisi
4. Prompt şablon kütüphanesi
5. Toplu stil güncelleme

---

### 13. MEVCUT DOSYA DEĞİŞİKLİKLERİ ÖZETİ

| Dosya | Değişiklik Türü | Açıklama |
|-------|----------------|----------|
| `prisma/schema.prisma` | Güncelleme | Yeni modeller (Character, Book, Chapter, Page, PageVersion, StyleProfile) |
| `src/lib/sekil/types/index.ts` | Güncelleme | Yeni tipler ve interface'ler |
| `src/lib/sekil/services/geminiImageClient.ts` | Güncelleme | Referans görsel desteği |
| `src/lib/sekil/services/renderPipeline.ts` | Güncelleme | Katmanlı prompt mimarisi |
| `src/lib/sekil/config/styles.ts` | Güncelleme | Negatif prompt, referans görseller |
| `src/store/sekilStore.ts` | Güncelleme | Karakter ve kitap state'leri |
| `src/components/sekil/SekilStudio.tsx` | Güncelleme | Karakter seçim entegrasyonu |
| `src/components/sekil/CharacterPanel.tsx` | **Yeni** | Karakter oluşturma/düzenleme |
| `src/components/sekil/CharacterLibrary.tsx` | **Yeni** | Karakter galerisi |
| `src/components/sekil/CharacterSelector.tsx` | **Yeni** | Sahne karakter seçici |
| `src/components/sekil/CharacterSheetGenerator.tsx` | **Yeni** | Karakter kartı üretimi |
| `src/components/sekil/BookWorkspace.tsx` | **Yeni** | Kitap çalışma alanı |
| `src/components/sekil/PageList.tsx` | **Yeni** | Sayfa listesi ve durum |
| `src/components/sekil/StyleProfileEditor.tsx` | **Yeni** | Özel stil profili editörü |
| `src/components/sekil/BatchProgress.tsx` | **Yeni** | Toplu üretim ilerleme |
| `src/components/sekil/VersionCompare.tsx` | **Yeni** | Versiyon karşılaştırma |
| `src/components/sekil/PrintSettings.tsx` | **Yeni** | Baskı ayarları paneli |
| `src/app/api/sekil/characters/` | **Yeni** | Karakter API route'ları |
| `src/app/api/sekil/books/` | **Yeni** | Kitap API route'ları |
| `src/app/api/sekil/chapters/` | **Yeni** | Bölüm API route'ları |
| `src/app/api/sekil/pages/` | **Yeni** | Sayfa API route'ları |
| `src/app/api/sekil/style-profiles/` | **Yeni** | Stil profili API route'ları |
| `src/app/api/sekil/batch/` | **Yeni** | Toplu üretim API route'ları |
| `src/lib/sekil/services/characterManager.ts` | **Yeni** | Karakter yönetim servisi |
| `src/lib/sekil/services/bookManager.ts` | **Yeni** | Kitap yönetim servisi |
| `src/lib/sekil/services/batchGenerator.ts` | **Yeni** | Toplu üretim servisi |
| `src/lib/sekil/services/printPipeline.ts` | **Yeni** | Baskı hazırlık servisi |
| `src/lib/sekil/prompts/modules/09_CHARACTER_INJECT.md` | **Yeni** | Karakter prompt modülü |

---

### 14. KRİTİK TEKNİK NOTLAR

1. **Gemini Referans Görsel Limiti:** Gemini 3.1 Flash Image Preview max 4 karakter referans + 10 nesne referans destekliyor. Bir sahnede 4'ten fazla karakter varsa, en önemli 4'ü referansla gönderilmeli, diğerleri sadece metin açıklamasıyla belirtilmeli.

2. **Karakter Kartı Kalitesi:** Karakter kartının kalitesi tüm sonuçları doğrudan etkiler. Bulanık veya düşük çözünürlüklü karakter kartları tutarsızlık yaratır. Karakter kartı üretiminde yüksek kalite zorunlu.

3. **Stil Drift Önleme:** Uzun kitaplarda (20+ sayfa) stil sapması olabilir. Her 5-10 görselde bir, ilk onaylanan görseli stil referansı olarak tekrar gönderme stratejisi uygulanmalı.

4. **Token Maliyeti:** Her görsele 3-4 karakter referansı + 1 stil referansı eklemek token maliyetini artırır. Kullanıcıya maliyet tahmini gösterilmeli.

5. **Baskı Renk Doğruluğu:** AI üretilen görsellerde CMYK dönüşümü sırasında renk kayması olabilir. ICC profil desteği ve soft proofing bu sorunu minimize eder.

6. **Mevcut Pipeline Uyumluluğu:** Yeni sistem mevcut 6 aşamalı pipeline'ı bozmadan üzerine inşa edilmeli. Karakter ve stil bilgileri render aşamasında pipeline'a enjekte edilecek.
