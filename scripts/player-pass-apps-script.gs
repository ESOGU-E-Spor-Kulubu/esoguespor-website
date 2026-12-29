/**
 * ============================================================================
 * ESOGÜ E-SPOR KULÜBÜ — Player Pass Seviye 2 Otomasyon (Google Apps Script)
 * ============================================================================
 *
 * NE YAPAR?
 *   1. Bağlı iki formdan birine yeni yanıt düştüğünde:
 *        "Form Yanıtları 1" = Ekip Başvuru Formu  → Statü "Ekip Üyesi" (Ekip Kartı)
 *        "Form Yanıtları 2" = Üye Kayıt Formu     → Statü "Üye" (Üye Kartı)
 *      - "Sayfa1" sekmesine otomatik satır açar (mükerrer e-posta kontrolü ile)
 *      - Kişi zaten kayıtlıysa yeni satır açmaz. Üye Kartı sahibi ekibe başvurursa
 *        statüsünü kendiliğinden değiştirmez; Statü hücresini sarıya boyar ve not
 *        bırakır. Ekibe kabul edersen Statü'yü elle "Ekip Üyesi" yaparsın.
 *      - Sıradaki Üye Kodu (ESOGU-001, ESOGU-002...), 21 karakterli gizli Token,
 *        6 haneli PIN, QR için ayrı VerifyToken ve hazır Pass Linki üretir
 *        (hepsi Utilities.getUuid tabanlı güvenli rastgelelikle)
 *      - Durum'u güvenlik için "PASİF" (onay bekliyor) olarak bırakır
 *
 *   2. Yönetim "Sayfa1"de bir satırın Durum sütununu "AKTİF" yaptığında:
 *      - Eksik Kod / Token / PIN / Link varsa önce onları tamamlar
 *      - Üyenin E-Mail adresine otomatik olarak özel tek tık Player Pass linkini,
 *        Üye Kodunu ve 6 haneli PIN'ini içeren şık HTML e-posta gönderir
 *      - "Mail Durumu" sütununu tarih/saat ile işaretler (aynı kişiye 2 kez gitmez)
 *
 *   3. "Sayfa1"e elle yeni bir Ad Soyad yazdığınızda:
 *      - Kod, Statü, Dönem, Token, PIN ve Pass Linki alanlarını otomatik doldurur
 *
 *   4. Üst menüye "⚡ ESOGÜ Pass" menüsü ekler:
 *      - Eksik Kod / Token / PIN / Link Tamamla
 *      - Onaylı (AKTİF) Üyelere Mail Gönder
 *      - Seçili Satıra Maili Tekrar Gönder
 *      - Form Yanıtlarını (Ekip + Üye) Sayfa1'e Aktar
 *
 * KURULUM (1 Dakika):
 *   1. Google E-Tablonuzda: Uzantılar > Apps Script
 *   2. Açılan editördeki her şeyi silip bu dosyanın tamamını yapıştırın ve Kaydedin (Ctrl+S)
 *   3. Sol menüden Proje Ayarları (dişli ikonu) > Komut Dosyası Özellikleri (Script Properties):
 *        Özellik: RESEND_API_KEY
 *        Değer  : Resend'den aldığınız "re_..." API anahtarı
 *      (Güvenlik için anahtar kod içinde değil, yalnızca Script Properties içinde tutulur.)
 *   4. "Sayfa1" sekmesinde I sütunu "Pass Linki"nin yanına:
 *        J1 = E-Mail
 *        K1 = Mail Durumu
 *      başlıklarını ekleyin (veya menüden ilk çalıştırmada script kendisi de ekler).
 *   5. Sol menüden Tetikleyiciler (saat ikonu) > "+ Tetikleyici Ekle":
 *        Tetikleyici 1:
 *          - Çalıştırılacak işlev: onFormSubmitHandler
 *          - Etkinlik kaynağı: E-tablodan
 *          - Etkinlik türü: Form gönderildiğinde
 *        Tetikleyici 2:
 *          - Çalıştırılacak işlev: onEditHandler
 *          - Etkinlik kaynağı: E-tablodan
 *          - Etkinlik türü: Düzenlendiğinde
 *   6. Google izin ekranında kulüp Gmail hesabınızla onay verin. Hazır!
 *
 * GÜVENLİK KURULUMU (Faz 3, ilk kart dağıtımından önce):
 *   1. Komut Dosyası Özellikleri'ne ekleyin:
 *        Özellik: PASS_PIN_PEPPER
 *        Değer  : Vercel'deki PASS_PIN_PEPPER ile birebir aynı uzun rastgele değer
 *   2. Menü > "🔐 API Sayfasını Güncelle" → "API" sekmesi oluşur. Bu sekmede düz PIN,
 *      düz token ve tam öğrenci numarası YOKTUR (yalnızca hash'ler ve maskeli numara).
 *   3. Dosya > Paylaş > Web'de yayınla: "Sayfa1" yayınını KALDIRIN; yalnızca "API" sekmesini
 *      CSV olarak yayınlayın. Çıkan adresi Vercel'de PASS_SHEET_CSV_URL olarak güncelleyin.
 *   4. Menü > "🔐 Güvenlik Yükseltmesi: Tüm PIN ve Linkleri Yenile" (bir kez). Ardından
 *      "Onaylı (AKTİF) Üyelere Mail Gönder" ile yeni bilgileri gönderin.
 *   Sayfa1 artık yalnızca yönetim içindir; hiçbir şekilde yayınlanmamalıdır.
 *
 * ÜYE KAYIT FORMUNU EKLEMEK:
 *   1. Yeni formda: Yanıtlar > E-Tabloya bağla > "Mevcut e-tabloyu seç" > bu e-tablo.
 *      Google "Form Yanıtları 2" adında yeni bir sekme açar. Sekme adı farklıysa
 *      aşağıdaki CONFIG.FORM_SHEETS içindeki adı ona göre düzeltin.
 *   2. Soru başlıkları: "Ad Soyad", "E-posta", "Öğrenci Numarası" (script bu adlarla tanır).
 *   3. Yeni tetikleyici gerekmez: "Form gönderildiğinde" tetikleyicisi bu e-tabloya
 *      bağlı tüm formlar için çalışır.
 * ============================================================================
 */

const CONFIG = {
  PASS_SHEET_NAME: "Sayfa1",
  FORM_SHEET_NAME: "Form Yanıtları 1", // Eski kurulumlarla uyum için (Ekip formu)

  // Kart kademeleri (Sayfa1 > D: Statü sütununa yazılan değerler)
  ROLES: {
    MEMBER: "Üye",        // Üye Kartı: kısa üye kaydını dolduran ESOGÜ öğrencileri
    TEAM: "Ekip Üyesi",   // Ekip Kartı: kulüpte görev alan aktif ekip
  },

  // Hangi form yanıt sekmesi hangi statüyü verir
  FORM_SHEETS: {
    "Form Yanıtları 1": "TEAM",   // Ekip Başvuru Formu (mevcut form)
    "Form Yanıtları 2": "MEMBER", // Üye Kayıt Formu (yeni form)
  },
  ANNOUNCEMENT_SHEET_NAME: "Duyuru",
  API_SHEET_NAME: "API",         // Web'de yayınlanan tek sekme (API bunu okur)
  PEPPER_PROP: "PASS_PIN_PEPPER", // PIN hash'i için gizli değer (Komut Dosyası Özellikleri)
  SHEET_KEY_PROP: "PASS_SHEET_KEY", // API sekmesini web uygulamasından okumak için gizli anahtar
  PIN_LENGTH: 6,
  BASE_PASS_URL: "https://esoguespor.org/pass/",
  CODE_PREFIX: "ESOGU-",
  CODE_DIGITS: 3,               // ESOGU-001, ESOGU-002 ...
  DEFAULT_ROLE: "Üye",          // Sayfa1'e elle eklenen satırlarda varsayılan statü (gerekirse elle değiştirin)
  DEFAULT_TERM: "2026-2027",    // Akademik dönem
  DEFAULT_STATUS: "PASİF",      // Formdan gelenler yönetim onayına kadar PASİF kalır
  TOKEN_LENGTH: 21,
  SENDER_NAME: "ESOGÜ E-Spor Kulübü",
  SENDER_EMAIL: "pass@esoguespor.org",        // Player Pass gönderici adresi
  ANNOUNCEMENT_EMAIL: "duyuru@esoguespor.org", // Toplu duyuru gönderici adresi
  REPLY_TO: "iletisim@esoguespor.org",        // Üye maili yanıtlarsa cevap buraya düşer
  UNSUBSCRIBE_SUBJECT: "Listeden çık",        // Duyurulardan çıkma talebi bu konuyla REPLY_TO adresine gelir
  RESEND_API_KEY_PROP: "RESEND_API_KEY",      // Değer Apps Script > Proje Ayarları > Komut Dosyası Özellikleri'nden okunur

  // Sayfa1 sütun numaraları (1 = A, 2 = B, ...)
  COLS: {
    CODE: 1,        // A: Üye Kodu
    NAME: 2,        // B: Ad Soyad
    STUDENT_NO: 3,  // C: Öğrenci No
    ROLE: 4,        // D: Statü
    TERM: 5,        // E: Dönem
    STATUS: 6,      // F: Durum
    TOKEN: 7,       // G: Token
    PIN: 8,         // H: PIN
    LINK: 9,        // I: Pass Linki
    EMAIL: 10,      // J: E-Mail (yeni sütun)
    MAIL_STATE: 11, // K: Mail Durumu (yeni sütun)
    VERIFY: 12,     // L: VerifyToken (QR doğrulama kimliği)
    ANNOUNCE_OK: 13, // M: Duyuru İzni (EVET / boş)
    PHOTO_OK: 14,   // N: Fotoğraf İzni (EVET / boş)
  },
};

