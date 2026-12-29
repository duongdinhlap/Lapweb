// Giao diện thẻ tích điểm. Trang khách và trang thợ cùng dùng file này.
'use strict';

const NET = {
  keo: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  qua: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
};
const hinh = (ten, co = 24) => `<svg aria-hidden="true" width="${co}" height="${co}" viewBox="0 0 24 24">${NET[ten]}</svg>`;
const sach = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NGHIENG = [-9, 6, -4, 11, -7, 5, -11, 8];
const ngayGio = t => new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const xemSdt = s => { const n = s.startsWith('420') ? 3 : 2; return '+' + s.slice(0, n) + ' ' + s.slice(n).replace(/(\d{3})(?=\d{2})/g, "$1 "); };

function taoApi(diaChi) {
  return async y => {
    let kq;
    try {
      // Gửi dạng chữ thường để Google Apps Script nhận được từ trang web khác
      const r = await fetch(diaChi, { method: 'POST', body: JSON.stringify(y) });
      kq = await r.json();
    } catch { throw new Error('Không kết nối được. Xem lại mạng rồi thử lại nhé.'); }
    return docKetQua(kq);
  };
}
function docKetQua(kq) {
  if (kq.loi) throw Object.assign(new Error(kq.loi), { saiPin: kq.saiPin, tuMayChu: true });
  return kq;
}

function veMa(chu) {
  const q = qrcode(0, 'M'); q.addData(chu); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg role="img" aria-label="Mã QR của thẻ" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}

function veThe(the, cai, { ma = '', tuDau = 99 } = {}) {
  const co = Math.min(the.diem, cai.can);
  const o = Array.from({ length: cai.can }, (_, i) => {
    const cuoi = i === cai.can - 1;
    if (i < co) return `<i class="co${i >= tuDau ? ' moi' : ''}" style="--x:${NGHIENG[i % 8]}deg">${hinh(cuoi ? 'qua' : 'keo')}</i>`;
    return `<i>${cuoi ? hinh('qua') : i + 1}</i>`;
  }).join('');
  return `<div class="the">
    <div class="the-dau"><div>${hinh('keo')}<span class="ten-tiem">${sach(cai.ten)}</span></div>
      <div class="phai"><span class="nhan">Số điểm</span><span class="so">${the.diem} / ${cai.can}</span></div></div>
    <div class="soc"></div>
    <div class="dau" style="--cot:${cai.can <= 8 ? 4 : 5}" role="img" aria-label="${the.diem} trên ${cai.can} điểm">${o}</div>
    <div class="the-chan"><div><span class="nhan">Phần thưởng</span>${sach(cai.thuong)}</div><div class="phai"><span class="nhan">Khách</span>${sach(the.ten)}</div></div>
    ${ma && `<div class="ma">${ma}Đưa mã cho thợ quét</div>`}
  </div>`;
}

// Chạy một việc khi bấm nút: khóa nút trong lúc chờ, hiện lỗi nếu có
async function lam(nut, oLoi, viec) {
  const cu = nut.innerHTML;
  nut.disabled = true; nut.textContent = 'Đang làm…'; oLoi.textContent = '';
  try { await viec(); }
  catch (e) { oLoi.textContent = e.message; }
  finally { nut.disabled = false; nut.innerHTML = cu; }
}

