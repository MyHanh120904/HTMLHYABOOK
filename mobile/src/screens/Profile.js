import React, { useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useApp } from "../ctx";
import { Btn, Card, ErrorText, FadeIn, Field, Header, Section, Sheet, Tag, Tap } from "../ui";
import { C, fmtTime, initials, majorOf } from "../theme";
import { MAJORS, ROLES, SEED_BOOKS, VHU_LIB_URL } from "../shared";
import { Store } from "../store";
import { isAdmin } from "../logic";
import { BellBtn } from "./Student";

export default function Profile() {
  const { me, data, run, ask, logout, reload } = useApp();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({});
  const [pw, setPw] = useState({ old: "", nw: "" });
  const [pwErr, setPwErr] = useState("");
  const student = me.role === "student";
  const rows = student
    ? [["MSSV (tên đăng nhập)", me.mssv], ["Ngành", me.major ? majorOf(me.major).name : "—"], ["Email liên hệ", me.contactEmail || "—"], ["Điện thoại", me.phone || "—"],
       ["Số phiếu mượn", String(data.loans.length)], ["Đăng nhập gần nhất", me.lastLogin ? fmtTime(me.lastLogin) : "—"]]
    : [["Email đăng nhập", me.email], ["Điện thoại", me.phone || "—"], ["Đăng nhập gần nhất", me.lastLogin ? fmtTime(me.lastLogin) : "—"]];

  const changePw = async () => {
    setPwErr("");
    if (pw.nw.length < 6) return setPwErr("Mật khẩu mới phải có ít nhất 6 ký tự.");
    if (await run(() => Store.changePassword(me.id, pw.old, pw.nw), "Đã đổi mật khẩu.", false)) setPw({ old: "", nw: "" });
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <Header title="Tài khoản" subtitle={ROLES[me.role].name} right={<BellBtn />} />
      <FadeIn>
        <Card style={{ margin: 16, marginBottom: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 10 }}>
            <View style={s.avatar}><Text style={{ color: "#fff", fontSize: 26, fontWeight: "800" }}>{initials(me.name)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: "800", color: C.navy }}>{me.name}</Text>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                <Tag text={ROLES[me.role].name} color={student ? C.blue : "#fff"} bg={student ? C.sky : C.navy} dot={false} />
                {student && <Tag text={me.canBorrow ? "Đã cấp quyền mượn" : "Chờ cấp quyền"} color={me.canBorrow ? C.green : C.amber} bg={me.canBorrow ? "#E7F7EF" : "#FFF4DB"} />}
              </View>
            </View>
          </View>
          {rows.map(([k, v]) => <View key={k} style={s.row}><Text style={{ color: C.muted }}>{k}</Text><Text style={s.val}>{v}</Text></View>)}
          <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
            <Btn title="Sửa thông tin" kind="outline" style={{ flex: 1 }} onPress={() => { setF({ name: me.name, phone: me.phone || "", contactEmail: me.contactEmail || "", major: me.major || "cnpm" }); setEdit(true); }} />
            <Btn title="Đăng xuất" kind="danger" style={{ flex: 1 }} onPress={async () => { if (await ask("Đăng xuất?", "Bạn có chắc muốn đăng xuất?", "Đăng xuất", true)) logout(); }} />
          </View>
        </Card>
      </FadeIn>

      <Section title="Đổi mật khẩu">
        <FadeIn index={1}>
          <Card style={{ marginHorizontal: 16 }}>
            <Field label="Mật khẩu hiện tại" value={pw.old} onChangeText={(v) => setPw({ ...pw, old: v })} secureTextEntry />
            <Field label="Mật khẩu mới" value={pw.nw} onChangeText={(v) => setPw({ ...pw, nw: v })} secureTextEntry />
            <ErrorText text={pwErr} />
            <Btn title="Cập nhật mật khẩu" onPress={changePw} />
          </Card>
        </FadeIn>
      </Section>

      <Section title="Hệ thống">
        <FadeIn index={2}>
          <Card style={{ marginHorizontal: 16 }}>
            <View style={s.row}><Text style={{ color: C.muted }}>Chế độ dữ liệu</Text><Text style={s.val}>{Store.mode === "firebase" ? "Firebase (dùng chung)" : "Demo (trên máy)"}</Text></View>
            <Tap onPress={() => Linking.openURL(VHU_LIB_URL)}>
              <View style={[s.row, { borderBottomWidth: 0 }]}><Text style={{ color: C.muted }}>Thư viện số VHU</Text><Text style={[s.val, { color: C.blue }]}>lib.vhu.edu.vn ↗</Text></View>
            </Tap>
            {isAdmin(me) && Store.mode === "firebase" && data.books.length === 0 && (
              <Btn title={`Nạp ${SEED_BOOKS.length} sách mẫu vào Firebase`} style={{ marginTop: 10 }} onPress={() => run(() => Store.seedBooks(), "Đã nạp sách mẫu.")} />
            )}
            {isAdmin(me) && Store.mode === "local" && (
              <Btn title="Khôi phục dữ liệu demo" kind="danger" style={{ marginTop: 10 }}
                onPress={async () => { if (await ask("Khôi phục dữ liệu demo?", "Mọi thay đổi sẽ bị xoá.", "Khôi phục", true)) run(() => Store.resetDemo(), "Đã khôi phục dữ liệu demo."); }} />
            )}
          </Card>
        </FadeIn>
      </Section>

      <Sheet visible={edit} onClose={() => setEdit(false)} title="Sửa thông tin cá nhân">
        <Field label="Họ và tên" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        {student && (
          <>
            <Text style={s.label}>Ngành</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {MAJORS.map((m) => (
                <Tap key={m.id} onPress={() => setF({ ...f, major: m.id })}>
                  <View style={[s.chip, f.major === m.id && { backgroundColor: m.color, borderColor: m.color }]}><Text style={{ fontSize: 12.5, fontWeight: "700", color: f.major === m.id ? "#fff" : C.muted }}>{m.name}</Text></View>
                </Tap>
              ))}
            </View>
            <Field label="Email liên hệ" value={f.contactEmail} onChangeText={(v) => setF({ ...f, contactEmail: v })} keyboardType="email-address" autoCapitalize="none" />
          </>
        )}
        <Field label="Điện thoại" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />
        <Btn title="Lưu" onPress={async () => {
          const patch = student ? f : { name: f.name, phone: f.phone };
          if (await run(() => Store.updateUser(me.id, patch), "Đã cập nhật thông tin.")) setEdit(false);
        }} />
      </Sheet>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  avatar: { width: 64, height: 64, borderRadius: 20, backgroundColor: C.blue, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  val: { fontWeight: "700", color: C.text, flexShrink: 1, textAlign: "right" },
  label: { fontSize: 13, fontWeight: "700", color: C.navy, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.sky2 }
});
