/**
 * RIMARC AI website: saves form submissions to this Google Sheet.
 *   - Demo form    → tab "Leads"
 *   - Contact form → tab "Contact" (created automatically)
 *
 * The website is static (GitHub Pages), so visitors' browsers send the forms straight here.
 * Because anything in a browser is public, this script does the checking itself:
 * allowed values only, bot trap, minimum fill time, one entry per email/phone per 24 hours,
 * and a cap on entries per hour. Nothing else can be reached through it.
 *
 * Email alerts: every new entry (not repeats or rejected ones) is emailed to NOTIFY_EMAIL below,
 * or to the Google account that owns this script if it's left empty. Reply-to is set to the
 * visitor's email, so you can answer straight from the alert.
 *
 * Setup / update:
 * 1. In any Google Sheet (a blank one is fine), open Extensions → Apps Script. Replace everything in
 *    Code.gs with this file. Save. The script creates the "Leads" and "Contact" tabs itself.
 *    Then choose "testEmailAlert" in the function menu at the top and click Run once, and allow
 *    the "send email as you" permission. You should receive a test alert.
 * 2. First time: Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 *    Updating: Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
 *    (Editing the existing deployment keeps the same /exec URL.)
 */

const LEADS_SHEET = 'Leads';
const CONTACT_SHEET = 'Contact';
const MAX_PER_HOUR = 30; // all submissions together; protects the sheet from floods
const MIN_FILL_MS = 2500; // people need longer than this to fill in the form

// Where alerts go. Leave empty to send them to the Google account that owns this script.
// For several people, separate addresses with commas: 'a@example.com,b@example.com'.
const NOTIFY_EMAIL = '';

const LOCATIONS = ['India', 'USA', 'UK', 'Middle East'];
const PURPOSES = ['Investment', 'Self-use (to live in)', 'Holiday home', 'Both investment and self-use'];
const CONFIGURATIONS = [
  'Studio', '1 Bedroom', '2 Bedroom', '3 Bedroom',
  'Ocean View Residence (lower levels, closest to the sea)',
  'Sky Penthouse (4–5 Bedroom)', 'Retail / Shop', 'Not sure yet',
];
const DIAL_CODES = ['+91', '+1', '+44', '+971', '+966', '+974', '+968', '+973', '+965'];

