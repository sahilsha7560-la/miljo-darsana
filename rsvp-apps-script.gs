/**
 * RSVP backend for the Miljo & Darsana invitation.
 * Saves each RSVP as a row in the Google Sheet this script is attached to.
 */
var SHEET_NAME = "RSVPs";
var NOTIFY_EMAIL = ""; // optional: your email to get a notification for every RSVP

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(["Time (IST)", "Name", "Event", "Attending", "Guests", "Message"]);
      sh.getRange(1, 1, 1, 6).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
    var clean = function (v) { // stop spreadsheet-formula injection
      v = String(v == null ? "" : v).slice(0, 1000);
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    };
    var guests = Math.max(1, Math.min(10, parseInt(data.guests, 10) || 1));
    sh.appendRow([
      Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss"),
      clean(data.name), clean(data.event), clean(data.attend), guests, clean(data.message)
    ]);
    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, "New RSVP: " + clean(data.name),
        clean(data.name) + " — " + clean(data.attend) + " (" + clean(data.event) + "), guests: " + guests +
        "\n\n" + clean(data.message));
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("RSVP endpoint is live.");
}