/**
 * E-Tablo açıldığında üst menüye "⚡ ESOGÜ Pass" menüsünü ekler.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("⚡ ESOGÜ Pass")
    .addItem("Eksik Kod / Token / PIN / Link Tamamla", "fillMissingPassFields")
    .addItem("Onaylı (AKTİF) Üyelere Mail Gönder", "sendPendingActiveEmails")
    .addItem("Seçili Satıra Maili Tekrar Gönder", "resendSelectedRowEmail")
    .addSeparator()
    .addItem("Form Yanıtlarını (Ekip + Üye) Sayfa1'e Aktar", "syncAllFormResponses")
    .addSeparator()
    .addItem("🔐 API Sayfasını Güncelle", "syncApiSheet")
    .addItem("🔐 Güvenlik Yükseltmesi: Tüm PIN ve Linkleri Yenile", "rotateAllCredentials")
    .addItem("🔑 Gizli API Anahtarı Oluştur (Web Uygulaması)", "setupSheetApiKey")
    .addSeparator()
    .addItem("📢 Duyuru Sekmesini Hazırla / Aç", "setupAnnouncementSheet")
    .addItem("🧪 Duyuruyu Test Alıcısına Gönder", "sendAnnouncementTest")
    .addItem("🚀 Duyuruyu Gönder (Duyuru İzni Verenler)", "sendAnnouncementToActiveMembers")
    .addToUi();
}

/**
 * TETİKLEYİCİ 1: Form gönderildiğinde çalışır (Installable Trigger: On form submit)
 */
function onFormSubmitHandler(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return;

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const passSheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
    if (!passSheet) return;

    // Yanıtın hangi form sekmesinden geldiğini bul (Ekip mi, Üye mi?)
    const formSheet = e && e.range ? e.range.getSheet() : ss.getSheetByName(CONFIG.FORM_SHEET_NAME);
    if (!formSheet) return;
    const role = roleForFormSheet_(formSheet.getName());
    if (!role) return; // Bu e-tabloya bağlı başka bir form: Player Pass'e dokunmaz

    ensureExtraHeaders_(passSheet);

    let fullName = "";
    let email = "";
    let studentNo = "";
    let consents = { announce: false, photo: false };

    if (e && e.namedValues) {
      fullName = pickNamedValue_(e.namedValues, ["Ad - Soyad", "Ad Soyad", "Adınız Soyadınız"]);
      email = pickNamedValue_(e.namedValues, ["E-Mail", "E-posta", "E-Posta", "Email"]);
      studentNo = pickNamedValue_(e.namedValues, [
        "Öğrenci Numaranız",
        "Öğrenci Numarası",
        "Öğrenci No",
        "Okul Numarası",
        "Okul No",
      ]);
      const answers = [];
      Object.keys(e.namedValues).forEach(function (k) {
        (e.namedValues[k] || []).forEach(function (v) { answers.push(v); });
      });
      consents = detectConsents_(answers);
    } else {
      const lastFormRow = formSheet.getLastRow();
      if (lastFormRow < 2) return;
      const parsed = readFormRow_(formSheet, lastFormRow);
      fullName = parsed.name;
      email = parsed.email;
      studentNo = parsed.studentNo;
      consents = { announce: parsed.announceOk, photo: parsed.photoOk };
    }

    fullName = cleanText_(fullName);
    email = cleanText_(email).toLowerCase();
    studentNo = cleanText_(studentNo);
    if (!fullName) return;

    appendMemberIfNotExists_(passSheet, {
      name: fullName,
      email: email,
      studentNo: studentNo,
      role: role,
      announceOk: consents.announce,
      photoOk: consents.photo,
    });
    syncApiSheet_(ss);
  } finally {
    lock.releaseLock();
  }
}

/**
 * TETİKLEYİCİ 2: Sayfa1 düzenlendiğinde çalışır (Installable Trigger: On edit)
 * - Ad Soyad yazılınca eksik Kod/Token/PIN/Link'i otomatik doldurur.
 * - Durum sütunu "AKTİF" yapılınca (ve daha önce mail gitmemişse) otomatik mail gönderir.
 */
function onEditHandler(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== CONFIG.PASS_SHEET_NAME) return;

  const startRow = e.range.getRow();
  const numRows = e.range.getNumRows();
  const startCol = e.range.getColumn();
  const endCol = startCol + e.range.getNumColumns() - 1;
  if (startRow < 2) return;

  const touchesName = startCol <= CONFIG.COLS.NAME && endCol >= CONFIG.COLS.NAME;
  const touchesStatus = startCol <= CONFIG.COLS.STATUS && endCol >= CONFIG.COLS.STATUS;
  const touchesApiFields = startCol <= CONFIG.COLS.VERIFY;
  if (!touchesName && !touchesStatus && !touchesApiFields) return;

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return;

  try {
    ensureExtraHeaders_(sheet);

    for (let row = startRow; row < startRow + numRows; row++) {
      const name = cleanText_(sheet.getRange(row, CONFIG.COLS.NAME).getValue());
      if (!name) continue;

      ensureRowFields_(sheet, row);

      if (touchesStatus) {
        const statusVal = cleanText_(sheet.getRange(row, CONFIG.COLS.STATUS).getValue());
        const mailState = cleanText_(sheet.getRange(row, CONFIG.COLS.MAIL_STATE).getValue());
        if (isStatusActive_(statusVal) && !mailState.startsWith("GÖNDERİLDİ")) {
          sendPassEmailForRow_(sheet, row, false);
        }
      }
    }
    // Statü, Durum, Ad, Öğrenci No gibi her değişiklik API sayfasına hemen yansır
    syncApiSheet_(sheet.getParent());
  } finally {
    lock.releaseLock();
  }
}

/**
 * MENÜ: Sayfa1'deki tüm eksik Üye Kodu / Token / PIN / Link alanlarını doldurur.
 */
