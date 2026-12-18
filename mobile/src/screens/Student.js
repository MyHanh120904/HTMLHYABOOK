import React, { useMemo, useState } from "react";
import { FlatList, Linking, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "../ctx";
import { BookCover, Btn, Card, Chips, Empty, ErrorText, FadeIn, Field, Header, Notice, Section, Sheet, Stat, Tag, Tap } from "../ui";
import { C, DAY, daysBetween, fmtDate, fmtTime, majorOf, money, norm, shade, shadow, sod, weekday } from "../theme";
import { LANGS, MAJORS, RULES, VHU_LIB_URL, langOf } from "../shared";
import { Store } from "../store";
import { availTag, available, booksOfMajor, fineDue, fineOf, pts, isActive, isOverdue, isStaff, loanStatus } from "../logic";

export function BellBtn() {
  const { notifs, openNotifs } = useApp();
  return (
    <Tap onPress={openNotifs}>
      <View style={s.bell}>
        <Text style={{ color: "#fff", fontSize: 13, fontWeight: "800" }}>Thông báo</Text>
        {notifs.length > 0 && <View style={s.bellCount}><Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{notifs.length}</Text></View>}
      </View>
    </Tap>
  );
}

export function BookCard({ book, index, width }) {
  const { openBook } = useApp();
  const t = availTag(book);
  return (
    <FadeIn index={index} style={{ width }}>
      <Tap onPress={() => openBook(book.id)} style={s.book}>
        <BookCover book={book} />
        <View style={{ padding: 10 }}>
          <Text style={s.bookTitle} numberOfLines={2}>{book.title}</Text>
          <Text style={s.bookAuthor} numberOfLines={1}>{book.author}</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
            <Tag text={t.text} color={t.color} bg={t.bg} />
            <Text style={{ color: C.muted, fontSize: 11 }}>{langOf(book) === "vi" ? "Tiếng Việt" : "Tiếng Anh"}</Text>
          </View>
        </View>
      </Tap>
    </FadeIn>
  );
}

function Shelf({ books }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
      {books.map((b, i) => <BookCard key={b.id} book={b} index={i} width={150} />)}
    </ScrollView>
  );
}

/* ================= TRANG CHỦ ================= */
export function Home() {
  const { me, data, refreshing, pull, go } = useApp();
  const borrowing = data.loans.filter((l) => l.status === "borrowing");
  const overdue = borrowing.filter(isOverdue);
  const dueSoon = borrowing.filter((l) => !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays);
  const common = data.books.filter((b) => b.major === "all");
  const mine = me.major ? data.books.filter((b) => b.major === me.major) : [];
  const featured = data.books.filter((b) => b.featured);
  const first = me.name.split(" ").slice(-1)[0];
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />} contentContainerStyle={{ paddingBottom: 120 }}>
      <Header title={`Xin chào, ${first}!`} subtitle={`MSSV ${me.mssv} · ${me.major ? majorOf(me.major).name : "Sinh viên"}`} right={<BellBtn />}>
        <Tap onPress={() => go("books")} scale={0.98}>
          <View style={s.search}><Text style={{ color: C.muted }}>Tìm sách, tác giả, môn học...</Text></View>
        </Tap>
      </Header>
      {!me.canBorrow && <Notice kind="warn" text="Tài khoản đang chờ thư viện cấp quyền mượn sách. Bạn vẫn xem được kho sách." />}
      {overdue.length > 0 && <Notice kind="danger" text={`Bạn có ${overdue.length} sách quá hạn. Vui lòng trả sớm, quá hạn bị trừ ${pts(RULES.penaltyPoints)} rèn luyện.`} />}
      {dueSoon.length > 0 && <Notice kind="warn" text={`Có ${dueSoon.length} sách sắp đến hạn trả.`} />}

      <View style={s.stats}>
        <Stat label="Đang mượn" value={borrowing.length} color={C.blue} index={0} />
        <Stat label="Chờ duyệt" value={data.loans.filter((l) => l.status === "pending").length} color="#F5A524" index={1} />
        <Stat label="Đã trả" value={data.loans.filter((l) => l.status === "returned").length} color={C.green} index={2} />
        <Stat label="Quá hạn" value={overdue.length} color={C.red} index={3} />
      </View>

      <Section title="5 chuyên ngành">
        <View style={s.majors}>
          {MAJORS.map((m, i) => (
            <FadeIn key={m.id} index={i} style={{ flexBasis: "47%", flexGrow: 1 }}>
              <Tap onPress={() => go("books", m.id)}>
                <LinearGradient colors={[m.color, shade(m.color, -45)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.major}>
                  <View style={s.majorRing} />
                  <Text style={s.majorCode}>{m.short}</Text>
                  <Text style={s.majorName}>{m.name}</Text>
                  <Text style={s.majorCount}>{booksOfMajor(data.books, m.id).length} đầu sách</Text>
                </LinearGradient>
              </Tap>
            </FadeIn>
          ))}
        </View>
      </Section>

      {common.length > 0 && <Section title="Môn bắt buộc chung" right={<Tag text="Cả 5 ngành" color="#fff" bg={C.navy} dot={false} />}><Shelf books={common} /></Section>}
      {mine.length > 0 && <Section title={`Dành cho ngành ${majorOf(me.major).short}`} right={<Text style={s.link} onPress={() => go("books", me.major)}>Xem thêm</Text>}><Shelf books={mine} /></Section>}
      <Section title="Giáo trình nổi bật"><Shelf books={featured} /></Section>
    </ScrollView>
  );
}

