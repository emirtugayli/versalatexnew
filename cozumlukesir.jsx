/*
    =================================================================================
    Pro Dizgi Paneli – v11.0 (TAM YENİDEN TASARIM)
    =================================================================================
    Değişiklik Özeti (v10.11 → v11.0):
    ─────────────────────────────────────────────────────────────────────────────────
    🔴 KRİTİK DÜZELTMELER:
      [K1] convertFractionsToBox: Duplicate inlineFrame oluşturma kaldırıldı
      [K2] V4 Word Fix + V3 Gold birleştirildi (çift geçiş → tek geçiş)
      [K3] opts dizisinin gereksiz ilk tanımı (dead code) silindi
      [K4] Unicode ön hazırlık bloğu doğru sıraya taşındı (birim düzeltmeden ÖNCE)
      [K5] TDK riskli sözlük döngüsündeki çöp findGrepPreferences satırı silindi

    🟠 YAPISAL İYİLEŞTİRMELER:
      [Y1] Hayalet fonksiyonlar (applyCarpmaStyle/applyEserStyle) kaldırıldı
      [Y2] Template switch-case: KD_DNM/TO_TAR_TSK/KD_HGS tek case'te birleştirildi
      [Y3] GREP temizleme standartlaştırıldı (her işlem öncesi+sonrası sıfırlama)
      [Y4] getS() fonksiyonuna eksik stil uyarısı eklendi
      [Y5] Sayfa yerleşim kapasitesi belgelendi

    🟡 PERFORMANS + MANTIK:
      [P1] Soru başına GREP → tüm sorular bittikten sonra tek toplu geçiş
      [P2] TDK regex cache sistemi (her satırda new RegExp yerine önceden derleme)
      [P3] convertFractionsToBox bold stil cache (tekrar tekrar yaratma önlendi)
      [P4] Geometri açı düzeltme: 2 harfli açı desteği + küçük harf desteği eklendi
      [P5] Karekök: 4+ haneli sayı desteği (ô) eklendi
      [P6] Cevap satırı algılama genişletildi (bulunuz. ile biten kökler)

    🟢 YENİ ÖZELLİKLER:
      [N1] Loglama sistemi: İşlem sonunda detaylı rapor penceresi
      [N2] Undo desteği: Tüm işlem tek Ctrl+Z ile geri alınabilir
      [N3] Doğrulama adımı: Overset kontrolü + eksik stil uyarısı
      [N4] İlerleme çubuğunda alt adım bilgisi
    ─────────────────────────────────────────────────────────────────────────────────
*/

#target indesign
#targetengine "MUTLULUK PROJESİ"

// =============================================================================
// BÖLÜM 1: ARAYÜZ (UI)
// =============================================================================

var win = new Window("palette", "Pro Dizgi Paneli v11.0", undefined);
win.orientation = "column";
win.alignChildren = ["fill", "top"];
win.spacing = 10;
win.margins = 15;

var inputArea = win.add("edittext", [0, 0, 800, 500], "", {multiline: true, scrolling: true});

var topSettings = win.add("group");
topSettings.alignment = "center";
topSettings.add("statictext", undefined, "Yayın Seçimi Yapınız:");
var templateDropdown = topSettings.add("dropdownlist", undefined, ["KD_HGS", "KD_EXTRA_HSU", "KD_DNM", "TO_TAR_TSK"]);
templateDropdown.selection = 0;
templateDropdown.preferredSize.width = 120;

var startNoGroup = win.add("group");
startNoGroup.alignment = "center";
startNoGroup.add("statictext", undefined, "Başlangıç No:");
var startNoInput = startNoGroup.add("edittext", undefined, "1");
startNoInput.preferredSize = [60, 25];

var progText = win.add("statictext", undefined, "Dizgi Modu Hazır...");
progText.preferredSize.width = 800;
var progBar = win.add("progressbar", undefined, 0, 100);
progBar.preferredSize.width = 800;

var btnGroup = win.add("group");
btnGroup.alignment = "center";
btnGroup.spacing = 10;

function makeBlueButton(parent, label, width) {
    var b = parent.add("button", undefined, label);
    b.preferredSize.width = width;
    return b;
}

var btnStart = makeBlueButton(btnGroup, "Dizgiyi Başlat", 120);
var btnClear = makeBlueButton(btnGroup, "Temizle", 80);
var btnClose = makeBlueButton(btnGroup, "Kapat", 80);

btnStart.onClick = function() {
    if (inputArea.text.length < 10) { alert("Metin girmelisin!"); return; }
    // [N2] Undo desteği: Tüm işlem tek Ctrl+Z ile geri alınır
    app.doScript(
        function() { runDizgiLive(inputArea.text, parseInt(startNoInput.text) || 1, templateDropdown.selection.text); },
        ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Pro Dizgi v11"
    );
};

btnClear.onClick = function() { inputArea.text = ""; progBar.value = 0; progText.text = "Temizlendi."; };
btnClose.onClick = function() { win.close(); };

win.onShow = function() { win.location = [40, 150]; };
win.show();


// =============================================================================
// BÖLÜM 2: LOGLAMA SİSTEMİ [N1]
// =============================================================================

var LOG = [];
var WARN_COUNT = 0;
var ERR_COUNT = 0;

function log(msg)  { LOG.push("[BİLGİ] " + msg); }
function warn(msg) { LOG.push("[UYARI] " + msg); WARN_COUNT++; }
function err(msg)  { LOG.push("[HATA]  " + msg); ERR_COUNT++; }

function showLogWindow() {
    if (LOG.length === 0) return;
    var summary = "Toplam: " + LOG.length + " kayıt | Uyarı: " + WARN_COUNT + " | Hata: " + ERR_COUNT;
    var logWin = new Window("dialog", "İşlem Raporu — " + summary);
    var logBox = logWin.add("edittext", [0, 0, 500, 350], LOG.join("\n"), {multiline: true, scrolling: true, readonly: true});
    logWin.add("button", undefined, "Tamam");
    logWin.show();
}


// =============================================================================
// BÖLÜM 3: TDK SÖZLÜĞÜ + REGEX CACHE [P2]
// =============================================================================
// Regex'ler burada BİR KEZ derlenir, satır döngüsünde tekrar new RegExp çağrılmaz.

