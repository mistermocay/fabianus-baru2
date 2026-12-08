/*
 * GOOGLE APPS SCRIPT — RSVP & WEDDING WISHES
 * 1. Buat Google Sheet baru.
 * 2. Extensions > Apps Script, tempel kode ini.
 * 3. Deploy > New deployment > Web app.
 * 4. Execute as: Me | Who has access: Anyone.
 * 5. Salin URL Web App ke config.js (appsScriptUrl).
 */
const SHEET_NAME = "RSVP NGUNDUH MANTU";

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["Timestamp", "Nama", "Kehadiran", "Jumlah Tamu", "Ucapan"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  const nonce = String(e && e.parameter && e.parameter.nonce || "");
  try {
    let data = e && e.parameter ? e.parameter : {};
    const body = e && e.postData && e.postData.contents || "";
    if (body.trim().startsWith("{")) data = JSON.parse(body);
    const name = String(data.name || "").trim().slice(0, 100);
    const attendance = String(data.attendance || "").trim();
    const guests = attendance === "Hadir" ? Number(data.guests) : 0;
    const message = String(data.message || "").trim().slice(0, 500);
    if (!name || !["Hadir", "Tidak Hadir"].includes(attendance)) {
      throw new Error("Nama dan konfirmasi kehadiran wajib diisi.");
    }
    if (attendance === "Hadir" && (!Number.isInteger(guests) || guests < 1 || guests > 4)) {
      throw new Error("Jumlah tamu harus dipilih antara 1 dan 4 orang.");
    }
    const sheet = getSheet_();
    sheet.appendRow([new Date(), name, attendance, guests, message]);
    return postMessage_({ ok: true, nonce });
  } catch (err) {
    return postMessage_({ ok: false, error: err.message, nonce });
  }
}

function doGet(e) {
  try {
    if (e.parameter.action !== "wishes") return json_({ ok: true, message: "Fabi & Oca RSVP endpoint" });
    const sheet = getSheet_();
    const rows = sheet.getDataRange().getValues();
    const wishes = rows.slice(1).filter(r => r[4]).map(r => ({
      name: String(r[1]), message: String(r[4]), timestamp: r[0]
    }));
    const result = { ok: true, wishes: wishes.slice(-100) };
    const callback = String(e.parameter.callback || "");
    if (/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      return ContentService.createTextOutput(`${callback}(${JSON.stringify(result)});`)
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return json_(result);
  } catch (err) {
    const result = { ok: false, error: err.message, wishes: [] };
    const callback = String(e.parameter.callback || "");
    if (/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      return ContentService.createTextOutput(`${callback}(${JSON.stringify(result)});`)
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return json_(result);
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function postMessage_(result) {
  const payload = JSON.stringify({ type: "rsvp-result", ...result }).replace(/</g, "\\u003c");
  return HtmlService.createHtmlOutput(`<script>window.top.postMessage(${payload}, "*");</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function setupSheet() {
  getSheet_();
}