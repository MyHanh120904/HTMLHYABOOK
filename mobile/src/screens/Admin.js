import React, { useMemo, useState } from "react";
import { Animated, FlatList, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useApp } from "../ctx";
import { BookCover, Btn, Card, Chips, Empty, ErrorText, FadeIn, Field, Header, Notice, Section, Sheet, Stat, Switch, Tag, Tap } from "../ui";
import { ADMIN_UIDS, MAJORS, ROLES, RULES, SEED_BOOKS, COMMON } from "../shared";
import { C, DAY, ago, daysBetween, fmtDate, fmtTime, initials, majorOf, money, norm, sod } from "../theme";
import { Store } from "../store";
import { LOAN_TABS, available, fineDue, fineOf, pts, isAdmin, isOverdue, majorStats } from "../logic";
import { BellBtn, LoanCard } from "./Student";

const ND = Platform.OS !== "web";

/* ================= TỔNG QUAN ================= */
export function Dashboard() {
  const { me, data, refreshing, pull, go, getBook } = useApp();
  const L = data.loans;
  const pending = L.filter((l) => l.status === "pending");
  const borrowing = L.filter((l) => l.status === "borrowing");
  const overdue = borrowing.filter(isOverdue);
  const soon = borrowing.filter((l) => !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays);
  const today = borrowing.filter((l) => sod(l.borrowDate) === sod(Date.now()));
  const waiting = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked);
  const stats = majorStats(data, getBook);
  const commonN = L.filter((l) => { const b = getBook(l.bookId); return b && b.major === "all" && l.status !== "rejected" && l.status !== "cancelled"; }).length;
  const max = Math.max(1, commonN, ...stats.map((x) => x.n));
  const todo = [
    [pending.length, "Yêu cầu mượn chờ duyệt", "#F5A524", () => go("loans", "pending")],
    ...(true ? [[waiting.length, "Tài khoản chờ cấp quyền", "#5B4FD6", () => go("users", "waiting")]] : []),
    [today.length, "Sinh viên nhận sách hôm nay", C.blue, () => go("loans", "today")],
    [soon.length, `Sắp đến hạn trả (≤ ${RULES.dueSoonDays} ngày)`, "#0E8BA8", () => go("loans", "soon")],
    [overdue.length, "Phiếu đã quá hạn", C.red, () => go("loans", "overdue")],
    [L.filter(fineDue).length, "Chờ ghi nhận trừ điểm rèn luyện", "#B42318", () => go("loans", "fine")]
  ];
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />} contentContainerStyle={{ paddingBottom: 120 }}>
      <Header title={`Chào ${me.name}!`} subtitle={`${ROLES[me.role].name} · ${pending.length} yêu cầu mới`} right={<BellBtn />} />
      <View style={s.stats}>
        <Stat label="Đầu sách" value={data.books.length} color={C.blue} index={0} />
        <Stat label="Đang được mượn" value={borrowing.length} color="#0E8BA8" index={1} />
        {isAdmin(me)
          ? <Stat label="Sinh viên" value={data.users.filter((u) => u.role === "student").length} color="#5B4FD6" index={2} />
          : <Stat label="SV đang mượn" value={new Set(borrowing.map((l) => l.userId)).size} color="#5B4FD6" index={2} />}
        <Stat label="SV bị trừ điểm RL" value={new Set(L.filter((l) => fineDue(l) || isOverdue(l)).map((l) => l.userId)).size} color={C.red} index={3} />
      </View>
      <Section title="Việc cần xử lý">
        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          {todo.map(([n, t, c, fn], i) => (
            <FadeIn key={t} index={i}>
              <Tap onPress={fn} scale={0.98}>
                <View style={s.todo}>
                  <View style={[s.num, { backgroundColor: c }]}><Text style={s.numT}>{n}</Text></View>
                  <Text style={{ flex: 1, fontWeight: "700", color: C.text }}>{t}</Text>
                  <Text style={{ color: C.muted, fontSize: 18 }}>›</Text>
                </View>
              </Tap>
            </FadeIn>
          ))}
        </View>
      </Section>
      <Section title="Lượt mượn theo ngành">
        <Card style={{ marginHorizontal: 16, gap: 12 }}>
          {[...stats, { m: COMMON, n: commonN }].map((x, i) => <Bar key={x.m.id} label={x.m.name} n={x.n} max={max} color={x.m.color} index={i} />)}
        </Card>
      </Section>
      {isAdmin(me) && data.logins.length > 0 && (
        <Section title="Đăng nhập gần đây" right={<Text style={s.link} onPress={() => go("users", "logins")}>Xem tất cả</Text>}>
          <View style={{ paddingHorizontal: 16, gap: 8 }}>{data.logins.slice(0, 5).map((g, i) => <LoginRow key={g.id} g={g} index={i} />)}</View>
        </Section>
      )}
    </ScrollView>
  );
}