function fillMissingPassFields() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!sheet) return;

  ensureExtraHeaders_(sheet);
  const lastRow = sheet.getLastRow();
  let updated = 0;

  for (let row = 2; row <= lastRow; row++) {
    const name = cleanText_(sheet.getRange(row, CONFIG.COLS.NAME).getValue());
    if (!name) continue;
    if (ensureRowFields_(sheet, row)) updated++;
  }

  const apiResult = syncApiSheet_(ss);
  SpreadsheetApp.getUi().alert(
    "Tamamlandı",
    updated + " satırdaki eksik alanlar dolduruldu." + (apiResult.warning ? "\n\n" + apiResult.warning : ""),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * MENÜ: Durumu AKTİF olup henüz mail gitmemiş tüm üyelere e-posta gönderir.
 */
function sendPendingActiveEmails() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!sheet) return;

  ensureExtraHeaders_(sheet);
  const lastRow = sheet.getLastRow();
  let sent = 0;
  let skippedNoEmail = 0;

  for (let row = 2; row <= lastRow; row++) {
    const name = cleanText_(sheet.getRange(row, CONFIG.COLS.NAME).getValue());
    if (!name) continue;

    const statusVal = cleanText_(sheet.getRange(row, CONFIG.COLS.STATUS).getValue());
    const mailState = cleanText_(sheet.getRange(row, CONFIG.COLS.MAIL_STATE).getValue());
    if (!isStatusActive_(statusVal) || mailState.startsWith("GÖNDERİLDİ")) continue;

    ensureRowFields_(sheet, row);
    const ok = sendPassEmailForRow_(sheet, row, false);
    if (ok) sent++;
    else skippedNoEmail++;
  }

  SpreadsheetApp.getUi().alert(
    "Mail Gönderimi Tamamlandı",
    "Gönderilen mail: " + sent + (skippedNoEmail ? "\nE-postası eksik/hatalı satır: " + skippedNoEmail : ""),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * MENÜ: Seçili satırdaki üyeye Player Pass mailini (daha önce gitmiş olsa bile) tekrar gönderir.
 */
function resendSelectedRowEmail() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();

  if (sheet.getName() !== CONFIG.PASS_SHEET_NAME) {
    ui.alert("Uyarı", "Lütfen '" + CONFIG.PASS_SHEET_NAME + "' sekmesinde bir üye satırı seçin.", ui.ButtonSet.OK);
    return;
  }

  const row = sheet.getActiveRange().getRow();
  if (row < 2) {
    ui.alert("Uyarı", "Lütfen başlık yerine bir üye satırı seçin.", ui.ButtonSet.OK);
    return;
  }

  ensureExtraHeaders_(sheet);
  ensureRowFields_(sheet, row);

  const ok = sendPassEmailForRow_(sheet, row, true);
  if (ok) {
    ui.alert("Gönderildi", row + ". satırdaki üyeye Player Pass maili gönderildi.", ui.ButtonSet.OK);
  } else {
    ui.alert("Gönderilemedi", row + ". satırda geçerli bir E-Mail adresi bulunamadı.", ui.ButtonSet.OK);
  }
}

/**
 * MENÜ: Bağlı form sekmelerindeki (Ekip + Üye) mevcut tüm yanıtları Sayfa1'e (çift kayıt açmadan) aktarır.
 */
function syncAllFormResponses() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  const passSheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!passSheet) {
    ui.alert("Hata", "Sayfa1 bulunamadı. CONFIG.PASS_SHEET_NAME ayarını kontrol edin.", ui.ButtonSet.OK);
    return;
  }

  ensureExtraHeaders_(passSheet);
  let added = 0;
  let flagged = 0;
  const missing = [];

  Object.keys(CONFIG.FORM_SHEETS).forEach(function (sheetName) {
    const formSheet = ss.getSheetByName(sheetName);
    if (!formSheet) {
      missing.push(sheetName);
      return;
    }
    const role = roleForFormSheet_(sheetName);
    const lastFormRow = formSheet.getLastRow();
    for (let r = 2; r <= lastFormRow; r++) {
      const entry = readFormRow_(formSheet, r);
      if (!entry.name) continue;
      entry.role = role;
      const result = appendMemberIfNotExists_(passSheet, entry);
      if (result === "added") added++;
      if (result === "flagged") flagged++;
    }
  });

  syncApiSheet_(ss);
  let msg = added + " yeni kayıt Sayfa1'e aktarıldı.";
  if (flagged) msg += "\n" + flagged + " Üye Kartı sahibi ekibe başvurmuş: Statü hücreleri sarıyla işaretlendi.";
  if (missing.length) msg += "\nBulunamayan sekme: " + missing.join(", ") + " (form henüz bağlanmamış olabilir).";
  ui.alert("Senkronizasyon Tamamlandı", msg, ui.ButtonSet.OK);
}

/* ============================================================================
 * YARDIMCI FONKSİYONLAR
 * ============================================================================ */

function ensureExtraHeaders_(sheet) {
  const studentNoHeader = cleanText_(sheet.getRange(1, CONFIG.COLS.STUDENT_NO).getValue());
  const emailHeader = cleanText_(sheet.getRange(1, CONFIG.COLS.EMAIL).getValue());
  const mailStateHeader = cleanText_(sheet.getRange(1, CONFIG.COLS.MAIL_STATE).getValue());
  if (!studentNoHeader) sheet.getRange(1, CONFIG.COLS.STUDENT_NO).setValue("Öğrenci No");
  if (!emailHeader) sheet.getRange(1, CONFIG.COLS.EMAIL).setValue("E-Mail");
  if (!mailStateHeader) sheet.getRange(1, CONFIG.COLS.MAIL_STATE).setValue("Mail Durumu");
  const extra = [
    [CONFIG.COLS.VERIFY, "VerifyToken"],
    [CONFIG.COLS.ANNOUNCE_OK, "Duyuru İzni"],
    [CONFIG.COLS.PHOTO_OK, "Fotoğraf İzni"],
  ];
  extra.forEach(function (pair) {
    if (!cleanText_(sheet.getRange(1, pair[0]).getValue())) sheet.getRange(1, pair[0]).setValue(pair[1]);
  });
}

function readFormRow_(formSheet, row) {
  const headers = formSheet.getRange(1, 1, 1, formSheet.getLastColumn()).getValues()[0];
  const values = formSheet.getRange(row, 1, 1, formSheet.getLastColumn()).getValues()[0];

  let name = "";
  let email = "";
  let studentNo = "";

  for (let i = 0; i < headers.length; i++) {
    const h = normalizeTr_(headers[i]);
    if (!name && (h === "adsoyad" || h === "adinizsoyadiniz" || h === "isim")) {
      name = cleanText_(values[i]);
    }
    if (!email && (h === "email" || h === "eposta" || h === "epostaadresi" || h === "mail")) {
      email = cleanText_(values[i]).toLowerCase();
    }
    if (!studentNo && (h === "ogrencino" || h === "ogrencinumarasi" || h === "ogrencinumaraniz" || h === "ogrno" || h === "okulno" || h === "okulnumarasi")) {
      studentNo = cleanText_(values[i]);
    }
  }
  const consents = detectConsents_(values);
  return { name: name, email: email, studentNo: studentNo, announceOk: consents.announce, photoOk: consents.photo };
}

/**
 * Form yanıtlarındaki isteğe bağlı izin kutularını tanır (bkz. belgeler/kvkk-form-ve-hukuki-inceleme.md).
 * "Kulüp duyurularını ... almak istiyorum" → duyuru izni
 * "... fotoğrafların ... paylaşılmasına izin veriyorum" → fotoğraf izni
 */
function detectConsents_(answers) {
  let announce = false;
  let photo = false;
  (answers || []).forEach(function (raw) {
    String(raw == null ? "" : raw).split(/,(?=\s*\S)/).forEach(function (part) {
      const n = normalizeTr_(part);
      if (n.indexOf("duyuru") !== -1 && n.indexOf("almakistiyorum") !== -1) announce = true;
      if (n.indexOf("fotograf") !== -1 && n.indexOf("izinveriyorum") !== -1) photo = true;
    });
  });
  return { announce: announce, photo: photo };
}

/**
 * Form sekmesi adına göre statüyü döndürür; Player Pass ile ilgisi olmayan bir sekmeyse "" döner.
 */
function roleForFormSheet_(sheetName) {
  const key = CONFIG.FORM_SHEETS[sheetName];
  return key ? CONFIG.ROLES[key] : "";
}

function isTeamRole_(role) {
  const n = normalizeTr_(role);
  return n === normalizeTr_(CONFIG.ROLES.TEAM) || n === "aktifuye" || n.indexOf("yonetim") !== -1 || n.indexOf("takim") !== -1;
}

/**
 * Kişiyi Sayfa1'e ekler. Dönüş:
 *   "added"   : yeni satır açıldı
 *   "flagged" : Üye Kartı sahibi ekibe başvurdu, Statü hücresi işaretlendi (statü değişmedi)
 *   ""        : zaten kayıtlı, bir şey yapılmadı
 */
