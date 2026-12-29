/*
 * THẺ TÍCH ĐIỂM – DD HAIR PLAZA
 * Dán toàn bộ file này vào Google Sheet: Tiện ích mở rộng > Apps Script.
 * Sau đó chạy hàm "caiDat" một lần. Các bước chi tiết ở HUONG-DAN.md.
 *
 * Phần 1: luật của thẻ (bản chạy thử trên web cũng dùng đúng phần này).
 * Phần 2: đọc và ghi Google Sheet.
 */

/* ===== PHẦN 1: LUẬT CỦA THẺ ===== */

var MAC_DINH = { ten: 'DD HAIR PLAZA', can: 8, thuong: 'Cắt tóc miễn phí', toiDa: 1, maNuoc: '49' };
var CONG = 'Cộng điểm', THUONG = 'Dùng thưởng', HUY = ' (đã hủy)';

function baoLoi(chu) { var e = new Error(chu); e.choKhach = true; throw e; }

function gonChu(s, dai) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, dai); }

// "0176 123" , "+49 176 123", "0049176123" đều thành "49176123"
function chuanSdt(s, maNuoc) {
  s = String(s == null ? '' : s).trim();
  var so = s.replace(/\D/g, '');
  if (s.charAt(0) === '+') return so.replace(new RegExp('^' + maNuoc + '0+'), maNuoc);
  if (so.slice(0, 2) === '00') return so.slice(2);
  if (so.charAt(0) === '0') return maNuoc + so.slice(1);
  if (so.length >= 12 || (so.length === 11 && so.indexOf(maNuoc) === 0)) return so; // đã có mã nước
  return maNuoc + so;
}

// So tên không phân biệt hoa thường và dấu: "Đức" = "duc"
function khongDau(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
}

