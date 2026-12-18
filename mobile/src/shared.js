/* FILE TỰ SINH từ js/config.js + js/data.js – đừng sửa trực tiếp, hãy sửa bên web rồi chạy npm start */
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

/* Link tải file APK cho Android. Để trống "" thì ẩn nút tải APK. */
const APK_URL = "";

/* =========================================================
   DỮ LIỆU – Thư viện Khoa CNTT, Trường Đại học Văn Hiến
   ========================================================= */

const VHU_LIB_URL = "https://lib.vhu.edu.vn/";

/* Email quản trị: đăng nhập bằng email. Sinh viên đăng nhập bằng MSSV. */
/* Quản trị viên chính – nhận diện bằng UID tài khoản Firebase (trùng với firebase/firestore.rules) */
const OWNERS = { "gWmiNzRvLCUAPBlQREI4CcKFMfu1": "Xuân Mai", "dmP6H5lM0KZjnsDWtYVvz70JHr63": "Quản trị viên", "PWYx0y1KROZ6qp0EeoCK9hpFiCc2": "Tài khoản quản trị (lớp học)" };
const ADMIN_UIDS = Object.keys(OWNERS);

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
    desc: "Phương pháp khảo sát, phân tích chức năng, mô hình dữ liệu và thiết kế hệ thống thông tin quản lý." },
  { id: "B512", title: "Nhập môn cơ sở dữ liệu quan hệ", author: "Lê Tiến Vương", publisher: "", year: 0, major: "httt", course: "Cơ sở dữ liệu", pages: 0, qty: 5, shelf: "F6-12",
    desc: "Giáo trình tiếng Việt về mô hình dữ liệu quan hệ, đại số quan hệ, phụ thuộc hàm và chuẩn hoá cơ sở dữ liệu." },

  /* ---------- BỔ SUNG ---------- */
  { id: "B107", title: "Computer Networking Problems and Solutions", author: "Russ White, Ethan Banks", publisher: "Addison-Wesley", year: 2017, major: "mmt", course: "Thiết kế & vận hành mạng", pages: 0, qty: 3, shelf: "B2-07",
    desc: "Giải thích mạng máy tính theo hướng “vấn đề – giải pháp”: vì sao cần từng giao thức, cách chúng giải quyết bài toán truyền dữ liệu và định tuyến." },
  { id: "B207", title: "Practical Statistics for Data Scientists (2nd ed.)", author: "Peter Bruce, Andrew Bruce, Peter Gedeck", publisher: "O'Reilly Media", year: 2020, major: "khdl", course: "Thống kê cho Khoa học dữ liệu", pages: 0, qty: 4, shelf: "C3-07",
    desc: "Những khái niệm thống kê thực sự cần cho khoa học dữ liệu, minh hoạ bằng R và Python." },
  { id: "B307", title: "The Design of Everyday Things (Revised and Expanded ed.)", author: "Don Norman", publisher: "Basic Books", year: 2013, major: "tkdh", course: "Thiết kế trải nghiệm người dùng", pages: 0, qty: 4, shelf: "D4-07",
    desc: "Cuốn sách kinh điển về thiết kế lấy con người làm trung tâm: vì sao đồ vật dễ hay khó dùng và cách thiết kế cho đúng." },
  { id: "B308", title: "Universal Principles of Design (Revised and Updated ed.)", author: "William Lidwell, Kritina Holden, Jill Butler", publisher: "Rockport Publishers", year: 2010, major: "tkdh", course: "Nguyên lý thiết kế", pages: 0, qty: 3, shelf: "D4-08",
    desc: "Tổng hợp hơn 100 nguyên lý thiết kế áp dụng cho đồ hoạ, giao diện và sản phẩm, mỗi nguyên lý trình bày gọn trong hai trang có hình minh hoạ." },
  { id: "B407", title: "Head First Design Patterns (2nd ed.)", author: "Eric Freeman, Elisabeth Robson", publisher: "O'Reilly Media", year: 2020, major: "cnpm", course: "Mẫu thiết kế phần mềm", pages: 0, qty: 4, shelf: "E5-07",
    desc: "Học các mẫu thiết kế hướng đối tượng qua ví dụ sinh động bằng Java, dễ tiếp cận cho người mới." },
  { id: "B414", title: "C++ và lập trình hướng đối tượng", author: "Phạm Văn Ất", publisher: "", year: 0, major: "cnpm", course: "Lập trình hướng đối tượng", pages: 0, qty: 5, shelf: "E5-14",
    desc: "Giáo trình tiếng Việt về ngôn ngữ C++ và các khái niệm lập trình hướng đối tượng: lớp, đối tượng, kế thừa, đa hình." }
];

