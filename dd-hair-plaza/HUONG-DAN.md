# Thẻ tích điểm DD HAIR PLAZA

Khách quét mã QR ở quầy, điền tên và số điện thoại là có thẻ. Khách mở thẻ lúc nào cũng thấy mình có bao nhiêu điểm.
Thợ quét mã trên thẻ, bấm **Cộng 1 điểm**. Đủ 8 điểm thì được cắt tóc miễn phí. Dữ liệu nằm trong Google Sheet của tiệm.

## Cài đặt (làm một lần, khoảng 10 phút, dùng máy tính)

### A. Google Sheet
1. Đăng nhập Gmail của tiệm, mở https://sheets.new và đặt tên file là `Khách DD HAIR PLAZA`.
2. Chọn **Tiện ích mở rộng > Apps Script**. Xóa hết chữ có sẵn.
3. Mở file [google-sheet/Code.js](google-sheet/Code.js), copy toàn bộ, dán vào rồi bấm **Lưu**.
4. Ở ô chọn hàm phía trên, chọn `caiDat`, bấm **Chạy**. Google hỏi quyền thì chọn tài khoản của tiệm.
   Nếu hiện "Google chưa xác minh ứng dụng này": bấm **Nâng cao**, bấm dòng **Đi tới…**, rồi **Cho phép**. Đây là mã của chính tiệm.
5. Quay lại Google Sheet: có thêm 3 trang **Khách**, **Lịch sử**, **Cài đặt**. Mã PIN của thợ nằm ở trang **Cài đặt**.
6. Trong Apps Script, bấm **Triển khai > Tùy chọn triển khai mới**, chọn loại **Ứng dụng web**:
   - Thực thi bằng tên: **Tôi**
   - Ai có quyền truy cập: **Bất kỳ ai**
7. Bấm **Triển khai**, copy địa chỉ kết thúc bằng `/exec`.
8. Dán địa chỉ đó vào dòng `api: ''` trong file [config.js](config.js) (hoặc gửi cho Claude dán giúp).

### B. Trang web (GitHub Pages, miễn phí)
1. Vào kho GitHub > **Settings > Pages**.
2. **Source**: Deploy from a branch. Chọn nhánh có thư mục này, thư mục `/ (root)`, bấm **Save**.
3. Sau vài phút trang chạy ở `https://duongdinhlap.github.io/Lapweb/dd-hair-plaza/`.

### C. In bảng QR
Mở `…/dd-hair-plaza/bang-quay.html`, bấm **In bảng này**. Mã QR tự đúng theo địa chỉ trang web.

## Dùng hằng ngày
- **Thợ:** mở camera điện thoại, quét mã trên thẻ khách. Lần đầu nhập PIN, các lần sau khỏi nhập.
- **Khách quên điện thoại:** thợ mở `…/dd-hair-plaza/tiem.html`, tìm theo tên hoặc số điện thoại.
- **Bấm nhầm:** bấm **Bấm nhầm, hoàn tác** (chỉ hoàn tác được trong ngày).
- **Khách đổi điện thoại:** quét lại mã ở quầy, điền đúng tên và số cũ là thẻ hiện lại.

## Sửa trong Google Sheet
- Trang **Cài đặt**: đổi PIN, số điểm cần đủ, phần thưởng, số điểm tối đa mỗi ngày. Đổi xong có hiệu lực ngay.
  Bảng ở quầy ghi "Cắt 8 lần, tặng 1 lần", nếu đổi số thì sửa cả `bang-quay.html`.
- Trang **Khách**: sửa cột **Điểm** nếu cần. Khách muốn xóa thông tin thì xóa dòng của khách ở **Khách** và ở **Lịch sử**.
- Đừng đổi tên 3 trang và đừng đổi thứ tự các cột.

## Các file
| File | Việc |
|---|---|
| `index.html` | Trang của khách |
| `tiem.html` | Trang của thợ |
| `bang-quay.html` | Bảng QR để in |
| `thu.html` | Bản chạy thử, không cần Google Sheet |
| `google-sheet/Code.js` | Luật cộng điểm, đọc và ghi Google Sheet |
| `kiem-tra/` | Bài kiểm tra: `node --test dd-hair-plaza/kiem-tra/luat.test.js` |

Kho GitHub này ai cũng xem được. Không ghi mã PIN, tên hay số điện thoại của khách vào đây.
