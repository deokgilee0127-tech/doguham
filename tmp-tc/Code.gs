/**
 * Tablecraft: table styles + duplicate finder for Google Sheets.
 * Jueun Company. Uses only the open spreadsheet (spreadsheets.currentonly).
 */

var TC_HIGHLIGHT = '#fde68a';

function onInstall(e) { onOpen(e); }

function onOpen(e) {
  SpreadsheetApp.getUi().createAddonMenu()
    .addItem('Open Tablecraft', 'showSidebar')
    .addItem('Quick style: Clean', 'quickClean')
    .addToUi();
}

function showSidebar() {
  var t = HtmlService.createTemplateFromFile('Sidebar');
  t.boot = JSON.stringify(tcBootData());
  SpreadsheetApp.getUi().showSidebar(
    t.evaluate().setTitle('Tablecraft').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT));
}

function tcBootData() {
  var locale = String(Session.getActiveUserLocale() || 'en');
  return {
    locale: locale.slice(0, 2).toLowerCase(),
    presets: TC_PRESETS,
    freePresets: TC_FREE_PRESETS,
    freeDedupeRows: TC_FREE_DEDUPE_ROWS,
    customStyles: tcGetCustomStyles(),
    pro: tcIsPro(),
    buyUrl: TC_BUY_URL,
    price: TC_PRICE
  };
}

/** Selected range, or the whole data block around the cursor if one cell is selected. */
function tcTargetRange() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var r = sheet.getActiveRange();
  if (!r) throw new Error('no_selection');
  if (r.getNumRows() === 1 && r.getNumColumns() === 1) r = r.getDataRegion();
  if (r.getNumRows() < 1) throw new Error('no_selection');
  // Trim to the sheet's used area (whole-column selections like A:D).
  var lastRow = sheet.getLastRow();
  if (r.getLastRow() > lastRow && lastRow >= r.getRow()) {
    r = sheet.getRange(r.getRow(), r.getColumn(), lastRow - r.getRow() + 1, r.getNumColumns());
  }
  return r;
}

function quickClean() {
  applyStyle({ styleId: 'clean', header: true, banded: true, borders: 'horizontal', freeze: true, autofit: true, alignNumbers: true, filter: false });
}

/**
 * opts: { styleId | custom, header, banded, borders: 'all'|'outer'|'horizontal'|'none',
 *         freeze, autofit, alignNumbers, filter }
 */
function applyStyle(opts) {
  var pro = tcIsPro();
  var st;
  if (opts.custom) {
    if (!pro) throw new Error('pro_needed');
    st = tcCleanCustomStyle(opts.custom);
    if (!st) throw new Error('bad_style');
  } else {
    var i = tcPresetIndex(opts.styleId);
    if (i < 0) throw new Error('bad_style');
    if (i >= TC_FREE_PRESETS && !pro) throw new Error('pro_needed');
    st = TC_PRESETS[i];
  }

  var range = tcTargetRange();
  var sheet = range.getSheet();
  var rows = range.getNumRows(), cols = range.getNumColumns();
  var hasHeader = opts.header !== false && rows > 1;

  range.getBandings().forEach(function (b) { b.remove(); });
  var banding = range.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, hasHeader, false);
  if (hasHeader) banding.setHeaderRowColor(st.header);
  banding.setFirstRowColor(st.band1);
  banding.setSecondRowColor(opts.banded === false ? st.band1 : st.band2);

  if (hasHeader) {
    sheet.getRange(range.getRow(), range.getColumn(), 1, cols)
      .setFontWeight('bold').setFontColor(st.headerText).setVerticalAlignment('middle');
  }
  if (st.id === 'night') {
    var body = hasHeader ? range.offset(1, 0, rows - 1, cols) : range;
    body.setFontColor('#f9fafb');
  }

  range.setBorder(false, false, false, false, false, false);
  var b = opts.borders || 'horizontal';
  var solid = SpreadsheetApp.BorderStyle.SOLID;
  if (b === 'all') range.setBorder(true, true, true, true, true, true, st.border, solid);
  else if (b === 'outer') range.setBorder(true, true, true, true, false, false, st.border, solid);
  else if (b === 'horizontal') range.setBorder(true, null, true, null, null, true, st.border, solid);

  if (opts.alignNumbers && rows > (hasHeader ? 1 : 0)) {
    var dataTop = hasHeader ? 1 : 0;
    var values = range.offset(dataTop, 0, rows - dataTop, cols).getValues();
    for (var c = 0; c < cols; c++) {
      if (tcIsNumericColumn(values, c)) range.offset(0, c, rows, 1).setHorizontalAlignment('right');
    }
  }

  if (opts.freeze && hasHeader && range.getRow() === 1) sheet.setFrozenRows(1);
  if (opts.filter && hasHeader && !sheet.getFilter()) range.createFilter();
  if (opts.autofit) {
    sheet.autoResizeColumns(range.getColumn(), cols);
    for (var k = 0; k < cols; k++) {
      var col = range.getColumn() + k;
      var w = sheet.getColumnWidth(col);
      sheet.setColumnWidth(col, Math.min(Math.max(w + 16, 60), 420));
    }
  }
  return { ok: true, a1: range.getA1Notation() };
}