/* ================= KHO SÁCH ================= */
export function Books() {
  const { data, filter, refreshing, pull, width } = useApp();
  const [major, setMajor] = useState(filter || "all");
  const [q, setQ] = useState("");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [lang, setLang] = useState("all");
  React.useEffect(() => { if (filter) setMajor(filter); }, [filter]);
  const list = useMemo(() => {
    const k = norm(q);
    return booksOfMajor(data.books, major)
      .filter((b) => (!k || norm(`${b.title} ${b.author} ${b.course} ${b.id}`).includes(k)) && (!onlyAvail || available(b) > 0) && (lang === "all" || langOf(b) === lang))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [data.books, major, q, onlyAvail, lang]);
  const colW = (Math.min(width, 700) - 16 * 2 - 12) / 2;
  return (
    <View style={{ flex: 1 }}>
      <Header title="Kho sách" subtitle={`${major === "all" ? "Tất cả ngành" : majorOf(major).name} · ${list.length} đầu sách`} right={<BellBtn />}>
        <TextInput value={q} onChangeText={setQ} placeholder="Tìm theo tên sách, tác giả, môn học..." placeholderTextColor={C.muted} style={s.searchInput} />
      </Header>
      <View style={{ paddingTop: 12 }}>
        <Chips value={major} onChange={setMajor} items={[{ value: "all", label: "Tất cả", count: data.books.length }, ...MAJORS.map((m) => ({ value: m.id, label: m.name, count: booksOfMajor(data.books, m.id).length }))]} />
        <View style={{ height: 8 }} />
        <Chips value={lang} onChange={setLang} items={[{ value: "all", label: "Mọi ngôn ngữ" }, ...LANGS.map((l) => ({ value: l.id, label: l.name }))]} />
        <Tap onPress={() => setOnlyAvail(!onlyAvail)} style={{ alignSelf: "flex-start", marginLeft: 16, marginTop: 8 }}>
          <View style={[s.toggle, onlyAvail && { backgroundColor: C.sky, borderColor: C.blue }]}>
            <View style={[s.box, onlyAvail && { backgroundColor: C.blue, borderColor: C.blue }]}>{onlyAvail && <Text style={{ color: "#fff", fontSize: 10 }}>✓</Text>}</View>
            <Text style={{ fontSize: 13, fontWeight: "600", color: onlyAvail ? C.blue : C.muted }}>Chỉ sách còn</Text>
          </View>
        </Tap>
      </View>
      <FlatList
        data={list} key={"grid"} numColumns={2} keyExtractor={(b) => b.id}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }} contentContainerStyle={{ gap: 12, paddingTop: 12, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}
        renderItem={({ item, index }) => <BookCard book={item} index={index} width={colW} />}
        ListEmptyComponent={<Empty title="Không tìm thấy sách" text="Thử từ khoá khác hoặc chọn ngành khác." />}
      />
    </View>
  );
}

/* ================= PHIẾU MƯỢN CỦA TÔI ================= */
export function MyLoans() {
  const { data, refreshing, pull, run, ask, go } = useApp();
  const mine = [...data.loans].sort((a, b) => b.requestDate - a.requestDate);
  const groups = [
    ["Đang mượn", mine.filter((l) => l.status === "borrowing")],
    ["Chờ duyệt", mine.filter((l) => l.status === "pending")],
    ["Lịch sử", mine.filter((l) => ["returned", "rejected", "cancelled"].includes(l.status))]
  ].filter((g) => g[1].length);
  const fine = mine.filter((l) => fineDue(l) || isOverdue(l)).reduce((x, l) => x + fineOf(l), 0);
  const cancel = async (l) => {
    if (await ask("Huỷ yêu cầu mượn?", `Huỷ yêu cầu mượn “${l.bookTitle}”.`, "Huỷ yêu cầu", true))
      run(() => Store.updateLoan(l.id, { status: "cancelled", updatedAt: Date.now() }), "Đã huỷ yêu cầu.");
  };
  let idx = 0;
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />} contentContainerStyle={{ paddingBottom: 120 }}>
      <Header title="Phiếu mượn của tôi" subtitle={`${mine.length} phiếu · tối đa ${RULES.maxBooks} cuốn cùng lúc`} right={<BellBtn />} />
      <Notice text={`Bạn tự chọn ngày nhận và ngày trả (tối đa ${RULES.maxDays} ngày). Thư viện nhắc trước hạn ${RULES.dueSoonDays} ngày. Mang thẻ sinh viên khi nhận sách. Trả quá hạn bị trừ ${pts(RULES.penaltyPoints)} rèn luyện mỗi phiếu.${fine ? `\nBạn đang bị trừ: ${pts(fine)} rèn luyện.` : ""}`} />
      {mine.length === 0 && <Empty title="Bạn chưa có phiếu mượn" text="Chọn sách trong kho và bấm “Đăng ký mượn”." action={<Btn title="Đến kho sách" onPress={() => go("books")} />} />}
      {groups.map(([title, list]) => (
        <Section key={title} title={`${title} (${list.length})`}>
          <View style={{ paddingHorizontal: 16, gap: 12 }}>
            {list.map((l) => <LoanCard key={l.id} loan={l} index={idx++} onCancel={() => cancel(l)} />)}
          </View>
        </Section>
      ))}
    </ScrollView>
  );
}

export function LoanCard({ loan: l, index, onCancel, admin }) {
  const { getBook, openBook } = useApp();
  const b = getBook(l.bookId);
  const st = loanStatus(l);
  const left = daysBetween(Date.now(), l.dueDate);
  const total = Math.max(1, l.dueDate - l.borrowDate);
  const used = Math.min(1, Math.max(0.04, (Date.now() - l.borrowDate) / total));
  return (
    <FadeIn index={index}>
      <Card style={{ padding: 14 }}>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Tap onPress={() => b && openBook(b.id)}><BookCover book={b} size="sm" /></Tap>
          <View style={{ flex: 1 }}>
            <Text style={s.loanTitle} numberOfLines={2}>{l.bookTitle}</Text>
            {admin ? <Text style={s.meta}>{l.userName} · {l.mssv}{l.phone ? " · " + l.phone : ""}</Text>
              : <Text style={s.meta}>{b ? `${b.author}${b.shelf ? " · Kệ " + b.shelf : ""}` : ""}</Text>}
            <View style={{ marginTop: 6 }}><Tag text={st.text} color={st.color} bg={st.bg} /></View>
          </View>
        </View>
        <View style={s.dates}>
          <View style={{ flex: 1 }}><Text style={s.dLabel}>Ngày nhận</Text><Text style={s.dVal}>{fmtDate(l.borrowDate)}</Text></View>
          <View style={{ flex: 1 }}><Text style={s.dLabel}>{l.status === "returned" ? "Đã trả" : "Hạn trả"}</Text><Text style={s.dVal}>{fmtDate(l.status === "returned" ? l.returnedAt : l.dueDate)}</Text></View>
          <View style={{ flex: 1.1 }}>
            <Text style={s.dLabel}>{l.status === "borrowing" ? "Còn lại" : "Gửi lúc"}</Text>
            {l.status === "borrowing"
              ? <Text style={[s.dVal, { color: left < 0 ? C.red : left <= RULES.dueSoonDays ? C.amber : C.text }]}>{left < 0 ? `Trễ ${-left} ngày` : left === 0 ? "Hôm nay" : `${left} ngày`}</Text>
              : <Text style={s.dVal}>{fmtTime(l.requestDate).slice(0, 11)}</Text>}
          </View>
        </View>
        {l.status === "borrowing" && (
          <View style={s.progress}><View style={[s.progressFill, { width: `${used * 100}%`, backgroundColor: left < 0 ? C.red : left <= RULES.dueSoonDays ? "#F5A524" : C.blue }]} /></View>
        )}
        {l.status === "borrowing" && fineOf(l) > 0 && <Text style={{ color: C.red, fontSize: 12.5, marginTop: 6 }}>Quá hạn: trừ {pts(fineOf(l))} rèn luyện</Text>}
        {l.status === "returned" && fineOf(l) > 0 && <Text style={{ color: l.penaltyDone ? C.green : C.red, fontSize: 12.5, marginTop: 6 }}>Trừ {pts(fineOf(l))} rèn luyện · {l.penaltyDone ? "đã ghi nhận" : "chờ ghi nhận"}</Text>}
        {l.note ? <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 6 }}>{l.status === "rejected" ? "Lý do: " : "Ghi chú: "}{l.note}</Text> : null}
        {onCancel && l.status === "pending" && <Btn title="Huỷ yêu cầu" kind="ghost" small onPress={onCancel} style={{ marginTop: 10, alignSelf: "flex-start" }} />}
      </Card>
    </FadeIn>
  );
}