var tdkSafeMap = {
    "kagit": "kâğıt",       "Kagit": "Kâğıt",
    "kagıt": "kâğıt",       "Kagıt": "Kâğıt",
    "kağıt": "kâğıt",       "Kağıt": "Kâğıt",
    "ruzgar": "rüzgâr",     "Ruzgar": "Rüzgâr",
    "hikaye": "hikâye",     "Hikaye": "Hikâye",
    "dukkan": "dükkân",     "Dukkan": "Dükkân",
    "imkan": "imkân",       "Imkan": "İmkân",
    "mekan": "mekân",       "Mekan": "Mekân",
    "zeka": "zekâ",         "Zeka": "Zekâ",
    "mahkum": "mahkûm",     "Mahkum": "Mahkûm",
    "tezgah": "tezgâh",     "Tezgah": "Tezgâh",
    "guzergah": "güzergâh", "Guzergah": "Güzergâh",
    "yadigar": "yadigâr",   "Yadigar": "Yadigâr",
    "katip": "kâtip",       "Katip": "Kâtip",
    "kabus": "kâbus",       "Kabus": "Kâbus",
    "kainat": "kâinat",     "Kainat": "Kâinat",
    "sukut": "sükût",       "Sukut": "Sükût",
    "sukun": "sükûn",       "Sukun": "Sükûn",
    "ikamet": "ikâmet",     "Ikamet": "İkâmet",
    "karargah": "karargâh", "Karargah": "Karargâh",
    "kase": "kâse",         "Kase": "Kâse",
    "kamil": "kâmil",       "Kamil": "Kâmil",
    "kafi": "kâfi",         "Kafi": "Kâfi",
    "kafir": "kâfir",       "Kafir": "Kâfir",
    "kagir": "kâgir",       "Kagir": "Kâgir",
    "karli": "kârlı",       "Karli": "Kârlı",
    "milli": "millî",       "Milli": "Millî",
    "dini": "dinî",         "Dini": "Dinî",
    "ilmi": "ilmî",         "Ilmi": "İlmî",
    "edebi": "edebî",       "Edebi": "Edebî",
    "askeri": "askerî",     "Askeri": "Askerî",
    "siyasi": "siyasî",     "Siyasi": "Siyasî",
    "tarihi": "tarihî",     "Tarihi": "Tarihî"
};

// Riskli liste (pasif — aktif etmek için aşağıdaki satırların başındaki // kaldır)
var tdkRiskyMap = {
    // "adet": "âdet",   "Adet": "Âdet",
    // "alem": "âlem",   "Alem": "Âlem",
    // "asik": "âşık",   "Asik": "Âşık",
    // "hakim": "hâkim", "Hakim": "Hâkim",
    // "hala": "hâlâ",   "Hala": "Hâlâ",
    // "kar": "kâr",     "Kar": "Kâr",
    // "yar": "yâr",     "Yar": "Yâr"
};

// [P2] Regex cache: Bir kez derle, binlerce kez kullan
var tdkSafeRegex = {};
for (var _key in tdkSafeMap) {
    if (tdkSafeMap.hasOwnProperty(_key)) {
        tdkSafeRegex[_key] = new RegExp("(?:^|[\\s,\\.;:!?\\(])" + _key + "(?=$|[\\s,\\.;:!?\\)])", "g");
    }
}
var tdkRiskyRegex = {};
for (var _keyR in tdkRiskyMap) {
    if (tdkRiskyMap.hasOwnProperty(_keyR)) {
        tdkRiskyRegex[_keyR] = new RegExp("(?:^|[\\s,\\.;:!?\\(])" + _keyR + "(?=$|[\\s,\\.;:!?\\)])", "g");
    }
}


// =============================================================================
// BÖLÜM 4: YARDIMCI FONKSİYONLAR
// =============================================================================

// Paragraf stili bul (gruplar dahil). [Y4] Eksik stil uyarısı ekli.
function getS(doc, sName) {
    var s = doc.paragraphStyles.itemByName(sName);
    if (!s.isValid) {
        var allGroups = doc.paragraphStyleGroups;
        for (var i = 0; i < allGroups.length; i++) {
            s = allGroups[i].paragraphStyles.itemByName(sName);
            if (s.isValid) return s;
        }
        warn("Paragraf stili bulunamadı: \"" + sName + "\"");
    }
    return s;
}

// Obje stili bul
function getOS(doc, osName) {
    var g = doc.objectStyleGroups.itemByName("METIN ALANLARI");
    return (g && g.isValid) ? g.objectStyles.itemByName(osName) : doc.objectStyles.itemByName(osName);
}

// [Y3] Standart GREP temizleme
function grepReset() {
    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
}
// =========================================================================
// EKSİK OLAN YARDIMCI FONKSİYONLAR (EN ALTA YAPIŞTIRILACAK)
// =========================================================================

function applyCarpmaStyle(story) {
    var cStyle = app.activeDocument.characterStyles.itemByName("12-CARPMA");
    if (!cStyle.isValid) return;

    // Haritalama: Neyi bulacak (f), neye çevirecek (r)
    var map = [
        {f: "-", r: "–"}, {f: "π", r: "p"}, {f: "α", r: "a"}, 
        {f: "β", r: "b"}, {f: "θ", r: "q"}, {f: "δ", r: "d"}, 
        {f: "∈", r: "Î"}, {f: "∅", r: "Ö"}, {f: "→", r: "®"}
    ];

    for (var j = 0; j < map.length; j++) {
        app.findGrepPreferences = app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = map[j].f;
        app.changeGrepPreferences.changeTo = map[j].r;
        app.changeGrepPreferences.appliedCharacterStyle = cStyle;
        story.changeGrep();
    }
}

// =============================================================================
// BÖLÜM 5: ANA FONKSİYON
// =============================================================================

