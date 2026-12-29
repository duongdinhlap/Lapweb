// Google Sheet giả để kiểm tra Code.js mà không cần tài khoản Google.
const fs = require('fs'), path = require('path'), vm = require('vm');

module.exports = function taoSheet() {
  const trang = {}, nho = {};
  const dong = { gio: Date.UTC(2027, 0, 4, 9) };
  // Sheet thật coi chữ bắt đầu bằng = + là công thức, dấu ' là giữ nguyên chữ
  const o = v => {
    if (typeof v !== 'string') return v;
    if (v[0] === "'") return v.slice(1);
    if (/^[=+]/.test(v)) return '#CONG_THUC';
    return v !== '' && !isNaN(v) ? Number(v) : v;
  };
  const tao = ten => {
    const d = [];
    return trang[ten] = {
      d, setFrozenRows() {}, appendRow: r => { d.push(r.map(o)); },
      getDataRange: () => ({ getValues: () => d.map(r => r.map(x => x instanceof Date ? new BoiCanh.Date(x.getTime()) : x)) }),
      getRange: (r, c) => ({ setValues: m => m.forEach((h, i) => h.forEach((v, j) => { d[r - 1 + i][c - 1 + j] = o(v); })), setValue: v => { d[r - 1][c - 1] = o(v); } }),
    };
  };
  const BoiCanh = {
    console: { error() {}, log() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: t => trang[t] || null, insertSheet: tao, setSpreadsheetTimeZone() {}, getSpreadsheetTimeZone: () => 'Europe/Prague' }), flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => nho[k] ?? null, put: (k, v) => { nho[k] = v; } }) },
    Utilities: { getUuid: () => require('crypto').randomUUID(), formatDate: (t, mui) => new Date(t.getTime()).toLocaleDateString('sv-SE', { timeZone: mui }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  };
  vm.createContext(BoiCanh);
  BoiCanh.Date = vm.runInContext('Date', BoiCanh);
  BoiCanh.Date.now = () => dong.gio;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../google-sheet/Code.js'), 'utf8'), BoiCanh);
  BoiCanh.caiDat();
  const goi = y => JSON.parse(BoiCanh.doPost({ postData: { contents: typeof y === 'string' ? y : JSON.stringify(y) } }).s);
  return { goi, trang, nho, dong, BoiCanh, pin: () => trang['Cài đặt'].d[1][1] };
};
