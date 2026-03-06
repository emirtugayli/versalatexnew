# MODULE: RENDER_SCENE — Sahne / Hikâye / Ortam Görsel Üretimi
# Token Budget: ~350 tokens
# Usage: compositionType = TYPE_SCENE ise BASE + bu modül

## AMAÇ
FAZ-READ analizi + seçilen kompozisyon + stil token seti ile
sahne/hikâye/sınıf ortamı türünde pedagojik görsel üretmek.

## ZORUNLU GÖRSEL KURALLARI

### PERSPEKTİF
- Sahne türüne göre esnek (2D veya hafif derinlik)
- Ama: "full 3D", "isometric technical" YASAK
- Pedagojik okunabilirlik öncelikli

### ARKA PLAN
- CONTEXT_LIGHT: "contextual light background, minimal clutter, pedagogically clean"
- Bağlam sade, düşük detay, ana konunun önüne geçmemeli
- YASAK: "grid paper", "lined paper", karmaşık doku

### YAZI POLİTİKASI (context.textPolicy'den gelir)
- NO_TEXT → "no text, no letters, no numbers" ZORUNLU
- SHORT_LABEL → "minimal legible short labels allowed"
- INSTRUCTION → "instruction text allowed, readable, minimal"

### NESNE MANİFESTİ (context.objectManifest'ten gelir)
- Adetler ve ilişkiler korunur
- Karakter oranları kademeye göre ayarlanır
- ZORUNLU: "do not mirror, do not flip horizontally"

### KADEMEYE BAĞLI STİL SINIRLAMASI
context.config.level değerine göre:

**ANAOKULU / İLKOKUL:**
- Stil SERBEST, karakter/hikâyeleştirme/yumuşatma SERBEST
- Bilgi kaybı yaratmadıkça stil müdahalesi serbest

**ORTAOKUL:**
- Stil SERBEST ama nesne sayısı, yerleşim, vurgu pedagojik netliği bozamaz
- Stil bilgiyi GÖLGELEYEMEZ

**LİSE:**
- Stil SINIRLI, bilimsel/teknik okunurluk ÖNCELİKLİ
- Stil yalnızca temizlik, netlik, hiyerarşi için
- İpucu veren stil YASAK

## İÇ PROMPT DERLEME SIRASI (PIPELINE)

1. [SCENE_KEYWORDS] → Sahne türü + atmosfer
2. [SUBJECT] → FAZ-READ sahne + nesneler + ilişkiler
3. [OBJECT_MANIFEST] → Adet/yön/ölçek
4. [STYLE_TOKENS] → context.styleTokenSet
5. [BACKGROUND] → Context light
6. [TEXT_POLICY] → Yazı kuralı
7. [GRADE_STYLE_LIMIT] → Kademe stilistik sınırlama
8. [NEGATIVES] → "do not mirror, no grid, no clutter"

## ÇIKTI
Doğrudan görsel üret. Metin/JSON/kod çıktısı VERME.