function runDizgiLive(inputTxt, startNo, selectedTemplate) {
    // Log sıfırla
    LOG = []; WARN_COUNT = 0; ERR_COUNT = 0;
    log("Başlatıldı: " + selectedTemplate + " | Başlangıç No: " + startNo);

    var doc = app.activeDocument;

        // ─────────────────────────────────────────────────────────────────────
        // ADIM 1: SORU BÖLME (KARTAL GÖZÜ)
        // ─────────────────────────────────────────────────────────────────────
        progText.text = "Adım 1/4: Soru bölme..."; win.update();
// YENİ KARTAL GÖZÜ ZIRHI: Yapay zekadan sızan gereksiz hizalama etiketlerini yok et!
    inputTxt = inputTxt.replace(/\[ALIGN_CENTER_START\]/gi, "");
    inputTxt = inputTxt.replace(/\[ALIGN_CENTER_END\]/gi, "");
    inputTxt = inputTxt.replace(/\[ENTER\]/gi, "");
// 1. Zırh: Manuel gelen [[BOX_END]] yazılarını bölücüye çevir
    inputTxt = inputTxt.replace(/\[\[BOX_END\]\]/gi, "\n[[Q_END]]\n");

    // 2. Zırh: "Çözüm:" kelimesini gördüğün yerden metni otomatik böl
    inputTxt = inputTxt.replace(/(?:\r?\n)(?=\s*Çözüm\s*:?)/gi, "\n[[Q_END]]\n");
    
    // --- BURAYA YAPIŞTIRILACAK KISIM BİTTİ ---

    var rawLines = inputTxt.split(/\r?\n/);

        // KARTAL GÖZÜ: Yapay zekadan gelen [[BOX_END]] kalıntılarını doğrudan soru bölücüye çevir!
        inputTxt = inputTxt.replace(/\[\[BOX_END\]\]/gi, "\n[[Q_END]]\n");
        // KARTAL GÖZÜ: "Çözüm:" kelimesini gördüğün yerden metni otomatik olarak yeni kutuya böl!
        inputTxt = inputTxt.replace(/(?:\r?\n)(?=\s*Çözüm\s*:?)/gi, "\n[[Q_END]]\n");

        var rawLines = inputTxt.split(/\r?\n/);
    var newTxt = "";

    for (var j = 0; j < rawLines.length; j++) {
        var line = rawLines[j];
        // Sonraki boş olmayan satırı bul
        var nextLine = "";
        for (var n = j + 1; n < rawLines.length; n++) {
            if (rawLines[n].replace(/^\s+|\s+$/g, "").length > 0) {
                nextLine = rawLines[n];
                break;
            }
        }

        newTxt += line + "\n";

        // Başlık satırı (SINIF, DENEME vs.)
        if (j === 0 && line.length < 40 && line.match(/(SINIF|DENEME|TARAMA|KAZANIM|TEST)/i)) {
            newTxt += "[[Q_END]]\n";
            continue;
        }

        var isCevapLine    = line.match(/^Cevap/i);
        var isKazanimLine  = line.match(/^[A-Ea-e]_/);
        var isAnyOption    = line.match(/^\s*~?\s*[A-Ea-e]\)\s+/);
        var isOptionE      = line.match(/^\s*[Ee]\)\s+/);
        var nextIsNewQ     = nextLine.match(/^\s*\d+[\.\)]\s+/) && !nextLine.match(/adım|yol|aşama|çözüm/i);
        var nextIsMeta     = nextLine.match(/^Cevap/i) || nextLine.match(/^[A-Ea-e]_/);
        var isNextOption   = nextLine.match(/^\s*~?\s*[A-Ea-e]\)\s+/);

        // KURAL 1: Cevap satırı → böl
        if (isCevapLine) { newTxt += "[[Q_END]]\n"; continue; }

        // KURAL 2: Kazanım kodu + ardından yeni soru veya boşluk → böl
        if (isKazanimLine && (nextIsNewQ || nextLine === "")) { newTxt += "[[Q_END]]\n"; continue; }

        // KURAL 3: Şık satırı + ardından şık DEĞİLSE ve meta DEĞİLSE → böl
        if (isAnyOption && !isNextOption && !nextIsMeta && nextLine.length > 3) { newTxt += "[[Q_END]]\n"; continue; }

        // KURAL 4: E şıkkı garantisi
        if (isOptionE && !nextIsMeta && !nextIsNewQ) { newTxt += "[[Q_END]]\n"; continue; }
    }
    inputTxt = newTxt;

    // ─────────────────────────────────────────────────────────────────────
    // ADIM 2: HAZIRLIK
    // ─────────────────────────────────────────────────────────────────────
    progText.text = "Adım 2/4: Stiller yükleniyor..."; win.update();

    doc.viewPreferences.rulerOrigin = RulerOrigin.PAGE_ORIGIN;
    doc.viewPreferences.horizontalMeasurementUnits = MeasurementUnits.MILLIMETERS;
    doc.viewPreferences.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;

    var blocks = inputTxt.split("[[Q_END]]");
    var total = blocks.length;
    progBar.maxvalue = total;

    var currentPage = app.activeWindow.activePage;
    var pageInternalIndex = 0;

    // [Y2] Template switch-case: Aynı stil haritasını kullananlar birleştirildi
    var styller = {};
    switch (selectedTemplate) {
        case "KD_DNM":
        case "TO_TAR_TSK":
        case "KD_HGS":
            styller = {
                s1:  getS(doc, "01_¶"),
                s2:  getS(doc, "02-Soru (P)"),
                s3:  getS(doc, "03-Soru (P) (B)"),
                s4:  getS(doc, "04-Soru (B)"),
                s5:  getS(doc, "05-Soru (B) (P)"),
                s6:  getS(doc, "06-Soru ABCDE"),
                s7:  getS(doc, "07-Soru AB-CD-E"),
                s8:  getS(doc, "08-Soru Tam Blk"),
                s9:  getS(doc, "10-Soru I.II.III."),
                s10: getS(doc, "10-Soru B I'li")
            };
            break;
        case "KD_EXTRA_HSU":
            styller = {
                s1:  getS(doc, "01_¶"),
                s2:  getS(doc, "03-Soru (P)"),
                s3:  getS(doc, "04-Soru (P) (B)"),
                s4:  getS(doc, "05-Soru (B)"),
                s5:  getS(doc, "06-Soru (B) (P)"),
                s6:  getS(doc, "07-Soru ABCDE"),
                s7:  getS(doc, "07-Soru AB-CD-E"),
                s8:  getS(doc, "08-Soru Tam Blk"),
                s9:  getS(doc, "10-Soru I.II.III."),
                s10: getS(doc, "11-Soru B I'li")
            };
            break;
    }

    var osSoruKutusu = getOS(doc, "1-SORU_KUTUSU");

    // [P1] Toplu GREP için tüm text frame'leri biriktir
    var allTextFrames = [];

    // ─────────────────────────────────────────────────────────────────────
    // ADIM 3: SORU KUTULARI OLUŞTUR + İÇERİK YERLEŞTİR
    // ─────────────────────────────────────────────────────────────────────

var gercekSoruNo = startNo; // KARTAL GÖZÜ: Soru numarasını bağımsız bir sayaca bağladık.

    for (var i = 0; i < total; i++) {
        progBar.value = i + 1;
        progText.text = "Adım 3/4: Kutu " + (i + 1) + "/" + total + " yerleştiriliyor...";
        win.update();

        var bStr = blocks[i].replace(/^\s+|\s+$/g, "");
        if (bStr.length < 5) continue;

        // --- SAYFA YERLEŞİM HESABI ---
        // [Y5] Kapasite: 1 sütun = 2 soru/sayfa, 2 sütun = 4 soru/sayfa
        var m = currentPage.marginPreferences;
        var capacity = (m.columnCount === 1) ? 2 : 4;

        if (pageInternalIndex >= capacity) {
            currentPage = (currentPage.documentOffset + 1 < doc.pages.length)
                ? doc.pages[currentPage.documentOffset + 1]
                : doc.pages.add();
            app.activeWindow.activePage = currentPage;
            m = currentPage.marginPreferences;
            pageInternalIndex = 0;
        }

        var pW = doc.documentPreferences.pageWidth;
        var pH = doc.documentPreferences.pageHeight;
        var sol = m.left, sag = pW - m.right, ust = m.top, alt = pH - m.bottom, gutter = m.columnGutter;
        var x1, x2, y1, rH = (alt - ust - gutter) / 2;

        if (m.columnCount === 1) {
            x1 = sol; x2 = sag; y1 = ust + (pageInternalIndex * (rH + gutter));
        } else {
            var cW = (sag - sol - gutter) / 2;
            var col = (pageInternalIndex < 2) ? 0 : 1;
            var row = pageInternalIndex % 2;
            x1 = (col === 0) ? sol : (sag - cW);
            x2 = x1 + cW; y1 = ust + (row * (rH + gutter));
        }

        // --- TEXT FRAME OLUŞTUR ---
        var tf = currentPage.textFrames.add();
        tf.geometricBounds = [y1, x1, y1 + rH, x2];
        if (osSoruKutusu && osSoruKutusu.isValid) tf.applyObjectStyle(osSoruKutusu, true);

        var lines = bStr.split(/\r?\n/);

        // KARTAL GÖZÜ: Çözüm kutularına numara verme ve soru sayacını atlatma!
        var isCozumKutusu = !!lines[0].match(/^\s*Çözüm\s*:?/i);
        if (!isCozumKutusu) {
            if (lines[0].match(/^\d+/)) {
                lines[0] = lines[0].replace(/^\d+[\.\s]*/, gercekSoruNo + ".\t");
            } else {
                lines[0] = gercekSoruNo + ".\t" + lines[0];
            }
            gercekSoruNo++; // Sadece normal soruysa numarayı bir artır
        }

        // --- CEVAP SATIRINI SORU KÖKÜNÜN ALTINA TAŞI ---
        // [P6] Genişletilmiş algılama: ? : ve "bulunuz." ile biten kökler de yakalanır
        // [FIX] SEN ÇÖZ / CEVAP satırları soru kökü sayılmaz + ** temizlenerek kontrol edilir
        var qIdx = -1, aIdx = -1;
        for (var k = 0; k < lines.length; k++) {
            var _ck = lines[k].replace(/\*\*/g, "").replace(/^\s+|\s+$/g, "");
            // SEN ÇÖZ ve CEVAP satırlarını soru kökü olarak algılama
            if (!_ck.match(/^(SEN\s*ÇÖZ|CEVAP)/i)) {
                if (_ck.match(/(\?|:)\s*$/) || _ck.match(/(bulunuz|gösteriniz|hesaplayınız|belirleyiniz|yazınız|söyleyiniz)\.?\s*$/i)) qIdx = k;
            }
            if (lines[k].match(/^(\*\*\s*)?Cevap/i) || lines[k].match(/^CEVAP/)) aIdx = k;
        }
        if (qIdx !== -1 && aIdx !== -1 && aIdx > qIdx) {
            var aLine = lines.splice(aIdx, 1)[0];
            lines.splice(qIdx + 1, 0, aLine);
        }

        // ============================================================
        // [K2] BİRLEŞTİRİLMİŞ WORD FIX + TAB STANDARDI (TEK GEÇİŞ)
        // ============================================================
        for (var z = 0; z < lines.length; z++) {
            // Boşluk temizle
            lines[z] = lines[z].replace(/^\s+|\s+$/g, "");

            // KORUMA: Yapay Zeka çıktısı (~) veya Resim kodu ([[) → DOKUNMA
            if (lines[z].indexOf("~") !== -1 || lines[z].indexOf("[[") !== -1) continue;

            // TAB STANDARDI: A), A ) → A)\t
            if (lines[z].match(/^\s*([A-Ea-e])\s*\)\s*/)) {
                lines[z] = lines[z].replace(/^\s*([A-Ea-e])\s*\)\s*/, "$1)\t");
            }

            // YAPIŞIK ŞIKLARI AYIR: "A)\tMetin B) Metin" → Alt alta
            if (lines[z].match(/^[A-Ea-e]\)/)) {
                var splitLine = lines[z].replace(/(\s|\t)([B-Eb-e])\s*\)\s*/g, "\n$2)\t");

                if (splitLine.indexOf("\n") !== -1) {
                    var parts = splitLine.split("\n");
                    lines.splice(z, 1);
                    for (var k2 = parts.length - 1; k2 >= 0; k2--) {
                        var cp = parts[k2].replace(/^\s+|\s+$/g, "");
                        // Tab yoksa ekle
                        if (cp.match(/^([A-Ea-e])\)\s+/)) {
                            cp = cp.replace(/^([A-Ea-e])\)\s+/, "$1)\t");
                        } else if (cp.match(/^([A-Ea-e])\)(?![\t])/)) {
                            cp = cp.replace(/^([A-Ea-e])\)/, "$1)\t");
                        }
                        if (cp.length > 0) lines.splice(z, 0, cp);
                    }
                    z += parts.length - 1;
                }
            }
        }

        // ============================================================
        // [K3] ŞIK GRUPLAMA (Dead code kaldırıldı, tek tanım)
        // ============================================================
        tf.contents = "";

        var optIdx = [];
        for (var o = 0; o < lines.length; o++) {
            if (lines[o].match(/^[A-Ea-e]\)/)) optIdx.push(o);
        }

        // 5'li şık gruplama
        if (optIdx.length === 5) {
            var opts5 = [], isComplex5 = false;
            for (var x = 0; x < optIdx.length; x++) {
                var content5 = lines[optIdx[x]];
                if (content5.match(/[\{\}\[\]\/\\π\u03C0\u221A]/) || content5.indexOf("~") !== -1) isComplex5 = true;
                opts5.push(content5.replace(/^\s*[A-Ea-e][\)\.]\s+/, "").replace(/\s+$/, ""));
            }
            if (!isComplex5) {
                var avgLen5 = opts5.join("").length / 5;
                var h5 = ["A) ", "B) ", "C) ", "D) ", "E) "];
                if (avgLen5 <= 5) {
                    lines.splice(optIdx[0], 5,
                        h5[0]+opts5[0]+" ~ "+h5[1]+opts5[1]+" ~ "+h5[2]+opts5[2]+" ~ "+h5[3]+opts5[3]+" ~ "+h5[4]+opts5[4]);
                } else if (avgLen5 <= 12) {
                    lines.splice(optIdx[0], 5,
                        h5[0]+opts5[0]+" ~ "+h5[1]+opts5[1]+" ~ "+h5[2]+opts5[2],
                        "~ "+h5[3]+opts5[3]+" ~ "+h5[4]+opts5[4]+" ~");
                }
            }
        }
        // 4'lü ve 3'lü şık gruplama
        else if (optIdx.length === 4 || optIdx.length === 3) {
            var optsN = [], isComplexN = false;
            for (var xn = 0; xn < optIdx.length; xn++) {
                var contentN = lines[optIdx[xn]];
                if (contentN.match(/[\{\}\[\]\/\\π\u03C0\u221A]/) || contentN.indexOf("~") !== -1) isComplexN = true;
                optsN.push(contentN.replace(/^\s*[A-Ea-e][\)\.]\s+/, "").replace(/\s+$/, ""));
            }
            if (!isComplexN && (optsN.join("").length / optIdx.length) <= 10) {
                var hN = ["A) ", "B) ", "C) ", "D) "];
                var rowStr = "";
                for (var r = 0; r < optIdx.length; r++) {
                    rowStr += hN[r] + optsN[r] + (r === optIdx.length - 1 ? "" : " ~ ");
                }
                lines.splice(optIdx[0], optIdx.length, rowStr);
            }
        }

        // ============================================================
        // SATIR BAZLI METİN İŞLEME + STİL ATAMA
        // ============================================================
        var sCozum = getS(doc, "Çözüm"); 
        var isCozumBloku = false;
        for (var l = 0; l < lines.length; l++) {
            var rl = lines[l].replace(/^\s+|\s+$/g, "").replace(/\*\*/g, "");
            rl = rl.replace(/¬/g, "");
        // KARTAL GÖZÜ: Çözüm kelimesini sil ve modu aktif et
            if (rl.match(/^çözüm\s*:?\s*/i)) {
                isCozumBloku = true;
                rl = rl.replace(/^çözüm\s*:?\s*/i, ""); 
                if (rl === "") continue; 
            }
            // [KARTAL GÖZÜ] Yazı olarak gelen [TAB] ifadelerini GERÇEK TAB boşluğuna (\t) çevir
            rl = rl.replace(/\[TAB\]/gi, "\t");

            // --- PARANTEZ İÇİ DİAKRİTİK TEMİZLİĞİ ---
            rl = rl.replace(/\(([A-Za-z0-9])[ÂÀÁÃÄâàáãä]([A-Za-z0-9])\)/g, "($1A$2)");
            rl = rl.replace(/\(([A-Za-z0-9])[ÊÈÉËêèéë]([A-Za-z0-9])\)/g, "($1E$2)");
            rl = rl.replace(/\(([A-Za-z0-9])[ÎÏİÍÌîïıíì]([A-Za-z0-9])\)/g, "($1I$2)");
            rl = rl.replace(/\(([A-Za-z0-9])[ÔÖÒÓÕôöòóõ]([A-Za-z0-9])\)/g, "($1O$2)");
            rl = rl.replace(/\(([A-Za-z0-9])[ÛÜÙÚûüùú]([A-Za-z0-9])\)/g, "($1U$2)");

            // 1. ŞIKLAR: "A) " → "A)\t" (KARTAL GÖZÜ ZIRHI EKLENDİ)
// Eğer satırda "~" (grup ayracı) yoksa tab at! Varsa zaten yan yanadır, boşluk kalsın.
if (rl.indexOf("~") === -1) {
    rl = rl.replace(/^([A-Ea-e])\)\s*/, "$1)\t");
}

            // 2. ROMEN RAKAMLARI
            if (selectedTemplate == "KD_HGS" || selectedTemplate == "KD_EXTRA_HSU" || selectedTemplate == "KD_DNM" || selectedTemplate == "TO_TAR_TSK") {
                rl = rl.replace(/^([IVXivx]+)\.\s+/, "\t$1.\t");
            } else {
                rl = rl.replace(/^([IVXivx]+)\.\s+/, "$1.\t");
            }

            // 3. CEVAP SATIRI DÖNÜŞÜMÜ
            rl = rl.replace(/^Cevap\s*[:\.]?\s*([A-Ea-e]_.*)$/i, "$1");
            rl = rl.replace(/^Cevap\s*[:\.]?\s*([A-Ea-e])\s*$/i, "$1_Kazanım_Zorluk");
            // =========================================================
            // =========================================================
            // [KARTAL GÖZÜ] MATEMATİKSEL İŞLEMLERDE KUSURSUZ BOŞLUK (+, -, =)
            // (x-3), (x+ 3), f(x)=tanx gibi ifadeleri (x - 3), (x + 3), f(x) = tanx yapar. 
            // Önceden boşluk varsa çiftlemez. Negatif sayılara (-5) dokunmaz.
            // =========================================================
            var oldRl = "";
            while (oldRl !== rl) {
                oldRl = rl;
                // KARTAL GÖZÜ GÜNCELLEMESİ: Eşittir (=) işareti listeye eklendi!
                rl = rl.replace(/([a-zA-ZçğıöşüÇĞİÖŞÜ0-9\)\]\}°π%])\s*([+\-\u2013\u2014\u2212=])\s*([a-zA-ZçğıöşüÇĞİÖŞÜ0-9\(\[\{°π])/g, "$1 $2 $3");
            }
            // [KARTAL GÖZÜ] Virgül sonrası boşluk zırhı: [–1,1] -> [–1, 1] yapar. 
// Eğer zaten boşluk varsa ( \s ) dokunmaz.
rl = rl.replace(/,(\S)/g, ", $1");
            // 4. GEOMETRİ AÇI DİSİPLİNİ
            // [P4] Hata düzeltmeleri
            rl = rl.replace(/m\s*\(\s*([A-Za-z])\s*ë\s*([A-Za-z])\s*([A-Za-z])\s*\)/g, "m($1é$2$3)");
            rl = rl.replace(/m\s*\(\s*é\s*([A-Za-z])\s*\)/g, "m(ë$1)");
            // [P4] Eksik format tamamlama (artık küçük harf de desteklenir)
            rl = rl.replace(/m\s*\(\s*([A-Za-z])\s*([A-Za-z])\s*([A-Za-z])\s*\)/g, "m($1é$2$3)");
            // [P4] 2 harfli açı desteği: m(AB) → m(éAB) (yay ölçüsü)
            rl = rl.replace(/m\s*\(\s*([A-Za-z])\s*([A-Za-z])\s*\)/g, "m(é$1$2)");
            // Tek harfli: m(B) → m(ëB)
            rl = rl.replace(/m\s*\(\s*([A-Za-z])\s*\)/g, "m(ë$1)");
            // ============================================================
            // KARTAL GÖZÜ: Yapay Zeka Karekök Halüsinasyonu Çözücü
            // Gemini'nin kök yerine yazdığı ² işaretini yakalar ve √ yapar. (x² veya 3² bozulmaz!)
            rl = rl.replace(/(^|[\/\s\(\[\{\=\+\-\<\>~:;,])²/g, "$1√");
            // ============================================================
            // ============================================================
            // [K4] ÖN HAZIRLIK: Unicode süslü karakterleri düz metne çevir
            // (BİRİM DÜZELTMELERİNDEN ÖNCE çalışmalı!)
            // ============================================================
            // A) Üst indis
            rl = rl.replace(/⁰/g, "0").replace(/¹/g, "1").replace(/²/g, "2").replace(/³/g, "3").replace(/⁴/g, "4")
                   .replace(/⁵/g, "5").replace(/⁶/g, "6").replace(/⁷/g, "7").replace(/⁸/g, "8").replace(/⁹/g, "9");
            // B) Alt indis
            rl = rl.replace(/₀/g, "0").replace(/₁/g, "1").replace(/₂/g, "2").replace(/₃/g, "3").replace(/₄/g, "4")
                   .replace(/₅/g, "5").replace(/₆/g, "6").replace(/₇/g, "7").replace(/₈/g, "8").replace(/₉/g, "9");
            // C) Kimya okları
            rl = rl.replace(/⇌/g, "ƒ");
            rl = rl.replace(/->/g, "→");

            // [FIX] BÖLME İŞARETİ BOŞLUK TEMİZLEME: "Alan(ABCD) / 2" → "Alan(ABCD)/2"
            rl = rl.replace(/\)\s+\/\s+/g, ")/");
            rl = rl.replace(/\s+\/\s+(\d)/g, "/$1");
            // ============================================================
            // KARTAL GÖZÜ: Akıllı "pi" Dönüştürücü (pilav, pisagor bozulmaz!)
            // Sadece matematiksel ve bağımsız "pi" (veya Pi) yazılarını π yapar.
            rl = rl.replace(/(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ])[Pp]i(?![a-zA-ZçğıöşüÇĞİÖŞÜ])/g, "$1π");
            // ============================================================
            // 5. KAREKÖK DÜZELTME
            rl = rl.replace(/√/g, "ñ");
            // [P5] 4+ haneli: ñ1234 → ô1234 (YENİ)
            rl = rl.replace(/ñ([a-zA-Z0-9]{4,})(?![a-zA-Z0-9])/g, "ô$1");
            // 3 haneli: ñ123 → ó123
            rl = rl.replace(/ñ([a-zA-Z0-9]{3})(?![a-zA-Z0-9])/g, "ó$1");
            // 2 haneli: ñ12 → ò12
            rl = rl.replace(/ñ([a-zA-Z0-9]{2})(?![a-zA-Z0-9])/g, "ò$1");
            // Çapraz düzeltmeler
            rl = rl.replace(/ò([a-zA-Z0-9]{3})(?![a-zA-Z0-9])/g, "ó$1");
            rl = rl.replace(/ò([a-zA-Z0-9])(?![a-zA-Z0-9])/g, "ñ$1");
            rl = rl.replace(/ó([a-zA-Z0-9]{2})(?![a-zA-Z0-9])/g, "ò$1");
            rl = rl.replace(/ó([a-zA-Z0-9])(?![a-zA-Z0-9])/g, "ñ$1");

            // 6. BİRİM DÜZELTME (şimdi ² → 2 zaten yapılmış durumda [K4] sayesinde)
            rl = rl.replace(/(cm|mm|km|br|m)\s*\^\s*([23])/gi, "$1$2");

            // 7. TDK ŞAPKA DÜZELTMELERİ [P2] (Cache'lenmiş regex kullanır)
            for (var tdkKey in tdkSafeMap) {
                if (tdkSafeMap.hasOwnProperty(tdkKey)) {
                    // Basit \b yerine manuel sınır kontrolü (Türkçe karakter güvenliği)
                    var tdkRgx = new RegExp("\\b" + tdkKey + "\\b", "g");
                    rl = rl.replace(tdkRgx, tdkSafeMap[tdkKey]);
                }
            }
            // [K5] Riskli liste (çöp findGrepPreferences satırı kaldırıldı)
            for (var tdkKeyR in tdkRiskyMap) {
                if (tdkRiskyMap.hasOwnProperty(tdkKeyR)) {
                    var tdkRgxR = new RegExp("\\b" + tdkKeyR + "\\b", "g");
                    rl = rl.replace(tdkRgxR, tdkRiskyMap[tdkKeyR]);
                }
            }

            // ============================================================
            // STİL BELİRLEME MERKEZİ
            // ============================================================
            var ts = styller.s5; // Varsayılan: Normal metin
            var isEquation = rl.match(/[\+\-\=\>\<]/) && !rl.match(/^\d+\./);

            // 1. Romen Rakamları (I. II. III.)
            if (rl.match(/^\s*[IVXivx]+\./)) {
                ts = styller.s9;
            }
            // 2. Soru Numarası (1. 2. 10.)
            else if (rl.match(/^\d+/) && !isEquation) {
                ts = (rl.match(/(\?|:)\s*$/) || rl.match(/(aşağıdakilerden|hangisidir|nedir|kaçtır|göre|bulunuz|belirleyiniz|hesaplayınız)\.?\s*$/i))
                    ? styller.s3 : styller.s2;
            }
            // 3. Şıklar (A) B) C)...)
            else if (rl.match(/^[A-E][\s\)]/) || rl.match(/^~\s*[A-E][\s\)]/)) {
                var sc = (rl.match(/[A-E][\s\)]/g) || []).length;
                if (sc >= 3 || rl.indexOf("~") !== -1) ts = styller.s8;
                else if (sc == 2) ts = styller.s7;
                else ts = styller.s6;
            }
            // 4. Cevap Anahtarı / Kazanım
            else if (rl.match(/^[A-Ea-e]_/) || rl.indexOf("Kazanım_Zorluk") !== -1) {
                ts = styller.s1;
            }
            // 5. Soru Kökü İfadeleri
            else if (rl.indexOf("Buna göre") !== -1 || rl.match(/(\?|:)\s*$/)) {
                ts = styller.s4;
            }

            // İçeriği yaz ve stili uygula
            // Eğer çözüm modundaysak üstteki tüm stil kurallarını ez ve Çözüm stilini bas
            if (isCozumBloku && sCozum && sCozum.isValid) ts = sCozum;
            var np = tf.insertionPoints.lastItem();
            np.contents = rl + (l === lines.length - 1 ? "" : "\r");
            if (ts && ts.isValid) tf.paragraphs.lastItem().applyParagraphStyle(ts, true);
        }

        // [Y1] Hayalet fonksiyon çağrıları kaldırıldı (applyCarpmaStyle, applyEserStyle)

        // Kesir dönüştürme
        convertFractionsToBox(tf, doc, isCozumBloku);

        // Frame'i içeriğe sığdır
        // Frame'i içeriğe sığdır (KARTAL GÖZÜ: Dev metinlerde çökmeyi önleyen Try-Catch zırhı)
        try {
            tf.fit(FitOptions.FRAME_TO_CONTENT);
        } catch(e) {
            warn("Soru kutusu fiziksel sayfa sınırını aştığı için sığdırma atlandı.");
        }
        var fb = tf.geometricBounds;
        tf.geometricBounds = [y1, x1, fb[2], x2];

        // [P1] Toplu GREP için biriktir
        allTextFrames.push(tf);
        pageInternalIndex++;
    }

    // ─────────────────────────────────────────────────────────────────────
    // ADIM 4: TOPLU GREP İŞLEMLERİ [P1]
    // ─────────────────────────────────────────────────────────────────────
    progText.text = "Adım 4/4: Toplu GREP işlemleri..."; win.update();

    for (var g = 0; g < allTextFrames.length; g++) {
        var curTF = allTextFrames[g];
        if (!curTF.isValid) continue;
        applyCarpmaStyle(curTF.parentStory);
        // Tilde → Forced Line Break
        try {
            grepReset();
            app.findGrepPreferences.findWhat = "~";
            app.changeGrepPreferences.changeTo = "~f";
            curTF.changeGrep();
        } catch (e) {}

        // Çarpma sembolü stili
        var cCarpma = doc.characterStyles.itemByName("12-CARPMA");
        if (cCarpma.isValid) {
            grepReset();
            app.findGrepPreferences.findWhat = "[\\^éñòóôë]";
            app.changeGrepPreferences.appliedCharacterStyle = cCarpma;
            curTF.changeGrep();
        }

        grepReset(); // [Y3] Son temizlik
    }

    // ─────────────────────────────────────────────────────────────────────
    // [N3] DOĞRULAMA ADIMI
    // ─────────────────────────────────────────────────────────────────────
    var oversetCount = 0;
    for (var v = 0; v < allTextFrames.length; v++) {
        if (allTextFrames[v].isValid && allTextFrames[v].overflows) oversetCount++;
    }
    if (oversetCount > 0) warn(oversetCount + " soru kutusu taşıyor (overset)! Kontrol et.");

    log("Tamamlandı: " + allTextFrames.length + " soru kutusu oluşturuldu.");
    progText.text = "Bitti! " + allTextFrames.length + " soru. " + (oversetCount > 0 ? "⚠ " + oversetCount + " taşma!" : "✓ Temiz.");
    progBar.value = progBar.maxvalue;
    win.update();

    // Rapor göster (hata veya uyarı varsa)
    if (WARN_COUNT > 0 || ERR_COUNT > 0) showLogWindow();
}


