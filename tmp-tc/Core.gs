/**
 * Tablecraft core: pure functions with no Apps Script calls, so they can be
 * unit-tested in Node (see test/core.test.js).
 */

var TC_FREE_PRESETS = 8;

// header, headerText, band1, band2, border
var TC_PRESETS = [
  { id: 'clean',     name: 'Clean',      header: '#1f2937', headerText: '#ffffff', band1: '#ffffff', band2: '#f3f4f6', border: '#d1d5db' },
  { id: 'ocean',     name: 'Ocean',      header: '#1d4ed8', headerText: '#ffffff', band1: '#ffffff', band2: '#eff6ff', border: '#bfdbfe' },
  { id: 'forest',    name: 'Forest',     header: '#166534', headerText: '#ffffff', band1: '#ffffff', band2: '#f0fdf4', border: '#bbf7d0' },
  { id: 'ember',     name: 'Ember',      header: '#c2410c', headerText: '#ffffff', band1: '#ffffff', band2: '#fff7ed', border: '#fed7aa' },
  { id: 'paper',     name: 'Paper',      header: '#f3f4f6', headerText: '#111827', band1: '#ffffff', band2: '#fafafa', border: '#e5e7eb' },
  { id: 'berry',     name: 'Berry',      header: '#9d174d', headerText: '#ffffff', band1: '#ffffff', band2: '#fdf2f8', border: '#fbcfe8' },
  { id: 'slate',     name: 'Slate',      header: '#334155', headerText: '#f8fafc', band1: '#f8fafc', band2: '#e2e8f0', border: '#cbd5e1' },
  { id: 'sunny',     name: 'Sunny',      header: '#ca8a04', headerText: '#ffffff', band1: '#ffffff', band2: '#fefce8', border: '#fde68a' },
  // Pro
  { id: 'teal',      name: 'Teal',       header: '#0f766e', headerText: '#ffffff', band1: '#ffffff', band2: '#f0fdfa', border: '#99f6e4' },
  { id: 'indigo',    name: 'Indigo',     header: '#4338ca', headerText: '#ffffff', band1: '#ffffff', band2: '#eef2ff', border: '#c7d2fe' },
  { id: 'wine',      name: 'Wine',       header: '#7f1d1d', headerText: '#fef2f2', band1: '#ffffff', band2: '#fef2f2', border: '#fecaca' },
  { id: 'olive',     name: 'Olive',      header: '#4d7c0f', headerText: '#ffffff', band1: '#ffffff', band2: '#f7fee7', border: '#d9f99d' },
  { id: 'graphite',  name: 'Graphite',   header: '#000000', headerText: '#ffffff', band1: '#ffffff', band2: '#f5f5f5', border: '#a3a3a3' },
  { id: 'sky',       name: 'Sky',        header: '#0284c7', headerText: '#ffffff', band1: '#ffffff', band2: '#f0f9ff', border: '#bae6fd' },
  { id: 'lavender',  name: 'Lavender',   header: '#ede9fe', headerText: '#4c1d95', band1: '#ffffff', band2: '#f5f3ff', border: '#ddd6fe' },
  { id: 'mint',      name: 'Mint',       header: '#d1fae5', headerText: '#065f46', band1: '#ffffff', band2: '#ecfdf5', border: '#a7f3d0' },
  { id: 'peach',     name: 'Peach',      header: '#ffedd5', headerText: '#9a3412', band1: '#ffffff', band2: '#fff7ed', border: '#fed7aa' },
  { id: 'rose',      name: 'Rose',       header: '#e11d48', headerText: '#ffffff', band1: '#ffffff', band2: '#fff1f2', border: '#fecdd3' },
  { id: 'navy',      name: 'Navy',       header: '#172554', headerText: '#ffffff', band1: '#ffffff', band2: '#eef2f7', border: '#c3cddc' },
  { id: 'sand',      name: 'Sand',       header: '#a8a29e', headerText: '#ffffff', band1: '#ffffff', band2: '#fafaf9', border: '#e7e5e4' },
  { id: 'coffee',    name: 'Coffee',     header: '#6b4423', headerText: '#fffaf5', band1: '#ffffff', band2: '#f7efe7', border: '#e3d3c3' },
  { id: 'night',     name: 'Night',      header: '#111827', headerText: '#facc15', band1: '#1f2937', band2: '#374151', border: '#4b5563' },
  { id: 'ledger',    name: 'Ledger',     header: '#14532d', headerText: '#ffffff', band1: '#f0fdf4', band2: '#dcfce7', border: '#86efac' },
  { id: 'mono',      name: 'Mono',       header: '#ffffff', headerText: '#111827', band1: '#ffffff', band2: '#ffffff', border: '#111827' }
];

