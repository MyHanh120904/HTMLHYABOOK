/* =========================================================
   KHO DỮ LIỆU – Firebase Auth + Firestore qua REST API
   (dữ liệu dùng chung giữa web và app)
   ========================================================= */
const Store = (() => {
  "use strict";

  const now = () => Date.now();
  const genId = (p) => p + now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

  /* Chuyển "MSSV hoặc email" thành email đăng nhập */
  function toLoginEmail(identifier) {
    const id = identifier.trim();
    if (id.includes("@")) return id.toLowerCase();
    const mssv = id.toUpperCase();
    if (!MSSV_REGEX.test(mssv)) throw new Error("MSSV không đúng định dạng (VD: 221A010001). Quản trị viên đăng nhập bằng email.");
    return mssvToEmail(mssv);
  }
  const isOwnerUid = (uid) => ADMIN_UIDS.includes(uid);
  const platform = () => (/Android|iPhone|iPad/i.test(navigator.userAgent) ? "Web (điện thoại)" : "Web (máy tính)");

  /* Khi chưa cấu hình Firebase: không cho đăng nhập (không có dữ liệu giả) */
  const OfflineStore = {
    mode: "offline",
    notReady: "Hệ thống chưa kết nối máy chủ dữ liệu. Vui lòng liên hệ quản trị viên thư viện.",
    async signIn() { throw new Error("Hệ thống chưa kết nối máy chủ dữ liệu. Vui lòng liên hệ quản trị viên thư viện."); },
    async register() { throw new Error("Hệ thống chưa kết nối máy chủ dữ liệu. Vui lòng liên hệ quản trị viên thư viện."); },
    async restore() { return null; },
    async signOut() {}
  };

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
        p = isOwnerUid(auth.uid)
          ? { email, role: "admin", name: OWNERS[auth.uid] || "Quản trị viên", mssv: "", major: "", phone: "", contactEmail: email, canBorrow: true, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 }
          : { email, role: "student", name: mssv || email, mssv, major: "", phone: "", contactEmail: "", canBorrow: false, locked: false, createdAt: now(), lastLogin: 0, loginCount: 0 };
        await setDoc("users", auth.uid, p);
        p.id = auth.uid;
      }
      // Tài khoản quản trị chính mà hồ sơ còn ghi quyền khác → tự nâng lên Quản trị viên
      if (isOwnerUid(auth.uid) && (p.role !== "admin" || p.locked)) {
        try { await patchDoc("users", auth.uid, { role: "admin", canBorrow: true, locked: false }); } catch { return p; } // luật Firestore chưa cập nhật thì giữ nguyên
        Object.assign(p, { role: "admin", canBorrow: true, locked: false });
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
          me.role === "admin" ? list("users")
          : staff ? Promise.all([query("users", "role", "student"), getDoc("users", me.id)]).then(([st, self]) => [...st, self]) // thủ thư: chỉ tài khoản sinh viên
          : getDoc("users", me.id).then((u) => [u]),
          me.role === "admin" ? list("logins") : Promise.resolve([])
        ]);
        logins.sort((a, b) => b.at - a.at);
        // Số điểm rèn luyện bị trừ khi quá hạn do quản trị viên đặt (chưa đặt thì dùng mặc định trong RULES)
        try { const cfg = await getDoc("settings", "app"); if (cfg && cfg.penaltyPoints >= 0) RULES.penaltyPoints = cfg.penaltyPoints; } catch {}
        return { books, loans, users, logins };
      },
      getUser: (id) => getDoc("users", id),
      async createLoan(data) { const id = genId("L"); await setDoc("loans", id, data); return { id, ...data }; },
      updateLoan: (id, patch) => patchDoc("loans", id, patch),
      saveSettings: (patch) => patchDoc("settings", "app", patch),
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
      /* Nạp / cập nhật danh mục chuẩn. Sách đã có: chỉ làm mới thông tin thư mục (tên, tác giả, mô tả, nội dung chính...),
         giữ nguyên số bản, kệ, số đang mượn và ngày nhập. Sách chưa có: thêm mới. */
      async seedBooks(existing = []) {
        const have = new Map(existing.map((b) => [b.id, b]));
        for (const b of SEED_BOOKS) {
          const cur = have.get(b.id);
          const base = { ...b, featured: !!b.featured, link: b.link || "", toc: b.toc || [] };
          if (cur) for (const k of ["year", "pages", "publisher", "link"]) if (!base[k] && cur[k]) base[k] = cur[k]; // thủ thư đã bổ sung thì giữ
          const doc = cur ? { ...cur, ...base, qty: cur.qty, shelf: cur.shelf, borrowed: cur.borrowed || 0, addedAt: cur.addedAt || now() } : { ...base, borrowed: 0, addedAt: now() };
          await setDoc("books", b.id, doc);
        }
      },
    };
  })();

  const useFirebase = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
  const S = useFirebase ? FirebaseStore : OfflineStore;
  S.isOwnerUid = isOwnerUid;
  return S;
})();
