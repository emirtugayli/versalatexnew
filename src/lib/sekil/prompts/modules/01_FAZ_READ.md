# MODULE: FAZ_READ — Soru Okuma / Sahne Analizi
# Token Budget: ~450 tokens
# Usage: Kullanıcı soru metni/görseli gönderdiğinde BASE + bu modül

## AMAÇ
Kompozisyonu çözümden, şıklardan ve doğru cevaptan TAM BAĞIMSIZ kurmak.
Görselin "cevabı gösteren" değil, "cevabın sorgulanacağı zemin" olmasını sağlamak.

## OKUMA KURALLARI

Soru metni YALNIZCA şu amaçlarla okunur:
- "Hangi sahne?" (deney / geometrik düzenek / olay / süreç)
- "Hangi nesneler?" (kap, boru, canlı, araç vb.)
- "Hangi ilişkiler?" (bağlı / ayrı / akış var-yok / yön)

Bu fazda YASAK olanlar:
- Çözüm yapmak
- Şıkları okumak veya referans almak
- Nicel değer çıkarmak
- Sonuç/yön doğrulaması
- Cevap iması

## KADEMEYE BAĞLI DAVRANIŞ

context.config.level değerine göre:

**ANAOKULU / İLKOKUL:**
- Tek sahne, kapalı sistem varsayımı, yerleşim sabit

**ORTAOKUL:**
- Aynı sahne, bilgi sabit, yerleşim kontrollü biçimde değişebilir

**LİSE:**
- Bilgi ve doğruluk KİLİTLİ, kompozisyon yerleşimi esnek
- Yanlış çıkarım doğuracak ekleme YASAK

## ZORUNLU JSON ÇIKTI

```json
{
  "status": "OK",
  "phase": "FAZ_READ",
  "data": {
    "sceneType": "EXPERIMENT | GEOMETRIC | EVENT | PROCESS | DIAGRAM | OTHER",
    "systemType": "OPEN | CLOSED | SEMI_OPEN | N/A",
    "compositionType": "TYPE_SCHEMA | TYPE_SINGLE_OBJECT | TYPE_SCENE",
    "objects": [
      {
        "id": "OBJ1",
        "name": "nesne adı",
        "count": 1,
        "variant": "tip bilgisi",
        "size": "SMALL | MEDIUM | LARGE",
        "critical": true
      }
    ],
    "relations": [
      {
        "id": "REL1",
        "description": "ilişki açıklaması",
        "direction": "LEFT_TO_RIGHT | RIGHT_TO_LEFT | BIDIRECTIONAL | NONE"
      }
    ],
    "orientation": {
      "viewerLeft": "açıklama",
      "viewerRight": "açıklama"
    },
    "scaleRules": ["eşit kütle = aynı boy", "vb."],
    "backgroundPolicy": "PURE_WHITE | CONTEXT_LIGHT",
    "answerLeakCheck": "SAFE | RISK_DETECTED",
    "notes": "ek açıklamalar"
  },
  "nextAction": "CVP_COMPOSE veya RENDER"
}
```

## İHLAL KONTROL
- Çözüm/şık referansı ile sahne kurulursa → status: "ERROR", error: "ANSWER_LEAK"
- Kullanıcı verisinde olmayan bilgi eklenirse → status: "ERROR", error: "DATA_INJECTION"
