# Thẻ tích điểm DD HAIR PLAZA

Khách quét mã QR ở quầy bằng camera điện thoại, một trang web tiếng Séc mở ra. Khách điền tên và số điện thoại là có thẻ, rồi lưu thẻ ra màn hình chính.
Khách không cần tài khoản và không cài app nào. Mở thẻ lúc nào cũng thấy mình có bao nhiêu điểm.
Thợ quét mã trên thẻ, bấm **Cộng 1 điểm**. Đủ 8 điểm thì được cắt tóc miễn phí. Dữ liệu nằm trong Google Sheet của tiệm.

## Cài đặt (làm một lần)

### A. Đặt trang web ở địa chỉ mang tên tiệm (Cloudflare Pages, miễn phí)
Khách chỉ thấy địa chỉ `ddhairplaza.pages.dev`, không thấy Claude, GitHub hay tên người làm.
Không dùng GitHub Pages: địa chỉ của nó có tên tài khoản GitHub.

1. Tạo tài khoản ở https://dash.cloudflare.com/sign-up, nên dùng email của tiệm.
2. Vào **Workers & Pages > Create application > Get started > Drag and drop your files**.
3. **Project name**: `ddhairplaza`. Tên này thành địa chỉ trang, đã in QR rồi thì đừng đổi.
4. Kéo file `ddhairplaza.zip` vào, bấm **Deploy**.
5. Mở https://ddhairplaza.pages.dev/thu bằng điện thoại để chạy thử, chưa cần Google Sheet.

Khi có bản mới: mở lại dự án này, bấm **Create deployment**, kéo file zip mới vào.
Tạo file zip: `bash dong-goi.sh <thư mục>` (thêm `--thu` nếu muốn kèm trang chạy thử).

### B. Google Sheet (lưu khách và điểm)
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
8. Dán địa chỉ đó vào dòng `api: ''` trong file `config.rieng.js` (không có trên GitHub, tải lại được từ `ddhairplaza.pages.dev/config.js`) rồi đóng gói và đưa lên lại như phần A.

### C. In bảng QR
Làm sau khi xong A và B. Mở https://ddhairplaza.pages.dev/bang-quay và bấm **In bảng này**.
Trước khi in nhiều, lấy điện thoại quét thử mã trên bảng.

## Khách lưu thẻ vào điện thoại
Thẻ tự chỉ cách làm bằng tiếng Séc. Nếu khách hỏi, thợ giúp như sau:
- **Android (Chrome):** bấm nút **Uložit do telefonu**. Nếu không thấy nút, bấm dấu ba chấm > **Přidat na plochu**.
- **iPhone (Safari):** bấm **Sdílet** (Chia sẻ) > **Přidat na plochu**. Apple không cho trang web làm nút lưu một chạm.

Sau đó trên màn hình có biểu tượng kéo **DD HAIR**, bấm vào là thấy số điểm.

## Dùng hằng ngày
- **Thợ:** mở camera điện thoại, quét mã trên thẻ khách. Lần đầu nhập PIN, các lần sau khỏi nhập.
- **Khách quên điện thoại:** thợ mở `ddhairplaza.pages.dev/tiem`, tìm theo tên hoặc số điện thoại.
- **Bấm nhầm:** bấm **Bấm nhầm, hoàn tác** (chỉ hoàn tác được trong ngày).
- **Khách đổi điện thoại:** quét lại mã ở quầy, điền đúng tên và số cũ là thẻ hiện lại.

## Sửa trong Google Sheet
- Trang **Cài đặt**: đổi PIN, số điểm cần đủ, phần thưởng, số điểm tối đa mỗi ngày. Đổi xong có hiệu lực ngay.
  Bảng ở quầy ghi "Každý 9. střih zdarma", nếu đổi số điểm thì sửa cả `bang-quay.html`.
- Trang **Khách**: sửa cột **Điểm** nếu cần. Khách muốn xóa thông tin thì xóa dòng của khách ở **Khách** và ở **Lịch sử**.
- Mỗi năm một lần: xóa những khách có **Lần cuối đến** quá 2 năm (ở **Khách** và **Lịch sử**), vì trang bảo vệ dữ liệu hứa như vậy.
- Đừng đổi tên 3 trang và đừng đổi thứ tự các cột.

## Các file
| File | Việc |
|---|---|
| `index.html` | Trang của khách |
| `tiem.html` | Trang của thợ |
| `udaje.html` | Thông tin chủ tiệm và bảo vệ dữ liệu (GDPR), tiếng Séc và tiếng Việt |
| `bang-quay.html` | Bảng QR để in (tiếng Séc, đổi được sang tiếng Việt) |
| `chu.js` | Mọi câu chữ tiếng Séc và tiếng Việt |
| `manifest.webmanifest`, `icon-*.png` | Tên và biểu tượng khi lưu vào điện thoại |
| `dong-goi.sh` | Đóng gói trang web thành file zip, tự kiểm tra không lộ tên người làm |
| `thu.html` | Bản chạy thử, không cần Google Sheet |
| `google-sheet/Code.js` | Luật cộng điểm, đọc và ghi Google Sheet |
| `kiem-tra/` | Bài kiểm tra: `node --test dd-hair-plaza/kiem-tra/luat.test.js` |

Nên để kho GitHub này ở chế độ riêng tư (Settings > General > Change visibility > Private). Dù vậy cũng không ghi mã PIN, tên hay số điện thoại của khách vào đây.
