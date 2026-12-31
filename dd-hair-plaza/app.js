// Giao diện thẻ tích điểm. Trang khách và trang thợ cùng dùng file này. Câu chữ nằm ở chu.js.
'use strict';

const NET = {
  keo: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  qua: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  chia: '<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>',
};
const hinh = (ten, co = 24) => `<svg aria-hidden="true" width="${co}" height="${co}" viewBox="0 0 24 24">${NET[ten]}</svg>`;
const sach = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NGHIENG = [-9, 6, -4, 11, -7, 5, -11, 8];
const ngayGio = (t, tieng) => new Date(t).toLocaleString(CHU[tieng].ngay, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const xemSdt = s => { const n = s.startsWith('420') ? 3 : 2; return '+' + s.slice(0, n) + ' ' + s.slice(n).replace(/(\d{3})(?=\d{2})/g, '$1 '); };

const loiMa = ma => Object.assign(new Error(ma), { ma });
const cauLoi = (e, tieng) => CHU[tieng].loi[e.ma] || CHU[tieng].loi.BAN;
function docKetQua(kq) { if (kq.loi) throw loiMa(kq.loi); return kq; }
function taoApi(diaChi) {
  return async y => {
    let kq;
    // Điện thoại ngủ dậy có thể treo yêu cầu cũ: quá giờ thì bỏ để hỏi lại. Việc ghi điểm được chờ lâu hơn.
    const ngat = new AbortController(), het = setTimeout(() => ngat.abort(), y.viec === 'the' ? 15000 : 45000);
    try {
      // Gửi dạng chữ thường để Google Apps Script nhận được từ trang web khác
      const r = await fetch(diaChi, { method: 'POST', body: JSON.stringify(y), signal: ngat.signal });
      kq = await r.json();
    } catch { throw loiMa('MANG'); }
    finally { clearTimeout(het); }
    return docKetQua(kq);
  };
}

function veMa(chu, nhan = 'QR') {
  const q = qrcode(0, 'M'); q.addData(chu); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg role="img" aria-label="${sach(nhan)}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}

function veThe(the, cai, tieng, { ma = '', tuDau = 99 } = {}) {
  const c = CHU[tieng], co = Math.min(the.diem, cai.can);
  const o = Array.from({ length: cai.can }, (_, i) => {
    const cuoi = i === cai.can - 1;
    if (i < co) return `<i class="co${i >= tuDau ? ' moi' : ''}" style="--x:${NGHIENG[i % 8]}deg">${hinh(cuoi ? 'qua' : 'keo')}</i>`;
    return `<i>${cuoi ? hinh('qua') : i + 1}</i>`;
  }).join('');
  return `<div class="the">
    <div class="the-dau"><div>${hinh('keo')}<span class="ten-tiem">${sach(cai.ten)}</span></div>
      <div class="phai"><span class="nhan">${c.diem}</span><span class="so">${the.diem} / ${cai.can}</span></div></div>
    <div class="soc"></div>
    <div class="dau" style="--cot:${cai.can <= 8 ? 4 : 5}" role="img" aria-label="${c.diemTren(the.diem, cai.can)}">${o}</div>
    <div class="the-chan"><div><span class="nhan">${c.thuong}</span>${sach(cai.thuong[tieng])}</div><div class="phai"><span class="nhan">${c.khach}</span>${sach(the.ten)}</div></div>
    ${ma && `<div class="ma">${ma}${c.duaMa}</div>`}
  </div>`;
}

const nutTieng = tieng => { const k = tieng === 'cs' ? 'vi' : 'cs'; return `<button class="tieng" type="button" lang="${k}">${CHU[k].tenTieng}</button>`; };
// Nhớ một giá trị trong bộ nhớ, khi trang không cần nhớ trên điện thoại
const nhoTam = (v = '') => ({ doc: () => v, ghi: x => { v = x; } });

// Chạy một việc khi bấm nút: khóa nút trong lúc chờ, hiện lỗi nếu có
async function lam(nut, oLoi, tieng, viec) {
  const cu = nut.innerHTML;
  nut.disabled = true; nut.textContent = CHU[tieng].dangLam; oLoi.textContent = '';
  try { await viec(); }
  catch (e) { if (!e.ma) console.error(e); oLoi.textContent = cauLoi(e, tieng); }
  finally { nut.disabled = false; nut.innerHTML = cu; }
}

/* ---------- KHÁCH ---------- */
function trangKhach(goc, { api, cai, linkTho, nho = nhoTam(), nhoTieng = nhoTam(), nhoLuu = nhoTam(), khiMo = () => {}, tuCapNhat = true, linkDuLieu = '' }) {
  let id = null, truoc = null, hen, batDau = 0, luu = null, luot = 0, luc = 0, hong = false;
  let tieng = nhoTieng.doc() === 'vi' ? 'vi' : 'cs';

  const ganTieng = veLai => {
    goc.lang = tieng;
    goc.querySelector('.tieng').onclick = () => { tieng = tieng === 'cs' ? 'vi' : 'cs'; nhoTieng.ghi(tieng); veLai(); };
  };

  function dangKy(e = null, cu = {}) {
    const c = CHU[tieng];
    id = truoc = null; clearTimeout(hen);
    goc.className = 'khach dang-ky';
    goc.innerHTML = `${nutTieng(tieng)}<div class="he" aria-hidden="true">${veThe({ ten: c.tenMau, diem: 0 }, cai, tieng)}</div>
    <div class="cot">
      <div><h1>${c.tieuDe}</h1><p class="phu">${sach(c.gioiThieu(cai.can, cai.thuong[tieng]))}</p></div>
      <form novalidate>
        <label class="o">${c.ten}<input name="ten" autocomplete="given-name" maxlength="40" value="${sach(cu.ten)}" required></label>
        <label class="o">${c.sdt}<input name="sdt" type="tel" autocomplete="tel" maxlength="24" value="${sach(cu.sdt)}" required></label>
        <div><label class="tich"><input type="checkbox" name="dongy"${cu.dongy ? ' checked' : ''}><span>${c.dongY}</span></label>
        <label class="tich"><input type="checkbox" name="nhanTin"${cu.nhanTin ? ' checked' : ''}><span>${c.nhanTin}</span></label></div>
        <p class="loi" role="alert">${e ? cauLoi(e, tieng) : ''}</p>
        <button class="nut">${c.moThe}</button>
        <p class="phu nho">${c.daCoThe}</p>
        ${linkDuLieu && `<a class="cho giua" href="${linkDuLieu}" target="_blank" rel="noopener">${c.duLieu}</a>`}
      </form></div>`;
    const f = goc.querySelector('form');
    const doc = () => ({ ten: f.ten.value, sdt: f.sdt.value, dongy: f.dongy.checked, nhanTin: f.nhanTin.checked });
    ganTieng(() => dangKy(e, doc()));
    f.onsubmit = ev => {
      ev.preventDefault();
      lam(f.querySelector('.nut'), f.querySelector('.loi'), tieng, async () => {
        const kq = await api({ viec: 'mo', ...doc() });
        id = kq.the.id; nho.ghi(id); khiMo(id); batDau = luc = Date.now(); hong = false; ve(kq); scrollTo(0, 0); henGio();
      });
    };
  }

  // Hộp "lưu vào điện thoại": nằm trên thẻ cho tới khi khách lưu, sau đó thu gọn xuống dưới
  function hopLuu(c, gon) {
    const buoc = (/iPhone|iPad/.test(navigator.userAgent) ? c.luuIphone : c.luuAndroid).map(b => `<li>${b.replace('{chia}', hinh('chia', 20))}</li>`).join('');
    const ruot = `<p>${c.luuDe}</p>${luu ? `<button class="nut trang luu" type="button">${c.nutLuu}</button>` : `<ol>${buoc}</ol>`}`;
    return gon ? `<details class="hop"><summary>${c.luu}</summary>${ruot}</details>`
      : `<section class="hop-luu"><h2>${c.luu}</h2>${ruot}<button class="cho luu-roi" type="button">${c.luuRoi}</button></section>`;
  }

  function ve({ the, cai: moi }) {
    cai = moi;
    const c = CHU[tieng], thuong = cai.thuong[tieng], con = cai.can - the.diem;
    const tuDau = truoc && the.diem > truoc.diem ? truoc.diem : 99;
    const [to, nhoHon] = con <= 0 ? c.du(cai.can, thuong) : the.diem === 0 ? c.chuaCo : c.dangCo(the.diem, con, thuong);
    const daCai = navigator.standalone || matchMedia('(display-mode: standalone)').matches, daLuu = nhoLuu.doc() === '1';
    const hopMo = goc.querySelector('.hop')?.open;
    goc.className = 'khach';
    goc.innerHTML = `${nutTieng(tieng)}<div class="cot">
      <div class="loi-chao" aria-live="polite"><h1>${sach(to)}</h1><p>${sach(nhoHon)}</p></div>
      ${daCai || daLuu ? '' : hopLuu(c, false)}
      ${veThe(the, cai, tieng, { ma: veMa(linkTho(the.id), c.maQr), tuDau })}
      <p class="cap-nhat"><span></span><button class="cho" type="button">${c.taiLai}</button></p>
      ${!daCai && daLuu ? hopLuu(c, true) : ''}
      ${the.lichSu.length ? `<div><h2 class="gan-day">${c.ganDay}</h2><ul class="nhat-ky">${the.lichSu.map(d =>
        `<li><span>${d.viec === 'cong' ? c.duocDiem : c.dungThuong}</span><span>${ngayGio(d.luc, tieng)}</span></li>`).join('')}</ul></div>` : ''}
      <button class="cho the-khac" type="button">${c.theKhac}</button>
      ${linkDuLieu && `<a class="cho giua" href="${linkDuLieu}">${c.duLieu}</a>`}</div>`;
    if (hopMo) goc.querySelector('.hop')?.setAttribute('open', '');
    const veLai = () => ve({ the, cai });
    ganTieng(veLai); hienLuc();
    goc.querySelector('.cap-nhat button').onclick = async e => { const n = e.target; n.disabled = true; n.textContent = c.dangTai; await lamMoi(); if (n.isConnected) { n.disabled = false; n.textContent = c.taiLai; } };
    goc.querySelector('.the-khac').onclick = () => { nho.ghi(''); khiMo(''); dangKy(); };
    goc.querySelector('.luu-roi')?.addEventListener('click', () => { nhoLuu.ghi('1'); veLai(); });
    goc.querySelector('.luu')?.addEventListener('click', async () => { if (await luu()) { nhoLuu.ghi('1'); if (truoc) ve({ the: truoc, cai }); } });
    truoc = the;
  }

  // Dòng dưới thẻ: điểm này đúng lúc mấy giờ, hay đang mất mạng
  function hienLuc() {
    const o = goc.querySelector('.cap-nhat');
    if (!o) return;
    const gio = new Date(luc).toLocaleTimeString(CHU[tieng].ngay, { hour: '2-digit', minute: '2-digit' });
    o.classList.toggle('hong', hong);
    o.firstChild.textContent = hong ? CHU[tieng].chuaTai(gio) : CHU[tieng].dungLuc(gio);
  }
  async function taiLai() {
    if (!id) return;
    const hoi = id, l = ++luot;
    try {
      const kq = await api({ viec: 'the', id });
      if (hoi !== id || l !== luot) return; // đã có lần hỏi mới hơn
      luc = Date.now(); hong = false; nho.ghi(id);
      if (JSON.stringify(kq.the) !== JSON.stringify(truoc)) ve(kq); else hienLuc();
    } catch (e) {
      if (hoi !== id || l !== luot) return;
      if (truoc) { hong = true; hienLuc(); return; } // đang xem thẻ mà mất mạng thì giữ nguyên thẻ
      if (e.ma === 'KHONG_THAY') { nho.ghi(''); khiMo(''); return dangKy(e); }
      const c = CHU[tieng];
      goc.innerHTML = `<div class="cot"><h1>${c.chuaMo}</h1><p>${cauLoi(e, tieng)}</p><button class="nut trang" type="button">${c.thuLai}</button></div>`;
      goc.querySelector('.nut').onclick = () => mo(id);
    }
  }
  // Thẻ đang mở thì tự xem lại điểm: mỗi 5 giây trong 5 phút đầu, sau đó mỗi 20 giây
  function henGio() {
    clearTimeout(hen);
    if (tuCapNhat && id && !document.hidden) hen = setTimeout(async () => { await taiLai(); henGio(); }, Date.now() - batDau < 3e5 ? 5000 : 20000);
  }
  function lamMoi() { if (!id) return; batDau = Date.now(); clearTimeout(hen); return taiLai().then(henGio); }
  if (tuCapNhat) {
    // Mở lại thẻ, bật màn hình, có mạng trở lại, hay chạm vào thẻ sau một lúc để yên: xem lại điểm ngay
    document.addEventListener('visibilitychange', () => { if (!document.hidden) lamMoi(); });
    addEventListener('pageshow', e => { if (e.persisted) lamMoi(); });
    addEventListener('online', lamMoi);
    document.addEventListener('pointerdown', e => { if (Date.now() - luc > 8000 && !e.target.closest('button,a,summary')) lamMoi(); });
  }

  async function mo(ma) {
    id = ma; truoc = null; batDau = Date.now();
    goc.className = 'khach'; goc.lang = tieng;
    goc.innerHTML = `<div class="cot"><p role="status">${CHU[tieng].dangMo}</p></div>`;
    await taiLai(); if (truoc) henGio();
  }
  // Điện thoại Android cho phép lưu bằng một nút bấm: ham() trả về true nếu khách đã lưu
  function choLuu(ham) { luu = ham; if (truoc) ve({ the: truoc, cai }); }
  return { mo, dangKy: () => dangKy(), taiLai, choLuu };
}

/* ---------- THỢ ---------- */
function trangTho(goc, { api, cai, nhoPin = nhoTam(), nhoTieng = nhoTam(), them = '', khiXong = () => {} }) {
  let pin = nhoPin.doc(), dangXem = null, manHinh = () => {};
  let tieng = nhoTieng.doc() === 'cs' ? 'cs' : 'vi', c, cot;

  function khung() {
    c = CHU[tieng]; goc.lang = tieng; goc.className = 'tho';
    goc.innerHTML = `<div class="soc"></div><header>${hinh('keo')}<b class="ten-tiem">${sach(cai.ten)}</b><span>${c.choTho}</span></header>${nutTieng(tieng)}<div class="cot"></div>`;
    cot = goc.querySelector('.cot');
    goc.querySelector('.tieng').onclick = () => { tieng = tieng === 'cs' ? 'vi' : 'cs'; nhoTieng.ghi(tieng); khung(); manHinh(); };
  }
  khung();
  const cham = k => `<div class="cham" role="img" aria-label="${c.diemTren(k.diem, cai.can)}">${Array.from({ length: cai.can }, (_, i) => `<i${i < k.diem ? ' class="co"' : ''}></i>`).join('')}</div>`;
  const veDs = () => { cot.querySelector('.ve').onclick = danhSach; };

  async function goi(y) {
    try { const kq = await api({ ...y, pin }); cai = kq.cai; return kq; }
    catch (e) { if (e.ma === 'SAI_PIN') { pin = ''; nhoPin.ghi(''); hoiPin(dangXem, e); } throw e; }
  }
  function hoiPin(tiep, loi) {
    manHinh = () => hoiPin(tiep);
    dangXem = tiep;
    cot.innerHTML = `<form class="phieu" novalidate><h1>${c.nhapPin}</h1><p class="phu">${c.motLan}</p>
      <label class="o">${c.pin}<input name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="20"></label>
      <p class="loi" role="alert">${loi ? cauLoi(loi, tieng) : ''}</p><button class="nut">${c.vao}</button></form>`;
    const f = cot.querySelector('form');
    f.onsubmit = e => {
      e.preventDefault();
      lam(f.querySelector('.nut'), f.querySelector('.loi'), tieng, async () => {
        const kq = await api({ viec: 'pin', pin: f.pin.value });
        cai = kq.cai; pin = f.pin.value; nhoPin.ghi(pin); tiep ? xem(tiep) : danhSach();
      });
    };
  }
  function danhSach() {
    manHinh = danhSach;
    dangXem = null;
    if (!pin) return hoiPin(null);
    cot.innerHTML = `<div><h1>${c.khachTiem}</h1><p class="phu">${c.cachQuet}</p></div>${them}
      <label class="o">${c.tim}<input type="search" placeholder="${c.timMau}"></label>
      <p class="loi loi-ds" role="alert"></p><p class="phu dem" role="status">${c.dangTai}</p><ul class="ds" hidden></ul>`;
    const oTim = cot.querySelector('input'), ul = cot.querySelector('.ds'), dem = cot.querySelector('.dem'), loi = cot.querySelector('.loi-ds');
    let hen, luot = 0;
    const tim = async () => {
      const l = ++luot;
      try {
        const kq = await goi({ viec: 'ds', tim: oTim.value });
        if (l !== luot || !ul.isConnected) return;
        loi.textContent = '';
        dem.textContent = kq.tong ? c.dem(kq.tong, kq.ds.length) : c.khongCo;
        ul.hidden = !kq.tong;
        ul.innerHTML = kq.ds.map(k => `<li><button type="button" data-id="${sach(k.id)}"><b>${sach(k.ten)}</b><small>${sach(xemSdt(k.sdt))}</small><span class="diem">${k.du ? `<span class="du">${c.coThuong}</span>` : `${k.diem} / ${cai.can}`}</span></button></li>`).join('');
      } catch (e) { if (loi.isConnected) { dem.textContent = ''; loi.textContent = cauLoi(e, tieng); } }
    };
    oTim.oninput = () => { clearTimeout(hen); hen = setTimeout(tim, 350); };
    ul.onclick = e => { const b = e.target.closest('button'); if (b) xem(b.dataset.id); };
    tim();
  }
  async function xem(id) {
    manHinh = () => xem(id);
    dangXem = id;
    if (!pin) return hoiPin(id);
    cot.innerHTML = `<p role="status">${c.dangMo}</p>`;
    try { phieu((await goi({ viec: 'xem', id })).khach); }
    catch (e) { if (e.ma !== 'SAI_PIN') { cot.innerHTML = `<div class="phieu"><p class="loi" role="alert">${cauLoi(e, tieng)}</p><button class="nut ve" type="button">${c.veDs}</button></div>`; veDs(); } }
  }
  function phieu(k) {
    manHinh = () => phieu(k);
    cot.innerHTML = `<div class="phieu"><div><h1>${sach(k.ten)}</h1><p class="phu">${sach(xemSdt(k.sdt))}</p></div>
      ${cham(k)}<p><b>${c.diemTren(k.diem, cai.can)}</b>${k.cuoi ? `<br><span class="phu">${c.lanCuoi} ${ngayGio(k.cuoi, tieng)}</span>` : ''}</p>
      ${k.du ? `<p>${c.duocThuong} <b>${sach(cai.thuong[tieng])}</b></p>` : ''}
      <p class="loi" role="alert"></p>
      ${k.du ? `<button class="nut xanh" type="button" data-v="doi">${c.nutDoi}</button>` : `<button class="nut" type="button" data-v="cong">${c.nutCong}</button>`}
      <button class="nut trang ve" type="button">${c.veDs}</button></div>`;
    veDs();
    const nut = cot.querySelector('[data-v]'), v = nut.dataset.v;
    nut.onclick = () => lam(nut, cot.querySelector('.loi'), tieng, async () => { const kq = await goi({ viec: v, id: k.id }); khiXong(kq.khach); xong(kq.khach, v); });
  }
  function xong(k, viec) {
    manHinh = () => xong(k, viec);
    cot.innerHTML = `<div class="xong"><div class="tron">${hinh(viec === 'cong' ? 'keo' : 'qua', 78)}</div>
      <h1 role="status">${viec === 'cong' ? c.daCong : c.daDoi}</h1><p>${sach(c.coDiem(k.ten, k.diem, cai.can))}${k.du ? `<br>${c.lanToi} ${sach(cai.thuong[tieng])}` : ''}</p>${cham(k)}
      <p class="loi" role="alert" style="color:#fff"></p>
      <button class="nut trang ve" type="button">${c.tiepTheo}</button><button class="cho" type="button">${c.hoan}</button></div>`;
    veDs();
    const h = cot.querySelector('.cho');
    h.onclick = () => lam(h, cot.querySelector('.loi'), tieng, async () => { const kq = await goi({ viec: 'hoan', id: k.id }); khiXong(kq.khach); phieu(kq.khach); });
  }
  return { danhSach, xem };
}