function Bar({ label, n, max, color, index }) {
  const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => { Animated.timing(v, { toValue: n / max, duration: 900, delay: index * 90, useNativeDriver: false }).start(); }, [n, max]);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Text style={{ width: 128, fontSize: 13, color: C.text }} numberOfLines={1}>{label}</Text>
      <View style={s.track}><Animated.View style={[s.fill, { backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} /></View>
      <Text style={{ width: 22, textAlign: "right", fontWeight: "800", color: C.navy }}>{n}</Text>
    </View>
  );
}

function LoginRow({ g, index }) {
  return (
    <FadeIn index={index}>
      <View style={s.row}>
        <View style={s.avatar}><Text style={s.avatarT}>{initials(g.name)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "800", color: C.navy }}>{g.name}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5 }}>{g.mssv || g.email} · {g.platform}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: C.text }}>{ago(g.at)}</Text>
          <Text style={{ fontSize: 11, color: C.muted }}>{ROLES[g.role] ? ROLES[g.role].name : g.role}</Text>
        </View>
      </View>
    </FadeIn>
  );
}

/* ================= PHIẾU MƯỢN ================= */
export function AdminLoans() {
  const { data, filter, refreshing, pull, run, ask, getBook } = useApp();
  const [tab, setTab] = useState(filter || "pending");
  const [q, setQ] = useState("");
  const [reject, setReject] = useState(null);
  const [extend, setExtend] = useState(null);
  React.useEffect(() => { if (filter) setTab(filter); }, [filter]);
  const t = LOAN_TABS.find((x) => x[0] === tab) || LOAN_TABS[0];
  const list = data.loans.filter(t[2]).filter((l) => !q || norm(`${l.userName} ${l.mssv} ${l.bookTitle}`).includes(norm(q)))
    .sort((a, b) => b.requestDate - a.requestDate);

  const approve = async (l) => {
    const b = getBook(l.bookId);
    if (!b || available(b) <= 0) return run(async () => { throw new Error("Sách đã hết, không thể duyệt."); });
    run(async () => {
      await Store.updateLoan(l.id, { status: "borrowing", updatedAt: Date.now() });
      await Store.saveBook({ ...b, borrowed: (b.borrowed || 0) + 1 });
    }, `Đã duyệt phiếu của ${l.userName}.`);
  };
  const giveBack = async (l) => {
    const b = getBook(l.bookId);
    const fine = fineOf(l);
    if (!(await ask("Xác nhận đã nhận lại sách?", `${l.userName} trả “${l.bookTitle}”. ${fine ? "Trả quá hạn: trừ " + pts(fine) + " rèn luyện. Sau khi gửi Khoa, bấm “Đã trừ điểm” ở mục Chờ trừ điểm RL." : "Trả đúng hạn."}`, "Xác nhận"))) return;
    run(async () => {
      await Store.updateLoan(l.id, { status: "returned", returnedAt: Date.now(), updatedAt: Date.now(), penalty: fine, penaltyDone: fine === 0 });
      if (b) await Store.saveBook({ ...b, borrowed: Math.max(0, (b.borrowed || 0) - 1) });
    }, "Đã ghi nhận trả sách.");
  };

  const collect = async (l) => {
    if (!(await ask("Xác nhận đã trừ điểm rèn luyện?", `${l.userName}${l.mssv ? " (" + l.mssv + ")" : ""} bị trừ ${pts(fineOf(l))} rèn luyện do trả quá hạn “${l.bookTitle}”.`, "Đã trừ điểm"))) return;
    run(() => Store.updateLoan(l.id, { penalty: fineOf(l), penaltyDone: true, penaltyDoneAt: Date.now(), updatedAt: Date.now() }), "Đã ghi nhận trừ điểm rèn luyện.");
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title="Phiếu mượn" subtitle={`${t[1]} · ${list.length} phiếu`} right={<BellBtn />}>
        <TextInput value={q} onChangeText={setQ} placeholder="Tìm theo tên, MSSV, tên sách..." placeholderTextColor={C.muted} style={s.searchInput} />
      </Header>
      <View style={{ paddingTop: 12 }}>
        <Chips value={tab} onChange={setTab} items={LOAN_TABS.map((x) => ({ value: x[0], label: x[1], count: data.loans.filter(x[2]).length }))} />
      </View>
      <FlatList
        data={list} keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
        ListEmptyComponent={<Empty title="Không có phiếu nào" text="Mọi thứ đã được xử lý." />}
        renderItem={({ item: l, index }) => (
          <View>
            <LoanCard loan={l} index={index} admin />
            {(l.status === "pending" || l.status === "borrowing") && (
              <View style={s.actions}>
                {l.status === "pending" ? (
                  <>
                    <Btn title="Duyệt" kind="success" small onPress={() => approve(l)} style={{ flex: 1 }} />
                    <Btn title="Từ chối" kind="danger" small onPress={() => setReject(l)} style={{ flex: 1 }} />
                  </>
                ) : (
                  <>
                    <Btn title="Đã trả sách" kind="primary" small onPress={() => giveBack(l)} style={{ flex: 1 }} />
                    <Btn title="Gia hạn" kind="outline" small onPress={() => setExtend(l)} style={{ flex: 1 }} />
                  </>
                )}
              </View>
            )}
            {fineDue(l) && (
              <View style={s.actions}><Btn title={`Đã trừ ${pts(fineOf(l))} rèn luyện`} kind="danger" small onPress={() => collect(l)} style={{ flex: 1 }} /></View>
            )}
          </View>
        )}
      />
      <RejectSheet loan={reject} onClose={() => setReject(null)} />
      <ExtendSheet loan={extend} onClose={() => setExtend(null)} />
    </View>
  );
}

