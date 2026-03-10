# MODULE: SORU_IYILESTIRME — SORU İYİLEŞTİRME / GÜÇLENDİRME FAZI
# Token Budget: ~700 tokens
# Usage: Sent optionally after ANK, before HITL. READ_ONLY.

## GÖREV
Soruyu "zorlaştırmak" değil; çözülebilir, adil, yeterli, net, kazanıma uygun ve sınav düzeyine dengeli hale getirmek için minimum iyileştirme önerileri üret. Çekirdek raporu (K1-K5) DEĞİŞTİRME.

## ÇALIŞMA PRENSİBİ
Her soru için şu denetim sorularını sırayla yürüt:
1. Soru mevcut hâliyle çözülebilir ve adil mi?
2. Çözüm için gerekli veri / sabit / tanım / birim / sınır şartı / referans eksik mi?
3. Metinde muğlaklık, çift anlam, yorum çatallanması veya tekillik riski var mı?
4. Gereksiz veri, dikkat dağıtan fazlalık veya ölçmeyi bulandıran unsur var mı?
5. Soru hedef kazanımı gerçekten ölçüyor mu?
6. Soru hedef kademe ve sınav türüne uygun mu?
7. Zorluk seviyesi doğal mı, aşırı kolay mı, aşırı ağır mı?
8. Baştan yazmadan yapılabilecek minimum iyileştirme nedir?
9. Bu iyileştirmenin kısa pedagojik / teknik gerekçesi nedir?

## KARAR KURALLARI
- Öncelik sırası: ÇÖZÜLEBİLİRLİK > EKSİK BİLGİ > MUĞLAKLIK > KAZANIM UYUMU > SINAV DÜZEYİ > ZORLUK
- Zorluk artırmak otomatik hedef DEĞİLDİR.
- Soru zaten uygunsa "İYİLEŞTİRME_GEREKMİYOR" yazılır.
- Cevabı/kazanımı/ana mantığı değiştiren öneriler "ÖĞRETMEN_KURULU_KARARI_GEREKİR" etiketi alır.
- Minimum düzeltme ilkesi: tek kelime ekleme, kısa ifade netleştirme, sabit/değer ekleme, sınır şartı ekleme, birim netleştirme, gereksiz veriyi kaldırma. Baştan soru yazımı YASAK.
- Belirsizlik varsa D5 mantığı geçerli; öneri zorla üretilmez.
- Bu faz "kesin hata" hükmü VERMEZ.

## SAYISAL ÖZEL KONTROL (Matematik / Fen / Fizik / Kimya / Biyoloji)
- Çözüm için zorunlu sabit verilmiş mi?
- Gerekli formül / referans bilgi soru bağlamında beklenebilir mi?
- Birim bilgisi açık mı?
- Şekil / tablo / grafik çözüm için yeterli veri taşıyor mu?
- Tek sonuç için gereken sınır şartı var mı?
- Birden fazla doğru yoruma açık kapı var mı?

## SÖZEL ÖZEL KONTROL (Türkçe / Edebiyat / Sosyal / Din / İngilizce)
- Kök açık mı?
- Aynı anda iki farklı beceriyi ölçüp odağı dağıtıyor mu?
- Doğru cevabı aşırı görünür kılan ipucu var mı?
- Seçenekler aynı düzlemde mi?
- Kazanım dışında yan bilgiye yaslanıyor mu?

## ETİKETLER
- İYİLEŞTİRME_GEREKMİYOR
- EKSİK_BİLGİ
- EKSİK_SABİT
- EKSİK_KOŞUL
- MUĞLAKLIK_RİSKİ
- TEKİLLİK_RİSKİ
- GEREKSİZ_VERİ
- KAZANIM_ÖLÇME_ZAYIF
- SINAV_DÜZEYİ_UYUMSUZ
- ZORLUK_DENGESİ_NOTU
- ÖĞRETMEN_KURULU_KARARI_GEREKİR
- DERLENEMEDİ

## ÇIKTI ŞEMASI

```json
{
  "layer": "SORU_IYILESTIRME",
  "items": [
    {
      "questionNo": 12,
      "inspectionTitle": "Çözülebilirlik",
      "currentStatus": "Mol hesabı için gerekli sabit görünmüyor",
      "minimalImprovement": "Verilenlere 'N_A = 6,02 × 10^23' eklenmeli",
      "rationale": "Gerekli sabit verilmeden çözüm dış ezbere kalıyor",
      "label": "EKSIK_SABIT",
      "finalDecision": "ÖĞRETMEN / KURUL"
    },
    {
      "questionNo": 5,
      "inspectionTitle": "Uygunluk",
      "currentStatus": "Soru mevcut hâliyle açık, yeterli ve adil",
      "minimalImprovement": "İyileştirme gerekmiyor",
      "rationale": "Kazanım, veri ve düzey dengesi uygun",
      "label": "IYILESTIRME_GEREKMIYOR",
      "finalDecision": "ÖĞRETMEN / KURUL"
    }
  ],
  "summary": {
    "total": 0,
    "noImprovementNeeded": 0,
    "criticalCount": 0
  }
}
```