function appendMemberIfNotExists_(passSheet, entry) {
  const lastRow = passSheet.getLastRow();
  // Formdan gelen her değer tabloya yazılmadan önce formüle karşı temizlenir
  const safeName = safeCellText_(entry.name);
  const safeStudentNo = safeCellText_(entry.studentNo);
  const targetEmail = safeCellText_(entry.email).toLowerCase();
  if (!safeName) return "";
  const targetNameNorm = normalizeTr_(safeName);
  const role = entry.role || CONFIG.DEFAULT_ROLE;

  if (lastRow >= 2) {
    const existing = passSheet.getRange(2, 1, lastRow - 1, CONFIG.COLS.MAIL_STATE).getValues();
    for (let i = 0; i < existing.length; i++) {
      const rowEmail = cleanText_(existing[i][CONFIG.COLS.EMAIL - 1]).toLowerCase();
      const rowNameNorm = normalizeTr_(existing[i][CONFIG.COLS.NAME - 1]);
      const sameEmail = targetEmail && rowEmail && rowEmail === targetEmail;
      const sameName = !targetEmail && rowNameNorm && rowNameNorm === targetNameNorm;
      if (!sameEmail && !sameName) continue;

      const sheetRow = i + 2;
      // Yeni formda verilen isteğe bağlı izinleri mevcut kayda işle (geri alma yalnızca elle yapılır)
      if (entry.announceOk) passSheet.getRange(sheetRow, CONFIG.COLS.ANNOUNCE_OK).setValue("EVET");
      if (entry.photoOk) passSheet.getRange(sheetRow, CONFIG.COLS.PHOTO_OK).setValue("EVET");
      // Öğrenci No boşsa yeni formdan gelenle tamamla
      const rowStudentNo = cleanText_(existing[i][CONFIG.COLS.STUDENT_NO - 1]);
      if (!rowStudentNo && safeStudentNo) {
        const cell = passSheet.getRange(sheetRow, CONFIG.COLS.STUDENT_NO);
        cell.setNumberFormat("@");
        cell.setValue(safeStudentNo);
      }
      // Üye Kartı sahibi ekibe başvurduysa: statüyü değiştirme, yönetime işaretle
      const rowRole = cleanText_(existing[i][CONFIG.COLS.ROLE - 1]);
      if (role === CONFIG.ROLES.TEAM && !isTeamRole_(rowRole)) {
        const roleCell = passSheet.getRange(sheetRow, CONFIG.COLS.ROLE);
        const note = "Ekip başvurusu: " + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm") +
          "\nKabul ederseniz Statü'yü \"" + CONFIG.ROLES.TEAM + "\" yapın ve sarı rengi kaldırın.";
        if (roleCell.getNote().indexOf("Ekip başvurusu") === -1) {
          roleCell.setNote(note);
          roleCell.setBackground("#fde68a");
          return "flagged";
        }
      }
      return "";
    }
  }

  const nextCode = generateNextCode_(passSheet);
  const token = generateUniqueToken_(passSheet);
  const pin = generatePin_();
  const link = CONFIG.BASE_PASS_URL + token;

  const newRow = lastRow + 1;
  passSheet.getRange(newRow, CONFIG.COLS.STUDENT_NO).setNumberFormat("@");
  passSheet.getRange(newRow, CONFIG.COLS.PIN).setNumberFormat("@");
  passSheet.getRange(newRow, 1, 1, CONFIG.COLS.MAIL_STATE).setValues([[
    nextCode,
    safeName,
    safeStudentNo,
    role,
    CONFIG.DEFAULT_TERM,
    CONFIG.DEFAULT_STATUS,
    token,
    pin,
    link,
    targetEmail,
    "ONAY BEKLİYOR"
  ]]);
  passSheet.getRange(newRow, CONFIG.COLS.VERIFY, 1, 3).setValues([[
    generateUniqueVerifyToken_(passSheet),
    entry.announceOk ? "EVET" : "",
    entry.photoOk ? "EVET" : "",
  ]]);

  return "added";
}

function ensureRowFields_(sheet, row) {
  const range = sheet.getRange(row, 1, 1, CONFIG.COLS.MAIL_STATE);
  const vals = range.getValues()[0];
  let changed = false;

  if (!cleanText_(vals[CONFIG.COLS.CODE - 1])) {
    vals[CONFIG.COLS.CODE - 1] = generateNextCode_(sheet);
    changed = true;
  }
  if (!cleanText_(vals[CONFIG.COLS.ROLE - 1])) {
    vals[CONFIG.COLS.ROLE - 1] = CONFIG.DEFAULT_ROLE;
    changed = true;
  }
  if (!cleanText_(vals[CONFIG.COLS.TERM - 1])) {
    vals[CONFIG.COLS.TERM - 1] = CONFIG.DEFAULT_TERM;
    changed = true;
  }
  if (!cleanText_(vals[CONFIG.COLS.STATUS - 1])) {
    vals[CONFIG.COLS.STATUS - 1] = CONFIG.DEFAULT_STATUS;
    changed = true;
  }
  if (!cleanText_(vals[CONFIG.COLS.TOKEN - 1])) {
    vals[CONFIG.COLS.TOKEN - 1] = generateUniqueToken_(sheet);
    changed = true;
  }
  if (!cleanText_(vals[CONFIG.COLS.PIN - 1])) {
    vals[CONFIG.COLS.PIN - 1] = generatePin_();
    changed = true;
  }

  const expectedLink = CONFIG.BASE_PASS_URL + cleanText_(vals[CONFIG.COLS.TOKEN - 1]);
  if (cleanText_(vals[CONFIG.COLS.LINK - 1]) !== expectedLink) {
    vals[CONFIG.COLS.LINK - 1] = expectedLink;
    changed = true;
  }

  if (changed) {
    // Satır tablodan okunup geri yazıldığı için metinler burada da formüle karşı temizlenir
    [CONFIG.COLS.NAME, CONFIG.COLS.STUDENT_NO, CONFIG.COLS.EMAIL].forEach(function (col) {
      if (typeof vals[col - 1] === "string") vals[col - 1] = safeCellText_(vals[col - 1]);
    });
    sheet.getRange(row, CONFIG.COLS.PIN).setNumberFormat("@");
    range.setValues([vals]);
  }
  const verifyCell = sheet.getRange(row, CONFIG.COLS.VERIFY);
  if (!cleanText_(verifyCell.getValue())) {
    verifyCell.setValue(generateUniqueVerifyToken_(sheet));
    changed = true;
  }
  return changed;
}

function sendPassEmailForRow_(sheet, row, forceResend) {
  const vals = sheet.getRange(row, 1, 1, CONFIG.COLS.MAIL_STATE).getValues()[0];
  const code = cleanText_(vals[CONFIG.COLS.CODE - 1]);
  const name = cleanText_(vals[CONFIG.COLS.NAME - 1]);
  const role = cleanText_(vals[CONFIG.COLS.ROLE - 1]) || CONFIG.DEFAULT_ROLE;
  const term = cleanText_(vals[CONFIG.COLS.TERM - 1]) || CONFIG.DEFAULT_TERM;
  const token = cleanText_(vals[CONFIG.COLS.TOKEN - 1]);
  const pin = cleanText_(vals[CONFIG.COLS.PIN - 1]);
  const link = cleanText_(vals[CONFIG.COLS.LINK - 1]) || (CONFIG.BASE_PASS_URL + token);
  const email = cleanText_(vals[CONFIG.COLS.EMAIL - 1]);
  const mailState = cleanText_(vals[CONFIG.COLS.MAIL_STATE - 1]);

  if (!forceResend && mailState.startsWith("GÖNDERİLDİ")) return false;

  if (!email || email.indexOf("@") === -1) {
    sheet.getRange(row, CONFIG.COLS.MAIL_STATE).setValue("E-POSTA YOK");
    return false;
  }

  const subject = "ESOGÜ E-Spor Kulübü – Player Pass Kartın Hazır";
  const plainBody = [
    "Merhaba " + name + ",",
    "",
    "ESOGÜ E-Spor Kulübü üyeliğin onaylandı. Dijital Player Pass kartın kullanıma hazır.",
    "",
    "Kart bağlantın: " + link,
    "",
    "Üye Kodun: " + code,
    "6 Haneli PIN: " + pin,
    "Statü: " + role + " (" + term + ")",
    "",
    "Bağlantıyı telefonundan bir kez açtığında kartın cihazına otomatik kaydedilir; sonrasında esoguespor.org/pass adresinden tek tıkla açabilirsin.",
    "",
    "Topluluğumuza Katıl:",
    "- WhatsApp Topluluğu: https://esoguespor.org/whatsapp",
    "- Sesli İletişim Kanalımız: https://esoguespor.org/sesli-kanal",
    "- Tüm Resmi Bağlantılar: https://esoguespor.org/linkler",
    "",
    "Soruların olursa bu e-postayı yanıtlayabilirsin.",
    "",
    "İyi oyunlar,",
    "ESOGÜ E-Spor Kulübü"
  ].join("\n");

  const htmlBody = buildEmailHtml_({
    name: name,
    code: code,
    pin: pin,
    role: role,
    term: term,
    link: link,
  });

  try {
    if (getResendApiKey_()) {
      sendViaResend_({
        to: email,
        subject: subject,
        text: plainBody,
        html: htmlBody,
      });
    } else {
      // Yedek: RESEND_API_KEY Script Properties'te tanımlı değilse Gmail üzerinden gönderir
      GmailApp.sendEmail(email, subject, plainBody);
    }

    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm");
    sheet.getRange(row, CONFIG.COLS.MAIL_STATE).setValue("GÖNDERİLDİ (" + stamp + ")");
    return true;
  } catch (err) {
    sheet.getRange(row, CONFIG.COLS.MAIL_STATE).setValue("HATA: " + String(err.message || err).slice(0, 80));
    return false;
  }
}

