/* =========================================================
   KHO DỮ LIỆU CỦA APP – giống hệt bản web (js/store.js)
   - Demo     : AsyncStorage (mỗi máy riêng)
   - Firebase : Firebase Auth + Firestore qua REST (dùng chung với web)
   ========================================================= */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { Platform } from "react-native";
import { FIREBASE_CONFIG, ADMIN_EMAILS, MSSV_REGEX, STUDENT_EMAIL_DOMAIN, mssvToEmail, SEED_BOOKS, DEMO_USERS } from "./shared";

const now = () => Date.now();
const DAY = 86400000;
const genId = (p) => p + now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
const sha256 = (t) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, t);
const clone = (x) => JSON.parse(JSON.stringify(x));
const platformName = () => (Platform.OS === "ios" ? "Ứng dụng iPhone" : Platform.OS === "android" ? "Ứng dụng Android" : "Ứng dụng (web)");
export const isAdminEmail = (email) => ADMIN_EMAILS.includes(String(email).toLowerCase());

function toLoginEmail(identifier) {
  const id = identifier.trim();
  if (id.includes("@")) return id.toLowerCase();
  const mssv = id.toUpperCase();
  if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001). Quản trị viên đăng nhập bằng email.");
  return mssvToEmail(mssv);
}

/* =======================================================
   CHẾ ĐỘ DEMO
   ======================================================= */
function createLocalStore() {
  const DB_KEY = "vhulib_app_db_v2";
  const SESSION_KEY = "vhulib_app_session_v2";
  let db = null;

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
      { id: "G3", uid: "U5", name: "Lê Minh Châu", email: users[4].email, mssv: "231A010003", role: "student", at: t - 50 * 3600e3, platform: "Ứng dụng iPhone" }
    ];
    users[2].lastLogin = logins[0].at; users[2].loginCount = 5;
    users[3].lastLogin = logins[1].at; users[3].loginCount = 3;
    users[4].lastLogin = logins[2].at; users[4].loginCount = 1;
    return { books, users, loans, logins };
  }
  const save = () => AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  async function load() {
    if (db) return;
    try { db = JSON.parse(await AsyncStorage.getItem(DB_KEY)); } catch { db = null; }
    if (!db || !db.books) { db = seed(); await save(); }
  }
  const strip = (u) => { if (!u) return u; const { pw, ...rest } = u; return clone(rest); };

  return {
    mode: "local",
    async signIn(identifier, password) {
      await load();
      const email = toLoginEmail(identifier);
      const u = db.users.find((x) => x.email.toLowerCase() === email);
      if (!u || u.pw !== (await sha256(password))) throw new Error(identifier.includes("@") ? "Sai email hoặc mật khẩu." : "Sai MSSV hoặc mật khẩu.");
      if (u.locked) throw new Error("Tài khoản đã bị khoá. Vui lòng liên hệ thư viện.");
      await AsyncStorage.setItem(SESSION_KEY, u.id);
      return strip(u);
    },
    async register(f) {
      await load();
      const mssv = f.mssv.trim().toUpperCase();
      if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001).");
      if (db.users.some((u) => u.mssv === mssv)) throw new Error("MSSV này đã được đăng ký.");
      const u = { id: genId("U"), email: mssvToEmail(mssv), pw: await sha256(f.password), role: "student", name: f.name.trim(), mssv, major: f.major,
        contactEmail: f.contactEmail.trim(), phone: f.phone.trim(), canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
      db.users.push(u); await save();
      await AsyncStorage.setItem(SESSION_KEY, u.id);
      return strip(u);
    },
    async restore() {
      await load();
      const id = await AsyncStorage.getItem(SESSION_KEY);
      const u = id && db.users.find((x) => x.id === id);
      return u && !u.locked ? strip(u) : null;
    },
    async signOut() { await AsyncStorage.removeItem(SESSION_KEY); },
    async load(me) {
      await load();
      const staff = me.role === "admin" || me.role === "librarian";
      return {
        books: clone(db.books),
        loans: clone(staff ? db.loans : db.loans.filter((l) => l.userId === me.id)),
        users: staff ? db.users.map(strip) : [strip(db.users.find((u) => u.id === me.id))],
        logins: me.role === "admin" ? clone(db.logins) : []
      };
    },
    async createLoan(data) { const l = { id: genId("L"), ...data }; db.loans.push(l); await save(); return l; },
    async updateLoan(id, patch) { Object.assign(db.loans.find((l) => l.id === id), patch); await save(); },
    async saveBook(book) {
      const i = db.books.findIndex((b) => b.id === book.id);
      if (i >= 0) db.books[i] = { ...db.books[i], ...book }; else db.books.push(book);
      await save();
    },
    async deleteBook(id) { db.books = db.books.filter((b) => b.id !== id); await save(); },
    async updateUser(id, patch) { Object.assign(db.users.find((u) => u.id === id), patch); await save(); },
    async logLogin(u) {
      const at = now();
      db.logins.unshift({ id: genId("G"), uid: u.id, name: u.name, email: u.email, mssv: u.mssv || "", role: u.role, at, platform: platformName() });
      db.logins = db.logins.slice(0, 300);
      const x = db.users.find((v) => v.id === u.id);
      x.lastLogin = at; x.loginCount = (x.loginCount || 0) + 1;
      await save();
    },
    async changePassword(id, oldPw, newPw) {
      const u = db.users.find((x) => x.id === id);
      if (u.pw !== (await sha256(oldPw))) throw new Error("Mật khẩu hiện tại không đúng.");
      u.pw = await sha256(newPw); await save();
    },
    async seedBooks() {},
    async resetDemo() { db = seed(); await save(); }
  };
}