const NAME_RE = /^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Bots: filled the hidden field, or submitted faster than a person can.
    if (d.company_website || typeof d.elapsed_ms !== 'number' || d.elapsed_ms < MIN_FILL_MS) {
      return reply_({ ok: false, error: 'Please try submitting the form again.' });
    }
    if (!underHourlyCap_()) {
      return reply_({ ok: false, error: 'We are receiving a lot of requests. Please try again in a little while.' });
    }

    if (d.type === 'contact') return saveContact_(d);
    return saveDemo_(d);
  } catch (err) {
    return reply_({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

function saveDemo_(d) {
  const name = text_(d.full_name, 80);
  const email = text_(d.email, 254).toLowerCase();
  const digits = String(d.phone_number || '').replace(/[^0-9]/g, '').replace(/^0+/, '');
  const phone = String(d.dial_code || '') + digits;

  if (!NAME_RE.test(name)) return reply_({ ok: false, error: 'Please enter your full name.' });
  if (!EMAIL_RE.test(email)) return reply_({ ok: false, error: 'Please enter a valid email.' });
  if (DIAL_CODES.indexOf(d.dial_code) < 0 || digits.length < 6 || phone.length > 16) {
    return reply_({ ok: false, error: 'Please enter a valid phone number.' });
  }
  if (LOCATIONS.indexOf(d.location) < 0 || PURPOSES.indexOf(d.purpose) < 0 || CONFIGURATIONS.indexOf(d.configuration) < 0) {
    return reply_({ ok: false, error: 'Please check the form and try again.' });
  }
  if (d.consent !== true) return reply_({ ok: false, error: 'Please agree to be contacted about the demo.' });

  return withLock_(function () {
    const sheet = tab_(LEADS_SHEET, ['Submitted at (IST)', 'Full name', 'Email', 'Phone', 'Location', 'Purpose', 'Configuration', 'Consent', 'Source']);
    // One entry per email or phone every 24 hours (columns: C = email, D = phone).
    if (seenInLastDay_(sheet, [[3, email], [4, phone]])) {
      return reply_({ ok: true, message: "We've already received your request today. Our team will be in touch." });
    }
    sheet.appendRow([new Date(), safe_(name), safe_(email), "'" + phone, d.location, d.purpose, d.configuration, 'Yes', 'rimarcai.com demo form']);
    notify_('New demo request: ' + name + ' (' + d.configuration + ', ' + d.purpose + ')', email, [
      ['Name', name], ['Email', email], ['Phone', phone], ['Location', d.location],
      ['Purpose', d.purpose], ['Configuration', d.configuration],
    ]);
    return reply_({ ok: true, message: "Thanks! We've received your details. Our team will contact you shortly to set up your demo." });
  });
}

function saveContact_(d) {
  const name = text_(d.full_name, 80);
  const email = text_(d.email, 254).toLowerCase();
  const company = text_(d.company, 120);
  const message = text_(d.message, 2000);

  if (!NAME_RE.test(name)) return reply_({ ok: false, error: 'Please enter your full name.' });
  if (!EMAIL_RE.test(email)) return reply_({ ok: false, error: 'Please enter a valid email.' });
  if (message.length < 10) return reply_({ ok: false, error: 'Please write a little more.' });
  if (d.consent !== true) return reply_({ ok: false, error: 'Please agree to be contacted.' });

  return withLock_(function () {
    const sheet = tab_(CONTACT_SHEET, ['Submitted at (IST)', 'Full name', 'Email', 'Company', 'Message', 'Consent', 'Source']);
    if (seenInLastDay_(sheet, [[3, email]])) {
      return reply_({ ok: true, message: "We've already received your message today. We'll reply soon." });
    }
    sheet.appendRow([new Date(), safe_(name), safe_(email), safe_(company), safe_(message), 'Yes', 'rimarcai.com contact form']);
    notify_('New contact message: ' + name + (company ? ' (' + company + ')' : ''), email, [
      ['Name', name], ['Email', email], ['Company', company || '-'], ['Message', message],
    ]);
    return reply_({ ok: true, message: "Thanks! We'll reply within one working day." });
  });
}

/** Returns the named tab, creating it with a bold, frozen header row if it doesn't exist yet. */
function tab_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

/**
 * Emails an alert about a new entry. A failed email never stops the entry from being saved.
 * Gmail allows about 100 alerts a day on a free account (1,500 on Google Workspace).
 */
function notify_(subject, replyTo, fields) {
  try {
    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    if (!to) return;
    const sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
    const when = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'EEE d MMM yyyy, h:mm a') + ' IST';
    const rows = fields.map(function (f) {
      return '<tr><td style="padding:6px 14px 6px 0;color:#6E6862;vertical-align:top">' + esc_(f[0]) +
        '</td><td style="padding:6px 0;color:#0B0B0F;white-space:pre-wrap">' + esc_(f[1]) + '</td></tr>';
    }).join('');
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;max-width:560px">' +
      '<p style="margin:0 0 4px;font-size:16px;font-weight:bold">' + esc_(subject) + '</p>' +
      '<p style="margin:0 0 14px;color:#6E6862">' + esc_(when) + ' · www.rimarcai.com</p>' +
      '<table style="border-collapse:collapse">' + rows + '</table>' +
      '<p style="margin:18px 0 0"><a href="' + sheetUrl + '">Open the leads sheet</a> · Reply to this email to answer them directly.</p></div>';
    const text = subject + '\n' + when + '\n\n' +
      fields.map(function (f) { return f[0] + ': ' + f[1]; }).join('\n') + '\n\nLeads sheet: ' + sheetUrl;
    const opts = { htmlBody: html, name: 'RIMARC AI website' };
    if (EMAIL_RE.test(replyTo)) opts.replyTo = replyTo;
    MailApp.sendEmail(to, subject, text, opts);
  } catch (err) {
    console.error('Email alert failed: ' + err);
  }
}

/** Run this once from the editor to allow sending email and to receive a sample alert. */
function testEmailAlert() {
  // Also sets up the sheet: India time zone and both tabs with their headers.
  SpreadsheetApp.getActiveSpreadsheet().setSpreadsheetTimeZone('Asia/Kolkata');
  tab_(LEADS_SHEET, ['Submitted at (IST)', 'Full name', 'Email', 'Phone', 'Location', 'Purpose', 'Configuration', 'Consent', 'Source']);
  tab_(CONTACT_SHEET, ['Submitted at (IST)', 'Full name', 'Email', 'Company', 'Message', 'Consent', 'Source']);
  notify_('Test alert: RIMARC AI website', '', [['Status', 'Email alerts are working.']]);
}

function esc_(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** True if any of the [column, value] pairs appears in a row from the last 24 hours. */
function seenInLastDay_(sheet, checks) {
  const last = sheet.getLastRow();
  if (last < 2) return false;
  const first = Math.max(2, last - 499); // the most recent 500 rows are plenty for one day
  const rows = sheet.getRange(first, 1, last - first + 1, 5).getValues();
  const since = Date.now() - 24 * 60 * 60 * 1000;
  return rows.some(function (r) {
    const when = r[0] instanceof Date ? r[0].getTime() : 0;
    if (when < since) return false;
    return checks.some(function (c) {
      return String(r[c[0] - 1]).replace(/^'/, '').toLowerCase() === String(c[1]).toLowerCase();
    });
  });
}

function underHourlyCap_() {
  const cache = CacheService.getScriptCache();
  const key = 'count-' + Math.floor(Date.now() / 3600000);
  const n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 3700);
  return n <= MAX_PER_HOUR;
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function text_(value, max) {
  return String(value == null ? '' : value).normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Stops text that starts with = + - @ from being run as a spreadsheet formula. */
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