function xuLy(y, kho) {
  y = y || {};
  var cai = kho.cai();
  var chung = { ten: cai.ten, can: cai.can, thuong: cai.thuong };

  // --- Khách dùng, không cần PIN ---
  if (y.viec === 'mo') {
    var ten = gonChu(y.ten, 40).replace(/^[=+\-@']+/, '').trim();
    var sdt = chuanSdt(y.sdt, cai.maNuoc);
    if (!ten) baoLoi('Bạn điền tên giúp tiệm nhé.');
    if (sdt.length < 9 || sdt.length > 15) baoLoi('Số điện thoại chưa đúng, bạn xem lại nhé.');
    var cu = kho.timSdt(sdt);
    if (cu) {
      if (khongDau(cu.ten) !== khongDau(ten)) baoLoi('Số này đã có thẻ với tên khác. Bạn nhờ thợ mở thẻ giúp nhé.');
      return { cai: chung, the: theChoKhach(cu, kho) };
    }
    if (!y.dongy) baoLoi('Bạn tích vào ô đồng ý lưu thông tin để nhận thẻ nhé.');
    if (!kho.choTaoThe()) baoLoi('Đang có quá nhiều người đăng ký. Bạn thử lại sau ít phút nhé.');
    var moi = { id: kho.maMoi(), ten: ten, sdt: sdt, diem: 0, daThuong: 0, tao: kho.bayGio(), cuoi: '', nhanTin: !!y.nhanTin };
    kho.them(moi);
    return { cai: chung, moi: true, the: theChoKhach(moi, kho) };
  }
  if (y.viec === 'the') return { cai: chung, the: theChoKhach(timThe(y.id, kho), kho) };

  // --- Thợ dùng, phải có PIN ---
  if (['pin', 'ds', 'xem', 'cong', 'doi', 'hoan'].indexOf(y.viec) < 0) baoLoi('Không hiểu yêu cầu.');
  var pin = kho.thuPin(String(y.pin == null ? '' : y.pin));
  if (pin === 'khoa') baoLoi('Nhập sai quá nhiều lần. Đợi 10 phút rồi thử lại.');
  if (pin !== 'dung') { var e = new Error('Mã PIN chưa đúng.'); e.choKhach = true; e.saiPin = true; throw e; }

  if (y.viec === 'pin') return { cai: chung };
  if (y.viec === 'ds') {
    var tim = khongDau(gonChu(y.tim, 40)), so = tim.replace(/\D/g, '').replace(/^0+/, '');
    var ds = kho.tatCa().filter(function (k) {
      return !tim || khongDau(k.ten).indexOf(tim) >= 0 || (so.length >= 3 && k.sdt.indexOf(so) >= 0);
    });
    ds.sort(function (a, b) { return (b.cuoi || b.tao || 0) - (a.cuoi || a.tao || 0); });
    return { cai: chung, tong: ds.length, ds: ds.slice(0, 50).map(function (k) { return theChoTho(k, cai); }) };
  }

  var k = timThe(y.id, kho), nk = kho.lichSu(k.id);
  if (y.viec === 'cong') {
    if (k.diem >= cai.can) baoLoi('Thẻ đã đủ ' + cai.can + ' điểm. Bấm "Dùng phần thưởng" trước nhé.');
    var nay = kho.ngay(kho.bayGio());
    var daCong = nk.filter(function (d) { return d.viec === CONG && kho.ngay(d.luc) === nay; }).length;
    if (daCong >= cai.toiDa) baoLoi('Hôm nay thẻ này đã được cộng ' + daCong + ' điểm rồi.');
    ghi(k, k.diem + 1, CONG, kho);
  }
  if (y.viec === 'doi') {
    if (k.diem < cai.can) baoLoi('Thẻ chưa đủ điểm để nhận thưởng.');
    k.daThuong += 1;
    ghi(k, k.diem - cai.can, THUONG, kho);
  }
  if (y.viec === 'hoan') {
    var con = nk.filter(function (d) { return d.viec === CONG || d.viec === THUONG; });
    var cuoi = con[con.length - 1];
    if (!cuoi || kho.ngay(cuoi.luc) !== kho.ngay(kho.bayGio())) baoLoi('Hôm nay không có gì để hoàn tác.');
    if (cuoi.viec === THUONG) k.daThuong = Math.max(0, k.daThuong - 1);
    k.diem = cuoi.truoc;
    k.cuoi = con.length > 1 ? con[con.length - 2].luc : '';
    kho.huy(cuoi, cuoi.viec + HUY);
    kho.luu(k);
  }
  return { cai: chung, khach: theChoTho(k, cai) };
}

function ghi(k, diem, viec, kho) {
  var truoc = k.diem;
  k.diem = diem;
  k.cuoi = kho.bayGio();
  kho.luu(k);
  kho.ghi({ luc: k.cuoi, id: k.id, ten: k.ten, viec: viec, truoc: truoc, sau: diem });
}

function timThe(id, kho) {
  var k = /^[a-z0-9]{8,40}$/.test(String(id)) && kho.timId(String(id));
  if (!k) baoLoi('Không tìm thấy thẻ này.');
  return k;
}

// Khách chỉ thấy thông tin của chính thẻ mình, không trả về số điện thoại
function theChoKhach(k, kho) {
  var nk = kho.lichSu(k.id).filter(function (d) { return d.viec === CONG || d.viec === THUONG; });
  return {
    id: k.id, ten: k.ten, diem: k.diem, daThuong: k.daThuong,
    lichSu: nk.slice(-10).reverse().map(function (d) { return { luc: d.luc, viec: d.viec, sau: d.sau }; })
  };
}

function theChoTho(k, cai) {
  return { id: k.id, ten: k.ten, sdt: k.sdt, diem: k.diem, daThuong: k.daThuong, cuoi: k.cuoi, du: k.diem >= cai.can };
}

function traLoi(y, kho) {
  try { return xuLy(y, kho); }
  catch (e) {
    if (e.choKhach) return { loi: e.message, saiPin: !!e.saiPin };
    if (typeof console !== 'undefined') console.error(e);
    return { loi: 'Hệ thống đang bận, thử lại sau ít giây nhé.' };
  }
}

/* ===== PHẦN 2: GOOGLE SHEET ===== */

var COT_KHACH = ['Mã thẻ', 'Tên', 'Điện thoại', 'Điểm', 'Số lần đã thưởng', 'Ngày tạo', 'Lần cuối đến', 'Nhận tin khuyến mãi'];
var COT_LS = ['Thời gian', 'Mã thẻ', 'Tên', 'Việc', 'Điểm trước', 'Điểm sau'];

// CHẠY HÀM NÀY MỘT LẦN: tạo các trang trong Sheet và mã PIN ngẫu nhiên
function caiDat() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  taoTrang(ss, 'Khách', COT_KHACH);
  taoTrang(ss, 'Lịch sử', COT_LS);
  if (!ss.getSheetByName('Cài đặt')) {
    var s = taoTrang(ss, 'Cài đặt', ['Mục', 'Giá trị', 'Ghi chú']);
    var pin = String(Math.floor(100000 + Math.random() * 900000));
    [['Mã PIN của thợ', "'" + pin, 'Thợ nhập một lần trên điện thoại. Đổi số ở đây là đổi PIN.'],
     ['Tên tiệm', MAC_DINH.ten, ''],
     ['Đủ mấy điểm được thưởng', MAC_DINH.can, 'Từ 3 đến 20'],
     ['Phần thưởng', MAC_DINH.thuong, ''],
     ['Tối đa mấy điểm mỗi ngày', MAC_DINH.toiDa, 'Tránh bấm nhầm hai lần'],
     ['Mã nước điện thoại', "'" + MAC_DINH.maNuoc, 'Đức 49, Séc 420, Áo 43']
    ].forEach(function (d) { s.appendRow(d); });
  }
}

function taoTrang(ss, ten, cot) {
  var s = ss.getSheetByName(ten);
  if (!s) { s = ss.insertSheet(ten); s.appendRow(cot); s.setFrozenRows(1); }
  return s;
}

function doGet() {
  return ContentService.createTextOutput('DD HAIR PLAZA: thẻ tích điểm đang chạy tốt.');
}

function doPost(e) {
  var khoa = LockService.getScriptLock(), kq;
  try {
    khoa.waitLock(15000);
    var y = JSON.parse(e.postData.contents);
    kq = traLoi(y, khoSheet());
    SpreadsheetApp.flush();
  } catch (loi) {
    console.error(loi);
    kq = { loi: loi.choKhach ? loi.message : 'Hệ thống đang bận, thử lại sau ít giây nhé.' };
  } finally {
    khoa.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}

function khoSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sK = ss.getSheetByName('Khách'), sL = ss.getSheetByName('Lịch sử'), sC = ss.getSheetByName('Cài đặt');
  if (!sK || !sL || !sC) baoLoi('Chưa chạy hàm caiDat trong Google Sheet.');
  var nho = CacheService.getScriptCache(), mui = ss.getSpreadsheetTimeZone();
  var ms = function (v) { return v instanceof Date ? v.getTime() : ''; };
  var ngayGio = function (v) { return v ? new Date(v) : ''; };
  var chu = function (v) { return "'" + v; }; // dấu ' để Sheet giữ nguyên chữ, không tính thành công thức
  var so = function (v, tu, den, mac) { v = Math.floor(Number(v)); return v >= tu && v <= den ? v : mac; };
  var caiTho = {};
  sC.getDataRange().getValues().forEach(function (d) { caiTho[String(d[0]).trim()] = d[1]; });
  var khach = null;
  function docKhach() {
    if (!khach) khach = sK.getDataRange().getValues().slice(1).map(function (d, i) {
      return { dong: i + 2, id: String(d[0]).trim(), ten: String(d[1]), sdt: String(d[2]).replace(/\D/g, ''), diem: so(d[3], 0, 999, 0), daThuong: so(d[4], 0, 9999, 0), tao: ms(d[5]), cuoi: ms(d[6]), nhanTin: d[7] === 'Có' };
    }).filter(function (k) { return k.id; });
    return khach;
  }
  function dongKhach(k) { return [chu(k.id), chu(k.ten), chu(k.sdt), k.diem, k.daThuong, ngayGio(k.tao), ngayGio(k.cuoi), k.nhanTin ? 'Có' : 'Không']; }
  return {
    cai: function () {
      return {
        ten: String(caiTho['Tên tiệm'] || MAC_DINH.ten),
        can: so(caiTho['Đủ mấy điểm được thưởng'], 3, 20, MAC_DINH.can),
        thuong: String(caiTho['Phần thưởng'] || MAC_DINH.thuong),
        toiDa: so(caiTho['Tối đa mấy điểm mỗi ngày'], 1, 20, MAC_DINH.toiDa),
        maNuoc: String(caiTho['Mã nước điện thoại'] || '').replace(/\D/g, '') || MAC_DINH.maNuoc
      };
    },
    thuPin: function (pin) {
      var sai = Number(nho.get('sai')) || 0;
      if (sai >= 10) return 'khoa';
      var dung = String(caiTho['Mã PIN của thợ'] == null ? '' : caiTho['Mã PIN của thợ']).trim();
      if (dung.length >= 4 && pin.trim() === dung) return 'dung';
      nho.put('sai', String(sai + 1), 600);
      return 'sai';
    },
    choTaoThe: function () {
      var n = Number(nho.get('tao')) || 0;
      if (n >= 40) return false;
      nho.put('tao', String(n + 1), 600);
      return true;
    },
    maMoi: function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 16); },
    bayGio: function () { return Date.now(); },
    ngay: function (t) { return Utilities.formatDate(new Date(t), mui, 'yyyy-MM-dd'); },
    tatCa: docKhach,
    timId: function (id) { return docKhach().filter(function (k) { return k.id === id; })[0] || null; },
    timSdt: function (s) { return docKhach().filter(function (k) { return k.sdt === s; })[0] || null; },
    them: function (k) { sK.appendRow(dongKhach(k)); },
    luu: function (k) { var d = dongKhach(k); sK.getRange(k.dong, 1, 1, d.length).setValues([d]); },
    lichSu: function (id) {
      return sL.getDataRange().getValues().map(function (d, i) {
        return { dong: i + 1, luc: ms(d[0]), id: String(d[1]), ten: d[2], viec: String(d[3]), truoc: Number(d[4]) || 0, sau: Number(d[5]) || 0 };
      }).filter(function (d) { return d.id === id; });
    },
    ghi: function (d) { sL.appendRow([ngayGio(d.luc), chu(d.id), chu(d.ten), d.viec, d.truoc, d.sau]); },
    huy: function (d, viec) { sL.getRange(d.dong, 4).setValue(viec); }
  };
}