/* =======================================================
   CHẾ ĐỘ FIREBASE (REST)
   ======================================================= */
function createFirebaseStore() {
  const KEY = FIREBASE_CONFIG.apiKey;
  const PID = FIREBASE_CONFIG.projectId;
  const AUTH_KEY = "vhulib_app_fb_auth";
  const BASE = `https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents`;
  let auth = null;
  let loaded = false;
  const loadAuth = async () => {
    if (loaded) return;
    loaded = true;
    try { auth = JSON.parse(await AsyncStorage.getItem(AUTH_KEY)); } catch { auth = null; }
  };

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
  const friendly = (msg) => ERR[String(msg || "").split(" ")[0].split(":")[0]] || msg || "Có lỗi xảy ra, vui lòng thử lại.";

  async function authCall(endpoint, body) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${KEY}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, returnSecureToken: true })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(friendly(j.error && j.error.message));
    return j;
  }
  async function setAuth(j) {
    auth = { idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, uid: j.localId || j.user_id,
      email: (j.email || (auth && auth.email) || "").toLowerCase(), expiresAt: now() + (Number(j.expiresIn || j.expires_in) - 120) * 1000 };
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  }
  async function token() {
    await loadAuth();
    if (!auth) throw new Error("Phiên đăng nhập đã hết, vui lòng đăng nhập lại.");
    if (now() > auth.expiresAt) {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(auth.refreshToken)
      });
      const j = await r.json();
      if (!r.ok) { auth = null; await AsyncStorage.removeItem(AUTH_KEY); throw new Error("Phiên đăng nhập đã hết, vui lòng đăng nhập lại."); }
      await setAuth(j);
    }
    return auth.idToken;
  }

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
    if (!r.ok) throw new Error(friendly((j.error && (j.error.status || j.error.message)) || "Lỗi kết nối"));
    return j;
  }
  async function list(coll) {
    let out = [], pageToken = "";
    do {
      const j = await api("GET", `/${coll}?pageSize=300${pageToken ? "&pageToken=" + pageToken : ""}`);
      out = out.concat(((j && j.documents) || []).map(docToObj));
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
    return api("PATCH", `/${coll}/${id}?${mask}`, { fields: encFields(Object.fromEntries(keys.map((k) => [k, patch[k]]))) });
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

  const S = {
    mode: "firebase",
    async signIn(identifier, password) {
      const email = toLoginEmail(identifier);
      await setAuth(await authCall("signInWithPassword", { email, password }));
      const p = await ensureProfile();
      if (p.locked) { await S.signOut(); throw new Error("Tài khoản đã bị khoá. Vui lòng liên hệ thư viện."); }
      return p;
    },
    async register(f) {
      const mssv = f.mssv.trim().toUpperCase();
      if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001).");
      await setAuth(await authCall("signUp", { email: mssvToEmail(mssv), password: f.password }));
      const p = { email: auth.email, role: "student", name: f.name.trim(), mssv, major: f.major, contactEmail: f.contactEmail.trim(), phone: f.phone.trim(),
        canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
      await setDoc("users", auth.uid, p);
      return { id: auth.uid, ...p };
    },
    async restore() {
      await loadAuth();
      if (!auth) return null;
      try { const p = await ensureProfile(); return p.locked ? null : p; } catch { return null; }
    },
    async signOut() { auth = null; await AsyncStorage.removeItem(AUTH_KEY); },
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
    async createLoan(data) { const id = genId("L"); await setDoc("loans", id, data); return { id, ...data }; },
    updateLoan: (id, patch) => patchDoc("loans", id, patch),
    saveBook: (book) => setDoc("books", book.id, book),
    deleteBook: (id) => api("DELETE", `/books/${id}`),
    updateUser: (id, patch) => patchDoc("users", id, patch),
    async logLogin(u) {
      const at = now();
      await setDoc("logins", genId("G"), { uid: u.id, name: u.name, email: u.email, mssv: u.mssv || "", role: u.role, at, platform: platformName() });
      await patchDoc("users", u.id, { lastLogin: at, loginCount: (u.loginCount || 0) + 1 });
    },
    async changePassword(id, oldPw, newPw) {
      try { await setAuth(await authCall("signInWithPassword", { email: auth.email, password: oldPw })); }
      catch { throw new Error("Mật khẩu hiện tại không đúng."); }
      await setAuth(await authCall("update", { idToken: auth.idToken, password: newPw }));
    },
    async seedBooks() {
      for (const b of SEED_BOOKS) await setDoc("books", b.id, { ...b, featured: !!b.featured, link: b.link || "", borrowed: 0, addedAt: now() });
    },
    async resetDemo() {}
  };
  return S;
}

const useFirebase = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
export const Store = useFirebase ? createFirebaseStore() : createLocalStore();
