/* Sao chép dữ liệu dùng chung từ web (../js/config.js, ../js/data.js)
   sang app (src/shared.js) để web và app luôn giống nhau.
   Tự chạy khi gõ: npm start  /  npm run web  /  npm run android */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const parts = ["js/config.js", "js/data.js"].map((f) => fs.readFileSync(path.join(root, f), "utf8"));
const out =
  "/* FILE TỰ SINH từ js/config.js + js/data.js – đừng sửa trực tiếp, hãy sửa bên web rồi chạy npm start */\n" +
  parts.join("\n") +
  "\nexport { FIREBASE_CONFIG, APK_URL, VHU_LIB_URL, ADMIN_EMAILS, MSSV_REGEX, STUDENT_EMAIL_DOMAIN, mssvToEmail, MAJORS, COMMON, ROLES, RULES, SEED_BOOKS, DEMO_USERS, LANGS, langOf };\n";
fs.writeFileSync(path.join(__dirname, "..", "src", "shared.js"), out);
console.log("✓ Đã đồng bộ dữ liệu web → app (src/shared.js)");