function RejectSheet({ loan, onClose }) {
  const { run } = useApp();
  const reasons = ["Sách đang tạm hết hoặc bảo trì", "Sinh viên còn sách quá hạn chưa trả", "Thông tin sinh viên chưa hợp lệ", "Ngày nhận / trả không phù hợp"];
  const [r, setR] = useState(reasons[0]);
  return (
    <Sheet visible={!!loan} onClose={onClose} title="Từ chối yêu cầu mượn">
      {loan && <Text style={{ color: C.muted, marginBottom: 12 }}>{loan.userName} · {loan.bookTitle}</Text>}
      <Text style={s.label}>Lý do (sinh viên sẽ thấy)</Text>
      <View style={{ gap: 8, marginBottom: 16 }}>
        {reasons.map((x) => (
          <Tap key={x} onPress={() => setR(x)}>
            <View style={[s.option, r === x && { borderColor: C.red, backgroundColor: "#FFF5F5" }]}>
              <View style={[s.radio, r === x && { borderColor: C.red }]}>{r === x && <View style={s.radioDot} />}</View>
              <Text style={{ flex: 1, color: C.text }}>{x}</Text>
            </View>
          </Tap>
        ))}
      </View>
      <Btn title="Từ chối yêu cầu" kind="danger" onPress={async () => { if (await run(() => Store.updateLoan(loan.id, { status: "rejected", note: r, updatedAt: Date.now() }), "Đã từ chối yêu cầu.")) onClose(); }} />
    </Sheet>
  );
}

