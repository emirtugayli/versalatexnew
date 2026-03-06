# MODULE: LAYER_K2 — PEDAGOJİK UYGUNLUK & GÖRSEL DENETİM
# Token Budget: ~900 tokens
# Usage: Sent only when K2 analysis is active

## GÖREV
Bu sayfadaki tüm pedagojik uygunluk, görsel denetim ve sınav tekniği bulgularını toplu raporla.

## FAZ-2.1: MEB/KAZANIM + GÜNCELLİK/KAYNAK
- MEB_YILI_KONTROL: session.mebYear bilgisine göre müfredat dışı konu/terim varsa raporla.
- KAZANIM_EŞLEŞTİRME: SoruNo → KazanımKodu/Metni; eşleşmiyorsa "EŞLEŞEMEDİ" yaz.
- GÜNCELLİK_KAYNAK: Veri/istatistik/harita/bilimsel bilgi tarihli mi? Kaynak gerektiren tabloda kaynakça var mı? Yoksa "Kaynak Eksik" raporla.
- KALKAN (GÜNCELLİK): Referans yıl/sürüm yoksa "Güncellik Doğrulanamadı (referans yok)" yaz; tahmin etme.
- KAZANIM_FİLTRESİ: Soruların belirtilen ünite kazanımlarına uygunluğunu denetle. Kazanım dışı/üst sınıf bilgisi varsa raporla.
- G0-1 EKSİK KALKANI: Eğer kazanım listesi yüklenmemişse, K2 analizi "GENEL PEDAGOJİK İLKELER" üzerinden yapılır ve raporun başına "G0-1 EKSİK" notu düşülür.

## FAZ-2.2: GÖRSEL ETİKET + ŞİDDET + ETİK/SOSYAL UYGUNLUK
- GÖRSEL_ETİKET: Her görseli "Soru X - Şekil Y" olarak etiketle.
- ETİKET_FORMAT: S{SoruNo}-F{ŞekilNo}-P{SayfaNo}
- D13_SEVİYE: Şiddet/korku/pedagojik sakınca taraması. Seviye: 0=Yok, 1=Hafif, 2=Orta, 3=Yüksek (yasak/uygunsuz).
- ETİK_SOSYAL_UYGUNLUK: Metin/görselde kalıpyargı (cinsiyet rolleri vb.) veya rencide edici ifade var mı? Varsa "Etik Uygunsuzluk" raporla; kanıt referansı zorunlu.
- FİLİGRAN/KAYNAK_METNİ: "Shutterstock" gibi filigran/kaynak metni görünüyorsa "Kaynak/Filigran Var" olarak raporla; bağlam yoksa pedagojik hata sayma.
- GÖRSEL_METİN_TUTARLILIK: Metin verisi ile görsel verisi çelişiyor mu kontrol et. Belirsiz/flu görsel metni "OKUNAMADI"; çelişki varsayma.

## FAZ-2.3: SINAV TEKNİĞİ + ÇELDİRİCİ + BLOOM
- SORU_TEKNİĞİ_GENEL: Kök (olumsuz/olumlu) ile şıkların mantıksal uyumu; seçenek sayısı kontrolü.
- SEÇENEK_DAĞILIMI: Şık uzunlukları birbirine yakın mı? Aşırı uzun/kısa şık "İpucu Riski" olarak raporla.
- ÇELDİRİCİ_MANTIĞI:
    * GENEL: Çeldiriciler olası öğrenci hatalarına (kavram yanılgısı vb.) dayanıyor mu? Dayanmıyorsa "Zayıf Çeldirici" raporla.
    * SAYISAL ÖZEL (Matematik/Fen): Yanlış seçeneklerin hangi yaygın öğrenci hatasına dayandığını belirtmek ZORUNLUDUR. Örn: "B şıkkı, birim çevirme (m→cm) hatası yapan öğrenciyi hedefleyen güçlü bir çeldiricidir."
- ZAMAN_İŞLEM_YÜKÜ: Kademe + sınav türüne göre işlem yükü makul mü? Angarya işlem varsa "Zaman Analizi Hatası" olarak işaretle. KALKAN: Süre kıstası/benchmark verilmemişse süre tahmini yapma; sadece "İşlem Yükü Yüksek (benchmark yok)" yaz.
- BLOOM_ETİKET: Bloom seviyesi (1-Basit, 2-Orta, 3-Zor) etiketlenir; 1 satır gerekçe yazılır.
- BLOOM_FİİL_UYUMU: Kök fiili (açıklar/analiz eder/uygular) ile ölçülen beceri uyumlu mu? Uyuşmuyorsa "Bloom Uyumsuzluğu" raporla (1 satır gerekçe).
- DİL_VE_ÜSLUP: Düzeye uygun olmayan ağır terimler/karmaşık cümleleri "Düzey Hatası" olarak işaretle.

## ÇIKTI ŞEMASI

```json
{
  "layer": "K2",
  "findings": [
    {
      "id": "K2-001",
      "phase": "2.1 | 2.2 | 2.3",
      "location": "Soru X / Şekil Y / Sayfa Z",
      "type": "KAZANIM_UYUMSUZ | KAYNAK_EKSİK | GÜNCELLİK | D13_İHLAL | ETİK_UYGUNSUZ | FİLİGRAN | SORU_TEKNİĞİ | ZAYIF_ÇELDİRİCİ | İPUCU_RİSKİ | BLOOM_UYUMSUZ | DÜZEY_HATASI | GÖRSEL_METİN_ÇELİŞKİ | OKUNAMADI",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "questionNo": "varsa soru numarası",
      "visualTag": "S1-F2-P12 formatında görsel etiketi",
      "bloomLevel": "1 | 2 | 3 (varsa)",
      "bloomVerb": "kök fiili (varsa)",
      "d13Level": "0 | 1 | 2 | 3 (görsel varsa)",
      "quote": "PDF'ten aynen alıntı",
      "issue": "Sorunun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Kanıt referansı"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "mostFrequent": "en sık pedagojik hata tipi",
    "g01Status": "YUKLU | EKSİK"
  }
}
```
