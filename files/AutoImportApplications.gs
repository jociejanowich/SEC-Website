/**
 * Internship Tracker: auto-add applications from Gmail
 * ----------------------------------------------------
 * Every hour, this script looks in your Gmail for "thanks for applying" style
 * confirmation emails and adds each one to the Applications tab with
 * Status = Applied. AppSheet reads the same sheet, so the new rows show up
 * in your app on its next sync.
 *
 * Setup (once):
 *   1. In your tracker sheet: Extensions > Apps Script.
 *   2. Delete the sample code, paste this whole file, click Save.
 *   3. Pick "setup" in the function dropdown and click Run.
 *   4. Approve the permissions (you will see "Google hasn't verified this app":
 *      click Advanced > Go to ... (unsafe). It's your own script.)
 *   Done. It runs hourly. Use the "Tracker" menu in the sheet to run it now.
 *
 * It only reads email; it never sends or deletes anything. Imported emails get
 * the Gmail label "Internship Tracker/Imported" so they are never added twice.
 */

const CONFIG = {
  SHEET_NAME: 'Applications',
  LABEL: 'Internship Tracker/Imported',
  // How far back to look. The hourly run only needs a couple of days.
  LOOKBACK: '7d',
  // Phrases that usually mean "your application was received".
  PHRASES: [
    'thank you for applying',
    'thanks for applying',
    'thank you for your application',
    'thanks for your application',
    'application received',
    'we received your application',
    "we've received your application",
    'your application has been submitted',
    'application submitted',
    'thank you for your interest in'
  ],
  MAX_THREADS: 50,
  DEFAULT_NEXT_STEP: 'Follow up in 2 weeks'
};

/** Run once: creates the hourly trigger and runs a first import. */
function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'importApplications')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('importApplications').timeBased().everyHours(1).create();
  const added = importApplications();
  Logger.log('Hourly import is on. First run added ' + added + ' application(s).');
}

/** Adds a Tracker menu to the sheet. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Tracker')
    .addItem('Import applications from Gmail now', 'importNowFromMenu')
    .addToUi();
}

function importNowFromMenu() {
  const added = importApplications();
  SpreadsheetApp.getActive().toast('Added ' + added + ' application(s) from Gmail.', 'Tracker');
}

/** Finds new confirmation emails and appends rows. Returns how many were added. */
function importApplications() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) throw new Error('No tab named "' + CONFIG.SHEET_NAME + '"');

  const label = GmailApp.getUserLabelByName(CONFIG.LABEL) || GmailApp.createLabel(CONFIG.LABEL);
  const phraseQuery = CONFIG.PHRASES.map(p => '"' + p + '"').join(' OR ');
  const query = '(' + phraseQuery + ') newer_than:' + CONFIG.LOOKBACK +
    ' -label:"' + CONFIG.LABEL + '" -in:sent -in:chats';
  const threads = GmailApp.search(query, 0, CONFIG.MAX_THREADS);
  if (!threads.length) return 0;

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const col = name => headers.indexOf(name);
  const existing = new Set(data.slice(1).map(r =>
    key_(r[col('Company')], r[col('Role')])));

  let added = 0;
  threads.forEach(thread => {
    const msg = thread.getMessages()[0];
    const parsed = parseApplicationEmail(
      msg.getSubject(), msg.getFrom(), msg.getPlainBody().slice(0, 3000));
    const k = parsed.company.indexOf('Unknown') === 0
      ? key_(msg.getSubject(), msg.getDate()) : key_(parsed.company, parsed.role);
    if (parsed.company && !existing.has(k)) {
      const row = headers.map(() => '');
      const set = (name, value) => { if (col(name) >= 0) row[col(name)] = value; };
      set('ID', Utilities.getUuid().slice(0, 8));
      set('Company', parsed.company);
      set('Role', parsed.role);
      set('Status', 'Applied');
      set('Date Applied', msg.getDate());
      set('Next Step', CONFIG.DEFAULT_NEXT_STEP);
      set('Notes', 'Auto-added from email: ' + msg.getSubject());
      sheet.appendRow(row);
      existing.add(k);
      added++;
    }
    thread.addLabel(label);
  });
  return added;
}

function key_(company, role) {
  return (String(company || '') + '|' + String(role || '')).toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Pulls company and role out of a confirmation email.
 * Exposed (no trailing underscore) so you can test it from the editor.
 */
function parseApplicationEmail(subject, from, body) {
  subject = String(subject || '');
  body = String(body || '');
  const text = subject + '\n' + body;
  const clean = s => String(s || '')
    .replace(/[!.,:;"'’“”]+$/g, '')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Role: "for the Software Engineering Intern position", "for the role of X", "application for X at Y"
  let role = '';
  const rolePatterns = [
    /for (?:the )?(?:position|role) of ([^\n.!,]{3,80})/i,
    /for (?:the |our )?([^\n.!,]{3,80}?) (?:position|role|opening|job|req)\b/i,
    /application for (?:the )?([^\n.!,]{3,80}?) (?:at|with) /i,
    /applying (?:for|to) (?:the )?([^\n.!,]{3,80}?) (?:at|with) /i
  ];
  for (const re of rolePatterns) {
    const m = text.match(re);
    if (m) { role = clean(m[1].replace(/^.*\bfor (?:the |our )?/i, '')); break; }
  }
  // Drop job-ID noise like "(R12345)" or "- 2027 Summer"
  role = role.replace(/\s*[\(\[]?\b(?:req|job id|r)\s*#?\s*\d+[\)\]]?/ig, '').trim();

  // Company: "applying to X", "interest in X", "at X", then sender name, then sender domain
  let company = '';
  const companyPatterns = [
    /(?:applying|applied|application) (?:to|with) (?!the )([A-Z][\w&.'\- ]{1,50}?)(?:[!.,\n]| for | -|$)/,
    /(?:position|role|opening|internship|job) (?:at|with) ([A-Z][\w&.'\- ]{1,50}?)(?:[!.,\n]| -|$)/,
    /interest in (?:joining |working at )?([A-Z][\w&.'\- ]{1,50}?)(?:[!.,\n]| and| -|$)/,
    /(?:^|\n)\s*(?:the\s+)?([A-Z][\w&.'\- ]{1,40}?) (?:Recruiting|Talent Acquisition|Careers|Hiring) Team/
  ];
  for (const re of companyPatterns) {
    const m = text.match(re);
    if (m) { company = clean(m[1].split(/(?<=[a-z]{2})\.\s+/).pop()); break; }
  }
  if (!company) {
    const name = String(from || '').replace(/<.*>/, '').replace(/"/g, '').trim();
    const stripped = name
      .replace(/\b(via|@)\b.*$/i, '')
      .replace(/\b(careers?|recruiting|recruitment|talent( acquisition)?|hiring|jobs|hr|team|no-?reply|notifications?)\b/ig, '')
      .replace(/[-|@]+$/, '').trim();
    if (stripped && !/workday|greenhouse|lever|icims|smartrecruiters|taleo|handshake|linkedin|indeed/i.test(stripped)) {
      company = clean(stripped);
    }
  }
  if (!company) {
    const dm = String(from || '').match(/@([\w-]+)\.[\w.]+>?$/);
    if (dm && !/gmail|outlook|myworkday|greenhouse|lever|icims|smartrecruiters|taleo|joinhandshake|linkedin|indeed/i.test(dm[1])) {
      company = dm[1].charAt(0).toUpperCase() + dm[1].slice(1);
    }
  }
  if (company && /^(the|our|your|this)\b/i.test(company)) company = '';
  return { company: company || 'Unknown company (check email)', role: role };
}