function removeStyle() {
  var range = tcTargetRange();
  range.getBandings().forEach(function (b) { b.remove(); });
  range.setBorder(false, false, false, false, false, false);
  range.setFontWeight('normal').setFontColor(null);
  return { ok: true, a1: range.getA1Notation() };
}

/* ---------- Custom styles (Pro) ---------- */

function tcGetCustomStyles() {
  var raw = PropertiesService.getUserProperties().getProperty('tc_custom');
  try { return raw ? JSON.parse(raw) : []; } catch (e) { return []; }
}

function saveCustomStyle(s) {
  if (!tcIsPro()) throw new Error('pro_needed');
  var clean = tcCleanCustomStyle(s);
  if (!clean) throw new Error('bad_style');
  var list = tcGetCustomStyles().filter(function (x) { return x.name !== clean.name; });
  list.unshift(clean);
  list = list.slice(0, 12);
  PropertiesService.getUserProperties().setProperty('tc_custom', JSON.stringify(list));
  return list;
}

function deleteCustomStyle(name) {
  var list = tcGetCustomStyles().filter(function (x) { return x.name !== name; });
  PropertiesService.getUserProperties().setProperty('tc_custom', JSON.stringify(list));
  return list;
}

/* ---------- Duplicates ---------- */

function getColumns() {
  var range = tcTargetRange();
  var first = range.offset(0, 0, 1, range.getNumColumns()).getDisplayValues()[0];
  var startCol = range.getColumn();
  var names = first.map(function (v, i) {
    var letter = tcColumnLetter(startCol + i);
    return { index: i, label: v ? letter + ': ' + String(v).slice(0, 30) : letter };
  });
  return { a1: range.getA1Notation(), rows: range.getNumRows(), columns: names };
}

function tcColumnLetter(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function tcDupContext(opts) {
  var range = tcTargetRange();
  var top = opts.header ? 1 : 0;
  var n = range.getNumRows() - top;
  if (n < 1) throw new Error('no_data');
  var data = range.offset(top, 0, n, range.getNumColumns());
  return { range: range, data: data, values: data.getValues() };
}

/** opts: { cols, header, ignoreCase, trim, mode } */
function highlightDuplicates(opts) {
  var ctx = tcDupContext(opts);
  var flags = tcFindDuplicates(ctx.values, opts.cols, { ignoreCase: opts.ignoreCase, trim: opts.trim, mode: opts.mode || 'all' });
  var bgs = ctx.data.getBackgrounds();
  var count = 0;
  for (var r = 0; r < flags.length; r++) {
    if (!flags[r]) continue;
    count++;
    for (var c = 0; c < bgs[r].length; c++) bgs[r][c] = TC_HIGHLIGHT;
  }
  if (count) ctx.data.setBackgrounds(bgs);
  return { ok: true, count: count };
}

function clearHighlight() {
  var range = tcTargetRange();
  var bgs = range.getBackgrounds();
  var changed = false;
  for (var r = 0; r < bgs.length; r++) for (var c = 0; c < bgs[r].length; c++) {
    if (String(bgs[r][c]).toLowerCase() === TC_HIGHLIGHT) { bgs[r][c] = null; changed = true; }
  }
  if (changed) range.setBackgrounds(bgs);
  return { ok: true };
}

/** Deletes later copies, keeps the first. opts.moveToSheet (Pro) copies them to a new tab first. */
function removeDuplicates(opts) {
  var ctx = tcDupContext(opts);
  var pro = tcIsPro();
  if (!pro && ctx.values.length > TC_FREE_DEDUPE_ROWS) throw new Error('pro_rows');
  if (opts.moveToSheet && !pro) throw new Error('pro_needed');
  var flags = tcFindDuplicates(ctx.values, opts.cols, { ignoreCase: opts.ignoreCase, trim: opts.trim, mode: 'later' });
  var dupRows = [];
  for (var i = 0; i < flags.length; i++) if (flags[i]) dupRows.push(ctx.values[i]);
  if (!dupRows.length) return { ok: true, count: 0 };

  if (opts.moveToSheet) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var name = 'Duplicates ' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH.mm.ss');
    var out = ss.insertSheet(name);
    var rowsOut = dupRows;
    if (opts.header) rowsOut = [ctx.range.offset(0, 0, 1, ctx.range.getNumColumns()).getValues()[0]].concat(dupRows);
    out.getRange(1, 1, rowsOut.length, rowsOut[0].length).setValues(rowsOut);
    SpreadsheetApp.setActiveSheet(ctx.range.getSheet());
  }

  var runs = tcRunsFromFlags(flags);
  for (var k = 0; k < runs.length; k++) {
    ctx.data.offset(runs[k][0], 0, runs[k][1], ctx.data.getNumColumns())
      .deleteCells(SpreadsheetApp.Dimension.ROWS);
  }
  return { ok: true, count: dupRows.length };
}

function include(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }
