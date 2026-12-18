# VHU Library – Thư viện Khoa Công nghệ Thông tin

Hệ thống mượn sách cho sinh viên Khoa CNTT – Trường Đại học Văn Hiến, gồm **website** và **ứng dụng điện thoại** (React Native / Expo, chạy bằng **Expo Go** trên iPhone và Android).

**5 chuyên ngành:** Mạng máy tính · Khoa học dữ liệu · Thiết kế đồ họa · Công nghệ phần mềm · Hệ thống thông tin.
Môn bắt buộc chung: *Tiếng Anh chuyên ngành Công nghệ Thông tin* (Trần Thanh Trang, NXB Trường ĐH Văn Hiến, 2020) – [xem trên thư viện số VHU](https://lib.vhu.edu.vn/DigitalDocument/Detail?treeId=723&currentTreeId=723&fileId=2636&display=0).

## Tính năng
- Sinh viên đăng nhập bằng **MSSV** (định dạng `2xxA01xxxx`), tự đăng ký, chọn ngày mượn – ngày trả (tối đa 14 ngày, tối đa 3 cuốn).
- Quản trị viên: duyệt/từ chối/nhận trả/gia hạn phiếu, quản lý sách, **phân quyền**, **cấp quyền mượn**, khoá tài khoản, **lịch sử đăng nhập**.
- Thông báo: phiếu chờ duyệt, sinh viên chờ cấp quyền, hẹn nhận hôm nay, sắp đến hạn, quá hạn (kèm tiền phạt 2.000đ/ngày).

## Tài khoản
- **Quản trị:** tài khoản tạo trong Firebase Authentication; quản trị viên chính khai báo bằng UID trong `js/data.js` (OWNERS) và `firebase/firestore.rules`.
- **Sinh viên:** tự đăng ký bằng MSSV, quản trị viên cấp quyền mượn.

> Hệ thống chạy thật trên Firebase – chưa cấu hình Firebase thì không đăng nhập được (xem [HUONG-DAN-FIREBASE.md](HUONG-DAN-FIREBASE.md)).

## Cấu trúc
```
index.html, css/, js/      Website (HTML/CSS/JS, cài được như app – PWA)
js/data.js                 Dữ liệu chung: chuyên ngành, sách, quy định (app dùng lại file này)
js/config.js               Cấu hình Firebase
mobile/                    Ứng dụng React Native (Expo)
firebase/firestore.rules   Quy tắc bảo mật Firestore
.github/workflows/         Tự build web + APK và đăng lên GitHub Pages
```

## Chạy website trên máy
Nhấp đúp `chay-web.bat` (Windows) → trình duyệt mở `http://localhost:8080`.

## Mở app trên iPhone bằng Expo Go (không cần máy Mac)
1. Trên iPhone: cài **Expo Go** từ App Store.
2. Trên máy tính (đã cài [Node.js](https://nodejs.org) bản LTS):
   ```bash
   cd mobile
   npm install
   npx expo install --fix
   npm start
   ```
3. Máy tính và iPhone dùng **chung Wi-Fi** → mở **Camera** iPhone quét mã QR hiện trong cửa sổ lệnh → mở bằng Expo Go.
   - Khác Wi-Fi / mạng trường chặn: chạy `npm run tunnel` thay cho `npm start`.
4. Android: cài Expo Go từ CH Play, bấm *Scan QR code* trong Expo Go.

## File APK Android
Mỗi lần đẩy code lên nhánh `main`, GitHub Actions tự build:
- Trang web: https://vhulibrary.vercel.app/ (Vercel tự build từ repo theo `vercel.json`)
- APK: mục **Releases** của repo (workflow `apk.yml`)

Bật 1 lần: GitHub → **Settings → Pages → Source: GitHub Actions**.

## Dữ liệu dùng chung
Xem [HUONG-DAN-FIREBASE.md](HUONG-DAN-FIREBASE.md).

## Tên miền riêng (VD `maittx.vhu.edu.vn`)
1. Netlify → **Domain management** → **Add a domain** → `maittx.vhu.edu.vn`.
2. Phòng CNTT của trường tạo bản ghi DNS: `CNAME  maittx  →  cname.vercel-dns.com` (thêm tên miền trong Vercel → Project → Settings → Domains)
3. Netlify tự cấp HTTPS.

## Mở app bằng Expo Go (link cố định)
Quét mã QR ở trang **Ứng dụng** trên web, hoặc mở link: `exp://u.expo.dev/aab3cc6d-dd4b-4f41-be00-923ed587e4ce?channel-name=preview&runtime-version=exposdk:58.0.0`
