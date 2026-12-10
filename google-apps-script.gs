/*
 * Google Sheets backend for the wedding RSVP form and public guest wishes wall.
 *
 * Setup:
 * 1. Open https://sheets.new and rename the spreadsheet, for example: Binyam & Bemnet Wedding Responses.
 * 2. In the spreadsheet, open Extensions → Apps Script.
 * 3. Delete the default script content and paste this entire file.
 * 4. Save the project.
 * 5. Click Deploy → New deployment.
 * 6. Select type: Web app.
 * 7. Execute as: Me.
 * 8. Who has access: Anyone.
 * 9. Deploy, authorize the script, and copy the Web app URL ending in /exec.
 * 10. Paste that URL into config.js as googleScriptUrl.
 *
 * The script creates two worksheets automatically:
 * - RSVP: private attendance responses
 * - Wishes: public guest wishes displayed on the website
 */

const RSVP_SHEET_NAME = 'RSVP';
const WISHES_SHEET_NAME = 'Wishes';

function doPost(event) {
  const lock = LockService.getScriptLock();
  lock.waitLock(8000);

  try {
    if (!event || !event.postData || !event.postData.contents) {
      throw new Error('Missing request body');
    }

    const data = JSON.parse(event.postData.contents);
    const type = String(data.type || '').toLowerCase();

    if (type === 'rsvp') {
      saveRsvp(data);
    } else if (type === 'wish') {
      saveWish(data);
    } else {
      throw new Error('Unknown submission type');
    }

    return jsonResponse({ ok: true });
  } catch (error) {
    return jsonResponse({ ok: false, error: error.message });
  } finally {
    lock.releaseLock();
  }
}

function doGet(event) {
  const action = event && event.parameter ? event.parameter.action : '';
  const callback = event && event.parameter ? sanitizeCallback(event.parameter.callback) : '';

  if (action !== 'wishes') {
    return jsonResponse({ ok: true, service: 'Binyam & Bemnet wedding backend' });
  }

  try {
    const payload = { ok: true, wishes: readWishes() };

    if (callback) {
      return ContentService
        .createTextOutput(callback + '(' + JSON.stringify(payload) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return jsonResponse(payload);
  } catch (error) {
    const payload = { ok: false, error: error.message, wishes: [] };

    if (callback) {
      return ContentService
        .createTextOutput(callback + '(' + JSON.stringify(payload) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return jsonResponse(payload);
  }
}

function saveRsvp(data) {
  const sheet = ensureSheet(RSVP_SHEET_NAME, [
    'Timestamp',
    'ID',
    'Name',
    'Phone',
    'Attending',
    'Guests',
    'Message'
  ]);

  sheet.appendRow([
    new Date(),
    clean(data.id, 80),
    clean(data.name, 120),
    clean(data.phone, 60),
    clean(data.attending, 20),
    clean(data.guests, 20),
    clean(data.message, 1000)
  ]);
}

function saveWish(data) {
  const sheet = ensureSheet(WISHES_SHEET_NAME, [
    'Timestamp',
    'ID',
    'Name',
    'Message'
  ]);

  sheet.appendRow([
    new Date(),
    clean(data.id, 80),
    clean(data.name, 120),
    clean(data.message, 600)
  ]);
}

function readWishes() {
  const sheet = ensureSheet(WISHES_SHEET_NAME, [
    'Timestamp',
    'ID',
    'Name',
    'Message'
  ]);

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const rowCount = Math.min(lastRow - 1, 150);
  const values = sheet.getRange(lastRow - rowCount + 1, 1, rowCount, 4).getValues();

  return values
    .filter((row) => row[3])
    .reverse()
    .map((row) => ({
      submittedAt: row[0] instanceof Date ? row[0].toISOString() : String(row[0] || ''),
      id: String(row[1] || ''),
      name: String(row[2] || 'እንግዳ'),
      message: String(row[3] || '')
    }));
}

function ensureSheet(name, headers) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('This Apps Script project must be created from the Google spreadsheet');
  }

  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  }

  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  const existingHeaders = headerRange.getValues()[0];
  const hasHeaders = existingHeaders.some((value) => value);

  if (!hasHeaders) {
    headerRange.setValues([headers]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function clean(value, maxLength) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength || 500);
}

function sanitizeCallback(value) {
  const callback = String(value || '');
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback) ? callback : '';
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
