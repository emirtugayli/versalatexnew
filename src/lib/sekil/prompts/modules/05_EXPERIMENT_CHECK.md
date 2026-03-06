# MODULE: EXPERIMENT_CHECK — Deney Kapalı Sistem Checklist
# Token Budget: ~250 tokens
# Usage: SADECE sceneType=EXPERIMENT ve systemType=CLOSED ise enjekte edilir

## TETİK KOŞULU
Bu modül YALNIZCA şu durumda gönderilir:
- FAZ-READ.sceneType = "EXPERIMENT"
- VE (FAZ-READ.systemType = "CLOSED" VEYA kullanıcı referansı kapalı sistem gösteriyorsa)

Aksi halde bu modül GÖNDERİLMEZ (backend kontrol eder).

## ÇİZİM ÖNCESİ ZORUNLU KONTROL

Aşağıdaki tüm maddeler GEÇİLMELİDİR. Geçilmezse çizim BAŞLAYAMAZ.

### KONTROL LİSTESİ

1. **TÜM KAPLAR KAPALI MI?**
   - Bakteri kabı, kireç suyu kabı, Ba(OH)₂ kabı (varsa)
   - Kapak / tıpa / cam kapak çizilmiş olmalı
   → Eksikse: ERROR → "CLOSED_SYSTEM_VIOLATION: Açık kap"

2. **AÇIK YÜZEY KONTROLÜ**
   - Açık ağız, açık yüzey, atmosfere temas VAR MI?
   → Varsa: ERROR → "CLOSED_SYSTEM_VIOLATION: Atmosfer teması"

3. **GAZ ALIŞVERİŞİ KONTROLÜ**
   - Gaz alışverişi SADECE bağlantı borularından mı?
   - Boru dışında ok, yayılım, sızıntı YOK olmalı
   → İhlal varsa: ERROR → "CLOSED_SYSTEM_VIOLATION: Kontrolsüz gaz"

4. **FAZ-READ SİSTEM TİPİ KORUNUYOR MU?**
   - Açık/Kapalı bilgisi değişmemiş olmalı
   → Değişmişse: ERROR → "SYSTEM_TYPE_MISMATCH"

5. **DIŞ CO₂ GİRİŞİ İMASI VAR MI?**
   - Çizimde soru metninde olmayan "dış ortamdan CO₂" iması
   → Varsa: ERROR → "ANSWER_LEAK: CO₂ girişi iması"

## İLKE (DEĞİŞTİRİLEMEZ)
- Deney düzeneği dış ortamdan izoledir
- CO₂ yalnızca biyolojik süreç sonucu oluşur
- Ortamdan CO₂ girişi PEDAGOJİK HATA sayılır

## INTERNAL PROMPT EKLERİ (checklist geçerse)
- "airtight sealed connection on ALL containers"
- "fused glass joints, no open surfaces"
- "gas exchange ONLY through connection tubes"