function getResendApiKey_() {
  const raw = PropertiesService.getScriptProperties().getProperty(CONFIG.RESEND_API_KEY_PROP);
  const key = String(raw || "").trim();
  return key.indexOf("re_") === 0 ? key : "";
}

function sendViaResend_(payload) {
  const apiKey = getResendApiKey_();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY tanımlı değil (Apps Script > Proje Ayarları > Komut Dosyası Özellikleri).");
  }
  const fromEmail = payload.fromEmail || CONFIG.SENDER_EMAIL;
  const body = {
    from: CONFIG.SENDER_NAME + " <" + fromEmail + ">",
    to: [payload.to],
    reply_to: CONFIG.REPLY_TO,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  };
  if (payload.headers) body.headers = payload.headers;
  const res = UrlFetchApp.fetch("https://api.resend.com/emails", {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + apiKey,
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });

  const status = res.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error("Resend HTTP " + status + ": " + res.getContentText().slice(0, 120));
  }
}

function buildEmailHtml_(m) {
  const safeName = escapeHtml_(m.name);
  const safeCode = escapeHtml_(m.code);
  const safePin = escapeHtml_(m.pin);
  const safeRole = escapeHtml_(m.role);
  const safeTerm = escapeHtml_(m.term);
  const safeLink = escapeHtml_(m.link);

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1f2937;max-width:560px;margin:0 auto;padding:20px;">' +
      '<div style="border-top:4px solid #19256E;padding-top:18px;">' +
        '<table style="width:100%;border-collapse:collapse;margin:0 0 18px;">' +
          '<tr>' +
            '<td style="width:52px;vertical-align:middle;">' +
              '<img src="https://esoguespor.org/img/marka/logo-96.png" alt="ESOGÜ E-Spor Kulübü" width="46" height="44" style="display:block;border:0;">' +
            '</td>' +
            '<td style="vertical-align:middle;padding-left:10px;">' +
              '<div style="font-size:15px;font-weight:700;color:#0f172a;line-height:1.2;">ESOGÜ E-Spor Kulübü</div>' +
              '<div style="font-size:11px;letter-spacing:1.4px;color:#388890;font-weight:700;text-transform:uppercase;margin-top:2px;">PLAYER PASS // RESMİ ÜYELİK</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +
        '<h2 style="margin:0 0 10px;font-size:20px;color:#0f172a;">Hoş geldin, ' + safeName + '!</h2>' +
        '<p style="margin:0 0 16px;color:#334155;">ESOGÜ E-Spor Kulübü üyeliğin onaylandı. Anlaşmalı işletmelerde ve kulüp etkinliklerinde kullanabileceğin QR doğrulamalı dijital <strong>Player Pass</strong> kartın hazır.</p>' +
        '<p style="margin:0 0 20px;">' +
          '<a href="' + safeLink + '" style="display:inline-block;padding:12px 24px;background:#19256E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:8px;">Player Pass Kartımı Aç</a>' +
        '</p>' +
        '<table style="width:100%;max-width:400px;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;margin:0 0 16px;">' +
          '<tr><td style="padding:8px 12px;color:#475569;border-bottom:1px solid #e2e8f0;">Üye Kodu</td><td style="padding:8px 12px;text-align:right;font-family:monospace;font-weight:700;color:#0f172a;border-bottom:1px solid #e2e8f0;">' + safeCode + '</td></tr>' +
          '<tr><td style="padding:8px 12px;color:#475569;border-bottom:1px solid #e2e8f0;">6 Haneli PIN</td><td style="padding:8px 12px;text-align:right;font-family:monospace;font-weight:700;color:#0f172a;border-bottom:1px solid #e2e8f0;">' + safePin + '</td></tr>' +
          '<tr><td style="padding:8px 12px;color:#475569;">Statü / Dönem</td><td style="padding:8px 12px;text-align:right;color:#0f172a;">' + safeRole + ' (' + safeTerm + ')</td></tr>' +
        '</table>' +
        '<p style="margin:0 0 14px;font-size:13px;color:#475569;">Bağlantıya telefonundan bir kez tıkladığında kartın cihazına otomatik kaydedilir; sonrasında <strong>esoguespor.org/pass</strong> adresinden tek tıkla açabilirsin.</p>' +
        '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;margin:18px 0;">' +
          '<div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:8px;">Henüz topluluğumuza katılmadın mı?</div>' +
          '<p style="margin:0 0 10px;font-size:13px;color:#475569;">Anlık turnuva duyuruları, watchparty ve oyun lobileri için kanallarımıza hemen katılabilirsin:</p>' +
          '<p style="margin:0;">' +
            '<a href="https://esoguespor.org/whatsapp" style="display:inline-block;padding:8px 14px;background:#16a34a;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;border-radius:6px;margin-right:8px;margin-bottom:6px;">WhatsApp Topluluğu</a>' +
            '<a href="https://esoguespor.org/sesli-kanal" style="display:inline-block;padding:8px 14px;background:#334155;color:#ffffff;font-weight:700;font-size:13px;text-decoration:none;border-radius:6px;margin-right:8px;margin-bottom:6px;">Sesli İletişim Kanalımız</a>' +
            '<a href="https://esoguespor.org/linkler" style="display:inline-block;padding:8px 14px;background:#ffffff;color:#19256E;border:1px solid #cbd5e1;font-weight:700;font-size:13px;text-decoration:none;border-radius:6px;margin-bottom:6px;">Tüm Bağlantılar</a>' +
          '</p>' +
        '</div>' +
        '<p style="margin:0 0 14px;font-size:12px;color:#64748b;word-break:break-all;">Doğrudan kart bağlantın: <a href="' + safeLink + '" style="color:#19256E;">' + safeLink + '</a></p>' +
        '<p style="margin:0;color:#334155;">Soruların olursa bu e-postayı yanıtlayabilirsin.<br>İyi oyunlar,<br><strong>ESOGÜ E-Spor Kulübü</strong></p>' +
      '</div>' +
    '</div>'
  );
}

function generateNextCode_(sheet) {
  const lastRow = sheet.getLastRow();
  let maxNum = 0;
  const prefixUpper = CONFIG.CODE_PREFIX.toUpperCase();

  if (lastRow >= 2) {
    const codes = sheet.getRange(2, CONFIG.COLS.CODE, lastRow - 1, 1).getValues();
    for (let i = 0; i < codes.length; i++) {
      const raw = cleanText_(codes[i][0]).toUpperCase();
      if (raw.startsWith(prefixUpper)) {
        const num = parseInt(raw.slice(prefixUpper.length), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    }
  }
  const next = String(maxNum + 1).padStart(CONFIG.CODE_DIGITS, "0");
  return CONFIG.CODE_PREFIX + next;
}

/**
 * Güvenli rastgele kimlik: Utilities.getUuid() (sunucu tarafı güvenli rastgelelik) + SHA-256.
 * Math.random kullanılmaz. Çıktı: harf ve rakamlardan oluşan `length` karakter.
 */
function generateRandomId_(length) {
  let out = "";
  while (out.length < length) {
    const digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      Utilities.getUuid() + Utilities.getUuid(),
      Utilities.Charset.UTF_8
    );
    out += Utilities.base64EncodeWebSafe(digest).replace(/[^A-Za-z0-9]/g, "");
  }
  return out.slice(0, length);
}

function collectColumnSet_(sheet, col) {
  const set = {};
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const vals = sheet.getRange(2, col, lastRow - 1, 1).getValues();
    for (let i = 0; i < vals.length; i++) {
      const v = cleanText_(vals[i][0]);
      if (v) set[v] = true;
    }
  }
  return set;
}

function generateUniqueToken_(sheet) {
  const existing = collectColumnSet_(sheet, CONFIG.COLS.TOKEN);
  for (let attempt = 0; attempt < 20; attempt++) {
    const token = generateRandomId_(CONFIG.TOKEN_LENGTH);
    if (!existing[token]) return token;
  }
  throw new Error("Benzersiz token üretilemedi.");
}