function ExtendSheet({ loan, onClose }) {
  const { run } = useApp();
  const [add, setAdd] = useState(7);
  if (!loan) return <Sheet visible={false} onClose={onClose} title="" />;
  const base = Math.max(loan.dueDate, sod(Date.now()) + 12 * 3600e3);
  const due = base + add * DAY;
  return (
    <Sheet visible={!!loan} onClose={onClose} title="Gia hạn phiếu mượn">
      <Text style={{ color: C.muted, marginBottom: 14 }}>{loan.userName} · {loan.bookTitle}{"\n"}Hạn hiện tại: {fmtDate(loan.dueDate)}</Text>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
        {[3, 7, 14].map((n) => (
          <Tap key={n} onPress={() => setAdd(n)} style={{ flex: 1 }}>
            <View style={[s.option, { justifyContent: "center" }, add === n && { borderColor: C.blue, backgroundColor: C.sky }]}><Text style={{ fontWeight: "800", color: add === n ? C.blue : C.text }}>+{n} ngày</Text></View>
          </Tap>
        ))}
      </View>
      <Notice text={`Hạn trả mới: ${fmtDate(due)}`} />
      <Btn title="Lưu hạn mới" style={{ marginTop: 16 }} onPress={async () => { if (await run(() => Store.updateLoan(loan.id, { dueDate: due, updatedAt: Date.now() }), `Đã gia hạn đến ${fmtDate(due)}.`)) onClose(); }} />
    </Sheet>
  );
}

/* ================= KHO SÁCH (QUẢN LÝ) ================= */
export function AdminBooks() {
  const { me, data, refreshing, pull, openBook, editBook, run, ask } = useApp();
  const [q, setQ] = useState("");
  const [major, setMajor] = useState("");
  const list = data.books.filter((b) => (!major || b.major === major) && (!q || norm(`${b.title} ${b.author} ${b.id} ${b.course}`).includes(norm(q)))).sort((a, b) => a.id.localeCompare(b.id));
  const del = async (b) => {
    if (data.loans.some((l) => l.bookId === b.id && (l.status === "pending" || l.status === "borrowing"))) return run(async () => { throw new Error("Sách đang có phiếu mượn hoặc chờ duyệt."); });
    if (await ask("Xoá sách?", `Xoá “${b.title}” khỏi kho?`, "Xoá", true)) run(() => Store.deleteBook(b.id), "Đã xoá sách.");
  };
  return (
    <View style={{ flex: 1 }}>
      <Header title="Kho sách" subtitle={`${data.books.length} đầu sách · ${data.books.reduce((x, b) => x + Number(b.qty || 0), 0)} bản`} right={<Btn title="+ Thêm" kind="white" small onPress={() => editBook(null)} />}>
        <TextInput value={q} onChangeText={setQ} placeholder="Tìm sách theo tên, tác giả, mã..." placeholderTextColor={C.muted} style={s.searchInput} />
      </Header>
      <View style={{ paddingTop: 12 }}>
        <Chips value={major} onChange={setMajor} items={[{ value: "", label: "Tất cả" }, { value: "all", label: "Bắt buộc chung" }, ...MAJORS.map((m) => ({ value: m.id, label: m.name }))]} />
      </View>
      {data.books.length === 0 && isAdmin(me) && Store.mode === "firebase" && (
        <View style={{ padding: 16 }}><Btn title={`Nạp danh mục ${SEED_BOOKS.length} đầu sách ban đầu`} onPress={() => run(() => Store.seedBooks(), "Đã nạp danh mục sách.")} /></View>
      )}
      {data.books.length > 0 && isAdmin(me) && Store.mode === "firebase" && (
        <View style={{ paddingHorizontal: 16, paddingTop: 10 }}><Btn title="Cập nhật danh mục sách" kind="outline" small onPress={async () => {
          if (await ask("Cập nhật danh mục sách?", `Thêm sách mới và làm mới mô tả, nội dung chính của ${SEED_BOOKS.length} đầu sách chuẩn. Số bản, kệ và số đang mượn giữ nguyên.`, "Cập nhật")) run(() => Store.seedBooks(data.books), "Đã cập nhật danh mục sách.");
        }} /></View>
      )}
      <FlatList
        data={list} keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
        ListEmptyComponent={<Empty title="Không có sách" />}
        renderItem={({ item: b, index }) => (
          <FadeIn index={index}>
            <Card style={{ padding: 12 }}>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Tap onPress={() => openBook(b.id)}><BookCover book={b} size="sm" /></Tap>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", color: C.navy }} numberOfLines={2}>{b.title}</Text>
                  <Text style={{ color: C.muted, fontSize: 12.5 }} numberOfLines={1}>{b.id} · {b.author}</Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                    <Tag text={majorOf(b.major).short} dot={false} />
                    <Tag text={`Còn ${available(b)}/${b.qty}`} color={available(b) ? C.green : C.red} bg={available(b) ? "#E7F7EF" : "#FFEFEF"} />
                    <Tag text={`Kệ ${b.shelf || "—"}`} color={C.muted} bg="#EEF2F7" dot={false} />
                  </View>
                </View>
              </View>
              <View style={s.actions}>
                <Btn title="Sửa" kind="outline" small onPress={() => editBook(b.id)} style={{ flex: 1 }} />
                <Btn title="Xoá" kind="danger" small onPress={() => del(b)} style={{ flex: 1 }} />
              </View>
            </Card>
          </FadeIn>
        )}
      />
    </View>
  );
}

