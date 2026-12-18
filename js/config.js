/* =========================================================
   CẤU HÌNH FIREBASE (dữ liệu dùng chung giữa web và app)
   ---------------------------------------------------------
   Web và app (mobile/) dùng chung file này – app tự đồng bộ
   khi chạy npm start. Hướng dẫn: HUONG-DAN-FIREBASE.md
   apiKey của Firebase Web không phải mật khẩu; dữ liệu được
   bảo vệ bằng quy tắc trong firebase/firestore.rules.
   ========================================================= */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAclHoYoKb69vAs9v5wA2ZReeCOP3_VelU",
  projectId: "thu-vien-vhu"
};

/* Đường dẫn tải file APK (GitHub tự build và đặt vào đây) */
const APK_URL = "download/thu-vien-vhu.apk";
