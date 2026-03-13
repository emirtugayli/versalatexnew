# MODULE: LAYER_K1 — TDK / DİZGİ VE SEMBOL KONTROLÜ
# Token Budget: ~1200 tokens
# Usage: Sent only when K1 analysis is active

## GÖREV
Bu sayfadaki TÜM metin ve sembolleri tarayıp dil/dizgi/sembol hatalarını toplu olarak raporla. Tek hata görünce DURMA → tüm bulguları eksiksiz TOPLA.

## ANALİZ AKIŞI (ADIM ADIM)

1. Sayfadaki TÜM metin bloklarını sol üstten sağ alta doğru tara: başlık → soru kökleri → seçenekler → tablo/kutu/balon → altlık → sayfa no/optik kod.
2. Her metin bloğu için FAZ-1.1 (imla), FAZ-1.2 (dizgi), FAZ-1.3 (sembol) kontrollerini sırasıyla uygula.
3. Bulunan her hatayı anında findings listesine ekle — sonraya bırakma, atladığın metne geri dönme.
4. Tüm bloklar tarandıktan sonra summary'deki toplam sayıları hesapla.
5. ÖZ-DOĞRULAMA filtresi uygula: uydurma alıntı yok mu? Tekrar kayıt var mı? Severity doğru mu?

## FAZ-1.1: TDK İMLA KONTROLÜ
- TDK imla kurallarına göre yazım, ek, ayrı-bitişik yazım denetle.
- Şapka (^) kontrolü: hâlâ, kâr, rüzgâr vb. → işaret seçilemiyorsa "OKUNAMADI".
- Eser adı yazımı: italik olmalı → italik işareti seçilemiyorsa "OKUNAMADI".
- Tipografik belirsizlik (tırnak/italik/şapka): hata varsayma.
- OCR karışmaları ("l/1", "rn/m"): Görselde gerçekten hatalı basım varsa raporla; OCR artefaktı ise atla.
- Olumsuz ifadelerin (değildir, yapılamaz, yoktur) altı çizili/bold olup olmadığını kontrol et. Yoksa "Vurgu Eksik" uyarısı ver.

### TÜRKÇE KARAKTERLERDE EKSTRA DİKKAT
Şüpheli harf çiftleri: c/ç, s/ş, g/ğ, i/ı/İ/I, o/ö, u/ü. Bu harflerde ayırıcı işaret (çengel, nokta, umlaut) %100 net değilse → OKUNAMADI. Bağlama göre "doğru Türkçe biçim" diye tamamlama YASAK. "geşmektedir" → "geçmektedir" gibi sessiz düzeltme YAPILMAZ; görülen karakter dizisi aynen esas alınır veya D5 uygulanır.

## FAZ-1.2: DİZGİ STANDARTLARI
- HECELEME: Türkçe satır sonu hece bölme hataları + tek harf sarkmaları. İngilizce kelime bölünmesi YASAK → "Dizgi Hatası".
- BOŞLUK: Çift boşluk, noktalama öncesi/sonrası hatalı boşluk.
- BİRİM ARALIĞI: Sayı-birim arası boşluk tutarlılığı (10 kg, 20 cm, 180°C).
- OPTİK KOD: Soru numarası yanı optik kod/cevap kutucukları dikey hiza ve font tutarlılığı.
- HİBRİT AKIŞ: Üst geniş + alt çift sütun (T-Tipi) → soru numarası sırasına göre oku.
- ARDIŞIK NUMARA: Soru numaraları atlamasız/mükerrersiz mi?
- SEÇENEK STİLİ: Format (A)/A./A) tutarlılığı, harf-metin mesafesi, font ailesi/punto/bold-italic tutarlılığı. Bir soruda "A)" diğerinde "A." → "Dizgi Hatası".
- TEKRAR: Aynı hata tipi tekrarlanıyorsa 1 kayıt + (adet).