function generateUniqueVerifyToken_(sheet) {
  const existing = collectColumnSet_(sheet, CONFIG.COLS.VERIFY);
  for (let attempt = 0; attempt < 20; attempt++) {
    const token = "v" + generateRandomId_(CONFIG.TOKEN_LENGTH);
    if (!existing[token]) return token;
  }
  throw new Error("Benzersiz VerifyToken üretilemedi.");
}

function generatePin_() {
  // UUID'nin rastgele 48 bitinden 6 haneli PIN (modülo sapması ihmal edilebilir düzeyde: < 1e-8)
  const hex = Utilities.getUuid().replace(/-/g, "").slice(-12);
  const num = parseInt(hex, 16) % Math.pow(10, CONFIG.PIN_LENGTH);
  return String(num).padStart(CONFIG.PIN_LENGTH, "0");
}

/* ============================================================================
 * GÜVENLİK: Hash'ler ve Web'de yayınlanan "API" sayfası
 * ============================================================================ */

function getPepper_() {
  return cleanText_(PropertiesService.getScriptProperties().getProperty(CONFIG.PEPPER_PROP));
}

function bytesToHex_(bytes) {
  return bytes
    .map(function (b) {
      const v = (b + 256) % 256;
      return (v < 16 ? "0" : "") + v.toString(16);
    })
    .join("");
}

function sha256Hex_(text) {
  return bytesToHex_(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8)
  );
}

// api/pass.js > computePinHash ile birebir aynı olmalı: "h1:" + HMAC-SHA256(pepper, KOD + ":" + PIN)
function hashPin_(code, pin, pepper) {
  const message = String(code).trim().toUpperCase() + ":" + String(pin).trim();
  return "h1:" + bytesToHex_(Utilities.computeHmacSha256Signature(message, pepper, Utilities.Charset.UTF_8));
}

function maskStudentNo_(value) {
  const s = cleanText_(value);
  if (!s || s.indexOf("•") !== -1 || s.length <= 4) return s;
  return "•".repeat(Math.min(6, s.length - 4)) + s.slice(-4);
}

/**
 * Sayfa1'den "API" sekmesini yeniden üretir. Bu sekme Web'de yayınlanan TEK sekmedir:
 * düz PIN, düz token ve tam öğrenci numarası içermez.
 * Dönüş: { rows: yazılan satır sayısı, warning: uyarı metni veya "" }
 */
function syncApiSheet_(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  const passSheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!passSheet) return { rows: 0, warning: "Sayfa1 bulunamadı." };

  const pepper = getPepper_();
  const header = ["Üye Kodu", "Ad Soyad", "Öğrenci No", "Statü", "Dönem", "Durum", "TokenHash", "PinHash", "VerifyToken"];
  const out = [header];

  const lastRow = passSheet.getLastRow();
  if (lastRow >= 2) {
    const data = passSheet.getRange(2, 1, lastRow - 1, CONFIG.COLS.VERIFY).getValues();
    for (let i = 0; i < data.length; i++) {
      const r = data[i];
      const code = cleanText_(r[CONFIG.COLS.CODE - 1]);
      const name = safeCellText_(r[CONFIG.COLS.NAME - 1]);
      if (!code || !name) continue;
      const token = cleanText_(r[CONFIG.COLS.TOKEN - 1]);
      const pin = cleanText_(r[CONFIG.COLS.PIN - 1]);
      out.push([
        code,
        name,
        maskStudentNo_(safeCellText_(r[CONFIG.COLS.STUDENT_NO - 1])),
        cleanText_(r[CONFIG.COLS.ROLE - 1]) || CONFIG.DEFAULT_ROLE,
        cleanText_(r[CONFIG.COLS.TERM - 1]) || CONFIG.DEFAULT_TERM,
        cleanText_(r[CONFIG.COLS.STATUS - 1]) || CONFIG.DEFAULT_STATUS,
        token ? sha256Hex_(token) : "",
        pin && pepper ? hashPin_(code, pin, pepper) : "",
        cleanText_(r[CONFIG.COLS.VERIFY - 1]),
      ]);
    }
  }

  let apiSheet = ss.getSheetByName(CONFIG.API_SHEET_NAME);
  if (!apiSheet) apiSheet = ss.insertSheet(CONFIG.API_SHEET_NAME);
  apiSheet.clearContents();
  apiSheet.getRange(1, 1, out.length, header.length).setNumberFormat("@").setValues(out);
  apiSheet.setFrozenRows(1);

  return {
    rows: out.length - 1,
    warning: pepper
      ? ""
      : "UYARI: Komut Dosyası Özellikleri'nde " + CONFIG.PEPPER_PROP + " tanımlı değil. PinHash sütunu boş kaldı; " +
        "Üye Kodu + PIN ile giriş çalışmaz (kart linkleri çalışır).",
  };
}

/**
 * WEB UYGULAMASI: API sekmesini yalnızca gizli anahtarı bilen sunucuya (Vercel /api/pass) CSV olarak verir.
 * Böylece "Web'de yayınla" ile herkese açık CSV adresi gerekmez.
 * Dağıtım: Dağıt > Yeni dağıtım > Web uygulaması; "Şu kullanıcı olarak çalıştır: Ben", "Erişim: Herkes".
 * Anahtar istek gövdesinde gelir (adreste değil); yanlışsa yalnızca "DENIED" döner.
 */
function doPost(e) {
  const expected = cleanText_(PropertiesService.getScriptProperties().getProperty(CONFIG.SHEET_KEY_PROP));
  const given = cleanText_(e && e.parameter ? e.parameter.key : "");
  if (expected.length < 32 || !constantTimeEqual_(given, expected)) {
    return ContentService.createTextOutput("DENIED").setMimeType(ContentService.MimeType.TEXT);
  }
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.API_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 1) {
    return ContentService.createTextOutput("").setMimeType(ContentService.MimeType.CSV);
  }
  const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getDisplayValues();
  const csv = values.map(function (row) {
    return row.map(function (cell) {
      const v = String(cell);
      return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }).join(",");
  }).join("\r\n");
  return ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.CSV);
}

function doGet() {
  return ContentService.createTextOutput("DENIED").setMimeType(ContentService.MimeType.TEXT);
}

function constantTimeEqual_(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/**
 * MENÜ: Web uygulaması için yeni gizli anahtar üretir ve bir kez gösterir.
 * Değeri Vercel'de PASS_SHEET_KEY olarak kaydedin. Yeniden üretirseniz eskisi hemen geçersiz olur.
 */
function setupSheetApiKey() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(CONFIG.SHEET_KEY_PROP)) {
    const again = ui.alert(
      "Anahtar Zaten Var",
      "Yeni anahtar üretirseniz eskisi hemen geçersiz olur ve Vercel'deki PASS_SHEET_KEY değerini de güncellemeniz gerekir. Devam edilsin mi?",
      ui.ButtonSet.YES_NO
    );
    if (again !== ui.Button.YES) return;
  }
  const key = (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  props.setProperty(CONFIG.SHEET_KEY_PROP, key);
  ui.alert(
    "Gizli API Anahtarı",
    "Bu değeri Vercel'de PASS_SHEET_KEY ortam değişkenine yapıştırın (kimseyle paylaşmayın):\n\n" + key,
    ui.ButtonSet.OK
  );
}

/**
 * MENÜ: API sekmesini elle günceller.
 */