/* ================= CHI TIẾT SÁCH ================= */
export function BookSheet({ id, onClose }) {
  const { me, data, getBook, startBorrow, editBook } = useApp();
  const b = id ? getBook(id) : null;
  if (!b) return <Sheet visible={false} onClose={onClose} title="" />;
  const m = majorOf(b.major);
  const a = available(b);
  const t = availTag(b);
  const mine = data.loans.find((l) => l.userId === me.id && l.bookId === b.id && isActive(l));
  let main;
  if (isStaff(me)) main = <Btn title="Sửa thông tin sách" onPress={() => { onClose(); editBook(b.id); }} />;
  else if (!me.canBorrow) main = <Btn title="Tài khoản chưa được cấp quyền mượn" kind="ghost" disabled />;
  else if (mine) main = <Btn title={mine.status === "pending" ? "Đang chờ duyệt" : "Bạn đang mượn sách này"} kind="ghost" disabled />;
  else if (a === 0) main = <Btn title="Tạm hết sách" kind="ghost" disabled />;
  else main = <Btn title="Đăng ký mượn" onPress={() => { onClose(); startBorrow(b.id); }} />;
  return (
    <Sheet visible={!!id} onClose={onClose} title="Chi tiết sách">
      <View style={{ alignItems: "center", marginBottom: 14 }}><BookCover book={b} size="lg" /></View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Tag text={b.major === "all" ? "Bắt buộc chung · 5 ngành" : m.name} />
        <Tag text={t.text} color={t.color} bg={t.bg} />
      </View>
      <Text style={s.dTitle}>{b.title}</Text>
      <Text style={{ color: C.muted, marginBottom: 8 }}>{b.author}</Text>
      <Text style={{ color: C.text, lineHeight: 20 }}>{b.desc}</Text>
      <View style={s.metaGrid}>
        {[["Môn học", b.course], ["Nhà xuất bản", b.publisher], ["Ngôn ngữ", langOf(b) === "vi" ? "Tiếng Việt" : "Tiếng Anh"], ["Năm xuất bản", b.year || ""], ["Số trang", b.pages || ""], ["Mã sách · Kệ", `${b.id} · ${b.shelf || "—"}`], ["Còn / Tổng", `${a} / ${b.qty}`]].map(([k, v]) => (
          <View key={k} style={{ width: "50%", paddingVertical: 6, paddingRight: 8 }}>
            <Text style={s.dLabel}>{k}</Text><Text style={{ fontWeight: "700", color: C.text, fontSize: 13.5 }}>{v || "—"}</Text>
          </View>
        ))}
      </View>
      {Array.isArray(b.toc) && b.toc.length > 0 && (
        <View style={s.toc}>
          <Text style={{ fontWeight: "800", color: C.navy, marginBottom: 6 }}>Nội dung chính</Text>
          {b.toc.map((t, i) => (
            <Text key={i} style={{ color: C.text, fontSize: 13.5, lineHeight: 20 }}>{i + 1}. {t}</Text>
          ))}
        </View>
      )}
      <View style={{ gap: 10, marginTop: 6 }}>
        {main}
        <Btn title={/^https:\/\//i.test(b.link || "") ? "Đọc bản điện tử (lib.vhu.edu.vn)" : "Tra cứu tại lib.vhu.edu.vn"} kind="outline" onPress={() => Linking.openURL(/^https:\/\//i.test(b.link || "") ? b.link : VHU_LIB_URL)} />
      </View>
    </Sheet>
  );
}

/* ================= ĐĂNG KÝ MƯỢN ================= */
export function BorrowSheet({ id, onClose }) {
  const { me, getBook, data, run } = useApp();
  const b = id ? getBook(id) : null;
  const today = sod(Date.now()) + 12 * 3600e3;
  const [from, setFrom] = useState(today);
  const [days, setDays] = useState(RULES.maxDays);
  const [phone, setPhone] = useState(me.phone || "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  React.useEffect(() => { if (id) { setFrom(today); setDays(RULES.maxDays); setErr(""); setNote(""); setPhone(me.phone || ""); } }, [id]);
  if (!b) return <Sheet visible={false} onClose={onClose} title="" />;
  const due = from + days * DAY;
  const pickDays = Array.from({ length: RULES.maxPickupDays + 1 }, (_, i) => today + i * DAY);
  const submit = async () => {
    setErr("");
    const active = data.loans.filter((l) => l.userId === me.id && isActive(l)).length;
    if (active >= RULES.maxBooks) return setErr(`Bạn đã có ${active}/${RULES.maxBooks} phiếu đang mượn hoặc chờ duyệt.`);
    if (!phone.trim()) return setErr("Vui lòng nhập số điện thoại liên hệ.");
    setBusy(true);
    const ok = await run(() => Store.createLoan({
      bookId: b.id, bookTitle: b.title, userId: me.id, userName: me.name, mssv: me.mssv, phone: phone.trim(), note: note.trim(),
      status: "pending", requestDate: Date.now(), borrowDate: from, dueDate: due, updatedAt: Date.now()
    }), "Đã gửi yêu cầu mượn!");
    setBusy(false);
    if (ok) onClose(true);
  };
  return (
    <Sheet visible={!!id} onClose={() => onClose(false)} title="Đăng ký mượn sách">
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 16, alignItems: "center" }}>
        <BookCover book={b} size="sm" />
        <View style={{ flex: 1 }}><Text style={s.loanTitle} numberOfLines={2}>{b.title}</Text><Text style={s.meta}>Kệ {b.shelf || "—"} · còn {available(b)} bản</Text></View>
      </View>

      <Text style={s.label}>Ngày nhận sách</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
        {pickDays.map((d, i) => {
          const on = sod(d) === sod(from);
          return (
            <Tap key={d} onPress={() => setFrom(d)}>
              <View style={[s.day, on && s.dayOn]}>
                <Text style={[s.dayW, on && { color: "#fff" }]}>{i === 0 ? "Hôm nay" : weekday(d)}</Text>
                <Text style={[s.dayN, on && { color: "#fff" }]}>{new Date(d).getDate()}</Text>
                <Text style={[s.dayW, on && { color: "rgba(255,255,255,0.8)" }]}>Th{new Date(d).getMonth() + 1}</Text>
              </View>
            </Tap>
          );
        })}
      </ScrollView>

      <Text style={[s.label, { marginTop: 16 }]}>Số ngày mượn</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Tap onPress={() => setDays(Math.max(1, days - 1))}><View style={s.step}><Text style={s.stepT}>−</Text></View></Tap>
        <Text style={{ fontSize: 22, fontWeight: "800", color: C.navy, minWidth: 40, textAlign: "center" }}>{days}</Text>
        <Tap onPress={() => setDays(Math.min(RULES.maxDays, days + 1))}><View style={s.step}><Text style={s.stepT}>+</Text></View></Tap>
        <View style={{ flexDirection: "row", gap: 6, marginLeft: "auto" }}>
          {[3, 7, 14].map((n) => <Tap key={n} onPress={() => setDays(n)}><View style={[s.quick, days === n && { backgroundColor: C.blue }]}><Text style={{ fontSize: 12, fontWeight: "700", color: days === n ? "#fff" : C.muted }}>{n}N</Text></View></Tap>)}
        </View>
      </View>
      <View style={s.summary}>
        <View style={{ flex: 1 }}><Text style={s.dLabel}>Nhận sách</Text><Text style={s.sumVal}>{fmtDate(from)}</Text></View>
        <Text style={{ color: C.blue, fontSize: 18 }}>→</Text>
        <View style={{ flex: 1, alignItems: "flex-end" }}><Text style={s.dLabel}>Trả sách</Text><Text style={s.sumVal}>{fmtDate(due)}</Text></View>
      </View>

      <Field label="Số điện thoại liên hệ" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Ghi chú cho thư viện (không bắt buộc)" value={note} onChangeText={setNote} placeholder="VD: em nhận buổi chiều" />
      <ErrorText text={err} />
      <Text style={{ color: C.muted, fontSize: 12, marginBottom: 12 }}>Tối đa {RULES.maxDays} ngày · Quá hạn trừ {pts(RULES.penaltyPoints)} rèn luyện · Nhắc trước hạn {RULES.dueSoonDays} ngày.</Text>
      <Btn title="Gửi yêu cầu mượn" onPress={submit} loading={busy} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  bell: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" },
  bellCount: { backgroundColor: C.red, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 5, alignItems: "center", justifyContent: "center" },
  search: { marginTop: 14, backgroundColor: "rgba(255,255,255,0.96)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  searchInput: { marginTop: 14, backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: C.text },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 16, marginTop: 16 },
  majors: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 16 },
  major: { borderRadius: 18, padding: 14, minHeight: 112, justifyContent: "space-between", overflow: "hidden" },
  majorRing: { position: "absolute", width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.13)", right: -40, bottom: -45 },
  majorCode: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  majorName: { color: "#fff", fontSize: 15, fontWeight: "800", marginTop: 14 },
  majorCount: { color: "rgba(255,255,255,0.85)", fontSize: 12 },
  link: { color: C.blue, fontWeight: "700" },
  book: { backgroundColor: "#fff", borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: C.line, ...shadow },
  bookTitle: { fontWeight: "800", fontSize: 13.5, color: C.navy, lineHeight: 18, minHeight: 36 },
  bookAuthor: { color: C.muted, fontSize: 12, marginTop: 2 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: C.line, backgroundColor: "#fff" },
  box: { width: 16, height: 16, borderRadius: 5, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  loanTitle: { fontWeight: "800", color: C.navy, fontSize: 14.5, lineHeight: 19 },
  meta: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  dates: { flexDirection: "row", marginTop: 12, backgroundColor: C.sky2, borderRadius: 12, padding: 10 },
  dLabel: { color: C.muted, fontSize: 11.5 },
  dVal: { color: C.text, fontWeight: "700", fontSize: 13.5, marginTop: 1 },
  progress: { height: 6, backgroundColor: C.sky, borderRadius: 6, marginTop: 10, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 6 },
  dTitle: { fontSize: 20, fontWeight: "800", color: C.navy, marginTop: 10, lineHeight: 26 },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", backgroundColor: C.sky2, borderRadius: 14, padding: 12, marginVertical: 14 },
  toc: { borderWidth: 1, borderColor: C.sky2, borderRadius: 14, padding: 12, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "700", color: C.navy, marginBottom: 8 },
  day: { width: 64, paddingVertical: 10, borderRadius: 14, alignItems: "center", backgroundColor: C.sky2, borderWidth: 1.5, borderColor: C.line },
  dayOn: { backgroundColor: C.blue, borderColor: C.blue },
  dayW: { fontSize: 11, color: C.muted, fontWeight: "600" },
  dayN: { fontSize: 20, fontWeight: "800", color: C.navy },
  step: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.sky, alignItems: "center", justifyContent: "center" },
  stepT: { fontSize: 22, color: C.blue, fontWeight: "700" },
  quick: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: C.sky2, borderWidth: 1, borderColor: C.line },
  summary: { flexDirection: "row", alignItems: "center", backgroundColor: C.sky, borderRadius: 14, padding: 14, marginVertical: 16, gap: 10 },
  sumVal: { fontSize: 17, fontWeight: "800", color: C.navy }
});