/* ---------------------------------------------------------
   NỘI DUNG CHÍNH của từng cuốn (các chủ đề / phần lớn trong sách).
   Hiển thị ở trang chi tiết sách; thủ thư sửa được trong "Quản lý kho sách".
   --------------------------------------------------------- */
const BOOK_CONTENTS = {
  B001: ["Thuật ngữ cơ bản về máy tính và phần cứng", "Phần mềm, hệ điều hành và ứng dụng", "Mạng máy tính và Internet", "Lập trình và phát triển phần mềm", "Cơ sở dữ liệu và hệ thống thông tin", "Kỹ năng đọc hiểu tài liệu kỹ thuật tiếng Anh", "Từ vựng và mẫu câu thường dùng trong ngành CNTT"],

  B101: ["Mạng máy tính và Internet", "Tầng ứng dụng: Web/HTTP, email, DNS, P2P, video streaming", "Tầng giao vận: UDP, TCP, điều khiển tắc nghẽn", "Tầng mạng – mặt phẳng dữ liệu: router, IPv4/IPv6, chuyển tiếp", "Tầng mạng – mặt phẳng điều khiển: thuật toán định tuyến, OSPF, BGP, SDN", "Tầng liên kết và mạng LAN: Ethernet, switch, VLAN", "Mạng không dây và di động: Wi-Fi, mạng di động 4G/5G", "An ninh mạng máy tính: mã hoá, xác thực, TLS, tường lửa"],
  B102: ["Giới thiệu mạng máy tính và mô hình tham chiếu", "Tầng vật lý: môi trường truyền dẫn, mã hoá tín hiệu", "Tầng liên kết dữ liệu: phát hiện và sửa lỗi, giao thức cửa sổ trượt", "Tầng con điều khiển truy nhập môi trường (MAC): Ethernet, Wi-Fi", "Tầng mạng: định tuyến, kiểm soát tắc nghẽn, IP", "Tầng giao vận: TCP, UDP, hiệu năng", "Tầng ứng dụng: DNS, email, Web, đa phương tiện", "An ninh mạng"],
  B103: ["Nền tảng mạng: TCP/IP, mạng LAN Ethernet", "Vận hành switch Cisco và giao diện dòng lệnh (CLI)", "VLAN, trunking và Spanning Tree Protocol", "Địa chỉ IPv4 và chia mạng con (subnetting)", "Cấu hình router và định tuyến tĩnh", "Định tuyến động với OSPF", "IPv6: địa chỉ và định tuyến", "Mạng không dây (Wireless LAN)"],
  B104: ["Kiến trúc Internet và bộ giao thức TCP/IP", "Địa chỉ Internet, ARP, DHCP", "Giao thức IP và chuyển tiếp gói tin", "ICMP, ping và traceroute", "UDP và phân mảnh IP", "Hệ thống tên miền DNS", "TCP: thiết lập kết nối, truyền dữ liệu, điều khiển luồng và tắc nghẽn", "Bảo mật: IPsec, TLS, DNSSEC"],
  B105: ["Khái niệm an ninh mạng và các kiểu tấn công", "Mã hoá đối xứng và bảo mật thông điệp", "Mã hoá khoá công khai và chữ ký số", "Phân phối khoá và xác thực người dùng (Kerberos, X.509)", "Kiểm soát truy cập mạng và bảo mật điện toán đám mây", "Bảo mật tầng giao vận (TLS, HTTPS, SSH)", "Bảo mật mạng không dây", "Bảo mật email và IP (IPsec)", "Phần mềm độc hại, phát hiện xâm nhập, tường lửa"],
  B106: ["Khái niệm an toàn thông tin", "Nền tảng toán học: số học modulo, trường hữu hạn, số nguyên tố", "Mã hoá đối xứng cổ điển và hiện đại: DES, AES", "Các chế độ mã hoá khối và mã dòng", "Mã hoá khoá công khai: RSA, Diffie–Hellman, đường cong elliptic", "Hàm băm và mã xác thực thông điệp (MAC)", "Chữ ký số và quản lý khoá", "Bảo mật mạng và Internet: TLS, IPsec, email"],
  B107: ["Truyền dữ liệu qua mạng: định dạng, lỗi, điều khiển luồng", "Mô hình phân tầng và vai trò của từng tầng", "Bài toán định tuyến và các thuật toán tìm đường", "Giao thức định tuyến nội miền và liên miền", "Thiết kế mạng: mô-đun, phân cấp, khả năng mở rộng", "Ảo hoá mạng, đường hầm (tunnel) và SDN", "Vận hành, giám sát và bảo mật mạng"],
  B111: ["Tổng quan về mạng máy tính", "Mô hình tham chiếu OSI và bộ giao thức TCP/IP", "Môi trường truyền dẫn và thiết bị mạng", "Mạng cục bộ (LAN) và Ethernet", "Định địa chỉ IP và chia mạng con", "Định tuyến và các giao thức định tuyến", "Các dịch vụ mạng: DNS, DHCP, Web, Email", "Quản trị và an toàn mạng"],
  B112: ["Khái niệm cơ bản về mạng máy tính", "Kiến trúc phân tầng và mô hình OSI", "Tầng vật lý và tầng liên kết dữ liệu", "Tầng mạng và vấn đề định tuyến", "Tầng giao vận", "Các tầng phiên, trình diễn và ứng dụng", "Mạng cục bộ và các chuẩn IEEE 802", "Bộ giao thức TCP/IP và Internet"],

  B201: ["Môi trường Python, IPython và Jupyter", "Cấu trúc dữ liệu có sẵn của Python, hàm và file", "NumPy: mảng và tính toán vector hoá", "pandas: Series và DataFrame", "Đọc/ghi dữ liệu: CSV, Excel, JSON, cơ sở dữ liệu", "Làm sạch, biến đổi, nối và định hình lại dữ liệu", "Trực quan hoá với matplotlib và seaborn", "Gom nhóm (groupby), tổng hợp và dữ liệu chuỗi thời gian"],
  B202: ["Tổng quan học máy và một dự án học máy trọn vẹn", "Phân loại, huấn luyện mô hình, hồi quy tuyến tính và logistic", "SVM, cây quyết định, học kết hợp và rừng ngẫu nhiên", "Giảm chiều dữ liệu và học không giám sát", "Mạng nơ-ron nhân tạo với Keras", "Huấn luyện mạng sâu và TensorFlow", "Thị giác máy tính với CNN", "Xử lý chuỗi và ngôn ngữ tự nhiên với RNN, attention", "Autoencoder, GAN, mô hình khuếch tán và học tăng cường"],
  B203: ["Học thống kê là gì", "Hồi quy tuyến tính", "Phân loại: logistic, LDA, QDA, Naive Bayes, KNN", "Phương pháp lấy mẫu lại: kiểm định chéo, bootstrap", "Chọn mô hình và điều chuẩn: Ridge, Lasso", "Vượt khỏi tuyến tính: spline, GAM", "Phương pháp dựa trên cây: bagging, random forest, boosting", "Máy vector hỗ trợ (SVM)", "Học sâu, phân tích sống sót, học không giám sát, kiểm định đa giả thuyết"],
  B204: ["Khoa học dữ liệu là gì và Python cấp tốc", "Trực quan hoá dữ liệu", "Đại số tuyến tính, thống kê và xác suất", "Kiểm định giả thuyết và suy luận", "Gradient descent", "Thu thập, làm việc với dữ liệu", "Các thuật toán học máy tự cài đặt: KNN, Naive Bayes, hồi quy, cây quyết định", "Mạng nơ-ron, học sâu, phân cụm, xử lý ngôn ngữ tự nhiên", "Phân tích mạng, hệ gợi ý, cơ sở dữ liệu và MapReduce"],
  B205: ["Toán ứng dụng: đại số tuyến tính, xác suất, tính toán số, tối ưu", "Nền tảng học máy", "Mạng nơ-ron truyền thẳng sâu", "Điều chuẩn cho học sâu", "Tối ưu hoá khi huấn luyện mô hình sâu", "Mạng tích chập (CNN)", "Mô hình chuỗi: mạng hồi quy (RNN), LSTM", "Phương pháp luận thực hành và ứng dụng", "Nghiên cứu học sâu: autoencoder, mô hình sinh"],
  B206: ["Tầm quan trọng của ngữ cảnh", "Chọn cách trình bày trực quan phù hợp", "Loại bỏ chi tiết thừa (clutter)", "Thu hút sự chú ý của người xem", "Tư duy như một nhà thiết kế", "Phân tích các biểu đồ mẫu", "Bài học về kể chuyện bằng dữ liệu", "Ghép tất cả lại thành câu chuyện hoàn chỉnh"],
  B207: ["Phân tích dữ liệu khám phá (EDA)", "Phân phối dữ liệu và phân phối mẫu, bootstrap", "Thí nghiệm thống kê và kiểm định ý nghĩa, A/B testing", "Hồi quy và dự đoán", "Phân loại", "Học máy thống kê: KNN, cây, bagging, boosting", "Học không giám sát: PCA, phân cụm"],
  B211: ["Kiến thức toán cơ bản cho học máy", "Các khái niệm cơ bản: dữ liệu, đặc trưng, đánh giá mô hình", "Hồi quy tuyến tính và K-lân cận (KNN)", "Phân cụm K-means", "Phân loại: Naive Bayes, hồi quy logistic, Softmax", "Mạng nơ-ron đa tầng và lan truyền ngược", "Máy vector hỗ trợ (SVM)", "Giảm chiều dữ liệu: PCA, LDA", "Tối ưu: gradient descent, tối ưu lồi"],
  B212: ["Giới thiệu và kiến thức chuẩn bị", "Mạng nơ-ron tuyến tính", "Perceptron đa tầng", "Tính toán học sâu: tầng, tham số, GPU", "Mạng nơ-ron tích chập (CNN) và các kiến trúc hiện đại", "Mạng nơ-ron hồi tiếp (RNN), GRU, LSTM", "Cơ chế tập trung (attention) và Transformer", "Thuật toán tối ưu", "Thị giác máy tính và xử lý ngôn ngữ tự nhiên"],

  B301: ["Nguyên lý Gần nhau (Proximity)", "Nguyên lý Căn lề (Alignment)", "Nguyên lý Lặp lại (Repetition)", "Nguyên lý Tương phản (Contrast)", "Màu sắc trong thiết kế", "Thiết kế với chữ: các nhóm kiểu chữ", "Kết hợp kiểu chữ (type contrast)", "Bài tập thiết kế và phân tích ví dụ"],
  B302: ["Chữ cái (Letter): lịch sử và giải phẫu kiểu chữ", "Gia đình chữ, cỡ chữ, chữ trên màn hình", "Dòng chữ (Text): khoảng cách, dòng, căn lề", "Hệ thống phân cấp thông tin", "Lưới (Grid): bố cục trang và lưới trong thiết kế", "Bài tập thực hành typography"],
  B303: ["Màu sắc tương tác với nhau như thế nào", "Một màu có thể trông thành hai màu khác nhau", "Hai màu khác nhau có thể trông giống nhau", "Ảo giác màu và sự tương phản", "Pha trộn màu, độ trong suốt và hoà trộn quang học", "Nhiệt độ màu, khoảng cách và hiệu ứng thị giác", "Bài tập thực hành với giấy màu"],
  B304: ["Hệ thống lưới là gì và vì sao cần dùng", "Khổ giấy, lề và cột chữ", "Kích thước chữ, khoảng cách dòng và lưới", "Lưới 8, 20, 32 ô", "Đặt chữ, ảnh và minh hoạ vào lưới", "Lưới cho trang báo, tạp chí, catalogue, poster", "Lưới trong thiết kế nhận diện và kiến trúc"],
  B305: ["Vì sao nhận diện thương hiệu quan trọng", "Đặc điểm của một logo tốt", "Quy trình thiết kế: tìm hiểu khách hàng, nghiên cứu", "Phác thảo và phát triển ý tưởng", "Màu sắc, kiểu chữ và đơn giản hoá", "Trình bày với khách hàng và xử lý phản hồi", "Định giá, hợp đồng và làm việc chuyên nghiệp"],
  B306: ["Định luật số 1 về tính khả dụng: “Đừng bắt tôi phải nghĩ”", "Người dùng thực sự sử dụng web như thế nào", "Thiết kế cho việc lướt nhanh, không phải đọc", "Điều hướng và trang chủ", "Kiểm thử tính khả dụng đơn giản, chi phí thấp", "Thiết kế cho thiết bị di động", "Khả năng truy cập (accessibility)"],
  B307: ["Tâm lý học của các vật dụng hằng ngày", "Tâm lý học của hành động thường ngày", "Kiến thức trong đầu và kiến thức trong thế giới", "Biết phải làm gì: ràng buộc, khả năng khám phá, phản hồi", "Lỗi của con người? Không, thiết kế tồi", "Tư duy thiết kế (design thinking)", "Thiết kế trong kinh doanh"],
  B308: ["Nguyên lý về nhận thức: tính dễ nhận biết, nhóm Gestalt", "Nguyên lý về khả năng sử dụng: hình thức theo chức năng, phản hồi", "Nguyên lý về bố cục: tỉ lệ vàng, phân cấp, căn lề", "Nguyên lý về thẩm mỹ và cảm xúc", "Nguyên lý về ra quyết định và ghi nhớ", "Ví dụ áp dụng trong đồ hoạ, giao diện và sản phẩm"],
  B311: ["Đánh cắp như một nghệ sĩ", "Đừng đợi biết mình là ai mới bắt đầu sáng tạo", "Viết cuốn sách mà bạn muốn đọc", "Dùng đôi tay của bạn", "Dự án phụ và sở thích là quan trọng", "Làm việc tốt và chia sẻ với mọi người", "Địa lý không còn là giới hạn", "Hãy tử tế, sống giản dị và biết giới hạn"],

  B401: ["Giới thiệu kỹ nghệ phần mềm và đạo đức nghề nghiệp", "Quy trình phần mềm và phát triển linh hoạt (Agile)", "Kỹ nghệ yêu cầu", "Mô hình hoá hệ thống với UML", "Thiết kế kiến trúc và thiết kế cài đặt", "Kiểm thử phần mềm", "Tiến hoá và bảo trì phần mềm", "Độ tin cậy, an toàn và bảo mật", "Quản lý dự án, ước lượng chi phí và quản lý chất lượng"],
  B402: ["Mã sạch là gì", "Đặt tên có ý nghĩa", "Hàm: ngắn gọn, làm một việc", "Chú thích và định dạng mã", "Đối tượng và cấu trúc dữ liệu", "Xử lý lỗi", "Kiểm thử đơn vị (unit test) và TDD", "Lớp, hệ thống và lập trình đồng thời", "Nhận biết “mùi mã” và cải tiến từng bước"],
  B403: ["Giới thiệu mẫu thiết kế và cách chọn mẫu", "Nghiên cứu tình huống: thiết kế trình soạn thảo tài liệu", "Mẫu khởi tạo: Abstract Factory, Builder, Factory Method, Prototype, Singleton", "Mẫu cấu trúc: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy", "Mẫu hành vi: Chain of Responsibility, Command, Iterator, Observer, State, Strategy, Template Method, Visitor…"],
  B404: ["Triết lý của lập trình viên thực dụng", "Cách tiếp cận thực dụng: DRY, tính trực giao, tracer bullet", "Công cụ cơ bản: văn bản thuần, shell, quản lý phiên bản, gỡ lỗi", "Hoang tưởng thực dụng: thiết kế theo hợp đồng, assertion", "Uốn mà không gãy: giảm phụ thuộc, cấu hình", "Lập trình đồng thời", "Trong lúc viết mã: refactoring, kiểm thử, bảo mật", "Trước khi bắt đầu dự án và làm việc theo nhóm"],
  B405: ["Ví dụ refactoring đầu tiên", "Nguyên tắc refactoring: khi nào và vì sao", "Mùi mã (bad smells in code)", "Xây dựng bộ kiểm thử", "Các kỹ thuật refactoring cơ bản: tách hàm, đổi tên, đóng gói", "Di chuyển tính năng và tổ chức dữ liệu", "Đơn giản hoá điều kiện logic", "Refactoring API và xử lý kế thừa"],
  B406: ["Nền tảng: vai trò của thuật toán, phân tích độ phức tạp, đệ quy", "Sắp xếp và thống kê thứ tự: heapsort, quicksort, sắp xếp tuyến tính", "Cấu trúc dữ liệu: ngăn xếp, hàng đợi, bảng băm, cây nhị phân tìm kiếm, cây đỏ-đen", "Kỹ thuật thiết kế: quy hoạch động, tham lam, phân tích khấu hao", "Cấu trúc dữ liệu nâng cao: B-tree, tập hợp rời nhau", "Thuật toán đồ thị: BFS, DFS, cây khung nhỏ nhất, đường đi ngắn nhất, luồng cực đại", "Chủ đề chọn lọc: song song, đa thức và FFT, học máy, NP-đầy đủ, thuật toán xấp xỉ"],
  B407: ["Giới thiệu mẫu thiết kế: Strategy", "Observer", "Decorator", "Factory Method và Abstract Factory", "Singleton", "Command", "Adapter và Facade", "Template Method", "Iterator và Composite", "State và Proxy", "Mẫu kết hợp (compound patterns) và MVC"],
  B411: ["Giải thuật và cấu trúc dữ liệu", "Thiết kế và phân tích giải thuật", "Đệ quy", "Mảng và danh sách", "Danh sách móc nối", "Ngăn xếp và hàng đợi", "Cây và cây nhị phân", "Đồ thị và ứng dụng", "Sắp xếp", "Tìm kiếm"],
  B412: ["Tổng quan về kỹ nghệ phần mềm", "Các mô hình quy trình phát triển phần mềm", "Xác định và phân tích yêu cầu", "Thiết kế phần mềm: kiến trúc, giao diện, dữ liệu", "Lập trình và lựa chọn ngôn ngữ", "Kiểm thử và đảm bảo chất lượng phần mềm", "Bảo trì phần mềm", "Quản lý dự án phần mềm"],
  B413: ["Bài toán đếm: nguyên lý cộng, nhân, hoán vị, tổ hợp", "Nguyên lý bù trừ và hệ thức truy hồi", "Bài toán tồn tại và nguyên lý Dirichlet", "Bài toán liệt kê và thuật toán quay lui", "Bài toán tối ưu tổ hợp", "Đại cương về đồ thị và biểu diễn đồ thị", "Tìm kiếm trên đồ thị: BFS, DFS", "Đồ thị Euler, Hamilton và cây khung", "Bài toán đường đi ngắn nhất và luồng cực đại"],
  B414: ["Các mở rộng của C++ so với C", "Hàm trong C++: tham chiếu, hàm chồng, giá trị mặc định", "Lớp và đối tượng", "Hàm tạo, hàm huỷ", "Định nghĩa phép toán cho lớp (toán tử chồng)", "Hàm bạn và lớp bạn", "Kế thừa và đa kế thừa", "Hàm ảo và tính đa hình", "Khuôn hình (template) và các dòng nhập/xuất"],

  B501: ["Giới thiệu hệ cơ sở dữ liệu", "Mô hình quan hệ và ngôn ngữ SQL", "SQL nâng cao: hàm, thủ tục, trigger", "Thiết kế CSDL với mô hình thực thể – liên kết (E-R)", "Thiết kế CSDL quan hệ và chuẩn hoá", "Phát triển ứng dụng cơ sở dữ liệu", "Lưu trữ, chỉ mục và xử lý truy vấn", "Tối ưu hoá truy vấn", "Quản lý giao dịch, điều khiển tương tranh và khôi phục", "Cơ sở dữ liệu song song và phân tán, dữ liệu lớn"],
  B502: ["Cơ sở dữ liệu và người dùng", "Khái niệm và kiến trúc hệ CSDL", "Mô hình hoá dữ liệu với mô hình ER và EER", "Mô hình dữ liệu quan hệ và ràng buộc", "SQL cơ bản và nâng cao", "Đại số quan hệ và phép tính quan hệ", "Thiết kế CSDL: phụ thuộc hàm và chuẩn hoá", "Lưu trữ, chỉ mục và xử lý truy vấn", "Giao dịch, tương tranh, khôi phục", "Bảo mật cơ sở dữ liệu, CSDL phân tán và NoSQL"],
  B503: ["Vai trò của nhà phân tích hệ thống và vòng đời phát triển hệ thống", "Hiểu và mô hình hoá tổ chức", "Quản lý dự án", "Thu thập yêu cầu: phỏng vấn, bảng hỏi, quan sát, nguyên mẫu", "Phân tích quy trình: sơ đồ luồng dữ liệu, đặc tả quy trình", "Phân tích và thiết kế hướng đối tượng với UML", "Thiết kế đầu ra, đầu vào và cơ sở dữ liệu", "Thiết kế giao diện người dùng", "Đảm bảo chất lượng, triển khai và bảo trì"],
  B504: ["Hệ thống thông tin trong doanh nghiệp toàn cầu", "Thương mại điện tử: doanh nghiệp số", "Hệ thống thông tin, tổ chức và chiến lược", "Vấn đề đạo đức và xã hội trong hệ thống thông tin", "Hạ tầng CNTT, cơ sở dữ liệu và quản lý thông tin", "Viễn thông, Internet và công nghệ không dây", "Bảo mật hệ thống thông tin", "Ứng dụng doanh nghiệp: ERP, SCM, CRM", "Quản lý tri thức, trí tuệ nhân tạo và hỗ trợ ra quyết định", "Xây dựng và quản lý dự án hệ thống"],
  B505: ["Kho dữ liệu, BI và mô hình hoá chiều", "Bảng sự kiện (fact) và bảng chiều (dimension)", "Các tình huống: bán lẻ, tồn kho, mua hàng, quản lý đơn hàng", "Kế toán, nhân sự, tài chính", "Chiều thay đổi chậm (slowly changing dimensions)", "Kiến trúc và quy trình ETL", "Vòng đời dự án DW/BI", "Dữ liệu lớn và phân tích"],
  B506: ["Tổng quan về BI, phân tích dữ liệu và hỗ trợ ra quyết định", "Phân tích mô tả: thống kê, trực quan hoá, kho dữ liệu", "Phân tích dự đoán: khai phá dữ liệu, học máy", "Khai phá văn bản, phân tích cảm xúc, phân tích web", "Phân tích đề xuất: tối ưu hoá, mô phỏng", "Dữ liệu lớn và phân tích", "Các xu hướng mới: IoT, trí tuệ nhân tạo, robot"],
  B511: ["Đại cương về hệ thống thông tin", "Phương pháp luận phát triển hệ thống", "Khảo sát hiện trạng và xác lập dự án", "Phân tích hệ thống về chức năng: biểu đồ phân rã, luồng dữ liệu", "Phân tích hệ thống về dữ liệu: mô hình thực thể – liên kết", "Thiết kế cơ sở dữ liệu", "Thiết kế giao diện và kiểm soát", "Thiết kế chương trình và cài đặt hệ thống"],
  B512: ["Tổng quan về cơ sở dữ liệu", "Mô hình dữ liệu quan hệ", "Đại số quan hệ", "Ngôn ngữ truy vấn SQL", "Phụ thuộc hàm và bao đóng", "Khoá của lược đồ quan hệ", "Các dạng chuẩn: 1NF, 2NF, 3NF, BCNF", "Phân rã lược đồ và thiết kế cơ sở dữ liệu"]
};
SEED_BOOKS.forEach((b) => { b.toc = BOOK_CONTENTS[b.id] || []; });

/* Ngôn ngữ của sách: tự nhận biết tiếng Việt qua dấu trong tên sách (sách thêm mới cũng tự nhận) */
const LANGS = [{ id: "vi", name: "Tiếng Việt" }, { id: "en", name: "Tiếng Anh" }];
const langOf = (b) => b.lang || (/[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(b.title || "") ? "vi" : "en");


export { FIREBASE_CONFIG, APK_URL, VHU_LIB_URL, OWNERS, ADMIN_UIDS, MSSV_REGEX, STUDENT_EMAIL_DOMAIN, mssvToEmail, MAJORS, COMMON, ROLES, RULES, SEED_BOOKS, LANGS, langOf };
