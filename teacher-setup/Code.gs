/**
 * PNC Robot Lab: class progress collector (Google Apps Script).
 *
 * Students' apps send a row here each time they run a program. Rows are added
 * to the "Progress" sheet of the spreadsheet this script is attached to. The
 * teacher dashboard (teacher.html) reads them back with the teacher key.
 *
 * Setup: see teacher-setup/README.md.
 */

// Change this to your own secret before deploying. The dashboard asks for it.
const TEACHER_KEY = 'change-me';

const SHEET_NAME = 'Progress';
const HEADERS = ['time', 'name', 'class', 'device', 'level', 'levelNum', 'result', 'stars', 'blocks', 'message'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clip_(v, n) {
  return String(v == null ? '' : v).slice(0, n);
}

// Students' apps POST one event, or {events: [...]} for a batch.
function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad json' });
  }
  const events = Array.isArray(data.events) ? data.events.slice(0, 200) : [data];
  const rows = events.map(function (ev) {
    return [
      clip_(ev.time || new Date().toISOString(), 40),
      clip_(ev.name, 60),
      clip_(ev.cls, 40),
      clip_(ev.device, 40),
      clip_(ev.level, 40),
      Number(ev.levelNum) || 0,
      clip_(ev.result, 10),
      Number(ev.stars) || 0,
      Number(ev.blocks) || 0,
      clip_(ev.message, 200),
    ];
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true, saved: rows.length });
}

// The dashboard GETs ?key=TEACHER_KEY to read every row.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.ping) return json_({ ok: true });
  if (p.key !== TEACHER_KEY) return json_({ ok: false, error: 'wrong key' });
  const values = sheet_().getDataRange().getValues();
  const header = values.shift();
  const rows = values.map(function (r) {
    const o = {};
    header.forEach(function (h, i) { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    return o;
  });
  return json_({ ok: true, rows: rows });
}