function tcPresetIndex(id) {
  for (var i = 0; i < TC_PRESETS.length; i++) if (TC_PRESETS[i].id === id) return i;
  return -1;
}

function tcIsProPreset(id) {
  var i = tcPresetIndex(id);
  return i >= TC_FREE_PRESETS;
}

function tcIsHexColor(s) {
  return typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
}

/** Validates a user-made style. Returns a clean copy or null. */
function tcCleanCustomStyle(s) {
  if (!s || typeof s !== 'object') return null;
  var keys = ['header', 'headerText', 'band1', 'band2', 'border'];
  var out = { id: 'custom', name: String(s.name || 'My style').slice(0, 40) };
  for (var i = 0; i < keys.length; i++) {
    if (!tcIsHexColor(s[keys[i]])) return null;
    out[keys[i]] = s[keys[i]].toLowerCase();
  }
  return out;
}

/** Text used to compare cells for duplicates. */
function tcCellKey(v, opts) {
  var s;
  if (v instanceof Date) s = 'd:' + v.getTime();
  else if (v === null || v === undefined) s = '';
  else s = String(v);
  if (opts && opts.trim) s = s.replace(/\s+/g, ' ').trim();
  if (opts && opts.ignoreCase) s = s.toLowerCase();
  return s;
}

/**
 * Finds duplicate rows.
 * values: 2D array (data rows only, header excluded)
 * cols: column indexes (0-based, relative to values) to compare; empty = all
 * opts: { ignoreCase, trim, mode: 'all' | 'later', skipBlank }
 * Returns array of booleans, true where the row is flagged.
 */
function tcFindDuplicates(values, cols, opts) {
  opts = opts || {};
  var width = values.length ? values[0].length : 0;
  if (!cols || !cols.length) { cols = []; for (var c = 0; c < width; c++) cols.push(c); }
  var keys = [], counts = {}, seen = {}, flags = [];
  for (var r = 0; r < values.length; r++) {
    var parts = [], blank = true;
    for (var j = 0; j < cols.length; j++) {
      var k = tcCellKey(values[r][cols[j]], opts);
      if (k !== '') blank = false;
      parts.push(k);
    }
    var key = blank && opts.skipBlank !== false ? null : JSON.stringify(parts);
    keys.push(key);
    if (key !== null) counts[key] = (counts[key] || 0) + 1;
  }
  for (var i = 0; i < keys.length; i++) {
    var key2 = keys[i];
    if (key2 === null || counts[key2] < 2) { flags.push(false); continue; }
    if (opts.mode === 'later') { flags.push(!!seen[key2]); seen[key2] = true; }
    else flags.push(true);
  }
  return flags;
}

/** Groups flagged row indexes into [start, length] runs, last run first (safe deletion order). */
function tcRunsFromFlags(flags) {
  var runs = [], start = -1;
  for (var i = 0; i <= flags.length; i++) {
    if (i < flags.length && flags[i]) { if (start < 0) start = i; }
    else if (start >= 0) { runs.push([start, i - start]); start = -1; }
  }
  return runs.reverse();
}

/** True if most non-blank cells in a column are numbers (used to right-align). */
function tcIsNumericColumn(values, col) {
  var n = 0, num = 0;
  for (var r = 0; r < values.length; r++) {
    var v = values[r][col];
    if (v === '' || v === null || v === undefined) continue;
    n++;
    if (typeof v === 'number') num++;
  }
  return n > 0 && num / n >= 0.8;
}

/** Number of data rows a free user may dedupe in one go. */
var TC_FREE_DEDUPE_ROWS = 1000;

if (typeof module !== 'undefined') {
  module.exports = {
    TC_PRESETS: TC_PRESETS, TC_FREE_PRESETS: TC_FREE_PRESETS, TC_FREE_DEDUPE_ROWS: TC_FREE_DEDUPE_ROWS,
    tcPresetIndex: tcPresetIndex, tcIsProPreset: tcIsProPreset, tcIsHexColor: tcIsHexColor,
    tcCleanCustomStyle: tcCleanCustomStyle, tcCellKey: tcCellKey, tcFindDuplicates: tcFindDuplicates,
    tcRunsFromFlags: tcRunsFromFlags, tcIsNumericColumn: tcIsNumericColumn
  };
}