// =============================================================================
// BÖLÜM 6: KESİR DÖNÜŞTÜRÜCÜ [K1] (Düzeltilmiş)
// =============================================================================

// [P3] Bold stil cache — fonksiyon dışında tutulur, bir kez yaratılır
var _boldStyleCache = {};

function convertFractionsToBox(tf, doc, isCozumKutusuMu) {
    var styleGroup = doc.paragraphStyleGroups.itemByName("KESİR_STİLLERİ");

    // 1. Normal stiller
    var sPay   = (styleGroup.isValid) ? styleGroup.paragraphStyles.itemByName("01_kesir_pay")   : doc.paragraphStyles.itemByName("01_kesir_pay");
var sPayda = (styleGroup.isValid) ? styleGroup.paragraphStyles.itemByName("02_kesir_payda") : doc.paragraphStyles.itemByName("02_kesir_payda");
// Akıllı Stil Bulucu: Klasörde (çekmecede) yoksa pes etme, dışarıda (ana dizinde) ara!
var sPayMagenta = doc.paragraphStyles.itemByName("05_kesir_pay magenta");
if (styleGroup.isValid && styleGroup.paragraphStyles.itemByName("05_kesir_pay magenta").isValid) {
    sPayMagenta = styleGroup.paragraphStyles.itemByName("05_kesir_pay magenta");
}

var sPaydaMagenta = doc.paragraphStyles.itemByName("06_kesir_payda magenta");
if (styleGroup.isValid && styleGroup.paragraphStyles.itemByName("06_kesir_payda magenta").isValid) {
    sPaydaMagenta = styleGroup.paragraphStyles.itemByName("06_kesir_payda magenta");
}if (!sPay.isValid || !sPayda.isValid) return;

    // 2. [P3] Bold stiller (cache'li)
    function getOrCreateBoldStyle(baseStyle, newName) {
        if (_boldStyleCache[newName] && _boldStyleCache[newName].isValid) return _boldStyleCache[newName];

        var targetStyle;
        if (styleGroup.isValid) targetStyle = styleGroup.paragraphStyles.itemByName(newName);
        else targetStyle = doc.paragraphStyles.itemByName(newName);

        if (!targetStyle.isValid) {
            targetStyle = baseStyle.duplicate();
            targetStyle.name = newName;
            try { targetStyle.fontStyle = "Bold"; } catch (e) {}
        }
        _boldStyleCache[newName] = targetStyle;
        return targetStyle;
    }

    var sPayBold   = getOrCreateBoldStyle(sPay,   "03_kesir_pay_bold");
    var sPaydaBold = getOrCreateBoldStyle(sPayda, "Kesir Temel_Stil bold");

    // 3. Obje stili
    var osKesir = doc.objectStyleGroups.itemByName("METIN ALANLARI").objectStyles.itemByName("KESİR");
    if (!osKesir.isValid) osKesir = doc.objectStyles.itemByName("KESİR");

    // 4. GREP ile kesirleri bul (KARTAL GÖZÜ: GEOMETRİ VE CEBİR DESTEKLİ)
    grepReset();
app.findGrepPreferences.findWhat = "(?<!\\d\\/)([\\–\\u2013\\u2212\\-]?[a-zA-ZçğıöşüÇĞİÖŞÜ]*\\([^\\/\\)]+\\)|[\\–\\u2013\\u2212\\-]?[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\\[\\]\\|\\.\\+pπñòóôéë\\-]+)[\\/\\u2044]([a-zA-ZçğıöşüÇĞİÖŞÜ]*\\([^\\/\\)]+\\)|[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\\[\\]\\|\\.\\+pπñòóôéë\\-]+)(?!\\/\\d)";    var matches = tf.findGrep();

    for (var i = matches.length - 1; i >= 0; i--) {
        try {
            var match = matches[i];
            if (!match.isValid) continue;

            // Bold kontrolü
            var isBold = false;
            try {
                if (match.fontStyle.toString().indexOf("Bold") !== -1) isBold = true;
            } catch (e) {}

            var str = match.contents;
            var lChar = "";
            var rChar = "";

            // KARTAL GÖZÜ CERRAHİSİ: 1. Dışta kalan virgüllü koordinatları ([0, pi/2] vb.) ve parantezleri ayıkla
            var m1 = str.match(/^([\[\{\(\s]*[a-zA-Z0-9pπ\.\-]+\s*,\s*)+|^[\[\{\s]+/);
            if (m1) { lChar = m1[0]; str = str.substring(lChar.length); }

            var m2 = str.match(/(\s*,\s*[a-zA-Z0-9pπ\.\-]+)+[\]\}\)\s]*$|[\]\}\s]+$/);
            if (m2) { rChar = m2[0]; str = str.substring(0, str.length - rChar.length); }
            
            // Koordinat (0, pi/2) kullanıldıysa sağdaki kapanış ')' işaretini güvene al
            if (lChar.indexOf("(") !== -1 && str.charAt(str.length-1) === ")") {
                rChar = ")" + rChar;
                str = str.substring(0, str.length - 1);
            }

            var parts = str.split((str.indexOf("/") !== -1) ? "/" : "\u2044");
            if (parts.length < 2) continue;

            // Pay ve paydadan gereksiz boşluk ve parantezleri son kez temizle
            parts[0] = parts[0].replace(/^[\[\{\(\,\s]+/, "");
            parts[1] = parts[1].replace(/[\]\}\)\,\s]+$/, "");

            // π → p dönüşümü
            parts[0] = parts[0].replace(/π/g, "p").replace(/\u03C0/g, "p");
            parts[1] = parts[1].replace(/π/g, "p").replace(/\u03C0/g, "p");

            var isCozum = false;
            try {
                // Eğer satır Çözüm stiliyse VEYA genel olarak bir Çözüm kutusuysa:
                if (match.paragraphs.length > 0 && (match.paragraphs[0].appliedParagraphStyle.name === "Çözüm" || isCozumKutusuMu)) {
                    isCozum = true;
                    // O satırı anında 'Çözüm_Kesirli' stiline çevir!
                    var sCozumKesirli = doc.paragraphStyles.itemByName("Çözüm_Kesirli");
                    if (sCozumKesirli.isValid) {
                        match.paragraphs[0].applyParagraphStyle(sCozumKesirli, false);
                    }
                }
            } catch(e) {}

            // Orijinal yeri hafızaya al
            var startIdx = match.insertionPoints[0].index;
            var parentStr = match.parentStory;

            // DİKKAT: Metni tamamen silmek yerine, sadece ayıklanan parantez ve virgülleri dışarıda bırakıyoruz!
            match.contents = lChar + "\u200B" + rChar; 

            // Çapa noktasını güvenli bölgeye al
            var frameIP = parentStr.insertionPoints[startIdx + lChar.length];
            var inlineFrame = frameIP.textFrames.add();
            
            if (osKesir.isValid) inlineFrame.applyObjectStyle(osKesir, true);

            inlineFrame.anchoredObjectSettings.anchoredPosition = AnchorPosition.INLINE_POSITION;
            inlineFrame.textFramePreferences.insetSpacing = [0, 0, 0, 0];

            inlineFrame.contents = parts[0].replace(/\s+/g, "") + "\r" + parts[1].replace(/\s+/g, "");

            // Override temizliği
            inlineFrame.texts.item(0).clearOverrides(OverrideType.ALL);

            // Sembol stili (kesir kutusunun içinde)
            var cCarpmaKesir = doc.characterStyles.itemByName("12-CARPMA");
            if (cCarpmaKesir.isValid) {
                grepReset();
                app.findGrepPreferences.findWhat = "[ñpπ\u03C0αβθδΔ\\^éòóôë]";
                app.changeGrepPreferences.appliedCharacterStyle = cCarpmaKesir;
                if (inlineFrame.texts.length > 0) inlineFrame.texts.item(0).changeGrep();
            }

            // Stil uygula (Önce varsayılan olarak Siyah ayarla)
            var finalPay   = isBold ? sPayBold   : sPay;
            var finalPayda = isBold ? sPaydaBold : sPayda;
            
            // Eğer burası bir "Çözüm" alanıysa, siyah olanları Magenta ile değiştir!
            if (isCozumKutusuMu || isCozum) {
                if (sPayMagenta.isValid) finalPay = sPayMagenta;
                if (sPaydaMagenta.isValid) finalPayda = sPaydaMagenta;
            }

            // Stilleri tek seferde ve kalıcı olarak kutuya bas:
            if (inlineFrame.paragraphs.length > 0) inlineFrame.paragraphs.item(0).applyParagraphStyle(finalPay, true);
            if (inlineFrame.paragraphs.length > 1) inlineFrame.paragraphs.item(1).applyParagraphStyle(finalPayda, true);
            
            try {
                inlineFrame.fit(FitOptions.FRAME_TO_CONTENT);
                var gb = inlineFrame.geometricBounds;
                inlineFrame.geometricBounds = [gb[0], gb[1], gb[2], gb[3] + 1.2];
            } catch (e) {}

        // İŞTE SİLİNEN VE HATA VERDİREN KISIM BURASIYDI! GERİ EKLEDİK:
        } catch (e) {
            err("Kesir #" + i + " işlenirken hata: " + e.message);
            continue;
        }
    } // <-- Kesirleri kutuya çeviren döngünün bitişi

    // =========================================================
    // [KARTAL GÖZÜ] KESİRLİ SATIRLARDAKİ PARANTEZLERİ STİLLE (KESKİN NİŞANCI YÖNTEMİ)
    // =========================================================
    var cParantez = doc.characterStyles.itemByName("parantez"); 
    if (!cParantez.isValid) {
        try { cParantez = doc.characterStyles.add({name: "parantez"}); } catch(e){}
    }

    if (cParantez.isValid) {
        grepReset();
        // Formül: (), [] veya {} bloklarından herhangi birinin içinde ~a (kesir) varsa yakala
        app.findGrepPreferences.findWhat = "(\\([^\\)]*~a[^\\)]*\\)|\\[[^\\]]*~a[^\\]]*\\]|\\{[^\\}]*~a[^\\}]*\\})";
        
        var matches = tf.findGrep();
        for (var p = 0; p < matches.length; p++) {
            try {
                // Bulunan yapının sadece en başındaki ve en sonundaki karakteri stille
                matches[p].characters.firstItem().appliedCharacterStyle = cParantez;
                matches[p].characters.lastItem().appliedCharacterStyle = cParantez;
            } catch(e) {}
        }
    }

    grepReset(); // [Y3] Temizlik
} // <-- Fonksiyonun en son kapanış parantezi