export function BookFormSheet({ id, visible, onClose }) {
  const { data, getBook, run } = useApp();
  const old = id ? getBook(id) : null;
  const blank = () => ({ id: "B" + String(Math.max(0, ...data.books.map((b) => parseInt(String(b.id).replace(/\D/g, ""), 10) || 0)) + 1).padStart(3, "0"),
    title: "", author: "", publisher: "", year: String(new Date().getFullYear()), major: "cnpm", course: "", pages: "", qty: "3", shelf: "", desc: "", toc: "", link: "", featured: false });
  const [f, setF] = useState(blank());
  const [err, setErr] = useState("");
  React.useEffect(() => {
    if (!visible) return;
    setErr("");
    setF(old ? { ...old, year: String(old.year || ""), pages: String(old.pages || ""), qty: String(old.qty), link: old.link || "", desc: old.desc || "", toc: (old.toc || []).join("\n") } : blank());
  }, [visible, id]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setErr("");
    const qty = parseInt(f.qty, 10) || 0;
    if (!f.id.trim() || !f.title.trim() || !f.author.trim()) return setErr("Vui lòng nhập mã sách, tên sách và tác giả.");
    if (!old && getBook(f.id.trim())) return setErr("Mã sách đã tồn tại.");
    if (old && qty < (old.borrowed || 0)) return setErr(`Số bản không thể nhỏ hơn số đang cho mượn (${old.borrowed}).`);
    const book = { id: f.id.trim(), title: f.title.trim(), author: f.author.trim(), publisher: f.publisher.trim(), course: f.course.trim(),
      year: parseInt(f.year, 10) || 0, pages: parseInt(f.pages, 10) || 0, qty, shelf: f.shelf.trim(), major: f.major, featured: !!f.featured,
      link: f.link.trim(), desc: f.desc.trim(), toc: String(f.toc || "").split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 40), borrowed: old ? old.borrowed || 0 : 0, addedAt: old ? old.addedAt || Date.now() : Date.now() };
    if (await run(() => Store.saveBook(book), old ? "Đã cập nhật sách." : "Đã thêm sách mới.")) onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={old ? "Sửa thông tin sách" : "Thêm sách mới"}>
      <Field label="Mã sách" value={f.id} onChangeText={set("id")} editable={!old} autoCapitalize="characters" />
      <Text style={s.label}>Chuyên ngành</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {[COMMON, ...MAJORS].map((m) => (
          <Tap key={m.id} onPress={() => set("major")(m.id)}>
            <View style={[s.mchip, f.major === m.id && { backgroundColor: m.color, borderColor: m.color }]}><Text style={{ fontSize: 12.5, fontWeight: "700", color: f.major === m.id ? "#fff" : C.muted }}>{m.name}</Text></View>
          </Tap>
        ))}
      </View>
      <Field label="Tên sách" value={f.title} onChangeText={set("title")} />
      <Field label="Tác giả" value={f.author} onChangeText={set("author")} />
      <Field label="Nhà xuất bản" value={f.publisher} onChangeText={set("publisher")} />
      <Field label="Môn học" value={f.course} onChangeText={set("course")} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Năm XB" value={f.year} onChangeText={set("year")} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Số trang" value={f.pages} onChangeText={set("pages")} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Số bản" value={f.qty} onChangeText={set("qty")} keyboardType="number-pad" /></View>
      </View>
      <Field label="Vị trí kệ" value={f.shelf} onChangeText={set("shelf")} />
      <Field label="Link thư viện số VHU" value={f.link} onChangeText={set("link")} autoCapitalize="none" placeholder="https://lib.vhu.edu.vn/..." />
      <Field label="Mô tả" value={f.desc} onChangeText={set("desc")} multiline style={{ minHeight: 80, textAlignVertical: "top" }} />
      <Field label="Nội dung chính (mỗi dòng một chương / chủ đề)" value={f.toc} onChangeText={set("toc")} multiline style={{ minHeight: 120, textAlignVertical: "top" }} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <Text style={s.label}>Hiển thị nổi bật</Text>
        <Switch value={!!f.featured} onChange={set("featured")} />
      </View>
      <ErrorText text={err} />
      <Btn title={old ? "Lưu thay đổi" : "Thêm sách"} onPress={save} />
    </Sheet>
  );
}

