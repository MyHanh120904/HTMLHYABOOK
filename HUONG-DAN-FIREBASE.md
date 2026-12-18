# Hướng dẫn bật Firebase (dữ liệu dùng chung web + app)

Hệ thống lưu toàn bộ dữ liệu (tài khoản, sách, phiếu mượn) trên Firebase để web, app Android và iPhone **dùng chung**.
Chưa cấu hình Firebase thì **không đăng nhập được**. Làm các bước dưới (khoảng 10 phút, miễn phí).

## 1. Tạo dự án
1. Vào https://console.firebase.google.com → **Add project** → đặt tên, ví dụ `thu-vien-vhu` (có thể tắt Google Analytics).
2. Trong dự án: **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.
3. **Build → Firestore Database → Create database** → chọn vùng `asia-southeast1` → **Production mode**.

## 2. Dán quy tắc bảo mật
Firestore Database → tab **Rules** → xoá hết → dán toàn bộ nội dung file [`firebase/firestore.rules`](firebase/firestore.rules) → **Publish**.

## 3. Tạo tài khoản quản trị
Authentication → **Users → Add user**, tạo tài khoản quản trị (email + mật khẩu).

Sau đó copy cột **User UID** của các tài khoản này, điền vào `OWNERS` trong `js/data.js` và vào hàm `isOwner()` trong `firebase/firestore.rules` (rồi Publish lại quy tắc).
Quyền quản trị chính nhận theo **UID** nên không ai giả mạo được bằng cách đăng ký trùng email.

Mật khẩu do chị tự đặt (nên dùng mật khẩu **khác** mật khẩu Gmail thật).
Lần đầu đăng nhập, hệ thống tự tạo hồ sơ quản trị cho 2 email này.

## 4. Lấy mã cấu hình
Project settings (bánh răng) → **General → Your apps → biểu tượng `</>` (Web)** → đặt tên → **Register app**.
Copy 2 giá trị `apiKey` và `projectId`, dán vào file `js/config.js`:

```js
const FIREBASE_CONFIG = { apiKey: "AIza....", projectId: "thu-vien-vhu" };
```

App điện thoại tự lấy cấu hình này khi chạy `npm start` (script đồng bộ `mobile/scripts/sync-shared.js`).

> `apiKey` của Firebase Web **không phải mật khẩu**, để công khai được; dữ liệu được bảo vệ bằng quy tắc ở bước 2.

## 5. Nạp danh mục sách
Đăng nhập web bằng tài khoản quản trị → **Quản lý kho sách → Nạp danh mục đầu sách ban đầu**. Sau đó thủ thư thêm / sửa / xoá sách theo kho thật.

## 6. Tên miền riêng
Khi dùng tên miền riêng (VD `maittx.vhu.edu.vn`): Firebase → Authentication → **Settings → Authorized domains → Add domain** → nhập tên miền đó.
Xong. Sinh viên tự đăng ký bằng MSSV (VD `221A010001`), quản trị viên vào **Người dùng** để cấp quyền mượn.

## Phân quyền
| Vai trò | Được làm |
|---|---|
| Sinh viên | Xem sách, gửi phiếu mượn (khi đã được cấp quyền), huỷ phiếu đang chờ |
| Thủ thư | Duyệt / từ chối / nhận trả / gia hạn, quản lý sách |
| Quản trị viên | Như thủ thư + phân quyền, cấp quyền mượn, khoá tài khoản, xem lịch sử đăng nhập |