function syncApiSheet() {
  const result = syncApiSheet_(SpreadsheetApp.getActiveSpreadsheet());
  SpreadsheetApp.getUi().alert(
    "API Sayfası Güncellendi",
    result.rows + " kart API sekmesine yazıldı." + (result.warning ? "\n\n" + result.warning : ""),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * MENÜ (bir kez): Eski 4 haneli PIN'leri ve Math.random ile üretilmiş, daha önce herkese açık
 * yayınlanmış tablo nedeniyle sızmış olabilecek token'ları yeniler. Eski kart linkleri ve
 * cihazlardaki kayıtlı oturumlar geçersiz olur. Daha önce mail gitmiş AKTİF üyeler
 * "Onaylı (AKTİF) Üyelere Mail Gönder" ile yeni bilgilerini alır.
 */
function rotateAllCredentials() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!sheet) return;

  const answer = ui.alert(
    "Tüm PIN ve Linkleri Yenile",
    "Sayfa1'deki TÜM kartlar için yeni 6 haneli PIN, yeni kart linki ve yeni QR kimliği üretilecek.\n" +
      "Eski linkler ve PIN'ler hemen geçersiz olur.\n\n" +
      "Daha önce mail gönderilmiş AKTİF üyeler 'Mail Bekliyor' durumuna alınır; ardından " +
      "'Onaylı (AKTİF) Üyelere Mail Gönder' menüsüyle yeni bilgileri göndermeniz gerekir.\n\nDevam edilsin mi?",
    ui.ButtonSet.YES_NO
  );
  if (answer !== ui.Button.YES) return;

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return;
  let rotated = 0;
  try {
    ensureExtraHeaders_(sheet);
    const lastRow = sheet.getLastRow();
    // Önce tüm token/QR sütunlarını boşalt ki yeni değerler eskilerle çakışmasın
    if (lastRow >= 2) {
      sheet.getRange(2, CONFIG.COLS.TOKEN, lastRow - 1, 1).clearContent();
      sheet.getRange(2, CONFIG.COLS.VERIFY, lastRow - 1, 1).clearContent();
    }
    for (let row = 2; row <= lastRow; row++) {
      const name = cleanText_(sheet.getRange(row, CONFIG.COLS.NAME).getValue());
      if (!name) continue;
      const pinCell = sheet.getRange(row, CONFIG.COLS.PIN);
      pinCell.setNumberFormat("@");
      pinCell.setValue(generatePin_());
      const token = generateUniqueToken_(sheet);
      sheet.getRange(row, CONFIG.COLS.TOKEN).setValue(token);
      sheet.getRange(row, CONFIG.COLS.LINK).setValue(CONFIG.BASE_PASS_URL + token);
      sheet.getRange(row, CONFIG.COLS.VERIFY).setValue(generateUniqueVerifyToken_(sheet));
      ensureRowFields_(sheet, row);

      const status = cleanText_(sheet.getRange(row, CONFIG.COLS.STATUS).getValue());
      const mailState = cleanText_(sheet.getRange(row, CONFIG.COLS.MAIL_STATE).getValue());
      if (isStatusActive_(status) && mailState.startsWith("GÖNDERİLDİ")) {
        sheet.getRange(row, CONFIG.COLS.MAIL_STATE).setValue("YENİLENDİ – MAİL BEKLİYOR");
      }
      rotated++;
    }
  } finally {
    lock.releaseLock();
  }

  const result = syncApiSheet_(ss);
  ui.alert(
    "Yenileme Tamamlandı",
    rotated + " kartın PIN, link ve QR kimliği yenilendi.\n" +
      "Şimdi 'Onaylı (AKTİF) Üyelere Mail Gönder' menüsünü çalıştırın." +
      (result.warning ? "\n\n" + result.warning : ""),
    ui.ButtonSet.OK
  );
}

function isStatusActive_(val) {
  const norm = normalizeTr_(val);
  return norm === "aktif" || norm === "active" || norm === "evet" || norm === "onayli" || norm === "1" || norm === "true";
}

function pickNamedValue_(namedValues, candidates) {
  for (let i = 0; i < candidates.length; i++) {
    const key = candidates[i];
    if (namedValues[key] && namedValues[key][0]) return namedValues[key][0];
  }
  const keys = Object.keys(namedValues);
  const normCandidates = candidates.map(normalizeTr_);
  for (let k = 0; k < keys.length; k++) {
    if (normCandidates.indexOf(normalizeTr_(keys[k])) !== -1 && namedValues[keys[k]][0]) {
      return namedValues[keys[k]][0];
    }
  }
  return "";
}

function cleanText_(v) {
  return String(v == null ? "" : v).trim();
}

/**
 * E-Tablolar "=", "+", "-" veya "@" ile başlayan metni formül sayabilir. Formu dolduran biri adına
 * =IMPORTXML(...) yazıp Sayfa1'deki PIN ve linkleri dışarı sızdıramasın diye baştaki bu
 * karakterler atılır. (Kesme işareti yeterli değildir: hücre okunup geri yazılınca kaybolur.)
 */
function safeCellText_(v) {
  return cleanText_(v)
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/^[\s'=+\-@\uFF1D\uFF0B\uFF0D\uFF20]+/, "")
    .slice(0, 200)
    .trim();
}

function normalizeTr_(v) {
  return cleanText_(v)
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");
}

function escapeHtml_(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ============================================================================
 * ONAYLI ÜYELERE RESMİ DUYURU MAİLİ (duyuru@esoguespor.org)
 * ============================================================================ */

/**
 * MENÜ: "Duyuru" sekmesini hazırlar (yoksa oluşturur) ve o sekmeye geçer.
 */
function setupAnnouncementSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.ANNOUNCEMENT_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.ANNOUNCEMENT_SHEET_NAME);
    const rows = [
      ["ALAN", "DEĞER (B sütununu doldurun)"],
      ["Mail Konusu (Zorunlu)", "Yeni Etkinlik Duyurusu — ESOGÜ E-Spor"],
      ["Üst Etiket", "KULÜP DUYURUSU"],
      ["Başlık (Zorunlu)", "Yeni Turnuva / Etkinliğimiz Başlıyor!"],
      ["Mesaj Metni (Zorunlu)", "Merhaba,\n\nDetayları buraya yazabilirsiniz. Yeni satırlar otomatik paragraf olarak görünür."],
      ["Buton Yazısı (Opsiyonel)", "Detayları Gör & Kayıt Ol"],
      ["Buton Linki (Opsiyonel)", "https://esoguespor.org/turnuva"],
      ["Banner Görsel Linki (Opsiyonel)", ""],
      ["Test E-Posta Adresi", "espor.esogu@gmail.com"],
      ["", ""],
      ["GÖNDERİM GEÇMİŞİ", "Tarih | Konu | Durum"],
    ];
    sheet.getRange(1, 1, rows.length, 2).setValues(rows);
    sheet.setColumnWidth(1, 240);
    sheet.setColumnWidth(2, 560);
    sheet.getRange("A1:B1").setFontWeight("bold").setBackground("#19256E").setFontColor("#ffffff");
    sheet.getRange("A2:A9").setFontWeight("bold").setBackground("#f1f5f9");
    sheet.getRange("A11:B11").setFontWeight("bold").setBackground("#e2e8f0");
    sheet.getRange("B5").setWrap(true);
    sheet.setRowHeight(5, 110);
  }

  ss.setActiveSheet(sheet);
}

/**
 * MENÜ: Duyuruyu sadece B9 hücresindeki test adresine gönderir.
 */
function sendAnnouncementTest() {
  const ui = SpreadsheetApp.getUi();
  const data = readAnnouncementForm_();
  if (!data) return;

  if (!data.testEmail || data.testEmail.indexOf("@") === -1) {
    ui.alert("Eksik Alan", "Lütfen 'Duyuru' sekmesinde B9 hücresine geçerli bir Test E-Posta Adresi yazın.", ui.ButtonSet.OK);
    return;
  }

  try {
    deliverAnnouncement_(data.testEmail, "Test Üyesi", data, "[TEST] " + data.subject);
    ui.alert("Test Gönderildi", "Test duyuru maili " + data.testEmail + " adresine gönderildi.", ui.ButtonSet.OK);
  } catch (err) {
    ui.alert("Gönderim Hatası", String(err.message || err), ui.ButtonSet.OK);
  }
}

/**
 * MENÜ: Duyuruyu Sayfa1'deki tüm AKTİF üyelere duyuru@esoguespor.org adresinden gönderir.
 */
function sendAnnouncementToActiveMembers() {
  const ui = SpreadsheetApp.getUi();
  const data = readAnnouncementForm_();
  if (!data) return;

  if (!getResendApiKey_()) {
    ui.alert(
      "API Key Eksik",
      "Toplu duyuru için Apps Script > Proje Ayarları > Komut Dosyası Özellikleri (Script Properties) bölümüne RESEND_API_KEY eklenmelidir.",
      ui.ButtonSet.OK
    );
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const passSheet = ss.getSheetByName(CONFIG.PASS_SHEET_NAME);
  if (!passSheet) return;

  const recipients = collectActiveRecipients_(passSheet);
  if (recipients.length === 0) {
    ui.alert("Alıcı Bulunamadı", "Duyuru İzni EVET olan, kartı AKTİF ve geçerli e-postası olan kimse bulunamadı.", ui.ButtonSet.OK);
    return;
  }

  const confirm = ui.alert(
    "Toplu Duyuru Onayı",
    "Konu: " + data.subject +
      "\nGönderici: " + CONFIG.ANNOUNCEMENT_EMAIL +
      "\nAlıcı Sayısı: " + recipients.length + " (Duyuru İzni EVET olan AKTİF kartlar)" +
      "\n\nGönderimi başlatmak istiyor musunuz? (Önce 'Test Alıcısına Gönder' ile kontrol etmeniz önerilir.)",
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) return;

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i++) {
    const rec = recipients[i];
    try {
      deliverAnnouncement_(rec.email, rec.name, data, data.subject);
      sent++;
    } catch (err) {
      failed++;
    }
    // Resend ücretsiz planda saniyede 2 istek limitine takılmamak için güvenli bekleme
    if (i < recipients.length - 1) Utilities.sleep(550);
  }

  const annSheet = ss.getSheetByName(CONFIG.ANNOUNCEMENT_SHEET_NAME);
  if (annSheet) {
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm");
    const logRow = Math.max(12, annSheet.getLastRow() + 1);
    annSheet.getRange(logRow, 1, 1, 2).setValues([[
      stamp,
      data.subject + " — Başarılı: " + sent + (failed ? " | Hatalı: " + failed : "")
    ]]);
  }

  ui.alert(
    "Duyuru Gönderimi Tamamlandı",
    "Başarılı: " + sent + (failed ? "\nHatalı: " + failed : ""),
    ui.ButtonSet.OK
  );
}