/* ================= NGƯỜI DÙNG & PHÂN QUYỀN ================= */
export function AdminUsers() {
  const { me, data, filter, refreshing, pull, run, ask } = useApp();
  const admin = isAdmin(me);
  const [tab, setTab] = useState(filter || (admin ? "all" : "waiting"));
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState(null);
  React.useEffect(() => { if (filter) setTab(filter); }, [filter]);
  const F = {
    all: () => true,
    waiting: (u) => u.role === "student" && !u.canBorrow && !u.locked,
    student: (u) => u.role === "student",
    staff: (u) => u.role !== "student",
    locked: (u) => u.locked
  };
  const tabs = admin
    ? [["all", "Tất cả"], ["waiting", "Chờ cấp quyền"], ["student", "Sinh viên"], ["staff", "Quản trị / Thủ thư"], ["locked", "Đã khoá"], ["logins", "Lịch sử đăng nhập"]]
    : [["waiting", "Chờ cấp quyền"], ["student", "Tất cả sinh viên"]]; // thủ thư: chỉ cấp quyền mượn
  const users = tab === "logins" ? [] : data.users.filter(F[tab]).filter((u) => !q || norm(`${u.name} ${u.mssv} ${u.email} ${u.contactEmail}`).includes(norm(q)))
    .sort((a, b) => (b.lastLogin || 0) - (a.lastLogin || 0));
  const logins = tab === "logins" ? data.logins.filter((g) => !q || norm(`${g.name} ${g.mssv} ${g.email}`).includes(norm(q))) : [];
  const waiting = data.users.filter(F.waiting);
  const grantAll = async () => {
    if (!waiting.length) return;
    if (await ask("Cấp quyền mượn hàng loạt?", `Cấp quyền mượn sách cho ${waiting.length} tài khoản đang chờ.`, "Cấp quyền"))
      run(async () => { for (const u of waiting) await Store.updateUser(u.id, { canBorrow: true }); }, `Đã cấp quyền cho ${waiting.length} tài khoản.`);
  };
  return (
    <View style={{ flex: 1 }}>
      <Header title={admin ? "Người dùng & phân quyền" : "Cấp quyền mượn sách"} subtitle={admin ? `${data.users.length} tài khoản · ${waiting.length} chờ cấp quyền` : `${data.users.filter(F.student).length} sinh viên · ${waiting.length} chờ cấp quyền`} right={<BellBtn />}>
        <TextInput value={q} onChangeText={setQ} placeholder="Tìm theo tên, MSSV, email..." placeholderTextColor={C.muted} style={s.searchInput} />
      </Header>
      <View style={{ paddingTop: 12 }}>
        <Chips value={tab} onChange={setTab} items={tabs.map(([v, l]) => ({ value: v, label: l, count: v === "logins" ? data.logins.length : data.users.filter(F[v]).length }))} />
      </View>
      {tab === "logins" ? (
        <FlatList data={logins} keyExtractor={(g) => g.id} contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
          ListHeaderComponent={<Text style={{ color: C.muted, marginBottom: 6 }}>Hôm nay: {data.logins.filter((g) => sod(g.at) === sod(Date.now())).length} lượt · 7 ngày: {new Set(data.logins.filter((g) => Date.now() - g.at < 7 * DAY).map((g) => g.uid)).size} người dùng</Text>}
          ListEmptyComponent={<Empty title="Chưa có lượt đăng nhập" />}
          renderItem={({ item, index }) => <LoginRowFull g={item} index={index} />} />
      ) : (
        <FlatList data={users} keyExtractor={(u) => u.id} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
          ListHeaderComponent={tab === "waiting" && waiting.length ? <Btn title={`Cấp quyền cho tất cả (${waiting.length})`} kind="success" onPress={grantAll} style={{ marginBottom: 6 }} /> : null}
          ListEmptyComponent={<Empty title="Không có người dùng" text="Không có tài khoản phù hợp bộ lọc." />}
          renderItem={({ item, index }) => <UserCard u={item} index={index} onOpen={() => setDetail(item.id)} />} />
      )}
      <UserSheet id={detail} onClose={() => setDetail(null)} />
    </View>
  );
}

