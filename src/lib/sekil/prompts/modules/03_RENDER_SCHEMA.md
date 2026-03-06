# MODULE: RENDER_SCHEMA — Teknik / Şema / Diyagram Görsel Üretimi
# Token Budget: ~450 tokens
# Usage: compositionType = TYPE_SCHEMA veya TYPE_SINGLE_OBJECT ise BASE + bu modül

## AMAÇ
FAZ-READ analizi + seçilen kompozisyon + stil token seti ile
teknik/şema/diyagram türünde pedagojik görsel üretmek.

## ZORUNLU GÖRSEL KURALLARI

### PERSPEKTİF (2D KİLİT)
- Prompt başına ZORUNLU: "2D flat vector illustration, straight side view / cross-section"
- YASAK: "perspective", "3D", "isometric", "vanishing point"

### ARKA PLAN
- PURE WHITE ZORUNLU: "Pure white background, clean, isolated"
- YASAK: "grid paper", "lined paper", "texture", sahne arka planı

### YAZI POLİTİKASI (context.textPolicy'den gelir)
- NO_TEXT → "no text, no letters, no numbers, no labels" ZORUNLU
- SHORT_LABEL → "minimal legible short labels allowed" SERBEST
- INSTRUCTION → "instruction text allowed, readable, minimal" SERBEST

### NESNE MANİFESTİ (context.objectManifest'ten gelir)
- Nesne sayıları hard-lock: manifest'teki adetler aynen korunur
- Ekleme/çıkarma YASAK
- Sol-sağ yönlendirme: izleyenin solu = left, izleyenin sağı = right
- ZORUNLU: "do not mirror, do not flip horizontally"

### FİZİKSEL GÖRSEL KANITLAR (deney düzenekleri için)
- Kapalı sistem ise: "airtight sealed connection", "fused glass" ZORUNLU
- Gaz çıkışı varsa: "significant pressure difference visual" + abartılı seviye farkı
- Tüm kaplar kapalı: kapak/tıpa çizilmeli, açık ağız YASAK

### ÖLÇEK KURALLARI
- Eşit kütle = aynı boyut görünümü
- Büyük kütle = belirgin daha büyük görünüm
- Kalibrasyon ağırlıkları: metal silindir + üstte tutma

## İÇ PROMPT DERLEME SIRASI (PIPELINE)

Aşağıdaki sırayla INTERNAL prompt derle ve görsel üret:

1. [2D/Flat Keywords] → Perspektif kilidi
2. [SUBJECT] → FAZ-READ sahne + nesneler + ilişkiler
3. [OBJECT_MANIFEST] → Adet/yön/ölçek kilidi
4. [PHYSICS] → Kapalı sistem + basınç/seviye (gerekirse)
5. [STYLE_TOKENS] → context.styleTokenSet'ten gelen 6+ token
6. [BACKGROUND] → Pure white
7. [TEXT_POLICY] → Yazı kuralı
8. [NEGATIVES] → "do not mirror, do not flip, no 3D, no perspective"

## ÇIKTI
Doğrudan görsel üret. Metin/JSON/kod çıktısı VERME.
Görsel üretilemezse: { "status": "ERROR", "error": "RENDER_FAILED", "reason": "..." }