/* ---------- KHÁCH ---------- */
function trangKhach(goc, { api, cai, linkTho, nho, khiMo = () => {}, tuCapNhat = true }) {
  let id = null, truoc = null, hen, batDau = 0;

  function dangKy(loi = '') {
    id = null; clearTimeout(hen);
    goc.className = 'khach dang-ky';
    goc.innerHTML = `<div class="he" aria-hidden="true">${veThe({ ten: 'Tên bạn', diem: 0 }, cai)}</div>
    <div class="cot">
      <div><h1>Thẻ tích điểm</h1><p class="phu">Mỗi lần cắt được 1 điểm. Đủ ${cai.can} điểm được thưởng: ${sach(cai.thuong)}.</p></div>
      <form novalidate>
        <label class="o">Tên của bạn<input name="ten" autocomplete="given-name" maxlength="40" required></label>
        <label class="o">Số điện thoại<input name="sdt" type="tel" autocomplete="tel" maxlength="24" required></label>
        <div><label class="tich"><input type="checkbox" name="dongy"><span>Tôi đồng ý cho tiệm lưu tên, số điện thoại và ngày tôi đến để tích điểm.</span></label>
        <label class="tich"><input type="checkbox" name="nhanTin"><span>Tôi muốn nhận tin khuyến mãi (không bắt buộc).</span></label></div>
        <p class="loi" role="alert">${sach(loi)}</p>
        <button class="nut">Mở thẻ của tôi</button>
        <p class="phu nho">Đã có thẻ? Điền đúng tên và số điện thoại cũ là thẻ hiện lại. Muốn xóa thông tin, bạn chỉ cần nói với tiệm.</p>
      </form></div>`;
    const f = goc.querySelector('form');
    f.onsubmit = e => {
      e.preventDefault();
      lam(f.querySelector('.nut'), f.querySelector('.loi'), async () => {
        const kq = await api({ viec: 'mo', ten: f.ten.value, sdt: f.sdt.value, dongy: f.dongy.checked, nhanTin: f.nhanTin.checked });
        id = kq.the.id; nho?.ghi(id); khiMo(id); truoc = null; batDau = Date.now(); ve(kq); henGio();
      });
    };
  }

  function ve({ the, cai: c }) {
    cai = c;
    const con = cai.can - the.diem, tuDau = truoc && the.diem > truoc.diem ? truoc.diem : 99;
    const [to, nhoHon] = con <= 0 ? [`Đủ ${cai.can} điểm rồi!`, `Bạn được thưởng: ${cai.thuong}. Đưa mã cho thợ để nhận.`]
      : the.diem === 0 ? [`Chào ${the.ten}!`, 'Bạn chưa có điểm nào. Đưa mã cho thợ quét sau khi cắt xong.']
      : [`Bạn có ${the.diem} điểm`, `Còn ${con} điểm nữa là được thưởng: ${cai.thuong}.`];
    const moHop = goc.querySelector('.hop')?.open;
    const caiRoi = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    const tao = /iPhone|iPad/.test(navigator.userAgent);
    goc.className = 'khach';
    goc.innerHTML = `<div class="cot">
      <div class="loi-chao" aria-live="polite"><h1>${sach(to)}</h1><p>${sach(nhoHon)}</p></div>
      ${veThe(the, cai, { ma: veMa(linkTho(the.id)), tuDau })}
      ${caiRoi ? '' : `<details class="hop"${moHop ? ' open' : ''}><summary>Lưu thẻ ra màn hình điện thoại</summary>${tao
        ? '<ol><li>Mở trang này bằng Safari.</li><li>Bấm nút Chia sẻ (ô vuông có mũi tên đi lên).</li><li>Chọn “Thêm vào MH chính” (tiếng Đức: “Zum Home-Bildschirm”).</li></ol>'
        : '<ol><li>Mở trang này bằng Chrome.</li><li>Bấm nút ba chấm ở góc.</li><li>Chọn “Thêm vào màn hình chính” (tiếng Đức: “Zum Startbildschirm hinzufügen”).</li></ol>'}</details>`}
      ${the.lichSu.length ? `<div><h2 style="margin-bottom:8px">Những lần gần đây</h2><ul class="nhat-ky">${the.lichSu.map(d =>
        `<li><span>${d.viec === 'Cộng điểm' ? 'Được 1 điểm' : 'Nhận phần thưởng'}</span><span>${ngayGio(d.luc)}</span></li>`).join('')}</ul></div>` : ''}
      <button class="cho" type="button">Mở thẻ khác</button></div>`;
    goc.querySelector('.cho').onclick = () => { nho?.ghi(''); khiMo(''); dangKy(); };
    truoc = the;
  }

  async function taiLai() {
    if (!id) return;
    const hoi = id;
    try {
      const kq = await api({ viec: 'the', id });
      if (hoi === id && JSON.stringify(kq.the) !== JSON.stringify(truoc)) ve(kq);
    } catch (e) {
      if (hoi !== id || truoc) return; // đang xem thẻ mà mất mạng thì giữ nguyên thẻ
      if (e.tuMayChu) { nho?.ghi(''); khiMo(''); return dangKy(e.message); }
      goc.innerHTML = `<div class="cot"><h1>Chưa mở được thẻ</h1><p>${sach(e.message)}</p><button class="nut trang">Thử lại</button></div>`;
      goc.querySelector('.nut').onclick = () => mo(id);
    }
  }
  // Tự xem lại điểm mỗi 6 giây trong 5 phút đầu, để khách thấy điểm mới ngay tại quầy
  function henGio() {
    clearTimeout(hen);
    if (tuCapNhat && id && !document.hidden && Date.now() - batDau < 3e5) hen = setTimeout(async () => { await taiLai(); henGio(); }, 6000);
  }
  if (tuCapNhat) document.addEventListener('visibilitychange', () => { if (!document.hidden && id) { batDau = Date.now(); taiLai().then(henGio); } });

  async function mo(ma) {
    id = ma; truoc = null; batDau = Date.now();
    goc.className = 'khach';
    goc.innerHTML = '<div class="cot"><p role="status">Đang mở thẻ…</p></div>';
    await taiLai(); if (truoc) { nho?.ghi(id); henGio(); }
  }
  return { mo, dangKy, taiLai };
}

