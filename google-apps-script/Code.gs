/**
 * MoneyJod -> Google Sheets (one-way sync).
 * Paste into the sheet's Extensions > Apps Script, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Copy the /exec URL into MoneyJod.
 *
 * The URL can only add/update/delete MoneyJod rows; it never returns your data.
 */
const SHEET = 'Records';
const SUMMARY = 'Summary';
const HEADERS = ['ID', 'Date', 'Month', 'Type', 'Category', 'Income (฿)', 'Expense (฿)', 'Note', 'Has image', 'Synced at'];

function doGet() {
  setup_();
  return json_({ ok: true, app: 'moneyjod-sheet', v: 1 });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const body = JSON.parse(e.postData.contents);
    const sh = setup_();
    if (body.full) clearRecords_(sh);
    upsert_(sh, body.rows || []);
    remove_(sh, body.deletes || []);
    sortByDate_(sh);
    return json_({ ok: true, rows: Math.max(0, sh.getLastRow() - 1) });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function setup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET, 0);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('B:C').setNumberFormat('@'); // keep YYYY-MM-DD / YYYY-MM as text
    sh.getRange('F:G').setNumberFormat('#,##0.00');
  }
  if (!ss.getSheetByName(SUMMARY)) {
    const sum = ss.insertSheet(SUMMARY);
    sum.getRange('A1').setFormula(
      "=QUERY(Records!C2:G, \"select C, sum(F), sum(G), sum(F)-sum(G) where C is not null group by C order by C desc " +
        "label C 'Month', sum(F) 'Income', sum(G) 'Expense', sum(F)-sum(G) 'Balance'\", 0)",
    );
    sum.getRange('B:D').setNumberFormat('#,##0.00');
    sum.getRange(1, 1, 1, 4).setFontWeight('bold');
  }
  return sh;
}

function toRow_(r) {
  const baht = r.amount / 100;
  const income = r.type === 'INCOME';
  return [
    r.id,
    r.date,
    String(r.date).slice(0, 7),
    income ? 'Income' : 'Expense',
    r.category,
    income ? baht : '',
    income ? '' : baht,
    r.note || '',
    r.hasImage ? 'Yes' : '',
    new Date(),
  ];
}

function idIndex_(sh) {
  const last = sh.getLastRow();
  const map = {};
  if (last < 2) return map;
  sh.getRange(2, 1, last - 1, 1)
    .getValues()
    .forEach((v, i) => (map[String(v[0])] = i + 2));
  return map;
}

function upsert_(sh, rows) {
  if (!rows.length) return;
  const index = idIndex_(sh);
  const appends = [];
  rows.forEach(r => {
    const values = toRow_(r);
    const at = index[String(r.id)];
    if (at) sh.getRange(at, 1, 1, values.length).setValues([values]);
    else appends.push(values);
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, HEADERS.length).setValues(appends);
}

function remove_(sh, ids) {
  if (!ids.length) return;
  const index = idIndex_(sh);
  ids
    .map(id => index[String(id)])
    .filter(Boolean)
    .sort((a, b) => b - a)
    .forEach(row => sh.deleteRow(row));
}

function clearRecords_(sh) {
  const last = sh.getLastRow();
  if (last > 1) sh.deleteRows(2, last - 1);
}

function sortByDate_(sh) {
  const last = sh.getLastRow();
  if (last > 2) sh.getRange(2, 1, last - 1, HEADERS.length).sort([{ column: 2, ascending: false }, { column: 1, ascending: false }]);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
