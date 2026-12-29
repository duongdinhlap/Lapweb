// Chạy: node --test dd-hair-plaza/kiem-tra/luat.test.js
const test = require('node:test'), assert = require('node:assert/strict'), taoSheet = require('./sheet-gia');
const NGAY = 864e5;
const moLan = s => s.goi({ viec: 'mo', ten: 'Lan', sdt: '0171 3920011', dongy: true });

test('nhận thẻ, cộng đủ 8 điểm, dùng thưởng, về 0', () => {
  const s = taoSheet(), pin = s.pin(), id = moLan(s).the.id;
  assert.match(pin, /^\d{6}$/);
  for (let i = 1; i <= 8; i++) {
    const k = s.goi({ viec: 'cong', id, pin });
    assert.equal(k.khach.diem, i); assert.equal(k.khach.du, i === 8);
    assert.equal(s.goi({ viec: 'the', id }).the.diem, i);
    s.dong.gio += NGAY;
  }
  assert.match(s.goi({ viec: 'cong', id, pin }).loi, /đủ 8 điểm/);
  const doi = s.goi({ viec: 'doi', id, pin }).khach;
  assert.equal(doi.diem, 0); assert.equal(doi.daThuong, 1);
  assert.match(s.goi({ viec: 'doi', id, pin }).loi, /chưa đủ/);
  assert.equal(s.goi({ viec: 'the', id }).the.lichSu.length, 9);
});

test('mỗi ngày chỉ được 1 điểm, tính ngày theo giờ của tiệm', () => {
  const s = taoSheet(), pin = s.pin(), id = moLan(s).the.id;
  s.dong.gio = Date.UTC(2027, 0, 4, 22, 30); // 23:30 ở Berlin
  assert.equal(s.goi({ viec: 'cong', id, pin }).khach.diem, 1);
  assert.match(s.goi({ viec: 'cong', id, pin }).loi, /Hôm nay/);
  s.dong.gio = Date.UTC(2027, 0, 4, 23, 30); // 0:30 hôm sau ở Berlin
  assert.equal(s.goi({ viec: 'cong', id, pin }).khach.diem, 2);
});

test('hoàn tác trả lại đúng điểm, cộng lại được, không hoàn tác việc của hôm trước', () => {
  const s = taoSheet(), pin = s.pin(), id = moLan(s).the.id;
  s.goi({ viec: 'cong', id, pin });
  const h = s.goi({ viec: 'hoan', id, pin }).khach;
  assert.equal(h.diem, 0); assert.equal(h.cuoi, '');
  assert.equal(s.goi({ viec: 'the', id }).the.lichSu.length, 0);
  assert.match(s.goi({ viec: 'hoan', id, pin }).loi, /không có gì/);
  assert.equal(s.goi({ viec: 'cong', id, pin }).khach.diem, 1);
  s.dong.gio += NGAY;
  assert.match(s.goi({ viec: 'hoan', id, pin }).loi, /không có gì/);
  s.trang['Khách'].d[1][3] = 8;
  s.goi({ viec: 'doi', id, pin });
  const t = s.goi({ viec: 'hoan', id, pin }).khach;
  assert.equal(t.diem, 8); assert.equal(t.daThuong, 0);
});

test('một số điện thoại chỉ có một thẻ, viết kiểu nào cũng nhận ra', () => {
  const s = taoSheet(), id = moLan(s).the.id;
  for (const sdt of ['+49 171 3920011', '0049 171 3920011', '+49 (0)171 3920011', '01713920011', '171 3920011'])
    assert.equal(s.goi({ viec: 'mo', ten: ' LÂN ', sdt }).the?.id, id, sdt);
  assert.match(s.goi({ viec: 'mo', ten: 'Minh', sdt: '01713920011', dongy: true }).loi, /tên khác/);
  assert.equal(s.trang['Khách'].d.length, 2);
});

test('không có PIN thì không làm được gì, sai 10 lần thì khóa 10 phút', () => {
  const s = taoSheet(), id = moLan(s).the.id;
  for (const viec of ['pin', 'ds', 'xem', 'cong', 'doi', 'hoan'])
    assert.equal(s.goi({ viec, id }).saiPin, true, viec);
  for (let i = 0; i < 4; i++) assert.equal(s.goi({ viec: 'pin', pin: '000' + i }).saiPin, true);
  assert.match(s.goi({ viec: 'cong', id, pin: s.pin() }).loi, /10 phút/);
  delete s.nho.sai;
  assert.equal(s.goi({ viec: 'cong', id, pin: s.pin() }).khach.diem, 1);
  s.trang['Cài đặt'].d[1][1] = '';
  assert.equal(s.goi({ viec: 'pin', pin: '' }).saiPin, true);
});

test('khách không thấy số điện thoại, tên lạ không thành công thức', () => {
  const s = taoSheet();
  const kq = s.goi({ viec: 'mo', ten: '=HYPERLINK("x")<b>', sdt: '0171 3920022', dongy: true });
  assert.ok(!JSON.stringify(kq).includes('3920022'));
  assert.ok(!s.trang['Khách'].d.flat().includes('#CONG_THUC'));
  assert.ok(!/[<>]/.test(kq.the.ten));
  assert.equal(s.trang['Khách'].d[1][2], '491713920022');
});

test('thiếu thông tin hoặc yêu cầu lạ thì báo lỗi rõ', () => {
  const s = taoSheet();
  assert.match(s.goi({ viec: 'mo', ten: '', sdt: '01713920011', dongy: true }).loi, /tên/);
  assert.match(s.goi({ viec: 'mo', ten: 'Lan', sdt: '12', dongy: true }).loi, /Số điện thoại/);
  assert.match(s.goi({ viec: 'mo', ten: 'Lan', sdt: '01713920011' }).loi, /đồng ý/);
  assert.match(s.goi({ viec: 'the', id: 'khongcothe' }).loi, /Không tìm thấy/);
  assert.match(s.goi({ viec: 'the', id: { a: 1 } }).loi, /Không tìm thấy/);
  assert.match(s.goi({ viec: 'xoaHet' }).loi, /Không hiểu/);
  assert.match(s.goi('linh tinh').loi, /bận/);
  assert.match(s.goi('null').loi, /Không hiểu/);
});

test('sửa trong Sheet là đổi ngay: số điểm cần, phần thưởng, điểm của khách', () => {
  const s = taoSheet(), id = moLan(s).the.id, c = s.trang['Cài đặt'].d;
  c[3][1] = 10; c[4][1] = 'Gội đầu miễn phí'; s.trang['Khách'].d[1][3] = 5;
  const kq = s.goi({ viec: 'the', id });
  assert.equal(kq.cai.can, 10); assert.equal(kq.cai.thuong, 'Gội đầu miễn phí'); assert.equal(kq.the.diem, 5);
  c[3][1] = 'tám'; assert.equal(s.goi({ viec: 'the', id }).cai.can, 8);
});

test('tìm khách theo tên không dấu hoặc theo số', () => {
  const s = taoSheet(), pin = s.pin(); moLan(s);
  s.goi({ viec: 'mo', ten: 'Đức', sdt: '+420 777 123 456', dongy: true });
  const tim = t => s.goi({ viec: 'ds', pin, tim: t }).ds.map(k => k.ten).join();
  assert.equal(tim('duc'), 'Đức'); assert.equal(tim('0171 392'), 'Lan'); assert.equal(tim('777123'), 'Đức'); assert.equal(tim('zzz'), '');
  assert.equal(s.goi({ viec: 'ds', pin }).tong, 2);
});
