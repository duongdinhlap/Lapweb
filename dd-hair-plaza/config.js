// Cài đặt của trang web.
const CAU_HINH = {
  // Dán địa chỉ Google Apps Script vào giữa hai dấu nháy (dạng https://script.google.com/macros/s/.../exec)
  api: '',
  // Hiện trong lúc chờ tải. Luật thật lấy từ trang "Cài đặt" trong Google Sheet.
  cai: { ten: 'DD HAIR PLAZA', can: 8, thuong: { cs: 'Střih zdarma', vi: 'Cắt tóc miễn phí' } },
};
// Nhớ một giá trị trên điện thoại (thẻ của khách, hoặc PIN của thợ)
const nhoMay = ten => ({
  doc() { try { return localStorage.getItem(ten) || ''; } catch { return ''; } },
  ghi(v) { try { v ? localStorage.setItem(ten, v) : localStorage.removeItem(ten); } catch {} },
});
