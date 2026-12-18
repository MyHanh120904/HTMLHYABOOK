/* =========================================================
   VHU Library – Web app (sinh viên + quản trị)
   ========================================================= */
(() => {
  "use strict";

  const DAY = 86400000;

  /* ---------------- Tiện ích ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Chỉ cho phép link https (chặn javascript:, data:...)
  const safeLink = (u) => { try { const x = new URL(String(u || "")); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const daysBetween = (a, b) => Math.round((sod(b) - sod(a)) / DAY);
  const fmtDate = (t) => t ? new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
  const fmtTime = (t) => t ? new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
  const toInput = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fromInput = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
  const money = (n) => n.toLocaleString("vi-VN") + "đ";
  const pts = (n) => `${n} điểm`; // điểm rèn luyện
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  const majorOf = (id) => id === "all" ? COMMON : (MAJORS.find((m) => m.id === id) || COMMON);
  const shade = (hex, pct) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(c + (c * pct) / 100)));
    return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((x) => x.toString(16).padStart(2, "0")).join("");
  };
  const ago = (t) => {
    const s = (Date.now() - t) / 1000;
    if (s < 60) return "vừa xong";
    if (s < 3600) return Math.floor(s / 60) + " phút trước";
    if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
    if (s < 86400 * 7) return Math.floor(s / 86400) + " ngày trước";
    return fmtDate(t);
  };

  /* Bộ icon nét mảnh (dùng ít, chủ yếu ở menu) */
  const ICONS = {
    home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
    book: "M4 19V5a2 2 0 012-2h14v15H6a2 2 0 00-2 2 2 2 0 002 2h14",
    list: "M9 3h6v4H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5",
    user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M22 21a7 7 0 00-4-6.3",
    chart: "M4 20V10M10 20V4M16 20v-7M2 20h20",
    phone: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
    bell: "M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21h4",
    logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
    search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5",
    clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
    refresh: "M20 11a8 8 0 00-14.9-3M4 4v4h4M4 13a8 8 0 0014.9 3M20 20v-4h-4",
    close: "M6 6l12 12M18 6L6 18",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24"><path d="${ICONS[n]}"/></svg>`;
  $$("[data-ic]").forEach((el) => (el.innerHTML = ic(el.dataset.ic)));

  /* ---------------- Trạng thái ---------------- */
  let me = null;
  let data = { books: [], loans: [], users: [], logins: [] };
  const isStaff = () => me && (me.role === "admin" || me.role === "librarian");
  const isAdmin = () => me && me.role === "admin";
  const getBook = (id) => data.books.find((b) => b.id === id);
  const getUser = (id) => data.users.find((u) => u.id === id);
  const available = (b) => Math.max(0, Number(b.qty) - Number(b.borrowed || 0));
  const isOverdue = (l) => l.status === "borrowing" && sod(Date.now()) > sod(l.dueDate);
  const activeOfUser = (uid) => data.loans.filter((l) => l.userId === uid && (l.status === "pending" || l.status === "borrowing"));
  // Quá hạn trả sách: trừ điểm rèn luyện (mỗi phiếu). Đã trả thì dùng số điểm đã chốt lúc trả.
  const fineOf = (l) => {
    if (l.status === "returned" && typeof l.penalty === "number") return l.penalty;
    const end = l.status === "returned" ? l.returnedAt : Date.now();
    const late = daysBetween(l.dueDate, end);
    return late > 0 ? RULES.penaltyPoints : 0;
  };
  const fineDue = (l) => l.status === "returned" && fineOf(l) > 0 && !l.penaltyDone; // đã trả sách, chưa ghi nhận trừ điểm
  const booksOfMajor = (mid) => data.books.filter((b) => b.major === mid || b.major === "all");

  async function refresh() {
    data = await Store.load(me);
    const fresh = data.users.find((u) => u.id === me.id);
    if (fresh) me = fresh;
  }

  /* ---------------- Toast & Modal ---------------- */
  function toast(msg, type = "info") {
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = msg;
    $("#toasts").appendChild(el);
    setTimeout(() => el.classList.add("out"), 3000);
    setTimeout(() => el.remove(), 3400);
  }
  function openModal(html, size = "") {
    $("#modalCard").className = "modal-card " + size;
    $("#modalCard").innerHTML = `<button class="modal-close" data-close aria-label="Đóng">${ic("close")}</button>${html}`;
    $("#modal").classList.remove("hidden");
  }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
  function confirmBox(title, text, okText = "Xác nhận", danger = false) {
    return new Promise((resolve) => {
      openModal(`<h3 class="modal-title">${title}</h3><p class="muted" style="margin-bottom:20px">${text}</p>
        <div class="detail-actions" style="justify-content:flex-end">
          <button class="btn btn-ghost" data-act="no">Huỷ</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-act="yes">${okText}</button></div>`, "sm");
      $("#modalCard").onclick = (e) => {
        const a = e.target.closest("[data-act]");
        if (!a) return;
        $("#modalCard").onclick = null;
        closeModal();
        resolve(a.dataset.act === "yes");
      };
    });
  }
  /* Chạy thao tác với hiệu ứng nút đang xử lý + báo lỗi */
  async function act(btn, fn, okMsg) {
    if (btn) btn.classList.add("loading");
    try {
      await fn();
      if (okMsg) toast(okMsg, "success");
      return true;
    } catch (err) {
      toast(esc(err.message || "Có lỗi xảy ra."), "error");
      return false;
    } finally {
      if (btn) btn.classList.remove("loading");
    }
  }

  /* Đếm số tăng dần */
  function countUp(root) {
    $$("[data-count]", root).forEach((el) => {
      const target = Number(el.dataset.count);
      if (!target) { el.textContent = el.dataset.fmt === "money" ? money(0) : "0"; return; }
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 900);
        const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
        el.textContent = el.dataset.fmt === "money" ? money(v) : v;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------------- Bìa sách ---------------- */
  function coverHTML(b, size = "") {
    const m = majorOf(b.major);
    return `<div class="cover ${size}" style="background:linear-gradient(155deg, ${m.color} 0%, ${shade(m.color, -45)} 100%)">
      <span class="cover-deco"></span><span class="cover-deco two"></span>
      <div class="cover-top"><span>${m.short}</span><img src="assets/img/logo-vhu-tron.png" alt=""></div>
      <div class="cover-title">${esc(b.title)}</div>
      <div class="cover-author">${esc(b.author)}</div>
    </div>`;
  }
  const miniCover = (b) => {
    const m = majorOf(b ? b.major : "all");
    return `<div class="mini-cover" style="background:linear-gradient(155deg, ${m.color}, ${shade(m.color, -45)})">${m.short}</div>`;
  };
  function statusTag(l) {
    if (l.status === "pending") return `<span class="tag tag-amber">Chờ duyệt</span>`;
    if (l.status === "borrowing") {
      if (isOverdue(l)) return `<span class="tag tag-red">Quá hạn</span>`;
      if (sod(l.borrowDate) > sod(Date.now())) return `<span class="tag tag-blue">Đã duyệt · chờ nhận</span>`;
      return `<span class="tag tag-blue">Đang mượn</span>`;
    }
    if (l.status === "returned") return `<span class="tag tag-green">Đã trả</span>`;
    if (l.status === "rejected") return `<span class="tag tag-gray">Từ chối</span>`;
    if (l.status === "cancelled") return `<span class="tag tag-gray">Đã huỷ</span>`;
    return "";
  }
  const availTag = (b) => {
    const a = available(b);
    if (a === 0) return `<span class="tag tag-red">Hết sách</span>`;
    if (a <= 2) return `<span class="tag tag-amber">Còn ${a}</span>`;
    return `<span class="tag tag-green">Còn ${a}</span>`;
  };
  const bookCard = (b, i = 0) => `<button class="book reveal" style="--i:${i}" data-book="${esc(b.id)}">
      ${coverHTML(b)}
      <div class="book-body">
        <div class="book-title">${esc(b.title)}</div>
        <div class="book-author">${esc(b.author)}</div>
        <div class="book-foot">${availTag(b)}<span class="muted" style="font-size:12px">${langOf(b) === "vi" ? "Tiếng Việt" : "Tiếng Anh"}</span></div>
      </div></button>`;
  const stat = (label, val, color, i, fmt = "") => `<div class="stat reveal" style="--c:${color};--i:${i}"><div class="bar"></div><small>${label}</small><b data-count="${val}" ${fmt ? `data-fmt="${fmt}"` : ""}>0</b></div>`;

  /* ---------------- Điều hướng ---------------- */
  const NAV = {
    student: [
      { r: "home", ic: "home", t: "Trang chủ" },
      { r: "books", ic: "book", t: "Kho sách" },
      { r: "loans", ic: "list", t: "Phiếu mượn" },
      { r: "mobile", ic: "phone", t: "Ứng dụng" },
      { r: "profile", ic: "user", t: "Tài khoản" }
    ],
    librarian: [
      { r: "dashboard", ic: "chart", t: "Tổng quan" },
      { r: "admin-loans", ic: "list", t: "Phiếu mượn" },
      { r: "admin-books", ic: "book", t: "Kho sách" },
      { r: "admin-users", ic: "users", t: "Sinh viên", side: "Cấp quyền mượn" },
      { r: "mobile", ic: "phone", t: "Ứng dụng" },
      { r: "profile", ic: "user", t: "Tài khoản" }
    ],
    admin: [
      { r: "dashboard", ic: "chart", t: "Tổng quan" },
      { r: "admin-loans", ic: "list", t: "Phiếu mượn" },
      { r: "admin-books", ic: "book", t: "Kho sách" },
      { r: "admin-users", ic: "users", t: "Người dùng" },
      { r: "admin-logins", ic: "clock", t: "Đăng nhập", side: "Lịch sử đăng nhập" },
      { r: "mobile", ic: "phone", t: "Ứng dụng", sideOnly: true },
      { r: "profile", ic: "user", t: "Tài khoản" }
    ]
  };
  const TITLES = {
    home: "Trang chủ", books: "Kho sách", loans: "Phiếu mượn của tôi", mobile: "Ứng dụng di động", profile: "Tài khoản",
    dashboard: "Tổng quan", "admin-loans": "Quản lý phiếu mượn", "admin-books": "Quản lý kho sách", "admin-users": "Người dùng & phân quyền", "admin-logins": "Lịch sử đăng nhập"
  };
  const navItems = () => NAV[me.role] || NAV.student;
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, "");
    const [path, qs] = h.split("?");
    return { route: path || navItems()[0].r, params: new URLSearchParams(qs || "") };
  }
  const go = (route, params) => { location.hash = "#/" + route + (params ? "?" + new URLSearchParams(params) : ""); };

  function badgeFor(r) {
    if (isStaff() && r === "admin-loans") { const n = data.loans.filter((l) => l.status === "pending").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (isStaff() && r === "admin-users") { const n = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked).length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (!isStaff() && r === "loans") { const n = data.loans.filter(isOverdue).length; return n ? `<span class="badge">${n}</span>` : ""; }
    return "";
  }
  function renderNav(route) {
    const items = navItems();
    $("#sideNav").innerHTML = `<div class="side-label">${isStaff() ? "Quản trị" : "Sinh viên"}</div>` +
      items.map((n) => `<a href="#/${n.r}" class="${route === n.r ? "active" : ""}">${ic(n.ic)}${n.side || n.t}${badgeFor(n.r)}</a>`).join("") +
      (isStaff() ? `<div class="sep"></div><a href="#/books" class="${route === "books" ? "active" : ""}">${ic("search")}Xem như sinh viên</a>` : "") +
      `<div class="sep"></div><a href="#" data-logout>${ic("logout")}Đăng xuất</a>`;
    $("#bottomNav").innerHTML = items.filter((n) => !n.sideOnly).map((n) => `<a href="#/${n.r}" class="${route === n.r ? "active" : ""}">${ic(n.ic)}${n.t}${badgeFor(n.r)}</a>`).join("");
  }
  function renderHeader(route) {
    $("#pageTitle").textContent = route === "admin-users" && !isAdmin() ? "Cấp quyền mượn sách" : TITLES[route] || "VHU Library";
    $("#userName").textContent = me.name;
    $("#userRole").textContent = me.role === "student" ? "MSSV " + me.mssv : ROLES[me.role].name;
    $("#userAvatar").textContent = initials(me.name);
    updateBell();
  }
  const initials = (name) => (String(name).trim().split(/\s+/).pop() || "U")[0].toUpperCase();

  const VIEWS = {};
  function router() {
    if (!me) return;
    let { route, params } = parseHash();
    const allowed = navItems().map((n) => n.r).concat(isStaff() ? ["books"] : []);
    if (!allowed.includes(route)) route = navItems()[0].r;
    renderNav(route);
    renderHeader(route);
    const v = $("#view");
    v.innerHTML = VIEWS[route](params);
    window.scrollTo({ top: 0 });
    countUp(v);
    const after = { books: bindBooks, "admin-books": drawAdminBooks, "admin-loans": drawAdminLoans, "admin-users": drawUsers, "admin-logins": drawLogins, mobile: bindMobile };
    if (after[route]) after[route](params);
  }

  /* =========================================================
     SINH VIÊN
     ========================================================= */
  VIEWS.home = () => {
    const mine = data.loans;
    const borrowing = mine.filter((l) => l.status === "borrowing");
    const overdue = borrowing.filter(isOverdue);
    const dueSoon = borrowing.filter((l) => !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays);
    const featured = data.books.filter((b) => b.featured).slice(0, 8);
    const myMajor = me.major ? booksOfMajor(me.major).filter((b) => b.major !== "all").slice(0, 5) : [];
    const common = data.books.filter((b) => b.major === "all");
    return `
      ${!me.canBorrow ? `<div class="notice warn"><div><b>Tài khoản đang chờ cấp quyền mượn sách.</b> Bạn vẫn xem được kho sách; thư viện sẽ cấp quyền sau khi xác minh MSSV.</div></div>` : ""}
      ${overdue.length ? `<div class="notice danger"><div>Bạn có <b>${overdue.length}</b> sách đã quá hạn trả. Vui lòng mang sách đến thư viện để tránh bị trừ ${pts(RULES.penaltyPoints)} rèn luyện. <a href="#/loans">Xem phiếu mượn →</a></div></div>` : ""}
      ${dueSoon.length ? `<div class="notice warn"><div>Có <b>${dueSoon.length}</b> sách sắp đến hạn trả. <a href="#/loans">Xem chi tiết →</a></div></div>` : ""}

      <section class="hero">
        <span class="blob b1"></span><span class="blob b2"></span>
        <div style="position:relative;z-index:1">
          <h1>Xin chào, ${esc(me.name.split(" ").slice(-1)[0])}!<br/>Hôm nay bạn muốn đọc gì?</h1>
          <p>Giáo trình cho ngành ${esc(me.major ? majorOf(me.major).name : "của bạn")} và môn bắt buộc chung – đặt mượn online, chọn ngày nhận và ngày trả, nhận sách tại quầy thư viện.</p>
          <div class="hero-actions">
            <a class="btn btn-white" href="#/books">Khám phá kho sách</a>
            <a class="btn btn-glass" href="https://lib.vhu.edu.vn/" target="_blank" rel="noopener">Thư viện số VHU ↗</a>
          </div>
        </div>
        <img class="hero-logo" src="assets/img/logo-vhu-tron.png" alt="VHU" />
      </section>

      <div class="stats">
        ${stat("Đang mượn", borrowing.length, "#1565D8", 0)}
        ${stat("Chờ duyệt", mine.filter((l) => l.status === "pending").length, "#F5A524", 1)}
        ${stat("Đã trả", mine.filter((l) => l.status === "returned").length, "#0F9D58", 2)}
        ${stat("Quá hạn", overdue.length, "#D93636", 3)}
      </div>

      <section class="section">
        <div class="section-head"><h2>5 chuyên ngành</h2><a href="#/books">Tất cả sách →</a></div>
        <div class="majors">${MAJORS.map(majorCard).join("")}</div>
      </section>

      ${common.length ? `<section class="section">
        <div class="section-head"><h2>Môn bắt buộc chung</h2><span class="tag tag-navy plain">Cả 5 ngành</span></div>
        <div class="books">${common.map(bookCard).join("")}</div>
      </section>` : ""}

      ${myMajor.length ? `<section class="section">
        <div class="section-head"><h2>Dành cho ngành ${esc(majorOf(me.major).name)}</h2><a href="#/books?major=${esc(me.major)}">Xem thêm →</a></div>
        <div class="books">${myMajor.map(bookCard).join("")}</div>
      </section>` : ""}

      <section class="section">
        <div class="section-head"><h2>Giáo trình nổi bật</h2></div>
        <div class="books">${featured.map(bookCard).join("")}</div>
      </section>`;
  };
  const majorCard = (m, i) => `<a class="major-card reveal" style="--c:${m.color};--c2:${shade(m.color, -45)};--i:${i}" href="#/books?major=${m.id}">
      <span class="major-code">${m.short}</span><div><b>${m.name}</b><br/><small>${booksOfMajor(m.id).length} đầu sách</small></div></a>`;

  VIEWS.books = (params) => {
    const major = params.get("major") || "all";
    return `
      <div class="toolbar">
        <div class="search">${ic("search")}<input id="bookSearch" placeholder="Tìm theo tên sách, tác giả, môn học..." value="${esc(params.get("q") || "")}" /></div>
        <select id="bookSort">
          <option value="title">Tên A–Z</option>
          <option value="new">Năm xuất bản mới nhất</option>
          <option value="avail">Còn nhiều nhất</option>
        </select>
        <select id="bookLang"><option value="">Mọi ngôn ngữ</option>${LANGS.map((l) => `<option value="${l.id}">${l.name}</option>`).join("")}</select>
        <label class="check"><input type="checkbox" id="onlyAvail" /> Chỉ sách còn</label>
      </div>
      <div class="chips" id="majorChips">
        <button class="chip ${major === "all" ? "active" : ""}" data-major="all">Tất cả <span class="n">${data.books.length}</span></button>
        ${MAJORS.map((m) => `<button class="chip ${major === m.id ? "active" : ""}" data-major="${esc(m.id)}">${m.name} <span class="n">${booksOfMajor(m.id).length}</span></button>`).join("")}
      </div>
      <p class="muted" id="bookCount" style="margin-bottom:12px;font-size:14px"></p>
      <div class="books" id="bookGrid"></div>`;
  };
  function bindBooks(params) {
    let major = params.get("major") || "all";
    const draw = () => {
      const q = norm($("#bookSearch").value);
      const sort = $("#bookSort").value;
      const list = (major === "all" ? data.books : booksOfMajor(major)).filter((b) =>
        (!q || norm(`${b.title} ${b.author} ${b.course} ${b.publisher} ${b.id}`).includes(q)) && (!$("#onlyAvail").checked || available(b) > 0) && (!$("#bookLang").value || langOf(b) === $("#bookLang").value));
      list.sort((a, b) => sort === "new" ? b.year - a.year : sort === "avail" ? available(b) - available(a) : a.title.localeCompare(b.title, "vi"));
      $("#bookCount").textContent = `${major === "all" ? "Tất cả ngành" : majorOf(major).name} · ${list.length} đầu sách`;
      $("#bookGrid").innerHTML = list.length ? list.map(bookCard).join("") : `<div class="empty" style="grid-column:1/-1"><b>Không tìm thấy sách</b>Thử từ khoá khác hoặc chọn ngành khác.</div>`;
    };
    $("#bookSearch").oninput = draw;
    $("#bookSort").onchange = draw;
    $("#bookLang").onchange = draw;
    $("#onlyAvail").onchange = draw;
    $("#majorChips").onclick = (e) => {
      const c = e.target.closest("[data-major]");
      if (!c) return;
      major = c.dataset.major;
      $$(".chip", $("#majorChips")).forEach((x) => x.classList.toggle("active", x === c));
      draw();
    };
    draw();
  }

  VIEWS.loans = () => {
    const mine = [...data.loans].sort((a, b) => b.requestDate - a.requestDate);
    const groups = [
      ["Đang mượn", mine.filter((l) => l.status === "borrowing")],
      ["Chờ duyệt", mine.filter((l) => l.status === "pending")],
      ["Lịch sử", mine.filter((l) => ["returned", "rejected", "cancelled"].includes(l.status))]
    ];
    const fine = mine.filter((l) => fineDue(l) || isOverdue(l)).reduce((s, l) => s + fineOf(l), 0);
    let i = 0;
    return `
      <div class="notice"><div>Mỗi sinh viên mượn tối đa <b>${RULES.maxBooks}</b> cuốn, mỗi lần tối đa <b>${RULES.maxDays} ngày</b>. Bạn tự chọn <b>ngày nhận</b> và <b>ngày trả</b> khi đăng ký; thư viện sẽ nhắc khi gần đến hạn. Mang thẻ sinh viên khi đến nhận sách.<br/>Trả sách quá hạn: <b>trừ ${pts(RULES.penaltyPoints)} rèn luyện</b> mỗi phiếu.${fine ? ` Bạn đang bị trừ: <b style="color:var(--red)">${pts(fine)} rèn luyện</b>.` : ""}</div></div>
      ${mine.length === 0 ? `<div class="empty"><b>Bạn chưa có phiếu mượn nào</b>Chọn sách trong kho và bấm “Đăng ký mượn”.<br/><br/><a class="btn btn-primary" href="#/books">Đến kho sách</a></div>` : ""}
      ${groups.filter((g) => g[1].length).map((g) => `
        <section class="section">
          <div class="section-head"><h2>${g[0]} <span class="muted" style="font-weight:500">(${g[1].length})</span></h2></div>
          <div class="loans">${g[1].map((l) => loanCard(l, i++)).join("")}</div>
        </section>`).join("")}`;
  };
  function loanCard(l, i) {
    const b = getBook(l.bookId);
    let meta = "", prog = "", action = "";
    const left = daysBetween(Date.now(), l.dueDate);
    if (l.status === "pending") {
      meta = `<span>Ngày nhận: <b>${fmtDate(l.borrowDate)}</b></span><span>Ngày trả: <b>${fmtDate(l.dueDate)}</b></span><span>Gửi lúc ${fmtTime(l.requestDate)}</span>`;
      action = `<button class="btn btn-ghost btn-sm" data-cancel="${esc(l.id)}">Huỷ yêu cầu</button>`;
    } else if (l.status === "borrowing") {
      const total = Math.max(1, l.dueDate - l.borrowDate);
      const used = Math.min(1, Math.max(0, (Date.now() - l.borrowDate) / total));
      meta = `<span>Nhận: <b>${fmtDate(l.borrowDate)}</b></span><span>Hạn trả: <b>${fmtDate(l.dueDate)}</b></span>
        <span>${left < 0 ? `<b style="color:var(--red)">Trễ ${-left} ngày · trừ ${pts(fineOf(l))} RL</b>` : left === 0 ? `<b style="color:var(--amber)">Hạn trả hôm nay</b>` : `Còn ${left} ngày`}</span>`;
      prog = `<div class="progress ${left < 0 ? "over" : left <= RULES.dueSoonDays ? "warn" : ""}"><span style="width:${Math.max(4, used * 100)}%"></span></div>`;
    } else if (l.status === "returned") {
      meta = `<span>Nhận: ${fmtDate(l.borrowDate)}</span><span>Đã trả: <b>${fmtDate(l.returnedAt)}</b></span>${fineOf(l) ? `<span style="color:${l.penaltyDone ? "var(--green)" : "var(--red)"}">Trừ ${pts(fineOf(l))} rèn luyện · ${l.penaltyDone ? "đã ghi nhận" : "chờ ghi nhận"}</span>` : ""}`;
      if (b) action = `<button class="btn btn-ghost btn-sm" data-book="${esc(b.id)}">Mượn lại</button>`;
    } else {
      meta = `<span>${fmtDate(l.requestDate)}</span>${l.note ? `<span>Lý do: ${esc(l.note)}</span>` : ""}`;
    }
    return `<div class="loan reveal" style="--i:${i}">
      ${miniCover(b)}
      <div class="loan-info"><b>${esc(l.bookTitle || (b && b.title) || "(sách đã xoá)")}</b>
        <div class="muted" style="font-size:13px">${b ? esc(b.author) + (b.shelf ? " · Kệ " + esc(b.shelf) : "") : ""}</div>
        <div class="loan-meta">${meta}</div>${prog}</div>
      <div class="loan-side">${statusTag(l)}${action}</div></div>`;
  }

  /* ---------------- Chi tiết & mượn sách ---------------- */
  function openBook(id) {
    const b = getBook(id);
    if (!b) return;
    const m = majorOf(b.major);
    const a = available(b);
    const mine = data.loans.find((l) => l.userId === me.id && l.bookId === id && (l.status === "pending" || l.status === "borrowing"));
    let main;
    if (isStaff()) main = `<button class="btn btn-primary" data-edit-book="${esc(b.id)}">Sửa thông tin sách</button>`;
    else if (!me.canBorrow) main = `<button class="btn btn-ghost" disabled>Tài khoản chưa được cấp quyền mượn</button>`;
    else if (mine) main = `<button class="btn btn-ghost" disabled>${mine.status === "pending" ? "Đang chờ duyệt" : "Bạn đang mượn sách này"}</button>`;
    else if (a === 0) main = `<button class="btn btn-ghost" disabled>Tạm hết sách</button>`;
    else main = `<button class="btn btn-primary btn-lg" data-borrow="${esc(b.id)}">Đăng ký mượn</button>`;
    openModal(`
      <div class="detail">
        ${coverHTML(b, "lg")}
        <div class="detail-info">
          <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag tag-blue">${b.major === "all" ? "Bắt buộc chung · 5 ngành" : m.name}</span>${availTag(b)}</div>
          <h2>${esc(b.title)}</h2>
          <div class="muted">${esc(b.author)}</div>
          <p style="font-size:14px">${esc(b.desc || "")}</p>
          <div class="meta-grid">
            <div><small>Môn học</small><b>${esc(b.course || "—")}</b></div>
            <div><small>Nhà xuất bản</small><b>${esc(b.publisher || "—")}</b></div>
            <div><small>Năm xuất bản</small><b>${esc(b.year || "—")}</b></div>
            <div><small>Số trang</small><b>${esc(b.pages || "—")}</b></div>
            <div><small>Mã sách · Kệ</small><b>${esc(b.id)} · ${esc(b.shelf || "—")}</b></div>
            <div><small>Còn / Tổng số bản</small><b>${a} / ${esc(b.qty)}</b></div>
          </div>
          ${Array.isArray(b.toc) && b.toc.length ? `<div class="toc"><h4>Nội dung chính</h4><ol>${b.toc.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
          <div class="detail-actions">${main}
            <a class="btn btn-outline" target="_blank" rel="noopener" href="${esc(safeLink(b.link) || VHU_LIB_URL)}">${safeLink(b.link) ? "Đọc bản điện tử (lib.vhu.edu.vn)" : "Tra cứu tại lib.vhu.edu.vn"} ↗</a>
          </div>
        </div>
      </div>`);
  }

  function borrowForm(id) {
    const b = getBook(id);
    const active = activeOfUser(me.id).length;
    if (active >= RULES.maxBooks) return toast(`Bạn đã có ${active}/${RULES.maxBooks} phiếu đang mượn hoặc chờ duyệt.`, "error");
    const today = Date.now();
    openModal(`
      <h3 class="modal-title">Đăng ký mượn sách</h3>
      <div class="cell" style="margin-bottom:16px">${miniCover(b)}<div><b>${esc(b.title)}</b><small>${esc(b.author)} · Kệ ${esc(b.shelf || "—")}</small></div></div>
      <form class="form" id="borrowForm" data-id="${esc(b.id)}">
        <div class="row-2">
          <label>Ngày nhận sách<input type="date" name="from" required value="${toInput(today)}" min="${toInput(today)}" max="${toInput(today + RULES.maxPickupDays * DAY)}" /></label>
          <label>Ngày trả sách<input type="date" name="to" required value="${toInput(today + RULES.maxDays * DAY)}" min="${toInput(today + DAY)}" max="${toInput(today + RULES.maxDays * DAY)}" /></label>
        </div>
        <p class="hint" id="borrowDays"></p>
        <div class="row-2">
          <label>Họ tên<input value="${esc(me.name)}" disabled /></label>
          <label>MSSV<input value="${esc(me.mssv)}" disabled /></label>
        </div>
        <label>Số điện thoại liên hệ<input name="phone" required value="${esc(me.phone || "")}" /></label>
        <label>Ghi chú cho thư viện (không bắt buộc)<input name="note" placeholder="VD: em nhận buổi chiều" /></label>
        <div class="form-error" id="borrowErr"></div>
        <p class="hint">Thời gian mượn tối đa ${RULES.maxDays} ngày · Quá hạn trừ ${pts(RULES.penaltyPoints)} rèn luyện · Nhắc trước hạn ${RULES.dueSoonDays} ngày.</p>
        <div class="detail-actions" style="justify-content:flex-end">
          <button type="button" class="btn btn-ghost" data-close>Huỷ</button>
          <button class="btn btn-primary" type="submit">Gửi yêu cầu mượn</button>
        </div>
      </form>`, "sm");
    const f = $("#borrowForm");
    const sync = () => {
      const from = fromInput(f.from.value);
      f.to.min = toInput(from + DAY);
      f.to.max = toInput(from + RULES.maxDays * DAY);
      if (fromInput(f.to.value) > from + RULES.maxDays * DAY) f.to.value = f.to.max;
      if (fromInput(f.to.value) <= from) f.to.value = f.to.min;
      $("#borrowDays").textContent = `Thời gian mượn: ${daysBetween(from, fromInput(f.to.value))} ngày`;
    };
    f.from.onchange = sync; f.to.onchange = sync; sync();
  }
  async function submitBorrow(f) {
    const b = getBook(f.dataset.id);
    const from = fromInput(f.from.value), to = fromInput(f.to.value);
    const days = daysBetween(from, to);
    if (sod(from) < sod(Date.now())) return ($("#borrowErr").textContent = "Ngày nhận không được trước hôm nay.");
    if (days < 1 || days > RULES.maxDays) return ($("#borrowErr").textContent = `Thời gian mượn phải từ 1 đến ${RULES.maxDays} ngày.`);
    const ok = await act(f.querySelector("[type=submit]"), async () => {
      await Store.createLoan({
        bookId: b.id, bookTitle: b.title, userId: me.id, userName: me.name, mssv: me.mssv, phone: f.phone.value.trim(),
        note: f.note.value.trim(), status: "pending", requestDate: Date.now(), borrowDate: from, dueDate: to, updatedAt: Date.now()
      });
      await refresh();
    }, "Đã gửi yêu cầu mượn. Theo dõi tại mục Phiếu mượn.");
    if (ok) { closeModal(); router(); }
  }

  /* ---------------- Ứng dụng di động ---------------- */
  const mockScreen = () => `<div class="mock">
      <div class="mock-head"><b>VHU Library</b><small>Xin chào, sinh viên VHU</small><div class="mock-search">Tìm sách, tác giả...</div></div>
      <div class="mock-body">
        <div class="mock-chips"><span>Tất cả</span><span>MMT</span><span>KHDL</span><span>TKĐH</span><span>CNPM</span><span>HTTT</span></div>
        <div class="mock-grid">
          ${[["#2D7FF9", "Tiếng Anh chuyên ngành CNTT"], ["#1565D8", "Computer Networking"], ["#0E8BA8", "Python for Data Analysis"], ["#5B4FD6", "Thinking with Type"]]
            .map((x) => `<div class="mock-book" style="background:linear-gradient(155deg,${x[0]},${shade(x[0], -45)})">${x[1]}</div>`).join("")}
        </div>
      </div>
      <div class="mock-nav"><span>Trang chủ</span><span>Kho sách</span><span>Phiếu mượn</span><span>Tài khoản</span></div></div>`;
  let flutterAvailable = null;
  async function checkFlutter() {
    if (flutterAvailable !== null) return flutterAvailable;
    if (!location.protocol.startsWith("http")) return (flutterAvailable = false);
    try { flutterAvailable = (await fetch("app/index.html", { method: "HEAD", cache: "no-store" })).ok; } catch { flutterAvailable = false; }
    return flutterAvailable;
  }
  let apkAvailable = null;
  async function checkApk() {
    if (apkAvailable !== null) return apkAvailable;
    if (!APK_URL) return (apkAvailable = false);
    if (/^https:\/\//.test(APK_URL)) return (apkAvailable = true); // link GitHub Releases (khác tên miền, không kiểm tra được)
    if (!location.protocol.startsWith("http")) return (apkAvailable = false);
    try { const r = await fetch(APK_URL, { method: "HEAD", cache: "no-store" }); apkAvailable = r.ok && !/text\/html/.test(r.headers.get("content-type") || ""); } catch { apkAvailable = false; }
    return apkAvailable;
  }
  async function fillPhone(el) {
    el.innerHTML = mockScreen();
    if (await checkFlutter()) el.innerHTML = `<iframe src="app/index.html" title="Ứng dụng VHU Library"></iframe>`;
  }
  VIEWS.mobile = () => `
    <div class="app-page">
      <div class="phone"><div class="phone-notch"></div><div class="phone-screen" id="appPhone"></div></div>
      <div>
        <h2 style="color:var(--navy);font-size:26px;margin-bottom:8px">Ứng dụng VHU Library</h2>
        <p class="muted" style="max-width:560px">Ứng dụng di động viết bằng <b>React Native (Expo)</b>, dùng chung tài khoản và dữ liệu với trang web. Khung bên cạnh đang chạy trực tiếp bản app – bạn có thể đăng nhập và bấm thử.</p>
        <ul class="steps">
                    <li><div><b>iPhone / Android (Expo Go):</b> cài <b>Expo Go</b> từ App Store / CH Play, rồi mở Camera (iPhone) hoặc Expo Go (Android) quét mã QR bên dưới.</div></li>
          <li><div><b>Không cần cài:</b> mở trang web này (iPhone dùng Safari, Android dùng Chrome) → <b>Thêm vào Màn hình chính</b>. App sẽ mở toàn màn hình với icon VHU.</div></li>
          <li><div>Đăng nhập bằng <b>MSSV</b> (sinh viên) hoặc <b>email</b> (quản trị viên) giống như trên web.</div></li>
        </ul>
        <div class="qr-box"><img src="assets/img/expo-go-qr.png" alt="Mã QR mở app bằng Expo Go" /><div><b>Quét để mở app bằng Expo Go</b><span>Mở lại Expo Go là có bản mới nhất, không cần quét lại.</span></div></div>
        <div class="detail-actions">
          <a class="btn btn-primary btn-lg hidden" id="apkBtnPage" href="${esc(APK_URL)}" download>Tải file APK cho Android</a>
          <a class="btn btn-outline btn-lg" href="app/index.html" target="_blank" rel="noopener" id="openFlutter">Mở bản app toàn màn hình ↗</a>
        </div>
        <p class="hint" id="flutterNote" style="margin-top:14px"></p>
      </div>
    </div>`;
  async function bindMobile() {
    await fillPhone($("#appPhone"));
    if (!flutterAvailable) {
      $("#flutterNote").textContent = "Bản app thật sẽ hiện trong khung điện thoại sau khi GitHub build xong (xem README). Hiện đang hiển thị ảnh minh hoạ.";
      $("#openFlutter").classList.add("hidden");
    }
    if (await checkApk()) $("#apkBtnPage").classList.remove("hidden");
  }

  /* ---------------- Tài khoản ---------------- */
  VIEWS.profile = () => {
    const mine = data.loans.filter((l) => l.userId === me.id);
    return `
      <div class="grid-2">
        <div class="card reveal">
          <div class="profile-head">
            <div class="avatar">${initials(me.name)}</div>
            <div><h2>${esc(me.name)}</h2><span class="tag ${me.role === "student" ? "tag-blue" : "tag-navy"}">${ROLES[me.role].name}</span></div>
          </div>
          <ul class="list-plain">
            ${me.role === "student" ? `<li><span>MSSV (tên đăng nhập)</span><b>${esc(me.mssv)}</b></li>
            <li><span>Ngành</span><b>${esc(me.major ? majorOf(me.major).name : "—")}</b></li>
            <li><span>Quyền mượn sách</span><b>${me.canBorrow ? `<span class="tag tag-green">Đã cấp</span>` : `<span class="tag tag-amber">Chờ cấp</span>`}</b></li>
            <li><span>Email liên hệ</span><b>${esc(me.contactEmail || "—")}</b></li>` : `<li><span>Email đăng nhập</span><b>${esc(me.email)}</b></li>`}
            <li><span>Điện thoại</span><b>${esc(me.phone || "—")}</b></li>
            ${me.role === "student" ? `<li><span>Số phiếu mượn</span><b>${mine.length}</b></li>` : ""}
            <li><span>Đăng nhập gần nhất</span><b>${me.lastLogin ? fmtTime(me.lastLogin) : "—"}</b></li>
          </ul>
          <div class="detail-actions" style="margin-top:18px">
            <button class="btn btn-outline" data-edit-profile>Sửa thông tin</button>
            <button class="btn btn-danger" data-logout>Đăng xuất</button>
          </div>
        </div>
        <div class="card reveal" style="--i:1">
          <h3>Đổi mật khẩu</h3>
          <form class="form" id="pwForm">
            <label>Mật khẩu hiện tại<input type="password" name="old" required /></label>
            <label>Mật khẩu mới<input type="password" name="nw" minlength="6" required /></label>
            <button class="btn btn-primary" type="submit">Cập nhật mật khẩu</button>
          </form>
          <h3 style="margin-top:26px">Hệ thống</h3>
          <ul class="list-plain">
                        <li><span>Thư viện số VHU</span><a href="https://lib.vhu.edu.vn/" target="_blank" rel="noopener">lib.vhu.edu.vn ↗</a></li>
          </ul>
          ${isAdmin() && Store.mode === "firebase" && data.books.length === 0 ? `<button class="btn btn-primary" style="margin-top:14px" data-seed>Nạp danh mục ${SEED_BOOKS.length} đầu sách ban đầu</button>` : ""}
        </div>
      </div>`;
  };

  /* =========================================================
     QUẢN TRỊ
     ========================================================= */
  VIEWS.dashboard = () => {
    const L = data.loans;
    const pending = L.filter((l) => l.status === "pending");
    const borrowing = L.filter((l) => l.status === "borrowing");
    const overdue = borrowing.filter(isOverdue);
    const dueSoon = borrowing.filter((l) => !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays);
    const pickToday = borrowing.filter((l) => sod(l.borrowDate) === sod(Date.now()));
    const waitingUsers = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked);
    const totalCopies = data.books.reduce((s, b) => s + Number(b.qty || 0), 0);
    const byMajor = MAJORS.map((m) => ({ m, n: L.filter((l) => { const b = getBook(l.bookId); return b && b.major === m.id && l.status !== "rejected" && l.status !== "cancelled"; }).length }));
    const commonN = L.filter((l) => { const b = getBook(l.bookId); return b && b.major === "all" && l.status !== "rejected" && l.status !== "cancelled"; }).length;
    const maxN = Math.max(1, commonN, ...byMajor.map((x) => x.n));
    const todo = [
      [pending.length, "Yêu cầu mượn chờ duyệt", "Duyệt hoặc từ chối", "#/admin-loans?tab=pending", "#F5A524"],
      [pickToday.length, "Sinh viên nhận sách hôm nay", "Chuẩn bị sách tại quầy", "#/admin-loans?tab=today", "#1565D8"],
      [dueSoon.length, `Sắp đến hạn trả (≤ ${RULES.dueSoonDays} ngày)`, "Nhắc sinh viên trả sách", "#/admin-loans?tab=soon", "#0E8BA8"],
      [overdue.length, "Phiếu đã quá hạn", "Liên hệ sinh viên trả sách", "#/admin-loans?tab=overdue", "#D93636"],
      [L.filter(fineDue).length, "Chờ ghi nhận trừ điểm rèn luyện", "Gửi danh sách cho Khoa rồi bấm “Đã trừ điểm”", "#/admin-loans?tab=fine", "#B42318"]
    ];
    todo.splice(1, 0, [waitingUsers.length, "Tài khoản chờ cấp quyền", "Xác minh MSSV và cấp quyền mượn", "#/admin-users?f=waiting", "#5B4FD6"]);
    const recent = data.logins.slice(0, 6);
    return `
      <section class="hero" style="padding:26px 30px">
        <span class="blob b1"></span>
        <div style="position:relative;z-index:1">
          <h1 style="font-size:24px">Chào ${esc(me.name)}, chúc một ngày làm việc hiệu quả!</h1>
          <p>Hôm nay ${new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })} · ${pending.length} yêu cầu mới · ${overdue.length} phiếu quá hạn.</p>
        </div>
      </section>
      <div class="stats">
        ${stat("Đầu sách · " + totalCopies + " bản", data.books.length, "#1565D8", 0)}
        ${stat("Đang được mượn", borrowing.length, "#0E8BA8", 1)}
        ${isAdmin() ? stat("Sinh viên", data.users.filter((u) => u.role === "student").length, "#5B4FD6", 2) : stat("Sinh viên đang mượn", new Set(borrowing.map((l) => l.userId)).size, "#5B4FD6", 2)}
        ${stat("Sinh viên bị trừ điểm RL", new Set(L.filter((l) => fineDue(l) || isOverdue(l)).map((l) => l.userId)).size, "#D93636", 3)}
      </div>
      <div class="grid-3 section">
        <div class="card reveal" style="--i:2">
          <h3>Việc cần xử lý</h3>
          <div class="todo">${todo.map((t) => `<a href="${t[3]}" style="--c:${t[4]}"><span class="num">${t[0]}</span><div><b>${t[1]}</b><small>${t[2]}</small></div><span class="go">→</span></a>`).join("")}</div>
        </div>
        <div class="card reveal" style="--i:3">
          <h3>Lượt mượn theo ngành</h3>
          <div class="bars">
            ${byMajor.map((x, i) => `<div class="bar-row"><span>${x.m.name}</span><div class="bar-track"><div class="bar-fill" style="width:${(x.n / maxN) * 100}%;background:${x.m.color};animation-delay:${i * 90}ms"></div></div><b>${x.n}</b></div>`).join("")}
            <div class="bar-row"><span>Bắt buộc chung</span><div class="bar-track"><div class="bar-fill" style="width:${(commonN / maxN) * 100}%;background:${COMMON.color};animation-delay:450ms"></div></div><b>${commonN}</b></div>
          </div>
        </div>
      </div>
      ${isAdmin() ? `<section class="section">
        <div class="section-head"><h2>Đăng nhập gần đây</h2><a href="#/admin-logins">Xem tất cả →</a></div>
        ${recent.length ? `<div class="table-wrap"><table><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Thiết bị</th><th>Thời gian</th></tr></thead><tbody>
          ${recent.map((g, i) => `<tr style="--i:${i}"><td><div class="cell"><div class="avatar" style="width:34px;height:34px;font-size:13px">${initials(g.name)}</div><div><b>${esc(g.name)}</b><small>${esc(g.mssv || g.email)}</small></div></div></td>
            <td>${esc(ROLES[g.role] ? ROLES[g.role].name : g.role)}</td><td>${esc(g.platform)}</td><td>${ago(g.at)}</td></tr>`).join("")}
        </tbody></table></div>` : `<div class="empty">Chưa có lượt đăng nhập.</div>`}
      </section>` : ""}`;
  };

  /* ---- Phiếu mượn ---- */
  const LOAN_TABS = [
    ["all", "Tất cả", () => true],
    ["pending", "Chờ duyệt", (l) => l.status === "pending"],
    ["today", "Nhận hôm nay", (l) => l.status === "borrowing" && sod(l.borrowDate) === sod(Date.now())],
    ["borrowing", "Đang mượn", (l) => l.status === "borrowing" && !isOverdue(l)],
    ["soon", "Sắp đến hạn", (l) => l.status === "borrowing" && !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays],
    ["overdue", "Quá hạn", isOverdue],
    ["fine", "Chờ trừ điểm RL", (l) => fineDue(l)],
    ["returned", "Đã trả", (l) => l.status === "returned"],
    ["other", "Từ chối / Huỷ", (l) => l.status === "rejected" || l.status === "cancelled"]
  ];
  VIEWS["admin-loans"] = (params) => {
    const tab = params.get("tab") || "all";
    return `
      <div class="toolbar"><div class="search">${ic("search")}<input id="loanSearch" placeholder="Tìm theo tên, MSSV, tên sách..." /></div></div>
      ${feeSummary()}
      <div class="chips" id="loanTabs">${LOAN_TABS.map((t) => `<button class="chip ${t[0] === tab ? "active" : ""}" data-tab="${t[0]}">${t[1]} <span class="n">${data.loans.filter(t[2]).length}</span></button>`).join("")}</div>
      <div id="loanTable"></div>`;
  };
  function feeSummary() {
    const due = data.loans.filter(fineDue), accruing = data.loans.filter(isOverdue);
    const paid = data.loans.filter((l) => l.status === "returned" && l.penaltyDone && fineOf(l) > 0);
    return `<div class="notice ${due.length ? "warn" : ""}"><div>Quá hạn trả sách: <b>trừ ${pts(RULES.penaltyPoints)} rèn luyện</b>/phiếu · Chờ ghi nhận: <b style="color:var(--red)">${due.length} phiếu</b> · Đang quá hạn: <b>${accruing.length} phiếu</b> · Đã trừ điểm: <b>${paid.length} phiếu</b>
      ${isAdmin() ? `<button class="btn btn-outline btn-sm" style="margin-left:8px" data-fee-rate>Đổi số điểm trừ</button>` : ""}</div></div>`;
  }
  function drawAdminLoans(params) {
    let tab = (params && params.get && params.get("tab")) || $("#loanTabs .chip.active")?.dataset.tab || "all";
    const draw = () => {
      const t = LOAN_TABS.find((x) => x[0] === tab) || LOAN_TABS[0];
      const q = norm($("#loanSearch").value);
      const list = data.loans.filter(t[2]).filter((l) => !q || norm(`${l.userName} ${l.mssv} ${l.bookTitle}`).includes(q))
        .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || b.requestDate - a.requestDate);
      $("#loanTable").innerHTML = loansTable(list);
    };
    $("#loanSearch").oninput = draw;
    $("#loanTabs").onclick = (e) => {
      const c = e.target.closest("[data-tab]");
      if (!c) return;
      tab = c.dataset.tab;
      $$(".chip", $("#loanTabs")).forEach((x) => x.classList.toggle("active", x === c));
      history.replaceState(null, "", "#/admin-loans?tab=" + tab);
      draw();
    };
    draw();
  }
  function loansTable(list) {
    if (!list.length) return `<div class="empty"><b>Không có phiếu nào</b>Mọi thứ đã được xử lý.</div>`;
    return `<div class="table-wrap"><table>
      <thead><tr><th>Sinh viên</th><th>Sách</th><th>Ngày nhận</th><th>Hạn trả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
      <tbody>${list.map((l, i) => {
        const b = getBook(l.bookId);
        const left = daysBetween(Date.now(), l.dueDate);
        let a = "";
        if (l.status === "pending") a = `<button class="btn btn-success btn-sm" data-approve="${esc(l.id)}">Duyệt</button><button class="btn btn-danger btn-sm" data-reject="${esc(l.id)}">Từ chối</button>`;
        else if (l.status === "borrowing") a = `<button class="btn btn-primary btn-sm" data-return="${esc(l.id)}">Đã trả sách</button><button class="btn btn-ghost btn-sm" data-extend="${esc(l.id)}">Gia hạn</button>`;
        else if (fineDue(l)) a = `<button class="btn btn-danger btn-sm" data-paid="${esc(l.id)}">Đã trừ ${pts(fineOf(l))} RL</button>`;
        else a = `<span class="muted" style="font-size:13px">${l.status === "returned" ? "Trả " + fmtDate(l.returnedAt) + (fineOf(l) ? " · đã trừ " + pts(fineOf(l)) + " RL" : "") : esc(l.note || "—")}</span>`;
        return `<tr style="--i:${Math.min(i, 15)}">
          <td><b>${esc(l.userName)}</b><br/><small class="muted">${esc(l.mssv)}${l.phone ? " · " + esc(l.phone) : ""}</small></td>
          <td><div class="cell">${miniCover(b)}<div><b>${esc(l.bookTitle)}</b><small>${b ? "Kệ " + esc(b.shelf || "—") + " · còn " + available(b) : "(đã xoá)"}</small>${l.note && l.status === "pending" ? `<small style="display:block">Ghi chú: ${esc(l.note)}</small>` : ""}</div></div></td>
          <td class="nowrap">${fmtDate(l.borrowDate)}</td>
          <td class="nowrap">${fmtDate(l.dueDate)}${l.status === "borrowing" ? `<br/><small style="color:${left < 0 ? "var(--red)" : left <= RULES.dueSoonDays ? "var(--amber)" : "var(--muted)"}">${left < 0 ? `Trễ ${-left} ngày · trừ ${pts(fineOf(l))} RL` : left === 0 ? "Hôm nay" : `Còn ${left} ngày`}</small>` : ""}</td>
          <td>${statusTag(l)}</td>
          <td><div class="actions">${a}</div></td></tr>`;
      }).join("")}</tbody></table></div>`;
  }

  /* ---- Sách ---- */
  VIEWS["admin-books"] = () => `
    <div class="toolbar">
      <div class="search">${ic("search")}<input id="adminBookSearch" placeholder="Tìm sách theo tên, tác giả, mã..." /></div>
      <select id="adminBookMajor"><option value="">Tất cả ngành</option><option value="all">Bắt buộc chung</option>${MAJORS.map((m) => `<option value="${esc(m.id)}">${m.name}</option>`).join("")}</select>
      ${isAdmin() && Store.mode === "firebase" && data.books.length ? `<button class="btn btn-outline" data-seed-update title="Bổ sung sách mới và cập nhật mô tả, nội dung chính theo danh mục chuẩn (giữ nguyên số bản, kệ, số đang mượn)">Cập nhật danh mục sách</button>` : ""}
      <button class="btn btn-primary" data-add-book>+ Thêm sách</button>
    </div>
    ${data.books.length === 0 && isAdmin() && Store.mode === "firebase" ? `<div class="notice warn"><div>Kho sách đang trống. <button class="btn btn-primary btn-sm" data-seed>Nạp danh mục ${SEED_BOOKS.length} đầu sách ban đầu</button></div></div>` : ""}
    <div id="adminBookTable"></div>`;
  function drawAdminBooks() {
    const draw = () => {
      const q = norm($("#adminBookSearch").value);
      const mj = $("#adminBookMajor").value;
      const list = data.books.filter((b) => (!mj || b.major === mj) && (!q || norm(`${b.title} ${b.author} ${b.id} ${b.course}`).includes(q)))
        .sort((a, b) => a.id.localeCompare(b.id));
      $("#adminBookTable").innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Sách</th><th>Ngành · Môn</th><th>NXB · Năm</th><th>Kệ</th><th>Còn / Tổng</th><th>Thao tác</th></tr></thead>
        <tbody>${list.map((b, i) => `<tr style="--i:${Math.min(i, 15)}">
          <td><div class="cell">${miniCover(b)}<div><b>${esc(b.title)}</b><small>${esc(b.id)} · ${esc(b.author)}</small></div></div></td>
          <td><span class="tag tag-blue plain">${majorOf(b.major).short}</span><br/><small class="muted">${esc(b.course)}</small></td>
          <td>${esc(b.publisher)}<br/><small class="muted">${b.year ? esc(b.year) + " · " : ""}${langOf(b) === "vi" ? "Tiếng Việt" : "Tiếng Anh"}</small></td>
          <td>${esc(b.shelf)}</td>
          <td><b>${available(b)}</b> / ${esc(b.qty)}</td>
          <td><div class="actions"><button class="btn btn-ghost btn-sm" data-book="${esc(b.id)}">Xem</button><button class="btn btn-outline btn-sm" data-edit-book="${esc(b.id)}">Sửa</button><button class="btn btn-danger btn-sm" data-del-book="${esc(b.id)}">Xoá</button></div></td>
        </tr>`).join("") || `<tr><td colspan="6" class="muted center" style="padding:30px">Không có sách.</td></tr>`}</tbody></table></div>`;
    };
    $("#adminBookSearch").oninput = draw;
    $("#adminBookMajor").onchange = draw;
    draw();
  }
  function bookForm(id) {
    const nextId = "B" + String(Math.max(0, ...data.books.map((b) => parseInt(b.id.replace(/\D/g, ""), 10) || 0)) + 1).padStart(3, "0");
    const b = id ? getBook(id) : { id: nextId, title: "", author: "", publisher: "", year: new Date().getFullYear(), major: "cnpm", course: "", pages: "", qty: 3, shelf: "", desc: "", link: "" };
    openModal(`
      <h3 class="modal-title">${id ? "Sửa thông tin sách" : "Thêm sách mới"}</h3>
      <form class="form" id="bookForm" data-id="${id ? esc(id) : ""}">
        <div class="row-2">
          <label>Mã sách<input name="id" value="${esc(b.id)}" ${id ? "readonly" : ""} required pattern="[A-Za-z0-9_-]+" /></label>
          <label>Chuyên ngành<select name="major"><option value="all" ${b.major === "all" ? "selected" : ""}>Bắt buộc chung (5 ngành)</option>${MAJORS.map((m) => `<option value="${esc(m.id)}" ${m.id === b.major ? "selected" : ""}>${m.name}</option>`).join("")}</select></label>
        </div>
        <label>Tên sách<input name="title" value="${esc(b.title)}" required /></label>
        <label>Tác giả<input name="author" value="${esc(b.author)}" required /></label>
        <div class="row-2">
          <label>Nhà xuất bản<input name="publisher" value="${esc(b.publisher)}" /></label>
          <label>Môn học<input name="course" value="${esc(b.course)}" /></label>
        </div>
        <div class="row-3">
          <label>Năm XB<input name="year" type="number" value="${esc(b.year)}" /></label>
          <label>Số trang<input name="pages" type="number" value="${esc(b.pages)}" /></label>
          <label>Số bản<input name="qty" type="number" min="0" value="${esc(b.qty)}" required /></label>
        </div>
        <div class="row-2">
          <label>Vị trí kệ<input name="shelf" value="${esc(b.shelf)}" /></label>
          <label>Hiển thị nổi bật<select name="featured"><option value="">Không</option><option value="1" ${b.featured ? "selected" : ""}>Có</option></select></label>
        </div>
        <label>Link thư viện số VHU<input name="link" type="url" value="${esc(b.link || "")}" placeholder="https://lib.vhu.edu.vn/DigitalDocument/Detail?..." /></label>
        <label>Mô tả<textarea name="desc">${esc(b.desc)}</textarea></label>
        <label>Nội dung chính (mỗi dòng một chương / chủ đề)<textarea name="toc" rows="6">${esc((b.toc || []).join("\n"))}</textarea></label>
        <div class="form-error" id="bookFormErr"></div>
        <div class="detail-actions" style="justify-content:flex-end">
          <button type="button" class="btn btn-ghost" data-close>Huỷ</button>
          <button class="btn btn-primary" type="submit">${id ? "Lưu thay đổi" : "Thêm sách"}</button>
        </div>
      </form>`);
  }
  async function saveBookForm(form) {
    const f = Object.fromEntries(new FormData(form));
    const editing = form.dataset.id;
    const qty = parseInt(f.qty, 10) || 0;
    const old = editing ? getBook(editing) : null;
    if (!editing && getBook(f.id.trim())) return ($("#bookFormErr").textContent = "Mã sách đã tồn tại.");
    if (old && qty < (old.borrowed || 0)) return ($("#bookFormErr").textContent = `Số bản không thể nhỏ hơn số đang cho mượn (${old.borrowed}).`);
    const book = {
      id: f.id.trim(), title: f.title.trim(), author: f.author.trim(), publisher: f.publisher.trim(), course: f.course.trim(),
      year: parseInt(f.year, 10) || 0, pages: parseInt(f.pages, 10) || 0, qty, shelf: f.shelf.trim(), major: f.major,
      featured: !!f.featured, link: f.link.trim(), desc: f.desc.trim(), toc: String(f.toc || "").split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 40), borrowed: old ? old.borrowed || 0 : 0, addedAt: old ? old.addedAt || Date.now() : Date.now()
    };
    const ok = await act(form.querySelector("[type=submit]"), async () => { await Store.saveBook(book); await refresh(); }, editing ? "Đã cập nhật sách." : "Đã thêm sách mới.");
    if (ok) { closeModal(); router(); }
  }

  /* ---- Người dùng & phân quyền ---- */
  VIEWS["admin-users"] = (params) => {
    const f = params.get("f") || (isAdmin() ? "all" : "waiting");
    const tabs = isAdmin()
      ? [["all", "Tất cả"], ["waiting", "Chờ cấp quyền"], ["student", "Sinh viên"], ["staff", "Quản trị / Thủ thư"], ["locked", "Đã khoá"]]
      : [["waiting", "Chờ cấp quyền"], ["student", "Tất cả sinh viên"]];
    return `
      <div class="notice"><div>${isAdmin() ? `<b>Phân quyền:</b> ${Object.values(ROLES).map((r) => `<b>${r.name}</b> – ${r.desc}`).join(" · ")}. ` : "Kiểm tra MSSV rồi "}Bật <b>“Quyền mượn”</b> để sinh viên được đăng ký mượn sách.</div></div>
      <div class="toolbar">
        <div class="search">${ic("search")}<input id="userSearch" placeholder="Tìm theo tên, MSSV, email..." /></div>
        <button class="btn btn-success" data-grant-all>Cấp quyền cho tất cả tài khoản chờ</button>
      </div>
      <div class="chips" id="userTabs">${tabs.map((t) => `<button class="chip ${t[0] === f ? "active" : ""}" data-f="${t[0]}">${t[1]} <span class="n">${data.users.filter(userFilter(t[0])).length}</span></button>`).join("")}</div>
      <div id="userTable"></div>`;
  };
  const userFilter = (f) => (u) =>
    f === "waiting" ? u.role === "student" && !u.canBorrow && !u.locked :
    f === "student" ? u.role === "student" :
    f === "staff" ? u.role !== "student" :
    f === "locked" ? u.locked : true;
  const isProtected = (u) => ADMIN_UIDS.includes(u.id) || u.id === me.id || (!isAdmin() && u.role !== "student");
  function drawUsers(params) {
    let f = (params && params.get("f")) || (isAdmin() ? "all" : "waiting");
    const draw = () => {
      const q = norm($("#userSearch").value);
      const list = data.users.filter(userFilter(f)).filter((u) => !q || norm(`${u.name} ${u.mssv} ${u.email} ${u.contactEmail}`).includes(q))
        .sort((a, b) => (b.lastLogin || 0) - (a.lastLogin || 0));
      $("#userTable").innerHTML = list.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Người dùng</th><th>Ngành</th><th>Vai trò</th><th>Quyền mượn</th><th>Phiếu</th><th>Đăng nhập gần nhất</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${list.map((u, i) => {
          const loans = data.loans.filter((l) => l.userId === u.id);
          const act = loans.filter((l) => l.status === "borrowing").length;
          const ov = loans.filter(isOverdue).length;
          const prot = isProtected(u);
          return `<tr style="--i:${Math.min(i, 15)}">
            <td><div class="cell"><div class="avatar" style="width:36px;height:36px;font-size:14px">${initials(u.name)}</div><div><b>${esc(u.name)}</b><small>${u.role === "student" ? "MSSV " + esc(u.mssv) : esc(u.email)}${u.phone ? " · " + esc(u.phone) : ""}</small></div></div></td>
            <td>${u.major ? `<span class="tag tag-blue plain">${majorOf(u.major).short}</span>` : "—"}</td>
            <td>${!isAdmin() ? esc(ROLES[u.role] ? ROLES[u.role].name : u.role) : `<select class="role-select" data-role="${esc(u.id)}" ${prot ? "disabled" : ""}>${Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${r.name}</option>`).join("")}</select>`}</td>
            <td><label class="switch" title="Quyền mượn sách"><input type="checkbox" data-can="${esc(u.id)}" ${u.canBorrow ? "checked" : ""} ${prot ? "disabled" : ""}/><span></span></label></td>
            <td>${act} đang mượn${ov ? `<br/><small style="color:var(--red)">${ov} quá hạn</small>` : ""}</td>
            <td>${u.lastLogin ? `${ago(u.lastLogin)}<br/><small class="muted">${u.loginCount || 0} lần</small>` : `<span class="muted">Chưa đăng nhập</span>`}</td>
            <td>${u.locked ? `<span class="tag tag-red">Đã khoá</span>` : u.role === "student" && !u.canBorrow ? `<span class="tag tag-amber">Chờ cấp quyền</span>` : `<span class="tag tag-green">Hoạt động</span>`}</td>
            <td><div class="actions"><button class="btn btn-ghost btn-sm" data-user-loans="${esc(u.id)}">Phiếu</button>${prot || !isAdmin() ? "" : `<button class="btn ${u.locked ? "btn-success" : "btn-danger"} btn-sm" data-lock="${esc(u.id)}">${u.locked ? "Mở khoá" : "Khoá"}</button>`}</div></td>
          </tr>`;
        }).join("")}</tbody></table></div>` : `<div class="empty"><b>Không có người dùng</b>Không có tài khoản phù hợp bộ lọc.</div>`;
    };
    $("#userSearch").oninput = draw;
    $("#userTabs").onclick = (e) => {
      const c = e.target.closest("[data-f]");
      if (!c) return;
      f = c.dataset.f;
      $$(".chip", $("#userTabs")).forEach((x) => x.classList.toggle("active", x === c));
      draw();
    };
    draw();
  }

  /* ---- Lịch sử đăng nhập ---- */
  VIEWS["admin-logins"] = () => {
    const today = data.logins.filter((g) => sod(g.at) === sod(Date.now()));
    const uniq = new Set(data.logins.filter((g) => Date.now() - g.at < 7 * DAY).map((g) => g.uid)).size;
    return `
      <div class="stats" style="grid-template-columns:repeat(3,1fr)">
        ${stat("Lượt đăng nhập hôm nay", today.length, "#1565D8", 0)}
        ${stat("Người dùng hoạt động 7 ngày", uniq, "#0F9D58", 1)}
        ${stat("Tổng lượt đã ghi nhận", data.logins.length, "#5B4FD6", 2)}
      </div>
      <div class="toolbar">
        <div class="search">${ic("search")}<input id="loginSearch" placeholder="Tìm theo tên, MSSV, email..." /></div>
        <select id="loginRange"><option value="1">Hôm nay</option><option value="7" selected>7 ngày qua</option><option value="30">30 ngày qua</option><option value="0">Tất cả</option></select>
      </div>
      <div id="loginTable"></div>`;
  };
  function drawLogins() {
    const draw = () => {
      const q = norm($("#loginSearch").value);
      const days = Number($("#loginRange").value);
      const list = data.logins.filter((g) => (!days || sod(g.at) > sod(Date.now()) - days * DAY) && (!q || norm(`${g.name} ${g.mssv} ${g.email}`).includes(q)));
      $("#loginTable").innerHTML = list.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Thời gian</th><th>Người dùng</th><th>Tài khoản</th><th>Vai trò</th><th>Thiết bị</th></tr></thead>
        <tbody>${list.slice(0, 300).map((g, i) => `<tr style="--i:${Math.min(i, 15)}">
          <td class="nowrap"><b>${fmtTime(g.at)}</b><br/><small class="muted">${ago(g.at)}</small></td>
          <td><div class="cell"><div class="avatar" style="width:34px;height:34px;font-size:13px">${initials(g.name)}</div><b>${esc(g.name)}</b></div></td>
          <td>${esc(g.mssv || g.email)}</td>
          <td><span class="tag ${g.role === "student" ? "tag-blue" : "tag-navy"} plain">${esc(ROLES[g.role] ? ROLES[g.role].name : g.role)}</span></td>
          <td>${esc(g.platform)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty"><b>Chưa có lượt đăng nhập</b>Thử chọn khoảng thời gian khác.</div>`;
    };
    $("#loginSearch").oninput = draw;
    $("#loginRange").onchange = draw;
    draw();
  }

  /* ---------------- Thông báo ---------------- */
  function notifications() {
    if (!me) return [];
    const out = [];
    const today = sod(Date.now());
    if (isStaff()) {
      const p = data.loans.filter((l) => l.status === "pending");
      if (p.length) out.push({ c: "amber", t: `<b>${p.length}</b> yêu cầu mượn đang chờ duyệt`, link: "#/admin-loans?tab=pending" });
      const w = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked);
      if (w.length) out.push({ c: "", t: `<b>${w.length}</b> tài khoản sinh viên mới chờ cấp quyền mượn`, link: "#/admin-users?f=waiting" });
      const pick = data.loans.filter((l) => l.status === "borrowing" && sod(l.borrowDate) === today);
      if (pick.length) out.push({ c: "", t: `<b>${pick.length}</b> sinh viên hẹn nhận sách hôm nay`, link: "#/admin-loans?tab=today" });
      const soon = data.loans.filter((l) => l.status === "borrowing" && !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays);
      soon.slice(0, 5).forEach((l) => out.push({ c: "amber", t: `${esc(l.userName)} (${esc(l.mssv)}) cần trả <b>${esc(l.bookTitle)}</b> ngày ${fmtDate(l.dueDate)}`, link: "#/admin-loans?tab=soon" }));
      const over = data.loans.filter(isOverdue);
      over.slice(0, 5).forEach((l) => out.push({ c: "red", t: `${esc(l.userName)} (${esc(l.mssv)}) trễ hạn ${daysBetween(l.dueDate, Date.now())} ngày – <b>${esc(l.bookTitle)}</b>`, link: "#/admin-loans?tab=overdue" }));
    } else {
      if (!me.canBorrow) out.push({ c: "amber", t: "Tài khoản đang chờ thư viện <b>cấp quyền mượn sách</b>.", link: "#/profile" });
      data.loans.forEach((l) => {
        const recent = Date.now() - (l.updatedAt || 0) < 3 * DAY;
        if (isOverdue(l)) out.push({ c: "red", t: `<b>${esc(l.bookTitle)}</b> đã quá hạn ${daysBetween(l.dueDate, Date.now())} ngày`, link: "#/loans" });
        else if (l.status === "borrowing" && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays) out.push({ c: "amber", t: `Hạn trả <b>${esc(l.bookTitle)}</b>: ${fmtDate(l.dueDate)}`, link: "#/loans" });
        if (l.status === "borrowing" && sod(l.borrowDate) === today) out.push({ c: "green", t: `Hôm nay là ngày nhận <b>${esc(l.bookTitle)}</b> tại thư viện`, link: "#/loans" });
        else if (l.status === "borrowing" && recent && sod(l.borrowDate) > today) out.push({ c: "green", t: `Phiếu mượn <b>${esc(l.bookTitle)}</b> đã được duyệt – nhận sách ngày ${fmtDate(l.borrowDate)}`, link: "#/loans" });
        if (l.status === "rejected" && recent) out.push({ c: "red", t: `Yêu cầu mượn <b>${esc(l.bookTitle)}</b> bị từ chối${l.note ? ": " + esc(l.note) : ""}`, link: "#/loans" });
      });
    }
    return out;
  }
  function updateBell() {
    const n = notifications().length;
    $("#notifCount").textContent = n;
    $("#notifCount").classList.toggle("hidden", n === 0);
  }
  function toggleNotifs(force) {
    const p = $("#notifPanel");
    const show = force !== undefined ? force : p.classList.contains("hidden");
    if (!show) return p.classList.add("hidden");
    const list = notifications();
    p.innerHTML = `<div class="notif-head">Thông báo <span class="muted" style="font-weight:500;font-size:13px">${list.length} mục</span></div>` +
      (list.length ? list.map((n) => `<a class="notif-item" href="${n.link}"><span class="notif-dot ${n.c}"></span><span>${n.t}</span></a>`).join("")
        : `<div class="empty" style="border:0;padding:30px 10px">Không có thông báo mới.</div>`) +
      (isStaff() && "Notification" in window && Notification.permission === "default" ? `<button class="btn btn-ghost btn-block btn-sm" style="margin-top:6px" data-enable-push>Bật thông báo trên trình duyệt</button>` : "");
    p.classList.remove("hidden");
  }

  /* Tự cập nhật mỗi 30 giây (Firebase) để quản trị viên thấy yêu cầu mới */
  let lastPending = -1;
  async function poll() {
    if (!me || document.hidden) return;
    try {
      await refresh();
      renderNav(parseHash().route);
      updateBell();
      if (isStaff()) {
        const p = data.loans.filter((l) => l.status === "pending").length;
        if (lastPending >= 0 && p > lastPending) {
          toast(`Có <b>${p - lastPending}</b> yêu cầu mượn mới.`, "warn");
          $("#notifBtn").classList.add("ringing");
          setTimeout(() => $("#notifBtn").classList.remove("ringing"), 1100);
          if ("Notification" in window && Notification.permission === "granted") new Notification("VHU Library", { body: `Có ${p - lastPending} yêu cầu mượn sách mới`, icon: "assets/img/icon-192.png" });
        }
        lastPending = p;
      }
    } catch { /* bỏ qua lỗi mạng tạm thời */ }
  }

  /* =========================================================
     SỰ KIỆN
     ========================================================= */
  const findLoan = (id) => data.loans.find((l) => l.id === id);
  document.addEventListener("click", async (e) => {
    if (!e.target.closest(".notif-wrap")) $("#notifPanel").classList.add("hidden");
    if (e.target.closest(".notif-item")) $("#notifPanel").classList.add("hidden");
    const t = e.target.closest("[data-close],[data-logout],[data-book],[data-borrow],[data-cancel],[data-approve],[data-reject],[data-return],[data-paid],[data-fee-rate],[data-extend],[data-add-book],[data-edit-book],[data-del-book],[data-lock],[data-user-loans],[data-reset],[data-seed],[data-seed-update],[data-edit-profile],[data-grant-all],[data-enable-push],[data-pw]");
    if (!t) return;
    const d = t.dataset;

    if ("close" in d) { e.preventDefault(); closeModal(); return; }
    if ("pw" in d) { const i = t.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; t.textContent = i.type === "password" ? "Hiện" : "Ẩn"; return; }
    if ("logout" in d) {
      e.preventDefault();
      if (await confirmBox("Đăng xuất?", "Bạn có chắc muốn đăng xuất khỏi VHU Library?", "Đăng xuất", true)) {
        await Store.signOut(); me = null; location.hash = ""; showAuth();
      }
      return;
    }
    if (d.book) { openBook(d.book); return; }
    if (d.borrow) { borrowForm(d.borrow); return; }
    if (d.cancel) {
      if (!(await confirmBox("Huỷ yêu cầu mượn?", "Yêu cầu sẽ bị huỷ.", "Huỷ yêu cầu", true))) return;
      if (await act(null, async () => { await Store.updateLoan(d.cancel, { status: "cancelled", updatedAt: Date.now() }); await refresh(); }, "Đã huỷ yêu cầu.")) router();
      return;
    }
    if (d.approve) {
      const l = findLoan(d.approve), b = getBook(l.bookId);
      if (!b) return toast("Sách này không còn trong kho.", "error");
      if (available(b) <= 0) return toast("Sách đã hết, không thể duyệt.", "error");
      if (await act(t, async () => {
        await Store.updateLoan(l.id, { status: "borrowing", updatedAt: Date.now(), approvedBy: me.name });
        await Store.saveBook({ ...b, borrowed: (b.borrowed || 0) + 1 });
        await refresh();
      }, `Đã duyệt phiếu của ${esc(l.userName)}.`)) router();
      return;
    }
    if (d.reject) {
      openModal(`<h3 class="modal-title">Từ chối yêu cầu mượn</h3>
        <form class="form" id="rejectForm" data-id="${esc(d.reject)}">
          <label>Lý do (sinh viên sẽ thấy)<select name="note">
            <option>Sách đang tạm hết hoặc bảo trì</option><option>Sinh viên còn sách quá hạn chưa trả</option><option>Thông tin sinh viên chưa hợp lệ</option><option>Ngày nhận / trả không phù hợp</option>
          </select></label>
          <div class="detail-actions" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Huỷ</button><button class="btn btn-danger" type="submit">Từ chối</button></div>
        </form>`, "sm");
      return;
    }
    if (d.return) {
      const l = findLoan(d.return), b = getBook(l.bookId);
      const fine = fineOf(l);
      if (!(await confirmBox("Xác nhận đã nhận lại sách?", `${esc(l.userName)} trả <b>${esc(l.bookTitle)}</b>. ${fine ? `Trả quá hạn: sinh viên bị <b style="color:var(--red)">trừ ${pts(fine)} rèn luyện</b>. Sau khi gửi Khoa, bấm <b>“Đã trừ điểm”</b> ở mục <b>Chờ trừ điểm RL</b>.` : "Trả đúng hạn."}`, "Xác nhận"))) return;
      if (await act(null, async () => {
        await Store.updateLoan(l.id, { status: "returned", returnedAt: Date.now(), updatedAt: Date.now(), penalty: fine, penaltyDone: fine === 0 });
        if (b) await Store.saveBook({ ...b, borrowed: Math.max(0, (b.borrowed || 0) - 1) });
        await refresh();
      }, "Đã ghi nhận trả sách.")) router();
      return;
    }
    if (d.paid) {
      const l = findLoan(d.paid);
      if (!(await confirmBox("Xác nhận đã trừ điểm rèn luyện?", `${esc(l.userName)}${l.mssv ? " (" + esc(l.mssv) + ")" : ""} bị trừ <b style="color:var(--red)">${pts(fineOf(l))} rèn luyện</b> do trả quá hạn cuốn <b>${esc(l.bookTitle)}</b>.`, "Đã trừ điểm"))) return;
      if (await act(null, async () => { await Store.updateLoan(l.id, { penalty: fineOf(l), penaltyDone: true, penaltyDoneAt: Date.now(), updatedAt: Date.now() }); await refresh(); }, "Đã ghi nhận trừ điểm rèn luyện.")) router();
      return;
    }
    if ("feeRate" in d) {
      const v = prompt(`Số điểm rèn luyện bị trừ khi trả sách quá hạn (mỗi phiếu). Hiện tại: ${RULES.penaltyPoints}`, String(RULES.penaltyPoints));
      if (v === null) return;
      const n = parseInt(String(v).replace(/\D/g, ""), 10);
      if (!(n >= 0 && n <= 100)) return toast("Số điểm không hợp lệ (0–100).", "warn");
      if (await act(null, async () => { await Store.saveSettings({ penaltyPoints: n }); RULES.penaltyPoints = n; await refresh(); }, `Đã đổi thành trừ ${pts(n)} rèn luyện khi quá hạn.`)) router();
      return;
    }
    if (d.extend) {
      const l = findLoan(d.extend);
      openModal(`<h3 class="modal-title">Gia hạn phiếu mượn</h3>
        <p class="muted" style="margin-bottom:14px">${esc(l.userName)} · ${esc(l.bookTitle)} · hạn hiện tại ${fmtDate(l.dueDate)}</p>
        <form class="form" id="extendForm" data-id="${esc(l.id)}">
          <label>Hạn trả mới<input type="date" name="due" required value="${toInput(Math.max(l.dueDate, Date.now()) + 7 * DAY)}" min="${toInput(Date.now() + DAY)}" /></label>
          <div class="detail-actions" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Huỷ</button><button class="btn btn-primary" type="submit">Lưu hạn mới</button></div>
        </form>`, "sm");
      return;
    }
    if ("addBook" in d) { bookForm(); return; }
    if (d.editBook) { bookForm(d.editBook); return; }
    if (d.delBook) {
      const b = getBook(d.delBook);
      if (data.loans.some((l) => l.bookId === b.id && (l.status === "pending" || l.status === "borrowing"))) return toast("Không thể xoá: sách đang có phiếu mượn hoặc chờ duyệt.", "error");
      if (!(await confirmBox("Xoá sách?", `Xoá <b>${esc(b.title)}</b> khỏi kho? Thao tác không thể hoàn tác.`, "Xoá", true))) return;
      if (await act(null, async () => { await Store.deleteBook(b.id); await refresh(); }, "Đã xoá sách.")) router();
      return;
    }
    if (d.lock) {
      if (!isAdmin()) return;
      const u = getUser(d.lock);
      if (await act(t, async () => { await Store.updateUser(u.id, { locked: !u.locked }); await refresh(); }, u.locked ? `Đã mở khoá ${esc(u.name)}.` : `Đã khoá ${esc(u.name)}.`)) drawUsersKeep();
      return;
    }
    if ("grantAll" in d) {
      const w = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked);
      if (!w.length) return toast("Không có tài khoản nào đang chờ.", "info");
      if (!(await confirmBox("Cấp quyền mượn hàng loạt?", `Cấp quyền mượn sách cho <b>${w.length}</b> tài khoản đang chờ.`, "Cấp quyền"))) return;
      if (await act(null, async () => { for (const u of w) await Store.updateUser(u.id, { canBorrow: true }); await refresh(); }, `Đã cấp quyền cho ${w.length} tài khoản.`)) router();
      return;
    }
    if (d.userLoans) {
      const u = getUser(d.userLoans);
      const list = data.loans.filter((l) => l.userId === u.id).sort((a, b) => b.requestDate - a.requestDate);
      openModal(`<h3 class="modal-title">Phiếu mượn của ${esc(u.name)}</h3>
        <p class="muted" style="margin:-8px 0 14px">${u.role === "student" ? "MSSV " + esc(u.mssv) + " · " : ""}${esc(u.contactEmail || u.email)} · ${esc(u.phone || "")}</p>${loansTable(list)}`);
      return;
    }
    if ("seed" in d) {
      if (await act(t, async () => { await Store.seedBooks(); await refresh(); }, "Đã nạp danh mục sách.")) router();
      return;
    }
    if ("seedUpdate" in d) {
      if (!confirm(`Cập nhật danh mục ${SEED_BOOKS.length} đầu sách chuẩn?\nSách mới sẽ được thêm; mô tả và nội dung chính được làm mới. Số bản, vị trí kệ và số đang mượn giữ nguyên.`)) return;
      if (await act(t, async () => { await Store.seedBooks(data.books); await refresh(); }, "Đã cập nhật danh mục sách.")) router();
      return;
    }
    if ("enablePush" in d) {
      const p = await Notification.requestPermission();
      toast(p === "granted" ? "Đã bật thông báo trên trình duyệt." : "Bạn chưa cho phép thông báo.", p === "granted" ? "success" : "warn");
      toggleNotifs(false);
      return;
    }
    if ("editProfile" in d) {
      openModal(`<h3 class="modal-title">Sửa thông tin cá nhân</h3>
        <form class="form" id="profileForm">
          <label>Họ và tên<input name="name" value="${esc(me.name)}" required /></label>
          ${me.role === "student" ? `<label>Ngành<select name="major">${MAJORS.map((m) => `<option value="${esc(m.id)}" ${m.id === me.major ? "selected" : ""}>${m.name}</option>`).join("")}</select></label>
          <label>Email liên hệ<input name="contactEmail" type="email" value="${esc(me.contactEmail || "")}" /></label>` : ""}
          <label>Điện thoại<input name="phone" value="${esc(me.phone || "")}" /></label>
          <div class="detail-actions" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Huỷ</button><button class="btn btn-primary" type="submit">Lưu</button></div>
        </form>`, "sm");
    }
  });
  const drawUsersKeep = () => { const f = $("#userTabs .chip.active")?.dataset.f || "all"; renderNav("admin-users"); drawUsers(new URLSearchParams("f=" + f)); };

  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.dataset.role) {
      if (!isAdmin()) return;
      const u = getUser(t.dataset.role);
      const role = t.value;
      const patch = { role, ...(role !== "student" ? { canBorrow: true } : {}) };
      if (!(await act(null, async () => { await Store.updateUser(u.id, patch); await refresh(); }, `${esc(u.name)} → ${ROLES[role].name}.`))) t.value = u.role;
      drawUsersKeep();
    }
    if (t.dataset.can) {
      const u = getUser(t.dataset.can);
      if (!(await act(null, async () => { await Store.updateUser(u.id, { canBorrow: t.checked }); await refresh(); }, t.checked ? `Đã cấp quyền mượn cho ${esc(u.name)}.` : `Đã thu hồi quyền mượn của ${esc(u.name)}.`))) t.checked = !t.checked;
      drawUsersKeep();
    }
  });

  document.addEventListener("submit", async (e) => {
    const f = e.target;
    if (!["bookForm", "rejectForm", "profileForm", "pwForm", "borrowForm", "extendForm"].includes(f.id)) return;
    e.preventDefault();
    const btn = f.querySelector("[type=submit]");
    if (f.id === "borrowForm") return submitBorrow(f);
    if (f.id === "bookForm") return saveBookForm(f);
    if (f.id === "rejectForm") {
      const note = new FormData(f).get("note");
      if (await act(btn, async () => { await Store.updateLoan(f.dataset.id, { status: "rejected", note, updatedAt: Date.now() }); await refresh(); }, "Đã từ chối yêu cầu.")) { closeModal(); router(); }
    }
    if (f.id === "extendForm") {
      const due = fromInput(f.due.value);
      if (await act(btn, async () => { await Store.updateLoan(f.dataset.id, { dueDate: due, updatedAt: Date.now() }); await refresh(); }, `Đã gia hạn đến ${fmtDate(due)}.`)) { closeModal(); router(); }
    }
    if (f.id === "profileForm") {
      const patch = Object.fromEntries(new FormData(f));
      if (await act(btn, async () => { await Store.updateUser(me.id, patch); await refresh(); }, "Đã cập nhật thông tin.")) { closeModal(); router(); }
    }
    if (f.id === "pwForm") {
      const { old, nw } = Object.fromEntries(new FormData(f));
      if (await act(btn, () => Store.changePassword(me.id, old, nw), "Đã đổi mật khẩu.")) f.reset();
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); toggleNotifs(false); } });

  /* ---------------- Đăng nhập / đăng ký ---------------- */
  function showAuth() {
    $("#app").classList.add("hidden");
    $("#auth").classList.remove("hidden");
    closeModal();
    fillPhone($("#heroPhoneScreen"));
  }
  async function enterApp(welcome) {
    $("#auth").classList.add("hidden");
    $("#app").classList.remove("hidden");
    $("#view").innerHTML = `<div class="stats">${[0, 1, 2, 3].map(() => `<div class="skeleton" style="height:96px"></div>`).join("")}</div><div class="skeleton" style="height:260px"></div>`;
    try { await refresh(); } catch (err) { toast(esc(err.message), "error"); }
    lastPending = data.loans.filter((l) => l.status === "pending").length;
    router();
    if (welcome) toast(welcome, "success");
  }
  function bindAuth() {
    $("#regMajor").innerHTML = MAJORS.map((m) => `<option value="${esc(m.id)}">${m.name}</option>`).join("");
    if (Store.mode === "offline") $("#loginError").textContent = Store.notReady;
    $("#apkLinkHero").href = APK_URL;
    $("#apkLinkHero").classList.add("hidden");
    checkApk().then((ok) => ok && $("#apkLinkHero").classList.remove("hidden"));
    $("#previewAppBtn").onclick = () => openModal(`<div class="center"><h3 class="modal-title" style="padding:0">Giao diện ứng dụng VHU Library</h3>
      <div style="display:flex;justify-content:center;padding:8px 0 4px"><div class="phone"><div class="phone-notch"></div><div class="phone-screen" id="modalPhone"></div></div></div>
      <div class="qr-box" style="justify-content:center;text-align:left"><img src="assets/img/expo-go-qr.png" alt="Mã QR mở app bằng Expo Go" /><div><b>Mở trên điện thoại bằng Expo Go</b><span>Cài Expo Go, rồi dùng Camera iPhone (hoặc Expo Go trên Android) quét mã này.</span></div></div></div>`, "sm") || fillPhone($("#modalPhone"));
    $$("[data-auth-tab]").forEach((b) => b.onclick = () => {
      const reg = b.dataset.authTab === "register";
      $$("[data-auth-tab]").forEach((x) => x.classList.toggle("active", x === b));
      $(".seg").classList.toggle("right", reg);
      $("#loginForm").classList.toggle("hidden", reg);
      $("#registerForm").classList.toggle("hidden", !reg);
      (reg ? $("#registerForm") : $("#loginForm")).classList.add("anim");
    });
    $("#loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      $("#loginError").textContent = "";
      const btn = f.querySelector("[type=submit]");
      btn.classList.add("loading");
      try {
        me = await Store.signIn(f.identifier.value, f.password.value);
        Store.logLogin(me).catch(() => {});
        f.reset();
        location.hash = "";
        await enterApp(`Chào mừng <b>${esc(me.name)}</b> đến với VHU Library!`);
      } catch (err) {
        $("#loginError").textContent = err.message;
      } finally { btn.classList.remove("loading"); }
    };
    $("#registerForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      $("#registerError").textContent = "";
      if (f.password !== f.password2) return ($("#registerError").textContent = "Mật khẩu nhập lại không khớp.");
      const btn = e.target.querySelector("[type=submit]");
      btn.classList.add("loading");
      try {
        me = await Store.register(f);
        Store.logLogin(me).catch(() => {});
        e.target.reset();
        location.hash = "";
        await enterApp("Tạo tài khoản thành công! Thư viện sẽ sớm cấp quyền mượn sách cho bạn.");
      } catch (err) {
        $("#registerError").textContent = err.message;
      } finally { btn.classList.remove("loading"); }
    };
  }

  $("#topSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") { go("books", { q: e.target.value }); e.target.value = ""; } });
  $("#notifBtn").onclick = () => toggleNotifs();
  $("#userChip").onclick = () => go("profile");
  $("#refreshBtn").onclick = async () => {
    $("#refreshBtn").classList.add("spin");
    await act(null, refresh);
    $("#refreshBtn").classList.remove("spin");
    router();
  };
  window.addEventListener("hashchange", () => { closeModal(); router(); });

  /* ---------------- Khởi động ---------------- */
  bindAuth();
  (async () => {
    const started = Date.now();
    let u = null;
    try { u = await Store.restore(); } catch { u = null; }
    await new Promise((r) => setTimeout(r, Math.max(0, 1100 - (Date.now() - started))));
    $("#splash").classList.add("out");
    if (u) { me = u; await enterApp(); } else showAuth();
  })();
  setInterval(poll, 30000);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