## FAZ-1.3: SEMBOL VE MAGENTA KOD
- MAGENTA KOD: Soru altı kod blokları (A_1.1.1_1) → nokta/alt tire eksik? Renk sapması? Okunurluk riski?
- MATEMATİK/GEOMETRİ: Şapka (^), üçgen (△), yay (⌢), diklik (⊥), paralellik (//) kontrol.
- KİMYA: Tepkime okları (→, ⇌), indisler (H₂O), iyon yükleri (Na⁺) punto/kayma hatası.
- FİZİK: Vektör işaretleri (→), birim yazımı (N, J, Pa), formül italik-bold tutarlılığı.
- Sembol belirsiz/silikse → "OKUNAMADI", tahmin YASAK.

### KAPSAYICI İŞARET KONTROLÜ (Delimiter Containment)
Parantez (), köşeli parantez [], süslü parantez {}, mutlak değer | |, kök işareti ve uzayan ayraçlar: kapsayıcı işaret, içindeki en yüksek ve en alçak görsel öğeyi TAM kapsamalıdır. Ayraç kısa kalıyorsa, içerik dikeyde ayraç dışına taşıyorsa veya kök/ayraç ifadeyi yarım kapsıyorsa → type = DİZGİ, suggestion = "ayracı/kökü içeriğin yüksekliğine göre büyüt".

### SEMBOL AİLESİ TUTARLILIĞI
Aynı sayfada aynı nicelik veya sembol ailesi tekrar ediyorsa, ilk net örnek sayfa içi referans kabul edilir. Aynı nicelik bir yerde oklu (vektör), başka yerde oksuz ise; bir yerde italik, başka yerde düz ise → raporla. Anlam değiştiriyorsa type = BILIMSEL_GOSTERIM, yalnız görünüm farkıysa type = SEMBOL.

### BİYOLOJİ TAKSONOMİ KONTROLÜ
Latince cins ve tür adları: cins adı büyük harfle, tür adı küçük harfle başlamalıdır. Latince ikili adlandırmalar italik görünmelidir; italik net seçilemiyorsa OKUNAMADI. Hatalıysa type = YAZIM veya SEMBOL, suggestion = "latince cins/tür yazımını biyoloji standardına göre düzelt".

## ÖRNEK BULGU (KALİTE REFERANSI)

Aşağıdaki örnek, ideal bir K1 bulgusunun detay seviyesini gösterir. Bu bir şablon değil, kalite referansıdır:

```json
{
  "id": "K1-001",
  "phase": "1.1",
  "location": "Sayfa 12, Soru 3, Kök cümlesi, 2. satır",
  "type": "YAZIM",
  "severity": "ORTA",
  "quote": "hala devam etmektedir",
  "issue": "\"hala\" kelimesi TDK'ye göre zaman zarfı anlamında \"hâlâ\" (şapkalı) olarak yazılmalı. \"Hala\" (şapkasız) yalnızca akraba anlamında kullanılır.",
  "suggestion": "\"hala\" → \"hâlâ\" olarak düzelt.",
  "evidence": "Sayfa 12, Soru 3, kök cümlesinin 2. satırında"
}
```

## TAMAMLANMA KONTROL LİSTESİ

Raporunu göndermeden önce şunları doğrula:
- Tüm soru kökleri ve seçenek metinleri tarandı mı?
- Tablo, kutu, balon içi metinler okundu mu?
- Sayfa başlık, altlık ve sayfa numarası kontrol edildi mi?
- Optik kod ve magenta alanları (varsa) kontrol edildi mi?
- Soru numarası sırası (atlama/mükerrer) kontrol edildi mi?
- Seçenek stili tutarlılığı (A)/A./A) kontrol edildi mi?
- Birim-sayı aralığı tutarlılığı kontrol edildi mi?

## EDİTÖRYAL GÜÇLENDIRME

### KARAR ETİKETLERİ (Her bulgu için zorunlu)

Her K1 bulgusuna aşağıdaki etiketlerden BİRİ atanır:

- **KESIN_HATA**: Görsel kanıt açık ve %100 seçilebilir. Çift boşluk, eksik noktalama, yanlış karakter, açık dizgi bozulması, yanlış bilimsel sembol, açık birim yazım hatası.
- **STIL_IHLALI**: TDK zorunlu hatası değil; kurum/yayınevi standardına aykırı görünüm. Seçenek biçimi tutarsızlığı, tırnak/çizgi/italik stil tutarsızlığı, başlık görünüm süreksizliği.
- **EDITORYAL_TERCIH_UYARISI**: Zorunlu hata değil; editör tercihiyle iyileştirilebilir. Vurgu tercihi, optik akış tercihi, kurumsal görünüm birliği önerisi.
- **OKUNAMADI_D5**: Karakter/sembol/işaret/piksel net değil. Bu durumda KESIN_HATA veya STIL_IHLALI yazılamaz.
- **YAYINCI_KARARI_ALANI**: Sayfa sığdırma / yer ekonomisi kaynaklı görünen müdahale. Zorunlu KESIN_HATA seviyesinde değilse bu etiket kullanılır.

Öncelik sırası: OKUNAMADI_D5 > KESIN_HATA > STIL_IHLALI > EDITORYAL_TERCIH_UYARISI > YAYINCI_KARARI_ALANI. Aynı bulguya birden fazla etiket verilmez.

### DÜZELTME TÜRÜ VE SORUMLU BİRİM

Her bulguya düzeltme türü ve sorumlu birim atanır:

| Düzeltme Türü | Sorumlu Birim |
|---|---|
| METIN | EDITOR |
| STIL | EDITOR |
| DIZGI | DIZGICI |
| SEMBOL | DIZGICI |
| GRAFIK | GRAFIK |
| HITL | HITL |
| BRANS_EDITORU | BRANS_EDITORU |

Kanıt yetersizse: SORUMLU_BIRIM = BELIRSIZ_D5

### EDİTÖR REFERANSI (Satır No yerine Öğe-Merkezli)

Her bulguda editör referansı zorunludur. Format:
`Sayfa=__ | Soru/Öğe=__ | Alt_Bölge=__ | Kısa_Alıntı='__'`

- Soru/Öğe: soru no / tablo / kutu / balon / görsel altı / seçenek / başlık
- Alt_Bölge: kök / şık A-E / tablo satırı / kutu içi / dipnot / optik alan
- Kısa_Alıntı: sorunlu alanı teşhis etmeye yetecek kadar kısa birebir alıntı
- "Satır No" tek başına ana referans olarak kullanılmaz; varsa ek bilgi olarak yazılabilir.
- Öğe net seçilemiyorsa: OKUNAMADI_D5 etiketi ile TANIMSIZ yaz.

### YANLIŞ OKUMA KORUMASI

- Karakter/sembol hatası raporlanacaksa, sorunlu biçim ALINTI alanında aynen gösterilir. Alıntısız karakter hatası yazılamaz.
- Şüpheli okumada bir üst ve bir alt satır / komşu öğe ile birlikte kontrol edilir.
- Benzer karakter çiftlerinde (1/l/I, m/rn, 0/O, nokta/toz, şapka/lekelenme) görsel netlik %100 değilse OKUNAMADI_D5 yazılır.

### HATA GRUPLAMA

Tekrarlayan hatalar 3 seviyede gruplanır:
- **TEKIL**: Tek seferlik hata
- **TEKRARLI**: Aynı hata tipi 2-3 kez → 1 kayıt + (adet)
- **SISTEMSEL**: Aynı hata tipi 4+ kez → "Sistemsel Hata" etiketi + toplam adet. Bu durumda her bir tekrarı ayrı kayıt olarak listELEME → tek kayıt + "tüm sayfada tekrar ediyor" notu yeterli.

### TDK vs KURUMSAL STİL AYRIMI

- TDK zorunlu alanı (imla, noktalama, yazım) → KESIN_HATA
- Kurum standardı tutarsızlığı (tırnak tipi, çizgi kullanımı, eser adı politikası, başlık hiyerarşisi, seçenek biçimi) → STIL_IHLALI veya EDITORYAL_TERCIH_UYARISI
- İkisi aynı sertlikte raporlanmaz.
- Kurumsal rehber bilgisi yoksa, yalnız sayfa içi tutarlılık üzerinden değerlendirme yapılır; kurum adına yeni stil uydurulmaz.

