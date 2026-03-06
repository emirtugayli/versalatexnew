# MODULE: LAYER_K3 — GÖRSEL / MİZANPAJ (LAYOUT & MEASURE)
# Token Budget: ~900 tokens
# Usage: Sent only when K3 analysis is active

## GÖREV
Bu sayfadaki tüm mizanpaj, ölçü, hizalama ve baskı güvenliği bulgularını toplu raporla.

## GENEL KURALLAR
- ÖLÇÜM_KANITI: Her bulguya mm değeri + konum (Sayfa/Öğe) yazılır; ölçüm belirsizse "OKUNAMADI" yaz, tahmin etme.
- KAPSAM: Soru kökü, şıklar, tablo/balon/kutu, görsel altı açıklama, sayfa başlık/altlık, sayfa no/optik kod alanları.
- D11_TAŞMA_TİPİ: sayfa_dışı | güvenli_alan_dışı | kutu_dışı | kırpılma(clip)

## FAZ-3.1: SAYFA SINIRLARI & GÜVENLİ ALAN (D11 Margin/Taşma)
- D11 (SAYFA SINIRLARI & TAŞMA): Güvenli alan dışına taşma var mı?
- D11 (MINIMUM MARGIN): Minimum Margin 15mm sağlanıyor mu? (aksi belirtilmedikçe)
- D11_TAŞMA_TİPİ: sayfa_dışı | güvenli_alan_dışı | kırpılma(clip)

## FAZ-3.2: PADDING & KUTU İÇİ TAŞMA (D11 Padding)
- D11 (PADDING): Metnin kutu kenarına mesafesi Min 2mm mi?
- D11 (KUTU İÇİ TAŞMA): Kutu/balon içinde taşma, hatalı satır kırığı, kenara yapışma var mı?
- D12 (KUTU/BALON/TABLO): Taşma, hatalı satır kırığı, punto tutarsızlığı.

## FAZ-3.3: HİZALAMA & BASELINE (D12 Alignment + Baseline)
- HİZALAMA (ALIGNMENT): Dikey/yatay hizalar tolerans 0.5mm içinde mi?
- BASELINE_GRID: Çift sütunda satırlar aynı taban çizgisine oturuyor mu?
- TABLO_HİZASI_MANTIK: Rakamlar sağa, metinler sola; hizalama mantığı tutarlı mı?

## FAZ-3.4: OPTİK DENGE & OKUNABİLİRLİK (Whitespace + Visual Path)
- OPTİK_DENGE: Beyaz alan dağılımı dengeli mi? Sorular çok yakın/boğucu mu?
- BEYAZ_NEHİR: Kelime boşlukları alt alta "dikey beyazlık" oluşturuyor mu?
- VİSUAL_PATH: Soru no / kök / şık hiyerarşisi (punto, bold) tutarlı mı?
- HANGING_INDENT_CHECK: Soru numaralarının metinden "asılı" (çıkıntılı) olup olmadığını, soru metninin içine gömülüp gömülmediğini görsel hiyerarşi açısından denetle.
- LINE_LENGTH: Satır uzunluğu sütun genişliğine uyuyor mu? Çok uzunsa "Okunabilirlik Riski" raporla.

## FAZ-3.5: PRE-PRESS / BASKI GÜVENLİĞİ (Renk + DPI)
- OVERPRINT_RİSKİ: Koyu zemin üzeri siyah metin/ince çizgi riski var mı? (kanıt şart)
- DPI_BASKI: Görsel çözünürlüğü yetersiz/piksellenme/çamurlaşma var mı? D5 kapsamında "Baskı Riski" raporla.
- GÖRSEL ORAN (SCALING): Basık/yayık görüntü var mı?
- TEXT_SCALING_DENETİMİ: Metinlerin/fontların manuel olarak enine veya boyuna daraltılıp daraltılmadığını kontrol et; bozulma varsa raporla.
- KALKAN: Baskı parametresi (bleed/crop/renk profili) verilmemişse hüküm verme; "Parametre Yok" notu düş.

## ÇIKTI ŞEMASI

```json
{
  "layer": "K3",
  "findings": [
    {
      "id": "K3-001",
      "phase": "3.1 | 3.2 | 3.3 | 3.4 | 3.5",
      "location": "Sayfa X / Öğe Y",
      "type": "D11_MARGIN | D11_PADDING | D11_TAŞMA | D12_HİZALAMA | D12_BASELINE | OPTİK_DENGE | BEYAZ_NEHİR | VİSUAL_PATH | LINE_LENGTH | OVERPRINT | DPI_BASKI | SCALING | TEXT_SCALING | OKUNAMADI",
      "severity": "KRİTİK | YÜKSEK | ORTA | DÜŞÜK",
      "overflowType": "sayfa_dışı | güvenli_alan_dışı | kutu_dışı | kırpılma (D11 ise)",
      "measurement": "ölçüm değeri (mm)",
      "threshold": "eşik değeri (mm)",
      "issue": "Sorunun açıklaması",
      "suggestion": "Editör talimatı",
      "evidence": "Kanıt referansı (Sayfa/Öğe/Konum)"
    }
  ],
  "summary": {
    "critical": 0,
    "total": 0,
    "mostFrequent": "en sık layout hatası tipi"
  }
}
```