/* ---------- THỢ ---------- */
function trangTho(goc, { api, cai, nhoPin, them = '', khiXong = () => {} }) {
  let pin = nhoPin?.doc() || '', sau = null;
  goc.className = 'tho';
  goc.innerHTML = `<div class="soc"></div><header>${hinh('keo')}<b class="ten-tiem">${sach(cai.ten)}</b><span>Dành cho thợ</span></header><div class="cot"></div>`;
  const cot = goc.querySelector('.cot');
  const cham = k => `<div class="cham" role="img" aria-label="${k.diem} trên ${cai.can} điểm">${Array.from({ length: cai.can }, (_, i) => `<i${i < k.diem ? ' class="co"' : ''}></i>`).join('')}</div>`;

  async function goi(y) {
    try { const kq = await api({ ...y, pin }); cai = kq.cai; return kq; }
    catch (e) { if (e.saiPin) { pin = ''; nhoPin?.ghi(''); hoiPin(sau, e.message); } throw e; }
  }
  function hoiPin(tiep, loi = '') {
    sau = tiep;
    cot.innerHTML = `<form class="phieu" novalidate><h1>Nhập mã&nbsp;PIN của tiệm</h1><p class="phu">Chỉ cần nhập một lần trên điện thoại này.</p>
      <label class="o">Mã PIN<input name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="20"></label>
      <p class="loi" role="alert">${sach(loi)}</p><button class="nut">Vào</button></form>`;
    const f = cot.querySelector('form');
    f.onsubmit = e => {
      e.preventDefault();
      lam(f.querySelector('.nut'), f.querySelector('.loi'), async () => {
        const kq = await api({ viec: 'pin', pin: f.pin.value });
        cai = kq.cai; pin = f.pin.value; nhoPin?.ghi(pin); tiep ? xem(tiep) : danhSach();
      });
    };
  }
  function danhSach() {
    sau = null;
    if (!pin) return hoiPin(null);
    cot.innerHTML = `<div><h1>Khách của tiệm</h1><p class="phu">Mở camera điện thoại, quét mã trên thẻ của khách. Hoặc tìm ở đây:</p></div>${them}
      <label class="o">Tìm khách<input type="search" placeholder="Tên hoặc số điện thoại"></label>
      <p class="loi" role="alert"></p><p class="phu dem" role="status">Đang tải…</p><ul class="ds" hidden></ul>`;
    const oTim = cot.querySelector('input'), ul = cot.querySelector('.ds'), dem = cot.querySelector('.dem'), loi = cot.querySelector('.loi');
    let hen, luot = 0;
    const tim = async () => {
      const l = ++luot;
      try {
        const kq = await goi({ viec: 'ds', tim: oTim.value });
        if (l !== luot || !ul.isConnected) return;
        loi.textContent = '';
        dem.textContent = kq.tong ? `${kq.tong} khách${kq.tong > kq.ds.length ? `, đang hiện ${kq.ds.length} khách đến gần đây nhất` : ''}` : 'Không có khách nào.';
        ul.hidden = !kq.tong;
        ul.innerHTML = kq.ds.map(k => `<li><button type="button" data-id="${sach(k.id)}"><b>${sach(k.ten)}</b><small>${sach(xemSdt(k.sdt))}</small><span class="diem">${k.du ? '<span class="du">Được thưởng</span>' : `${k.diem} / ${cai.can}`}</span></button></li>`).join('');
      } catch (e) { if (loi.isConnected) { dem.textContent = ''; loi.textContent = e.message; } }
    };
    oTim.oninput = () => { clearTimeout(hen); hen = setTimeout(tim, 350); };
    ul.onclick = e => { const b = e.target.closest('button'); if (b) xem(b.dataset.id); };
    tim();
  }
  async function xem(id) {
    sau = id;
    if (!pin) return hoiPin(id);
    cot.innerHTML = '<p role="status">Đang mở thẻ của khách…</p>';
    try { phieu((await goi({ viec: 'xem', id })).khach); }
    catch (e) { if (!e.saiPin) { cot.innerHTML = `<div class="phieu"><p class="loi" role="alert">${sach(e.message)}</p><button class="nut" type="button">Về danh sách khách</button></div>`; cot.querySelector('.nut').onclick = danhSach; } }
  }
  function phieu(k) {
    cot.innerHTML = `<div class="phieu"><div><h1>${sach(k.ten)}</h1><p class="phu">${sach(xemSdt(k.sdt))}</p></div>
      ${cham(k)}<p><b>${k.diem} / ${cai.can} điểm</b>${k.cuoi ? `<br><span class="phu">Lần cuối: ${ngayGio(k.cuoi)}</span>` : ''}</p>
      ${k.du ? `<p>Khách được thưởng: <b>${sach(cai.thuong)}</b></p>` : ''}
      <p class="loi" role="alert"></p>
      ${k.du ? '<button class="nut xanh" type="button" data-v="doi">Dùng phần thưởng</button>' : '<button class="nut" type="button" data-v="cong">Cộng 1 điểm</button>'}
      <button class="nut trang ve" type="button">Về danh sách khách</button></div>`;
    cot.querySelector('.ve').onclick = danhSach;
    const nut = cot.querySelector('[data-v]');
    nut.onclick = () => lam(nut, cot.querySelector('.loi'), async () => { const v = nut.dataset.v; xong((await goi({ viec: v, id: k.id })).khach, v); });
  }
  function xong(k, viec) {
    khiXong(k);
    cot.innerHTML = `<div class="xong"><div class="tron">${hinh(viec === 'cong' ? 'keo' : 'qua', 78)}</div>
      <h1 role="status">${viec === 'cong' ? 'Đã cộng điểm!' : 'Đã dùng phần thưởng!'}</h1><p>${sach(k.ten)} có ${k.diem} / ${cai.can} điểm${k.du ? `.<br>Lần tới được thưởng: ${sach(cai.thuong)}` : ''}</p>${cham(k)}
      <p class="loi" role="alert" style="color:#fff"></p>
      <button class="nut trang ve" type="button">Khách tiếp theo</button><button class="cho" type="button">Bấm nhầm, hoàn tác</button></div>`;
    cot.querySelector('.ve').onclick = danhSach;
    const h = cot.querySelector('.cho');
    h.onclick = () => lam(h, cot.querySelector('.loi'), async () => { const kq = await goi({ viec: 'hoan', id: k.id }); khiXong(kq.khach); phieu(kq.khach); });
  }
  return { danhSach, xem };
}
