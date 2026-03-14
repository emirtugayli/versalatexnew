# Yapilan Guncellemeler — VersaLatex Sekil Motoru

**Baz Repo:** `goktuggunce/versalatex` (main)
**Guncellenmis Repo:** `emirtugayli/versalatexnew` (main)
**Tarih:** 2026-03-14
**Etkilenen Modul:** Sekil Motoru (Module 3 — Gorsel Uretim)

> Bu dosya, `goktuggunce/versalatex` reposundaki mevcut koda kiyasla yapilan
> tum degisiklikleri icerir. Merge islemi icin referans olarak kullanilabilir.

---

## OZET: Ne Degisti?

### Yeni Ozellikler (goktuggunce reposunda YOK)
1. **Karakter Sistemi** — Karakter olusturma, karakter karti (sheet) uretimi, Gemini'ye referans gorsel gonderme
2. **Stil Profili Sistemi** — Proje bazli stil biblesi (token'lar, negatif prompt, referans gorsel)
3. **Kitap Projesi Sistemi** — Kitap → Bolum → Sayfa hiyerarsisi, versiyon yonetimi
4. **Katmanli Prompt Mimarisi** — 4 katmanli prompt: [CHARACTERS] → [STYLE] → [SCENE] → [TECHNICAL]
5. **Negatif Prompt Destegi** — Stil kategorisine gore otomatik negatif prompt
6. **Gemini Referans Gorsel Entegrasyonu** — Karakter + stil referans gorsellerini multimodal olarak Gemini'ye gonderme
7. **Studio UX Iyilestirmeleri** — Sol panelde duzenlenebilir ayarlar, gorsel indirme, adim gostergesi

### Guncellenen Mevcut Dosyalar (goktuggunce reposundaki dosyalar)
8. **prisma/schema.prisma** — 7 yeni model + SekilSession/SekilProject guncellemeleri + MEB tablolari
9. **src/store/sekilStore.ts** — Karakter, stil profili state/action'lari + reset fonksiyonlari
10. **src/lib/sekil/types/index.ts** — 15+ yeni tip tanimi
11. **src/lib/sekil/services/geminiImageClient.ts** — Referans gorsel destegi
12. **src/lib/sekil/services/renderPipeline.ts** — 4 katmanli prompt + referans opsiyonlari
13. **src/lib/sekil/config/styles.ts** — Negatif prompt sistemi
14. **src/components/sekil/ActionBar.tsx** — characterIds gonderimi + adim gostergesi
15. **src/components/sekil/SekilStudio.tsx** — Sol panel yeniden tasarlandi
16. **src/components/sekil/RenderView.tsx** — Gorsel indirme
17. **src/components/sekil/CVPSelector.tsx** — Varyant degistirme iyilestirmesi
18. **src/components/sekil/AnalysisView.tsx** — Kucuk iyilestirmeler
19. **src/components/sekil/EvalPanel.tsx** — Kucuk iyilestirmeler
20. **src/components/sekil/GroaPanel.tsx** — Kucuk iyilestirmeler
21. **src/components/sekil/StilGallery.tsx** — Kucuk iyilestirmeler
22. **src/components/sekil/CompositionPanel.tsx** — StudioConfigPanel ile degistirildi (artik kullanilmiyor)

---

## YENI DOSYALAR (goktuggunce reposunda bulunmuyor)

### Servisler

| Dosya | Aciklama |
|-------|----------|
| `src/lib/sekil/services/characterManager.ts` | Karakter CRUD + sheet kayit + referans gorsel olusturma + prompt fragment |
| `src/lib/sekil/services/bookManager.ts` | Kitap/Bolum/Sayfa CRUD + versiyon yonetimi |
| `src/lib/sekil/services/styleProfileManager.ts` | Stil profili CRUD + referans gorsel |

### UI Bilesenleri

| Dosya | Aciklama |
|-------|----------|
| `src/components/sekil/StudioConfigPanel.tsx` | Eski `CompositionPanel` yerine gecti. Sol panelde tum ayarlar + karakter secici + stil profili |
| `src/components/sekil/CharacterPanel.tsx` | Karakter olusturma/duzenleme formu (fiziksel ozellikler, kiyafet, aksesuarlar) |
| `src/components/sekil/CharacterLibrary.tsx` | Karakter galerisi (thumbnail, sheet uretimi, duzenle/sil) |
| `src/components/sekil/CharacterSelector.tsx` | Sahne icin kompakt karakter secici (max 4, collapsible) |
| `src/components/sekil/StyleProfileEditor.tsx` | Stil profili yonetimi (renk paleti, cizgi, golgeleme, token'lar) |
| `src/components/sekil/BookWorkspace.tsx` | Kitap hiyerarsisi UI (kitap/bolum/sayfa, durum takibi) |

### API Route'lari

| Dosya | Metodlar |
|-------|----------|
| `src/app/api/sekil/sessions/[id]/config/route.ts` | PATCH — session config guncelleme + cascading reset |
| `src/app/api/sekil/characters/route.ts` | POST, GET — karakter olustur/listele |
| `src/app/api/sekil/characters/[id]/route.ts` | GET, PATCH, DELETE — tek karakter islemleri |
| `src/app/api/sekil/characters/[id]/generate-sheet/route.ts` | POST — Gemini ile 4 karakter karti gorseli uret |
| `src/app/api/sekil/style-profiles/route.ts` | POST, GET — stil profili olustur/listele |
| `src/app/api/sekil/style-profiles/[id]/route.ts` | GET, PATCH, DELETE — tek profil islemleri |
| `src/app/api/sekil/books/route.ts` | POST, GET — kitap olustur/listele |
| `src/app/api/sekil/books/[id]/route.ts` | GET, PATCH, DELETE — kitap islemleri + karakter ekleme/cikarma |
| `src/app/api/sekil/books/[id]/chapters/route.ts` | POST — bolum olustur |
| `src/app/api/sekil/chapters/[id]/route.ts` | PATCH, DELETE — bolum islemleri |
| `src/app/api/sekil/chapters/[id]/pages/route.ts` | POST — sayfa olustur |
| `src/app/api/sekil/pages/[id]/route.ts` | PATCH, DELETE — sayfa islemleri |
| `src/app/api/sekil/page-versions/[id]/route.ts` | PATCH — versiyon sec |

---

## GUNCELLENEN MEVCUT DOSYALAR (detayli)

### prisma/schema.prisma

**7 yeni model eklendi:**
```
SekilCharacter       — karakter verileri (fiziksel ozellikler, kiyafet, 4 sheet gorseli)
SekilBook            — kitap projesi (baslik, stil profili, baski ayarlari)
SekilBookCharacter   — kitap ↔ karakter many-to-many
SekilChapter         — bolum (sirali, kitaba bagli)
SekilPage            — sayfa (durum takibi, prompt, karakter listesi)
SekilPageVersion     — sayfa versiyonu (gorsel, eval skoru, revizyon notu)
SekilStyleProfile    — stil profili (token'lar, referans gorsel, renk paleti)
```

**SekilSession modeline yeni alanlar:**
```
styleProfileId  String?   — aktif stil profili referansi
characterIds    String?   — JSON: bu session'daki karakter ID listesi
bookPageId      String?   @unique — kitap sayfasina baglanma
styleProfile    relation  — SekilStyleProfile ile iliskisi
bookPage        relation  — SekilPage ile iliskisi
```

**SekilProject modeline yeni relation'lar:**
```
characters    SekilCharacter[]
books         SekilBook[]
styleProfiles SekilStyleProfile[]
```

**MEB tablolari eklendi (veritabaninda vardi, schema'ya tanimlandi):**
```
MebDers, MebKazanim, MebKonu, MebUnite
```

> NOT: `npx prisma db push` ile veritabanina uygulanmistir. Migration dosyasi yoktur.
> Kendi tarafinizda `npx prisma generate` calistirmaniz yeterlidir.

---

### src/lib/sekil/types/index.ts

**Yeni tipler:**
- `CharacterPhysicalTraits` — sac, goz rengi, ten, boy, ayirt edici ozellikler
- `CharacterClothing` — ust/alt/ayakkabi + renkler
- `SekilCharacterData` — tam karakter verisi (DB'den gelen)
- `CharacterCreateInput` — karakter olusturma input'u
- `CharacterReference` — Gemini referans gorseli `{ image: base64, description: string }`
- `SekilStyleProfileData` — tam stil profili verisi
- `StyleProfileCreateInput` — stil profili olusturma input'u
- `SekilBookData`, `SekilChapterData`, `SekilPageData`, `SekilPageVersionData`
- `PrintConfig` — baski ayarlari (DPI, renk uzayi, bleed, trim)
- `PageStatus`, `BookStatus` — durum literal tipleri
- `SekilImageGenerationOptions` — gorsel uretim opsiyonlari (karakter ref, stil ref, negatif prompt)
- `AssembledPrompt` — derlenmiş prompt (system + user)

**SekilSessionState'e eklenen alanlar:**
- `projectId: string | null`
- `styleProfileId: string | null`
- `characterIds: string | null`
- `bookPageId: string | null`

**StyleDefinition'a eklenen alan:**
- `negative_prompt_en?: string`

---

### src/lib/sekil/services/geminiImageClient.ts

**Degisiklik:** `generateSekilImage()` artik opsiyonel `options` parametresi aliyor.

```typescript
// ESKI (goktuggunce versiyonu)
export async function generateSekilImage(prompt: string): Promise<GeminiImageResult>

// YENI
export async function generateSekilImage(
  prompt: string,
  options?: SekilImageGenerationOptions
): Promise<GeminiImageResult>
```

**Yeni fonksiyon:** `buildContents(prompt, options)` — multimodal icerik olusturur:
- Max 4 karakter referans gorseli (`inlineData` olarak)
- Max 1 stil referans gorseli
- Negatif prompt → ana prompt'a eklenir
- Referans yoksa eskisi gibi sadece metin gonderir (geriye uyumlu)

---

### src/lib/sekil/services/renderPipeline.ts

**Degisiklik:** `compileInternalPrompt()` artik opsiyonel `characters` ve `styleProfile` parametreleri aliyor.

```typescript
// ESKI
compileInternalPrompt(session, analysisData, cvpData?)

// YENI
compileInternalPrompt(session, analysisData, cvpData?, characters?, styleProfile?)
```

**4 katmanli prompt olusturur:**
1. `[CHARACTERS]` — Karakter kimlikleri ve fiziksel tanimlari
2. `[STYLE]` — Stil token'lari, renk paleti, doku, negatif prompt
3. `[SCENE]` — Sahne aciklamasi, nesne yerlesimi, olcek
4. `[TECHNICAL]` — Boyut orani, yazi politikasi, layout

**Yeni fonksiyonlar:**
- `buildImageGenerationOptions(characters, styleProfile)` → `SekilImageGenerationOptions`
- `buildStyleTokens(session, styleProfile)` — styleProfile > session tokens > default

---

### src/lib/sekil/config/styles.ts

**Yeni:** `CATEGORY_NEGATIVE_PROMPTS` record — her stil kategorisi icin negatif prompt:
- TECHNICAL: "cartoon, anime, chibi, manga, watercolor, painterly, sketch..."
- ILLUSTRATION: "photographic, 3D render, realistic photo..."
- CHARACTER: "photographic, abstract, geometric, technical..."
- SCENE: "photographic, x-ray, cross-section, schematic..."
- ARTISTIC: "photographic, technical drawing, schematic..."

**Yeni fonksiyon:** `getStyleNegativePrompt(styleId)` — stil ID'ye gore negatif prompt doner

---

### src/store/sekilStore.ts

**Yeni state:**
```typescript
selectedCharacters: SekilCharacterData[]     // secili karakter objeleri
selectedCharacterIds: string[]               // secili karakter ID'leri
activeStyleProfile: SekilStyleProfileData | null  // aktif stil profili
```

**Yeni action'lar:**
```typescript
setSelectedCharacters(chars)     — karakter listesini set eder
setSelectedCharacterIds(ids)     — karakter ID listesini set eder
toggleCharacter(id)              — karakter secer/kaldirir (max 4 limit)
setActiveStyleProfile(profile)   — aktif stil profilini set eder
updateSessionConfig(updates)     — session config alanlarini gunceller
resetFromAnalyze()               — analysis + sonrasi temizler
resetFromRender()                — render + sonrasi temizler
```

---

### src/components/sekil/ActionBar.tsx

**Degisiklikler:**
- `selectedCharacterIds` store'dan alinir
- Render handler `characterIds`'i POST body'de gonderir
- `ANALYSIS_DONE` state'inde "Dogrudan Uret" butonu eklendi (CVP atlanir)
- Adim gostergesi eklendi: Analiz → Kompozisyon → Uretim → Degerlendirme → Dogrulama
- Buton etiketleri iyilestirildi

---

### src/components/sekil/SekilStudio.tsx

**Buyuk degisiklik:**
- Sol panel: `CompositionPanel` → `StudioConfigPanel` ile degistirildi
- Config summary bar tamamen kaldirildi
- Sag panel sirasi: **Render → Eval → GROA → CVP → Analysis** (gorsel en ustte)
- Her panel icin auto-scroll
- Hata cubugu: kirmizi arka plan + X kapatma butonu

---

### src/components/sekil/RenderView.tsx

- Indirme butonu eklendi (base64 → Blob → download)
- `sessionId` prop eklendi
- `max-h-[400px]` kisitlamasi kaldirildi

---

### src/components/sekil/CVPSelector.tsx

- Varyant secimi artik her zaman acik (ANALYZING/COMPOSING haric)
- Gorsel uretildikten sonra farkli varyant secildiginde reset + tekrar uretim akisi

---

### src/app/api/sekil/sessions/[id]/render/route.ts

- Veritabanindan karakterleri ve stil profilini yukler
- Katmanli prompt mimarisi kullanir (`compileInternalPrompt` ile)
- Referans gorsellerini `buildImageGenerationOptions` ile olusturur
- `generateSekilImage(prompt, options)` seklinde cagirir

---

## VERITABANI DURUMU

Veritabanina `npx prisma db push` ile uygulanmistir:
- 7 yeni Sekil tablosu olusturuldu
- SekilSession'a 3 yeni alan eklendi
- MEB tablolari korundu (schema'ya tanimlandi)

**Kendi tarafinizda yapmaniz gereken:**
```bash
npx prisma generate    # Prisma Client'i yeniden olustur
```

---

## MERGE REHBERI

### Cakisma olmasi beklenen dosyalar:
1. `prisma/schema.prisma` — Yeni modeller + MEB tablolari
2. `src/store/sekilStore.ts` — Yeni state/action'lar
3. `src/lib/sekil/types/index.ts` — Yeni tipler
4. `src/components/sekil/SekilStudio.tsx` — Sol panel degisikligi

### Cakisma OLMAMASI beklenen dosyalar (tamamen yeni):
- Tum `src/lib/sekil/services/character*.ts`, `bookManager.ts`, `styleProfileManager.ts`
- Tum `src/components/sekil/Character*.tsx`, `BookWorkspace.tsx`, `StyleProfileEditor.tsx`, `StudioConfigPanel.tsx`
- Tum `src/app/api/sekil/characters/*`, `books/*`, `chapters/*`, `pages/*`, `page-versions/*`, `style-profiles/*`

### Merge sonrasi:
```bash
npx prisma generate          # Prisma Client olustur
npx tsc --noEmit              # TypeScript build kontrol
npm run dev                   # Calistir ve test et
```

---

## TEST KONTROL LISTESI

1. Session olustur → studio'ya yonlendir → sol panelde tum ayarlari gor
2. Karakter olustur → fiziksel ozellikler gir → karakter karti uret
3. Sahneye max 4 karakter sec → render'da referans gorsel gonderimini dogrula
4. Stil profili olustur → temel stilden token doldurma
5. Kitap olustur → bolum ekle → sayfa ekle → durum takibi
6. Gorsel uretildikten sonra farkli varyant sec → tekrar uret
7. Katmanli prompt kontrolu: [CHARACTERS] + [STYLE] + [SCENE] + [TECHNICAL]
8. Dogrudan Uret butonunun CVP'yi atladigini dogrula
9. Uretilen gorseli indir
10. TypeScript build temiz gecsin (`npx tsc --noEmit`)