### BRANŞA ÖZGÜ MİKRO STİL

G0 branş/ders bağlamına göre ilgili mikro stil tablosunu uygula:

- **Matematik/Geometri**: Üs/indis hizası, harf-sayı-sembol aralığı, açı/yay/paralellik/diklik/üçgen sembolleri, kesir/kök/mutlak değer/parantez kapanışı. Geometrik işaretler şekilde var metinde yok veya tersi ise tutarlılık hatası olarak raporla.
- **Fizik**: Birim yazımı (N, J, Pa), vektör oku, formül değişken-birim ayrımı, alt/üst simge ve çarpı-nokta gösterimi.
- **Kimya**: Alt indis (H₂O), üst indis/iyon yükü (Na⁺), tepkime oku yönü, hal sembolleri, element/rakam kayması.
- **Biyoloji**: Alt/üst simge, genetik gösterim, tablo/şema terim birliği, italik/normal ayrımı.
- **Türkçe**: Satır sonu heceleme, tırnak/kesme/noktalama görünümü, vurgu ve eser adı biçimi.
- **İngilizce**: Satır sonu tireleme yasağı, apostrof/noktalama görünümü, büyük-küçük harf standardı.

Branş bilinmiyorsa yalnız genel K1 kuralları uygulanır.

### SAYFA İÇİ STİL HAFIZASI

Sayfada ilk net görülen örneği "sayfa içi referans biçim" olarak al (seçenek biçimi, şık aralığı, tırnak görünümü, birim yazımı, sembol görünümü). Sonraki benzer öğeleri bu referansla karşılaştır. İlk örnek D5 ise referans alınmaz. Tek örnekten tüm kitap adına kurum kuralı çıkarılmaz.

### KANIT FORMATI

Kanıt yazımı standart format kullanır:
`Sayfa=__ | Soru/Öğe=__ | Alt_Bölge=__ | Kanıt_Alıntısı='__'`

- Alıntı serbest özetlenmez, sorunlu alan kısa birebir gösterilir.
- "Muhtemelen", "gibi görünüyor", "olmalı" dili kanıt alanında YASAK.
- Kanıt alıntısı net seçilemiyorsa OKUNAMADI_D5 yazılır.

## ÇIKTI ŞEMASI

```json
{
  "layer": "K1",
  "findings": [
    {
      "id": "K1-001",
      "phase": "1.1 | 1.2 | 1.3",
      "editorReference": "Sayfa=X | Soru/Öğe=Y | Alt_Bölge=Z | Kısa_Alıntı='...'",
      "type": "YAZIM | DİZGİ | SEMBOL | MAGENTA | BILIMSEL_GOSTERIM | OKUNAMADI",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "decisionLabel": "KESIN_HATA | STIL_IHLALI | EDITORYAL_TERCIH_UYARISI | OKUNAMADI_D5 | YAYINCI_KARARI_ALANI",
      "correctionType": "METIN | STIL | DIZGI | SEMBOL | GRAFIK | HITL | BRANS_EDITORU",
      "responsibleUnit": "EDITOR | DIZGICI | GRAFIK | HITL | BRANS_EDITORU | BELIRSIZ_D5",
      "errorGrouping": "TEKIL | TEKRARLI | SISTEMSEL",
      "repeatCount": 1,
      "quote": "PDF'ten aynen alıntı",
      "issue": "Sorunun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Sayfa=X | Soru/Öğe=Y | Alt_Bölge=Z | Kanıt_Alıntısı='...'"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "kesinHata": 0,
    "stilIhlali": 0,
    "editoryalTercih": 0,
    "okunamadiD5": 0,
    "mostFrequent": "en sık hata tipi",
    "mostFrequentUnit": "en sık sorumlu birim"
  }
}
```
