/* FILE TỰ SINH từ js/config.js + js/data.js – đừng sửa trực tiếp, hãy sửa bên web rồi chạy npm start */
/* =========================================================
   CẤU HÌNH FIREBASE (dữ liệu dùng chung giữa web và app)
   ---------------------------------------------------------
   Để trống  -> chạy CHẾ ĐỘ DEMO (dữ liệu lưu trong trình duyệt).
   Điền vào  -> dùng Firebase: sinh viên mượn trên app thì
                trang admin trên web thấy ngay.
   Cách lấy 2 giá trị này: xem file HUONG-DAN-FIREBASE.md
   (nhớ điền giống hệt vào flutter_app/lib/config.dart)
   ========================================================= */
const FIREBASE_CONFIG = {
  apiKey: "",
  projectId: ""
};

/* Đường dẫn tải file APK (GitHub tự build và đặt vào đây) */
const APK_URL = "download/thu-vien-vhu.apk";

/* =========================================================
   DỮ LIỆU – Thư viện Khoa CNTT, Trường Đại học Văn Hiến
   ========================================================= */

const VHU_LIB_URL = "https://lib.vhu.edu.vn/";

/* Email quản trị: đăng nhập bằng email. Sinh viên đăng nhập bằng MSSV. */
const ADMIN_EMAILS = ["myhanh120904@gmail.com", "xuanmai27092002@gmail.com"];

/* MSSV dạng 2xxA01xxxx, ví dụ 221A010001 */
const MSSV_REGEX = /^2\d{2}[A-Z]\d{6}$/;
/* Mỗi MSSV được gắn với một email nội bộ để đăng nhập (sinh viên không cần biết) */
const STUDENT_EMAIL_DOMAIN = "sv.thuvienvhu.app";
const mssvToEmail = (mssv) => mssv.trim().toLowerCase() + "@" + STUDENT_EMAIL_DOMAIN;

const MAJORS = [
  { id: "mmt",  name: "Mạng máy tính",      short: "MMT",  color: "#1565D8" },
  { id: "khdl", name: "Khoa học dữ liệu",   short: "KHDL", color: "#0E8BA8" },
  { id: "tkdh", name: "Thiết kế đồ họa",    short: "TKĐH", color: "#5B4FD6" },
  { id: "cnpm", name: "Công nghệ phần mềm", short: "CNPM", color: "#0A3A82" },
  { id: "httt", name: "Hệ thống thông tin", short: "HTTT", color: "#0F6FB5" }
];
/* Sách dùng chung cho cả 5 ngành */
const COMMON = { id: "all", name: "Bắt buộc chung", short: "CHUNG", color: "#2D7FF9" };

const ROLES = {
  admin:     { name: "Quản trị viên", desc: "Toàn quyền: sách, phiếu mượn, người dùng, phân quyền" },
  librarian: { name: "Thủ thư",       desc: "Duyệt phiếu mượn, quản lý sách" },
  student:   { name: "Sinh viên",     desc: "Xem và đăng ký mượn sách" }
};

/* Quy định mượn */
const RULES = {
  maxBooks: 3,        // tối đa 3 cuốn đang mượn / chờ duyệt
  maxDays: 14,        // thời gian mượn tối đa (ngày)
  maxPickupDays: 7,   // ngày nhận sách chậm nhất kể từ hôm nay
  dueSoonDays: 2,     // nhắc trước hạn trả
  finePerDay: 2000    // phí trễ hạn mỗi ngày (VNĐ)
};

/* Sách mẫu – id, title, author, publisher, year, major, course, pages, qty, shelf, desc, link */
const SEED_BOOKS = [
  /* ---------- BẮT BUỘC CHUNG CHO 5 NGÀNH ---------- */
  {
    id: "B001", title: "Tiếng Anh chuyên ngành Công nghệ thông tin", author: "Trần Thanh Trang",
    publisher: "Trường Đại học Văn Hiến", year: 2020, major: "all", course: "Tiếng Anh chuyên ngành CNTT (bắt buộc chung)",
    pages: 157, qty: 15, shelf: "A1-01", featured: true,
    desc: "Giáo trình tiếng Anh chuyên ngành, môn bắt buộc chung cho sinh viên 5 ngành của Khoa Công nghệ thông tin – Trường Đại học Văn Hiến. Có bản điện tử (PDF) trên thư viện số VHU.",
    link: "https://lib.vhu.edu.vn/DigitalDocument/Detail?treeId=723&currentTreeId=723&fileId=2636&display=0"
  },

  /* ---------- MẠNG MÁY TÍNH ---------- */
  { id: "B101", title: "Computer Networking: A Top-Down Approach (8th ed.)", author: "James F. Kurose, Keith W. Ross", publisher: "Pearson", year: 2021, major: "mmt", course: "Mạng máy tính căn bản", pages: 800, qty: 6, shelf: "B2-01", featured: true,
    desc: "Tiếp cận mạng máy tính từ tầng ứng dụng xuống tầng vật lý: HTTP, DNS, TCP/UDP, định tuyến, mạng không dây và bảo mật." },
  { id: "B102", title: "Computer Networks (6th ed.)", author: "Andrew S. Tanenbaum, Nick Feamster, David Wetherall", publisher: "Pearson", year: 2021, major: "mmt", course: "Mạng máy tính nâng cao", pages: 944, qty: 4, shelf: "B2-02",
    desc: "Trình bày đầy đủ các tầng của mô hình mạng, từ truyền dẫn đến ứng dụng, với nhiều ví dụ thực tế về Internet." },
  { id: "B103", title: "CCNA 200-301 Official Cert Guide, Volume 1", author: "Wendell Odom", publisher: "Cisco Press", year: 2019, major: "mmt", course: "Quản trị mạng Cisco", pages: 1200, qty: 5, shelf: "B2-03",
    desc: "Tài liệu ôn thi chứng chỉ CCNA: Ethernet LAN, VLAN, IPv4/IPv6, định tuyến tĩnh và OSPF." },
  { id: "B104", title: "TCP/IP Illustrated, Volume 1 (2nd ed.)", author: "Kevin R. Fall, W. Richard Stevens", publisher: "Addison-Wesley", year: 2011, major: "mmt", course: "Giao thức TCP/IP", pages: 1056, qty: 3, shelf: "B2-04",
    desc: "Phân tích chi tiết hoạt động của bộ giao thức TCP/IP qua các gói tin thực tế." },
  { id: "B105", title: "Network Security Essentials (6th ed.)", author: "William Stallings", publisher: "Pearson", year: 2017, major: "mmt", course: "An ninh mạng", pages: 464, qty: 4, shelf: "B2-05",
    desc: "Nền tảng an ninh mạng: mã hoá, xác thực, bảo mật Web, mạng không dây, tường lửa và phát hiện xâm nhập." },
  { id: "B106", title: "Cryptography and Network Security (7th ed.)", author: "William Stallings", publisher: "Pearson", year: 2017, major: "mmt", course: "Mật mã học", pages: 768, qty: 3, shelf: "B2-06",
    desc: "Các thuật toán mã hoá đối xứng, bất đối xứng, hàm băm, chữ ký số và giao thức bảo mật." },

  /* ---------- KHOA HỌC DỮ LIỆU ---------- */
  { id: "B201", title: "Python for Data Analysis (3rd ed.)", author: "Wes McKinney", publisher: "O'Reilly Media", year: 2022, major: "khdl", course: "Lập trình Python cho KHDL", pages: 579, qty: 6, shelf: "C3-01", featured: true,
    desc: "Xử lý, làm sạch và phân tích dữ liệu với pandas, NumPy và Jupyter, do chính tác giả thư viện pandas viết." },
  { id: "B202", title: "Hands-On Machine Learning with Scikit-Learn, Keras & TensorFlow (3rd ed.)", author: "Aurélien Géron", publisher: "O'Reilly Media", year: 2022, major: "khdl", course: "Học máy", pages: 861, qty: 5, shelf: "C3-02", featured: true,
    desc: "Học máy thực hành từ hồi quy, cây quyết định đến mạng nơ-ron sâu, kèm mã nguồn Python." },
  { id: "B203", title: "An Introduction to Statistical Learning (2nd ed.)", author: "G. James, D. Witten, T. Hastie, R. Tibshirani", publisher: "Springer", year: 2021, major: "khdl", course: "Thống kê ứng dụng", pages: 607, qty: 4, shelf: "C3-03",
    desc: "Giới thiệu các phương pháp học thống kê: hồi quy, phân lớp, lấy mẫu lại, SVM, học không giám sát." },
  { id: "B204", title: "Data Science from Scratch (2nd ed.)", author: "Joel Grus", publisher: "O'Reilly Media", year: 2019, major: "khdl", course: "Nhập môn Khoa học dữ liệu", pages: 406, qty: 4, shelf: "C3-04",
    desc: "Xây dựng các công cụ khoa học dữ liệu từ đầu bằng Python để hiểu bản chất thuật toán." },
  { id: "B205", title: "Deep Learning", author: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", publisher: "MIT Press", year: 2016, major: "khdl", course: "Học sâu", pages: 800, qty: 3, shelf: "C3-05",
    desc: "Nền tảng toán học và lý thuyết của học sâu: mạng truyền thẳng, CNN, RNN, mô hình sinh." },
  { id: "B206", title: "Storytelling with Data", author: "Cole Nussbaumer Knaflic", publisher: "Wiley", year: 2015, major: "khdl", course: "Trực quan hoá dữ liệu", pages: 288, qty: 4, shelf: "C3-06",
    desc: "Cách chọn biểu đồ, loại bỏ yếu tố thừa và kể câu chuyện thuyết phục bằng dữ liệu." },

  /* ---------- THIẾT KẾ ĐỒ HỌA ---------- */
  { id: "B301", title: "The Non-Designer's Design Book (4th ed.)", author: "Robin Williams", publisher: "Peachpit Press", year: 2014, major: "tkdh", course: "Nguyên lý thiết kế", pages: 240, qty: 5, shelf: "D4-01", featured: true,
    desc: "Bốn nguyên tắc cơ bản: tương phản, lặp lại, căn chỉnh, gần nhau – nền tảng cho người mới học thiết kế." },
  { id: "B302", title: "Thinking with Type (2nd ed.)", author: "Ellen Lupton", publisher: "Princeton Architectural Press", year: 2010, major: "tkdh", course: "Nghệ thuật chữ (Typography)", pages: 224, qty: 4, shelf: "D4-02",
    desc: "Hướng dẫn về kiểu chữ, khoảng cách dòng, lưới và cách sắp chữ trong thiết kế." },
  { id: "B303", title: "Interaction of Color", author: "Josef Albers", publisher: "Yale University Press", year: 2013, major: "tkdh", course: "Lý thuyết màu sắc", pages: 208, qty: 3, shelf: "D4-03",
    desc: "Tác phẩm kinh điển về cách màu sắc tương tác và đánh lừa thị giác." },
  { id: "B304", title: "Grid Systems in Graphic Design", author: "Josef Müller-Brockmann", publisher: "Niggli", year: 1996, major: "tkdh", course: "Bố cục & Dàn trang", pages: 176, qty: 3, shelf: "D4-04",
    desc: "Hệ thống lưới trong thiết kế đồ hoạ, dàn trang ấn phẩm và thiết kế thông tin." },
  { id: "B305", title: "Logo Design Love (2nd ed.)", author: "David Airey", publisher: "New Riders", year: 2014, major: "tkdh", course: "Thiết kế nhận diện thương hiệu", pages: 240, qty: 4, shelf: "D4-05",
    desc: "Quy trình thiết kế logo và bộ nhận diện thương hiệu qua các dự án thực tế." },
  { id: "B306", title: "Don't Make Me Think, Revisited", author: "Steve Krug", publisher: "New Riders", year: 2014, major: "tkdh", course: "Thiết kế UI/UX", pages: 216, qty: 5, shelf: "D4-06",
    desc: "Nguyên tắc thiết kế giao diện web và di động dễ dùng, kiểm thử khả dụng đơn giản." },

  /* ---------- CÔNG NGHỆ PHẦN MỀM ---------- */
  { id: "B401", title: "Software Engineering (10th ed.)", author: "Ian Sommerville", publisher: "Pearson", year: 2015, major: "cnpm", course: "Nhập môn Công nghệ phần mềm", pages: 816, qty: 6, shelf: "E5-01", featured: true,
    desc: "Quy trình phát triển phần mềm, phân tích yêu cầu, thiết kế kiến trúc, kiểm thử và bảo trì." },
  { id: "B402", title: "Clean Code", author: "Robert C. Martin", publisher: "Prentice Hall", year: 2008, major: "cnpm", course: "Kỹ thuật lập trình", pages: 464, qty: 5, shelf: "E5-02", featured: true,
    desc: "Cách viết mã nguồn dễ đọc, dễ bảo trì: đặt tên, hàm, chú thích, xử lý lỗi và kiểm thử." },
  { id: "B403", title: "Design Patterns: Elements of Reusable Object-Oriented Software", author: "E. Gamma, R. Helm, R. Johnson, J. Vlissides", publisher: "Addison-Wesley", year: 1994, major: "cnpm", course: "Mẫu thiết kế phần mềm", pages: 395, qty: 4, shelf: "E5-03",
    desc: "23 mẫu thiết kế hướng đối tượng kinh điển (nhóm GoF)." },
  { id: "B404", title: "The Pragmatic Programmer (20th Anniversary ed.)", author: "David Thomas, Andrew Hunt", publisher: "Addison-Wesley", year: 2019, major: "cnpm", course: "Phát triển phần mềm chuyên nghiệp", pages: 352, qty: 4, shelf: "E5-04",
    desc: "Tư duy và thói quen của lập trình viên chuyên nghiệp." },
  { id: "B405", title: "Refactoring (2nd ed.)", author: "Martin Fowler", publisher: "Addison-Wesley", year: 2018, major: "cnpm", course: "Bảo trì & Tái cấu trúc mã", pages: 448, qty: 3, shelf: "E5-05",
    desc: "Kỹ thuật cải thiện cấu trúc mã nguồn mà không thay đổi hành vi, ví dụ bằng JavaScript." },
  { id: "B406", title: "Introduction to Algorithms (4th ed.)", author: "Cormen, Leiserson, Rivest, Stein", publisher: "MIT Press", year: 2022, major: "cnpm", course: "Cấu trúc dữ liệu & Giải thuật", pages: 1312, qty: 4, shelf: "E5-06",
    desc: "Giáo trình kinh điển về thuật toán: sắp xếp, đồ thị, quy hoạch động, thuật toán tham lam và phân tích độ phức tạp." },

  /* ---------- HỆ THỐNG THÔNG TIN ---------- */
  { id: "B501", title: "Database System Concepts (7th ed.)", author: "A. Silberschatz, H. F. Korth, S. Sudarshan", publisher: "McGraw-Hill", year: 2019, major: "httt", course: "Cơ sở dữ liệu", pages: 1376, qty: 6, shelf: "F6-01", featured: true,
    desc: "Mô hình quan hệ, SQL, thiết kế CSDL, chuẩn hoá, giao tác và lưu trữ." },
  { id: "B502", title: "Fundamentals of Database Systems (7th ed.)", author: "Ramez Elmasri, Shamkant B. Navathe", publisher: "Pearson", year: 2016, major: "httt", course: "Hệ quản trị cơ sở dữ liệu", pages: 1280, qty: 4, shelf: "F6-02",
    desc: "Mô hình ER, đại số quan hệ, tối ưu truy vấn, CSDL phân tán và NoSQL." },
  { id: "B503", title: "Systems Analysis and Design (10th ed.)", author: "Kenneth E. Kendall, Julie E. Kendall", publisher: "Pearson", year: 2019, major: "httt", course: "Phân tích & Thiết kế hệ thống", pages: 576, qty: 5, shelf: "F6-03",
    desc: "Quy trình phân tích, mô hình hoá và thiết kế hệ thống thông tin trong doanh nghiệp." },
  { id: "B504", title: "Management Information Systems (16th ed.)", author: "Kenneth C. Laudon, Jane P. Laudon", publisher: "Pearson", year: 2020, major: "httt", course: "Hệ thống thông tin quản lý", pages: 648, qty: 4, shelf: "F6-04",
    desc: "Vai trò của hệ thống thông tin trong quản trị doanh nghiệp số." },
  { id: "B505", title: "The Data Warehouse Toolkit (3rd ed.)", author: "Ralph Kimball, Margy Ross", publisher: "Wiley", year: 2013, major: "httt", course: "Kho dữ liệu & BI", pages: 600, qty: 3, shelf: "F6-05",
    desc: "Mô hình hoá chiều (dimensional modeling) cho kho dữ liệu và hệ thống báo cáo." },
  { id: "B506", title: "Business Intelligence, Analytics, and Data Science (4th ed.)", author: "Ramesh Sharda, Dursun Delen, Efraim Turban", publisher: "Pearson", year: 2018, major: "httt", course: "Hệ hỗ trợ ra quyết định", pages: 512, qty: 3, shelf: "F6-06",
    desc: "Phân tích kinh doanh, kho dữ liệu, khai phá dữ liệu và hệ hỗ trợ ra quyết định trong doanh nghiệp." },

  /* ---------- SÁCH TIẾNG VIỆT ---------- */
  { id: "B111", title: "Mạng máy tính", author: "Phạm Thế Quế", publisher: "NXB Thông tin và Truyền thông", year: 0, major: "mmt", course: "Mạng máy tính căn bản", pages: 0, qty: 6, shelf: "B2-11", featured: true,
    desc: "Giáo trình tiếng Việt về kiến trúc mạng, mô hình OSI và TCP/IP, mạng cục bộ, định tuyến và các dịch vụ mạng." },
  { id: "B112", title: "Mạng máy tính và các hệ thống mở", author: "Nguyễn Thúc Hải", publisher: "NXB Giáo dục", year: 0, major: "mmt", course: "Mạng máy tính căn bản", pages: 0, qty: 4, shelf: "B2-12",
    desc: "Tài liệu tiếng Việt kinh điển về các tầng giao thức, chuẩn hoá mạng và kết nối các hệ thống mở." },
  { id: "B211", title: "Machine Learning cơ bản", author: "Vũ Hữu Tiệp", publisher: "machinelearningcoban.com", year: 0, major: "khdl", course: "Học máy", pages: 0, qty: 6, shelf: "C3-11", featured: true,
    desc: "Sách học máy bằng tiếng Việt: hồi quy, phân loại, phân cụm, tối ưu, mạng nơ-ron – có giải thích toán học và ví dụ Python." },
  { id: "B212", title: "Đắm mình vào Học sâu", author: "Aston Zhang, Zachary C. Lipton, Mu Li, Alexander J. Smola (bản dịch tiếng Việt)", publisher: "d2l.aivivn.com", year: 0, major: "khdl", course: "Học sâu", pages: 0, qty: 4, shelf: "C3-12",
    desc: "Bản dịch tiếng Việt của Dive into Deep Learning: mạng nơ-ron, CNN, RNN, attention, kèm mã nguồn chạy được." },
  { id: "B311", title: "Đánh cắp như một nghệ sĩ", author: "Austin Kleon", publisher: "Bản dịch tiếng Việt", year: 0, major: "tkdh", course: "Tư duy sáng tạo", pages: 0, qty: 5, shelf: "D4-11",
    desc: "10 điều giúp người làm sáng tạo tìm cảm hứng, học hỏi từ người đi trước và xây dựng phong cách riêng." },
  { id: "B411", title: "Cấu trúc dữ liệu và giải thuật", author: "Đỗ Xuân Lôi", publisher: "NXB Đại học Quốc gia Hà Nội", year: 0, major: "cnpm", course: "Cấu trúc dữ liệu & Giải thuật", pages: 0, qty: 6, shelf: "E5-11", featured: true,
    desc: "Giáo trình tiếng Việt về mảng, danh sách, ngăn xếp, hàng đợi, cây, đồ thị, sắp xếp và tìm kiếm." },
  { id: "B412", title: "Kỹ nghệ phần mềm", author: "Nguyễn Văn Vỵ, Nguyễn Việt Hà", publisher: "NXB Giáo dục", year: 0, major: "cnpm", course: "Nhập môn Công nghệ phần mềm", pages: 0, qty: 4, shelf: "E5-12",
    desc: "Quy trình phát triển phần mềm, phân tích yêu cầu, thiết kế, kiểm thử và quản lý dự án phần mềm." },
  { id: "B413", title: "Toán rời rạc", author: "Nguyễn Đức Nghĩa, Nguyễn Tô Thành", publisher: "NXB Đại học Quốc gia Hà Nội", year: 0, major: "cnpm", course: "Toán rời rạc", pages: 0, qty: 5, shelf: "E5-13",
    desc: "Lý thuyết tổ hợp, đồ thị và các thuật toán trên đồ thị – nền tảng toán cho sinh viên CNTT." },
  { id: "B511", title: "Phân tích và thiết kế hệ thống thông tin", author: "Nguyễn Văn Ba", publisher: "NXB Đại học Quốc gia Hà Nội", year: 0, major: "httt", course: "Phân tích thiết kế hệ thống", pages: 0, qty: 6, shelf: "F6-11", featured: true,
    desc: "Phương pháp khảo sát, phân tích chức năng, mô hình dữ liệu và thiết kế hệ thống thông tin quản lý." }
];

/* Ngôn ngữ của sách: tự nhận biết tiếng Việt qua dấu trong tên sách (sách thêm mới cũng tự nhận) */
const LANGS = [{ id: "vi", name: "Tiếng Việt" }, { id: "en", name: "Tiếng Anh" }];
const langOf = (b) => b.lang || (/[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(b.title || "") ? "vi" : "en");

/* ---------------------------------------------------------
   Tài khoản cho CHẾ ĐỘ DEMO (khi chưa cấu hình Firebase).
   Chỉ lưu mã băm SHA-256 của mật khẩu, không lưu mật khẩu.
   Khi dùng Firebase, mật khẩu nằm trên Firebase Authentication.
   --------------------------------------------------------- */
const DEMO_USERS = [
  { id: "U1", email: "myhanh120904@gmail.com",    pw: "2913e515368351541fe73f0918b8f06a6de247f2e192f725b0bc7fb411bc3b04", role: "admin", name: "Mỹ Hạnh", mssv: "", major: "", phone: "", canBorrow: true, locked: false },
  { id: "U2", email: "xuanmai27092002@gmail.com", pw: "2913e515368351541fe73f0918b8f06a6de247f2e192f725b0bc7fb411bc3b04", role: "admin", name: "Xuân Mai", mssv: "", major: "", phone: "", canBorrow: true, locked: false },
  { id: "U3", email: mssvToEmail("221A010001"), pw: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", role: "student", name: "Nguyễn Văn An",  mssv: "221A010001", major: "cnpm", contactEmail: "an.nv@gmail.com",   phone: "0901 000 001", canBorrow: true,  locked: false },
  { id: "U4", email: mssvToEmail("221A010002"), pw: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", role: "student", name: "Trần Thị Bình",  mssv: "221A010002", major: "khdl", contactEmail: "binh.tt@gmail.com", phone: "0901 000 002", canBorrow: true,  locked: false },
  { id: "U5", email: mssvToEmail("231A010003"), pw: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", role: "student", name: "Lê Minh Châu",   mssv: "231A010003", major: "tkdh", contactEmail: "chau.lm@gmail.com", phone: "0901 000 003", canBorrow: false, locked: false }
];

export { FIREBASE_CONFIG, APK_URL, VHU_LIB_URL, ADMIN_EMAILS, MSSV_REGEX, STUDENT_EMAIL_DOMAIN, mssvToEmail, MAJORS, COMMON, ROLES, RULES, SEED_BOOKS, DEMO_USERS, LANGS, langOf };