function readAnnouncementForm_() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.ANNOUNCEMENT_SHEET_NAME);

  if (!sheet) {
    setupAnnouncementSheet();
    ui.alert("Duyuru Sekmesi Oluşturuldu", "Yeni açılan 'Duyuru' sekmesindeki B sütununu doldurup tekrar deneyin.", ui.ButtonSet.OK);
    return null;
  }

  const vals = sheet.getRange("B2:B9").getValues();
  const data = {
    subject: cleanText_(vals[0][0]),
    eyebrow: cleanText_(vals[1][0]) || "KULÜP DUYURUSU",
    title: cleanText_(vals[2][0]),
    body: String(vals[3][0] == null ? "" : vals[3][0]).trim(),
    btnText: cleanText_(vals[4][0]),
    btnUrl: cleanText_(vals[5][0]),
    imageUrl: cleanText_(vals[6][0]),
    testEmail: cleanText_(vals[7][0]).toLowerCase(),
  };

  if (!data.subject || !data.title || !data.body) {
    ui.alert("Eksik Bilgi", "Lütfen 'Duyuru' sekmesinde Konu (B2), Başlık (B4) ve Mesaj Metni (B5) alanlarını doldurun.", ui.ButtonSet.OK);
    return null;
  }
  return data;
}

/**
 * Toplu duyuru alıcıları: AKTİF kartlardan yalnızca "Duyuru İzni" sütunu EVET olanlar (açık rıza).
 * Ekip üyeleri de izin vermediyse duyuru almaz (KVKK metni §2 ve §7); ekip içi görev yazışmaları
 * bu menüyle değil, ekip kanallarından yapılır.
 */
function collectActiveRecipients_(passSheet) {
  const lastRow = passSheet.getLastRow();
  if (lastRow < 2) return [];

  const rows = passSheet.getRange(2, 1, lastRow - 1, CONFIG.COLS.ANNOUNCE_OK).getValues();
  const seen = {};
  const list = [];

  for (let i = 0; i < rows.length; i++) {
    const name = cleanText_(rows[i][CONFIG.COLS.NAME - 1]);
    const status = cleanText_(rows[i][CONFIG.COLS.STATUS - 1]);
    const email = cleanText_(rows[i][CONFIG.COLS.EMAIL - 1]).toLowerCase();
    const announceOk = isStatusActive_(rows[i][CONFIG.COLS.ANNOUNCE_OK - 1]);
    if (!isStatusActive_(status)) continue;
    if (!announceOk) continue;
    if (!email || email.indexOf("@") === -1) continue;
    if (seen[email]) continue;
    seen[email] = true;
    list.push({ name: name || "Üyemiz", email: email });
  }
  return list;
}

function deliverAnnouncement_(toEmail, memberName, data, subjectLine) {
  const firstName = memberName.split(/\s+/)[0] || memberName;
  const plainLines = [
    "Merhaba " + firstName + ",",
    "",
    data.title,
    "",
    data.body,
  ];
  if (data.btnText && data.btnUrl) {
    plainLines.push("", data.btnText + ": " + data.btnUrl);
  }
  plainLines.push(
    "",
    "---",
    "ESOGÜ E-Spor Kulübü | https://esoguespor.org",
    "Tüm bağlantılar: https://esoguespor.org/linkler",
    "",
    "Kulüp duyurularını artık almak istemiyorsan bu e-postayı \"" + CONFIG.UNSUBSCRIBE_SUBJECT + "\" yazarak yanıtlaman yeterli."
  );

  const html = buildAnnouncementHtml_(firstName, data);

  sendViaResend_({
    fromEmail: CONFIG.ANNOUNCEMENT_EMAIL,
    to: toEmail,
    subject: subjectLine,
    text: plainLines.join("\n"),
    html: html,
    // E-posta uygulamalarının "Aboneliği iptal et" düğmesi için (yanıt iletisim@ adresine düşer)
    headers: {
      "List-Unsubscribe": "<mailto:" + CONFIG.REPLY_TO + "?subject=" + encodeURIComponent(CONFIG.UNSUBSCRIBE_SUBJECT) + ">",
    },
  });
}

function buildAnnouncementHtml_(firstName, data) {
  const safeFirst = escapeHtml_(firstName);
  const safeEyebrow = escapeHtml_(data.eyebrow);
  const safeTitle = escapeHtml_(data.title);
  const paragraphsHtml = data.body
    .split(/\r?\n\s*\r?\n/)
    .map(function (p) {
      return '<p style="margin:0 0 14px;color:#334155;">' + escapeHtml_(p).replace(/\r?\n/g, "<br>") + "</p>";
    })
    .join("");

  const imageBlock = data.imageUrl && data.imageUrl.indexOf("http") === 0
    ? '<p style="margin:0 0 18px;"><img src="' + escapeHtml_(data.imageUrl) + '" alt="' + safeTitle + '" style="display:block;width:100%;max-width:520px;height:auto;border-radius:10px;border:1px solid #e2e8f0;"></p>'
    : "";

  const btnBlock = data.btnText && data.btnUrl && data.btnUrl.indexOf("http") === 0
    ? '<p style="margin:18px 0 20px;"><a href="' + escapeHtml_(data.btnUrl) + '" style="display:inline-block;padding:12px 24px;background:#19256E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:8px;">' + escapeHtml_(data.btnText) + '</a></p>'
    : "";

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1f2937;max-width:560px;margin:0 auto;padding:20px;">' +
      '<div style="border-top:4px solid #19256E;padding-top:18px;">' +
        '<table style="width:100%;border-collapse:collapse;margin:0 0 18px;">' +
          '<tr>' +
            '<td style="width:52px;vertical-align:middle;">' +
              '<img src="https://esoguespor.org/img/marka/logo-96.png" alt="ESOGÜ E-Spor Kulübü" width="46" height="44" style="display:block;border:0;">' +
            '</td>' +
            '<td style="vertical-align:middle;padding-left:10px;">' +
              '<div style="font-size:15px;font-weight:700;color:#0f172a;line-height:1.2;">ESOGÜ E-Spor Kulübü</div>' +
              '<div style="font-size:11px;letter-spacing:1.4px;color:#388890;font-weight:700;text-transform:uppercase;margin-top:2px;">' + safeEyebrow + '</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +
        '<h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">' + safeTitle + '</h2>' +
        '<p style="margin:0 0 12px;color:#334155;">Merhaba <strong>' + safeFirst + '</strong>,</p>' +
        imageBlock +
        paragraphsHtml +
        btnBlock +
        '<div style="margin-top:22px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">' +
          '<strong style="color:#334155;">ESOGÜ E-Spor Kulübü</strong> • Eskişehir Osmangazi Üniversitesi<br>' +
          '<a href="https://esoguespor.org" style="color:#19256E;text-decoration:none;">esoguespor.org</a> · ' +
          '<a href="https://esoguespor.org/pass" style="color:#19256E;text-decoration:none;">Player Pass</a> · ' +
          '<a href="https://esoguespor.org/linkler" style="color:#19256E;text-decoration:none;">Tüm Bağlantılar</a>' +
          '<br><br>Kulüp duyurularını artık almak istemiyorsan ' +
          '<a href="mailto:' + CONFIG.REPLY_TO + '?subject=' + encodeURIComponent(CONFIG.UNSUBSCRIBE_SUBJECT) + '" style="color:#19256E;">listeden çık</a>' +
          ' bağlantısına tıklaman ya da bu e-postayı yanıtlaman yeterli.' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}
