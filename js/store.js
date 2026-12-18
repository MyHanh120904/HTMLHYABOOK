/* =========================================================
   KHO DỮ LIỆU – 2 chế độ dùng chung một giao diện lập trình:
   - LocalStore   : lưu trong localStorage (demo, mỗi máy riêng)
   - FirebaseStore: Firebase Auth + Firestore qua REST API
   ========================================================= */
const Store = (() => {
  "use strict";

  const now = () => Date.now();
  const DAY = 86400000;
  const genId = (p) => p + now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

  /* ---------------- SHA-256 ---------------- */
  async function sha256(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return sha256Fallback(text);
  }
  function sha256Fallback(ascii) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const bytes = [...new TextEncoder().encode(ascii)];
    const K = [], H = [];
    let p = 2;
    for (let c = 0; c < 64; p++) {
      let prime = true;
      for (let d = 2; d * d <= p; d++) if (p % d === 0) { prime = false; break; }
      if (prime) { if (c < 8) H[c] = (Math.pow(p, 1 / 2) * 4294967296) | 0; K[c++] = (Math.pow(p, 1 / 3) * 4294967296) | 0; }
    }
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (bitLen >>> (i * 8)) & 255);
    for (let j = 0; j < bytes.length; j += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) w[i] = (bytes[j + i * 4] << 24) | (bytes[j + i * 4 + 1] << 16) | (bytes[j + i * 4 + 2] << 8) | bytes[j + i * 4 + 3];
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
          const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  /* Chuyển "MSSV hoặc email" thành email đăng nhập */
  function toLoginEmail(identifier) {
    const id = identifier.trim();
    if (id.includes("@")) return id.toLowerCase();
    const mssv = id.toUpperCase();
    if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001). Quản trị viên đăng nhập bằng email.");
    return mssvToEmail(mssv);
  }
  const isAdminEmail = (email) => ADMIN_EMAILS.includes(String(email).toLowerCase());
  const platform = () => (/Android|iPhone|iPad/i.test(navigator.userAgent) ? "Web (điện thoại)" : "Web (máy tính)");

  /* =======================================================
     CHẾ ĐỘ DEMO – localStorage
     ======================================================= */
  const LocalStore = (() => {
    const DB_KEY = "vhulib_db_v3";
    const SESSION_KEY = "vhulib_session_v3";
    let db;

    function seed() {
      const t = now();
      const users = DEMO_USERS.map((u) => ({ ...u, createdAt: t - 30 * DAY, lastLogin: 0, loginCount: 0 }));
      const books = SEED_BOOKS.map((b) => ({ ...b, borrowed: 0, addedAt: t }));
      const U = (id) => users.find((u) => u.id === id);
      const mk = (id, bookId, userId, status, bOff, dOff, extra = {}) => {
        const u = U(userId), b = books.find((x) => x.id === bookId);
        if (status === "borrowing") b.borrowed++;
        return { id, bookId, bookTitle: b.title, userId, userName: u.name, mssv: u.mssv, phone: u.phone, status,
          requestDate: t + (bOff - 1) * DAY, borrowDate: t + bOff * DAY, dueDate: t + dOff * DAY, updatedAt: t + bOff * DAY, ...extra };
      };
      const loans = [
        mk("L0001", "B101", "U3", "borrowing", -10, 1),
        mk("L0002", "B402", "U3", "pending", 1, 10),
        mk("L0003", "B201", "U3", "returned", -40, -27, { returnedAt: t - 28 * DAY }),
        mk("L0004", "B202", "U4", "borrowing", -20, -5),
        mk("L0005", "B001", "U4", "pending", 0, 14),
        mk("L0006", "B501", "U4", "returned", -60, -46, { returnedAt: t - 47 * DAY })
      ];
      const logins = [
        { id: "G1", uid: "U3", name: "Nguyễn Văn An", email: users[2].email, mssv: "221A010001", role: "student", at: t - 2 * 3600e3, platform: "Ứng dụng Android" },
        { id: "G2", uid: "U4", name: "Trần Thị Bình", email: users[3].email, mssv: "221A010002", role: "student", at: t - 26 * 3600e3, platform: "Web (máy tính)" },
        { id: "G3", uid: "U5", name: "Lê Minh Châu", email: users[4].email, mssv: "231A010003", role: "student", at: t - 50 * 3600e3, platform: "Web (điện thoại)" }
      ];
      users[2].lastLogin = logins[0].at; users[2].loginCount = 5;
      users[3].lastLogin = logins[1].at; users[3].loginCount = 3;
      users[4].lastLogin = logins[2].at; users[4].loginCount = 1;
      return { books, users, loans, logins };
    }
    const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
    function load() {
      try { db = JSON.parse(localStorage.getItem(DB_KEY)); } catch { db = null; }
      if (!db || !db.books) { db = seed(); save(); }
    }
    load();
    const strip = (u) => { if (!u) return u; const { pw, ...rest } = u; return rest; };
    const clone = (x) => JSON.parse(JSON.stringify(x));

    return {
      mode: "local",
      async signIn(identifier, password) {
        const email = toLoginEmail(identifier);
        const u = db.users.find((x) => x.email.toLowerCase() === email);
        if (!u || u.pw !== (await sha256(password))) throw new Error(identifier.includes("@") ? "Sai email hoặc mật khẩu." : "Sai MSSV hoặc mật khẩu.");
        if (u.locked) throw new Error("Tài khoản đã bị khoá. Vui lòng liên hệ thư viện.");
        localStorage.setItem(SESSION_KEY, u.id);
        return strip(clone(u));
      },
      async register(f) {
        const mssv = f.mssv.trim().toUpperCase();
        if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001).");
        if (db.users.some((u) => u.mssv === mssv)) throw new Error("MSSV này đã được đăng ký.");
        const u = { id: genId("U"), email: mssvToEmail(mssv), pw: await sha256(f.password), role: "student", name: f.name.trim(), mssv, major: f.major,
          contactEmail: f.contactEmail.trim(), phone: f.phone.trim(), canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
        db.users.push(u); save();
        localStorage.setItem(SESSION_KEY, u.id);
        return strip(clone(u));
      },
      async restore() {
        const id = localStorage.getItem(SESSION_KEY);
        const u = id && db.users.find((x) => x.id === id);
        return u && !u.locked ? strip(clone(u)) : null;
      },
      async signOut() { localStorage.removeItem(SESSION_KEY); },
      async load(me) {
        load();
        const staff = me.role === "admin" || me.role === "librarian";
        return {
          books: clone(db.books),
          loans: clone(staff ? db.loans : db.loans.filter((l) => l.userId === me.id)),
          users: staff ? db.users.map((u) => strip(clone(u))) : [strip(clone(db.users.find((u) => u.id === me.id)))],
          logins: me.role === "admin" ? clone(db.logins) : []
        };
      },
      async getUser(id) { return strip(clone(db.users.find((u) => u.id === id))); },
      async createLoan(data) { const l = { id: genId("L"), ...data }; db.loans.push(l); save(); return l; },
      async updateLoan(id, patch) { Object.assign(db.loans.find((l) => l.id === id), patch); save(); },
      async saveBook(book) {
        const i = db.books.findIndex((b) => b.id === book.id);
        i >= 0 ? (db.books[i] = { ...db.books[i], ...book }) : db.books.push(book);
        save();
      },
      async deleteBook(id) { db.books = db.books.filter((b) => b.id !== id); save(); },
      async updateUser(id, patch) { Object.assign(db.users.find((u) => u.id === id), patch); save(); },
      async logLogin(u) {
        const at = now();
        db.logins.unshift({ id: genId("G"), uid: u.id, name: u.name, email: u.email, mssv: u.mssv || "", role: u.role, at, platform: platform() });
        db.logins = db.logins.slice(0, 300);
        const x = db.users.find((v) => v.id === u.id);
        x.lastLogin = at; x.loginCount = (x.loginCount || 0) + 1;
        save();
      },
      async changePassword(id, oldPw, newPw) {
        const u = db.users.find((x) => x.id === id);
        if (u.pw !== (await sha256(oldPw))) throw new Error("Mật khẩu hiện tại không đúng.");
        u.pw = await sha256(newPw); save();
      },
      async seedBooks() {},
      async resetDemo() { db = seed(); save(); }
    };
  })();

  /* =======================================================
     CHẾ ĐỘ FIREBASE – REST API
     ======================================================= */
  const FirebaseStore = (() => {
    const KEY = FIREBASE_CONFIG.apiKey;
    const PID = FIREBASE_CONFIG.projectId;
    const AUTH_KEY = "vhulib_fb_auth";
    const BASE = `https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents`;
    let auth = null;
    try { auth = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { auth = null; }

    const ERR = {
      EMAIL_EXISTS: "MSSV / email này đã được đăng ký.",
      EMAIL_NOT_FOUND: "Tài khoản không tồn tại.",
      INVALID_PASSWORD: "Sai mật khẩu.",
      INVALID_LOGIN_CREDENTIALS: "Sai thông tin đăng nhập hoặc mật khẩu.",
      USER_DISABLED: "Tài khoản đã bị vô hiệu hoá.",
      TOO_MANY_ATTEMPTS_TRY_LATER: "Đăng nhập sai quá nhiều lần, vui lòng thử lại sau.",
      WEAK_PASSWORD: "Mật khẩu phải có ít nhất 6 ký tự.",
      PERMISSION_DENIED: "Bạn không có quyền thực hiện thao tác này."
    };
    const friendly = (msg) => {
      const code = String(msg || "").split(" ")[0].split(":")[0];
      return ERR[code] || msg || "Có lỗi xảy ra, vui lòng thử lại.";
    };

    async function authCall(endpoint, body) {
      const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${KEY}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, returnSecureToken: true })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(friendly(j.error && j.error.message));
      return j;
    }
    function setAuth(j) {
      auth = { idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, uid: j.localId || j.user_id,
        email: (j.email || (auth && auth.email) || "").toLowerCase(), expiresAt: now() + (Number(j.expiresIn || j.expires_in) - 120) * 1000 };
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    }
    async function token() {
      if (!auth) throw new Error("Phiên đăng nhập đã hết, vui lòng đăng nhập lại.");
      if (now() > auth.expiresAt) {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(auth.refreshToken)
        });
        const j = await r.json();
        if (!r.ok) { auth = null; localStorage.removeItem(AUTH_KEY); throw new Error("Phiên đăng nhập đã hết, vui lòng đăng nhập lại."); }
        setAuth(j);
      }
      return auth.idToken;
    }

    /* Firestore <-> JS */
    function enc(v) {
      if (v === null || v === undefined) return { nullValue: null };
      if (typeof v === "boolean") return { booleanValue: v };
      if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
      if (typeof v === "string") return { stringValue: v };
      if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
      return { mapValue: { fields: encFields(v) } };
    }
    const encFields = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
    function dec(v) {
      if ("stringValue" in v) return v.stringValue;
      if ("integerValue" in v) return Number(v.integerValue);
      if ("doubleValue" in v) return v.doubleValue;
      if ("booleanValue" in v) return v.booleanValue;
      if ("nullValue" in v) return null;
      if ("timestampValue" in v) return Date.parse(v.timestampValue);
      if ("arrayValue" in v) return (v.arrayValue.values || []).map(dec);
      if ("mapValue" in v) return decFields(v.mapValue.fields || {});
      return null;
    }
    const decFields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
    const docToObj = (d) => ({ id: d.name.split("/").pop(), ...decFields(d.fields) });

    async function api(method, path, body) {
      const r = await fetch(BASE + path, {
        method, headers: { Authorization: "Bearer " + (await token()), "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined
      });
      if (r.status === 404 && method === "GET") return null;
      const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(friendly((j.error && (j.error.status || j.error.message)) || r.statusText));
      return j;
    }
    async function list(coll) {
      let out = [], pageToken = "";
      do {
        const j = await api("GET", `/${coll}?pageSize=300${pageToken ? "&pageToken=" + pageToken : ""}`);
        out = out.concat((j && j.documents || []).map(docToObj));
        pageToken = j && j.nextPageToken;
      } while (pageToken);
      return out;
    }
    async function query(coll, field, value) {
      const j = await api("POST", ":runQuery", { structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: enc(value) } } } });
      return (j || []).filter((x) => x.document).map((x) => docToObj(x.document));
    }
    const getDoc = async (coll, id) => { const d = await api("GET", `/${coll}/${id}`); return d ? docToObj(d) : null; };
    const setDoc = (coll, id, data) => { const { id: _omit, ...rest } = data; return api("PATCH", `/${coll}/${id}`, { fields: encFields(rest) }); };
    const patchDoc = (coll, id, patch) => {
      const keys = Object.keys(patch).filter((k) => k !== "id" && patch[k] !== undefined);
      const mask = keys.map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
      const fields = encFields(Object.fromEntries(keys.map((k) => [k, patch[k]])));
      return api("PATCH", `/${coll}/${id}?${mask}`, { fields });
    };

    async function ensureProfile() {
      let p = await getDoc("users", auth.uid);
      if (!p) {
        const email = auth.email;
        const mssv = email.endsWith("@" + STUDENT_EMAIL_DOMAIN) ? email.split("@")[0].toUpperCase() : "";
        p = isAdminEmail(email)
          ? { email, role: "admin", name: email.startsWith("xuanmai") ? "Xuân Mai" : email.startsWith("myhanh") ? "Mỹ Hạnh" : email.split("@")[0], mssv: "", major: "", phone: "", contactEmail: email, canBorrow: true, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 }
          : { email, role: "student", name: mssv || email, mssv, major: "", phone: "", contactEmail: "", canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
        await setDoc("users", auth.uid, p);
        p.id = auth.uid;
      }
      return p;
    }

    return {
      mode: "firebase",
      async signIn(identifier, password) {
        const email = toLoginEmail(identifier);
        setAuth(await authCall("signInWithPassword", { email, password }));
        const p = await ensureProfile();
        if (p.locked) { await this.signOut(); throw new Error("Tài khoản đã bị khoá. Vui lòng liên hệ thư viện."); }
        return p;
      },
      async register(f) {
        const mssv = f.mssv.trim().toUpperCase();
        if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001).");
        setAuth(await authCall("signUp", { email: mssvToEmail(mssv), password: f.password }));
        const p = { email: auth.email, role: "student", name: f.name.trim(), mssv, major: f.major, contactEmail: f.contactEmail.trim(), phone: f.phone.trim(),
          canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
        await setDoc("users", auth.uid, p);
        return { id: auth.uid, ...p };
      },
      async restore() {
        if (!auth) return null;
        try { const p = await ensureProfile(); return p.locked ? null : p; } catch { return null; }
      },
      async signOut() { auth = null; localStorage.removeItem(AUTH_KEY); },
      async load(me) {
        const staff = me.role === "admin" || me.role === "librarian";
        const [books, loans, users, logins] = await Promise.all([
          list("books"),
          staff ? list("loans") : query("loans", "userId", me.id),
          staff ? list("users") : getDoc("users", me.id).then((u) => [u]),
          me.role === "admin" ? list("logins") : Promise.resolve([])
        ]);
        logins.sort((a, b) => b.at - a.at);
        return { books, loans, users, logins };
      },
      getUser: (id) => getDoc("users", id),
      async createLoan(data) { const id = genId("L"); await setDoc("loans", id, data); return { id, ...data }; },
      updateLoan: (id, patch) => patchDoc("loans", id, patch),
      saveBook: (book) => setDoc("books", book.id, book),
      deleteBook: (id) => api("DELETE", `/books/${id}`),
      updateUser: (id, patch) => patchDoc("users", id, patch),
      async logLogin(u) {
        const at = now();
        await setDoc("logins", genId("G"), { uid: u.id, name: u.name, email: u.email, mssv: u.mssv || "", role: u.role, at, platform: platform() });
        await patchDoc("users", u.id, { lastLogin: at, loginCount: (u.loginCount || 0) + 1 });
      },
      async changePassword(id, oldPw, newPw) {
        try { setAuth(await authCall("signInWithPassword", { email: auth.email, password: oldPw })); }
        catch { throw new Error("Mật khẩu hiện tại không đúng."); }
        setAuth(await authCall("update", { idToken: auth.idToken, password: newPw }));
      },
      async seedBooks() {
        for (const b of SEED_BOOKS) await setDoc("books", b.id, { ...b, featured: !!b.featured, link: b.link || "", borrowed: 0, addedAt: now() });
      },
      async resetDemo() {}
    };
  })();

  const useFirebase = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
  const S = useFirebase ? FirebaseStore : LocalStore;
  S.isAdminEmail = isAdminEmail;
  return S;
})();