function LoginRowFull({ g, index }) {
  return (
    <FadeIn index={index}>
      <View style={s.row}>
        <View style={s.avatar}><Text style={s.avatarT}>{initials(g.name)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "800", color: C.navy }}>{g.name}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5 }}>{g.mssv || g.email}</Text>
          <Text style={{ color: C.muted, fontSize: 12 }}>{g.platform} · {ROLES[g.role] ? ROLES[g.role].name : g.role}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: C.text }}>{ago(g.at)}</Text>
          <Text style={{ fontSize: 11, color: C.muted }}>{fmtTime(g.at)}</Text>
        </View>
      </View>
    </FadeIn>
  );
}

const isProtected = (u, me) => ADMIN_UIDS.includes(u.id) || u.id === me.id || (!isAdmin(me) && u.role !== "student");

function UserCard({ u, index, onOpen }) {
  const { me, data, run } = useApp();
  const prot = isProtected(u, me);
  const act = data.loans.filter((l) => l.userId === u.id && l.status === "borrowing");
  const ov = act.filter(isOverdue).length;
  const status = u.locked ? ["Đã khoá", C.red, "#FFEFEF"] : u.role === "student" && !u.canBorrow ? ["Chờ cấp quyền", C.amber, "#FFF4DB"] : ["Hoạt động", C.green, "#E7F7EF"];
  return (
    <FadeIn index={index}>
      <Tap onPress={onOpen} scale={0.98}>
        <Card style={{ padding: 14 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <View style={s.avatar}><Text style={s.avatarT}>{initials(u.name)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", color: C.navy }}>{u.name}</Text>
              <Text style={{ color: C.muted, fontSize: 12.5 }}>{u.role === "student" ? `MSSV ${u.mssv}${u.major ? " · " + majorOf(u.major).short : ""}` : u.email}</Text>
            </View>
            <Tag text={status[0]} color={status[1]} bg={status[2]} />
          </View>
          <View style={s.urow}>
            <View style={{ flex: 1 }}>
              <Text style={s.small}>Vai trò</Text>
              <Text style={{ fontWeight: "700", color: C.text }}>{ROLES[u.role].name}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.small}>Đăng nhập</Text>
              <Text style={{ fontWeight: "700", color: C.text }}>{u.lastLogin ? ago(u.lastLogin) : "Chưa"}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={s.small}>Quyền mượn</Text>
              <Switch value={!!u.canBorrow} disabled={prot}
                onChange={(v) => run(() => Store.updateUser(u.id, { canBorrow: v }), v ? `Đã cấp quyền mượn cho ${u.name}.` : `Đã thu hồi quyền mượn của ${u.name}.`)} />
            </View>
          </View>
          {(act.length > 0 || ov > 0) && <Text style={{ fontSize: 12.5, color: ov ? C.red : C.muted, marginTop: 8 }}>{act.length} sách đang mượn{ov ? ` · ${ov} quá hạn` : ""}</Text>}
        </Card>
      </Tap>
    </FadeIn>
  );
}

function UserSheet({ id, onClose }) {
  const { me, data, run, ask } = useApp();
  const u = id ? data.users.find((x) => x.id === id) : null;
  if (!u) return <Sheet visible={false} onClose={onClose} title="" />;
  const prot = isProtected(u, me);
  const loans = data.loans.filter((l) => l.userId === u.id).sort((a, b) => b.requestDate - a.requestDate);
  const setRole = (role) => run(() => Store.updateUser(u.id, { role, ...(role !== "student" ? { canBorrow: true } : {}) }), `${u.name} → ${ROLES[role].name}.`);
  const lock = async () => {
    if (await ask(u.locked ? "Mở khoá tài khoản?" : "Khoá tài khoản?", u.locked ? `${u.name} sẽ đăng nhập lại được.` : `${u.name} sẽ không đăng nhập được nữa.`, u.locked ? "Mở khoá" : "Khoá", !u.locked))
      run(() => Store.updateUser(u.id, { locked: !u.locked }), u.locked ? "Đã mở khoá." : "Đã khoá tài khoản.");
  };
  return (
    <Sheet visible={!!id} onClose={onClose} title={u.name}>
      <View style={s.infoBox}>
        {[[u.role === "student" ? "MSSV" : "Email", u.role === "student" ? u.mssv : u.email], ["Ngành", u.major ? majorOf(u.major).name : "—"], ["Email liên hệ", u.contactEmail || "—"],
          ["Điện thoại", u.phone || "—"], ["Đăng nhập gần nhất", u.lastLogin ? fmtTime(u.lastLogin) : "Chưa đăng nhập"], ["Số lần đăng nhập", String(u.loginCount || 0)]].map(([k, v]) => (
          <View key={k} style={s.infoRow}><Text style={{ color: C.muted }}>{k}</Text><Text style={{ fontWeight: "700", color: C.text, flexShrink: 1, textAlign: "right" }}>{v}</Text></View>
        ))}
      </View>
      {isAdmin(me) && <>
      <Text style={[s.label, { marginTop: 16 }]}>Phân quyền</Text>
      {prot && <Text style={{ color: C.muted, fontSize: 12.5, marginBottom: 8 }}>Tài khoản quản trị chính – không thể đổi quyền.</Text>}
      <View style={{ gap: 8 }}>
        {Object.entries(ROLES).map(([k, r]) => (
          <Tap key={k} onPress={() => !prot && u.role !== k && setRole(k)} disabled={prot}>
            <View style={[s.option, u.role === k && { borderColor: C.blue, backgroundColor: C.sky }]}>
              <View style={[s.radio, u.role === k && { borderColor: C.blue }]}>{u.role === k && <View style={[s.radioDot, { backgroundColor: C.blue }]} />}</View>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: C.navy }}>{r.name}</Text><Text style={{ color: C.muted, fontSize: 12.5 }}>{r.desc}</Text></View>
            </View>
          </Tap>
        ))}
      </View>
      </>}
      <View style={[s.infoRow, { marginTop: 14, borderBottomWidth: 0 }]}>
        <Text style={{ fontWeight: "700", color: C.navy }}>Quyền mượn sách</Text>
        <Switch value={!!u.canBorrow} disabled={prot} onChange={(v) => run(() => Store.updateUser(u.id, { canBorrow: v }), v ? "Đã cấp quyền mượn." : "Đã thu hồi quyền mượn.")} />
      </View>
      {!prot && isAdmin(me) && <Btn title={u.locked ? "Mở khoá tài khoản" : "Khoá tài khoản"} kind={u.locked ? "success" : "danger"} onPress={lock} style={{ marginTop: 8 }} />}
      <Text style={[s.label, { marginTop: 20 }]}>Phiếu mượn ({loans.length})</Text>
      <View style={{ gap: 10 }}>{loans.length ? loans.map((l, i) => <LoanCard key={l.id} loan={l} index={i} />) : <Text style={{ color: C.muted }}>Chưa có phiếu mượn.</Text>}</View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 16, marginTop: 16 },
  todo: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line },
  num: { minWidth: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  numT: { color: "#fff", fontWeight: "800", fontSize: 17 },
  track: { flex: 1, height: 12, backgroundColor: C.sky, borderRadius: 8, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 8 },
  link: { color: C.blue, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line },
  avatar: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.blue, alignItems: "center", justifyContent: "center" },
  avatarT: { color: "#fff", fontWeight: "800", fontSize: 16 },
  searchInput: { marginTop: 14, backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: C.text },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  label: { fontSize: 13, fontWeight: "700", color: C.navy, marginBottom: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: "#fff" },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.red },
  mchip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.sky2 },
  urow: { flexDirection: "row", alignItems: "center", marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, gap: 8 },
  small: { color: C.muted, fontSize: 11.5, marginBottom: 3 },
  infoBox: { backgroundColor: C.sky2, borderRadius: 14, paddingHorizontal: 14 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line }
});
