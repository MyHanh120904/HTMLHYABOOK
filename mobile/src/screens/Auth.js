import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, ErrorText, FadeIn, Field, LOGO, LOGO_WIDE, Tap } from "../ui";
import { C, shadow } from "../theme";
import { MAJORS } from "../shared";
import { Store } from "../store";

const ND = Platform.OS !== "web";

export default function Auth({ onLogin }) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState("login");
  const pill = useRef(new Animated.Value(0)).current;
  const [segW, setSegW] = useState(0);
  useEffect(() => { Animated.spring(pill, { toValue: tab === "login" ? 0 : 1, useNativeDriver: ND, bounciness: 6 }).start(); }, [tab]);

  /* Đăng nhập */
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  /* Đăng ký */
  const [r, setR] = useState({ mssv: "", name: "", major: "cnpm", contactEmail: "", phone: "", password: "", password2: "" });
  const [rErr, setRErr] = useState("");
  const set = (k) => (v) => setR((x) => ({ ...x, [k]: v }));

  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 2600, useNativeDriver: ND }),
      Animated.timing(float, { toValue: 0, duration: 2600, useNativeDriver: ND })
    ])).start();
  }, []);

  async function doLogin() {
    setErr("");
    if (!id.trim() || !pw) return setErr("Vui lòng nhập MSSV/email và mật khẩu.");
    setBusy(true);
    try {
      const me = await Store.signIn(id, pw);
      Store.logLogin(me).catch(() => {});
      onLogin(me, `Chào mừng ${me.name}!`);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function doRegister() {
    setRErr("");
    if (!r.mssv || !r.name || !r.contactEmail || !r.phone || !r.password) return setRErr("Vui lòng điền đầy đủ thông tin.");
    if (r.password.length < 6) return setRErr("Mật khẩu phải có ít nhất 6 ký tự.");
    if (r.password !== r.password2) return setRErr("Mật khẩu nhập lại không khớp.");
    setBusy(true);
    try {
      const me = await Store.register(r);
      Store.logLogin(me).catch(() => {});
      onLogin(me, "Tạo tài khoản thành công! Thư viện sẽ sớm cấp quyền mượn sách.");
    } catch (e) { setRErr(e.message); } finally { setBusy(false); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.sky2 }}>
      <LinearGradient colors={[C.blue2, C.blue, C.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.top, { paddingTop: insets.top + 26 }]}>
        <View style={[s.blob, { right: -90, top: -70 }]} />
        <View style={[s.blob, { width: 160, height: 160, left: -60, top: 120 }]} />
        <Animated.View style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }}>
          <View style={s.logoRing}><Image source={LOGO} style={s.logo} /></View>
        </Animated.View>
        <FadeIn delay={150}><Text style={s.brand}>VHU Library</Text></FadeIn>
        <FadeIn delay={250}><Text style={s.brandSub}>Thư viện Khoa Công nghệ thông tin</Text></FadeIn>
      </LinearGradient>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, marginTop: -44 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          <FadeIn delay={200} from={40}>
            <View style={s.card}>
              <Image source={LOGO_WIDE} style={s.wide} resizeMode="contain" />
              <View style={s.seg} onLayout={(e) => setSegW(e.nativeEvent.layout.width)}>
                <Animated.View style={[s.pill, { width: (segW - 8) / 2, transform: [{ translateX: pill.interpolate({ inputRange: [0, 1], outputRange: [0, (segW - 8) / 2] }) }] }]} />
                {[["login", "Đăng nhập"], ["register", "Đăng ký"]].map(([k, t]) => (
                  <Pressable key={k} style={s.segBtn} onPress={() => setTab(k)}>
                    <Text numberOfLines={1} style={[s.segText, tab === k && { color: C.blue }]}>{t}</Text>
                  </Pressable>
                ))}
              </View>

              {tab === "login" ? (
                <FadeIn key="login" from={10}>
                  <Field label="MSSV hoặc email" value={id} onChangeText={setId} placeholder="VD: 221A010001" autoCapitalize="none" autoCorrect={false}
                    hint="Sinh viên nhập MSSV · Quản trị viên nhập email" />
                  <View>
                    <Field label="Mật khẩu" value={pw} onChangeText={setPw} secureTextEntry={!showPw} placeholder="Nhập mật khẩu" onSubmitEditing={doLogin} />
                    <Pressable onPress={() => setShowPw(!showPw)} style={s.eye}><Text style={{ color: C.blue, fontWeight: "700", fontSize: 12 }}>{showPw ? "Ẩn" : "Hiện"}</Text></Pressable>
                  </View>
                  <ErrorText text={err} />
                  <Btn title="Đăng nhập" onPress={doLogin} loading={busy} />
                  {Store.mode === "local" && (
                    <Tap onPress={() => { setId("221A010001"); setPw("123456"); setErr(""); }} style={s.demo}>
                      <Text style={{ fontSize: 12, color: C.muted, textAlign: "center", marginBottom: 6 }}>Chế độ demo · tài khoản sinh viên mẫu</Text>
                      <View style={s.demoAcc}>
                        <Text style={{ fontWeight: "800", color: C.navy, fontSize: 13 }}>Nguyễn Văn An</Text>
                        <Text style={{ color: C.muted, fontSize: 12 }}>MSSV 221A010001 · mật khẩu 123456</Text>
                      </View>
                    </Tap>
                  )}
                </FadeIn>
              ) : (
                <FadeIn key="register" from={10}>
                  <Field label="MSSV" value={r.mssv} onChangeText={(v) => set("mssv")(v.toUpperCase())} placeholder="221A010001" autoCapitalize="characters" maxLength={10} />
                  <Field label="Họ và tên" value={r.name} onChangeText={set("name")} placeholder="Nguyễn Văn A" />
                  <Text style={s.label}>Ngành</Text>
                  <View style={s.majorWrap}>
                    {MAJORS.map((m) => (
                      <Tap key={m.id} onPress={() => set("major")(m.id)}>
                        <View style={[s.majorChip, r.major === m.id && { backgroundColor: m.color, borderColor: m.color }]}>
                          <Text style={[s.majorText, r.major === m.id && { color: "#fff" }]}>{m.name}</Text>
                        </View>
                      </Tap>
                    ))}
                  </View>
                  <Field label="Email liên hệ" value={r.contactEmail} onChangeText={set("contactEmail")} placeholder="ban@gmail.com" keyboardType="email-address" autoCapitalize="none" />
                  <Field label="Số điện thoại" value={r.phone} onChangeText={set("phone")} placeholder="09xx xxx xxx" keyboardType="phone-pad" />
                  <Field label="Mật khẩu" value={r.password} onChangeText={set("password")} secureTextEntry />
                  <Field label="Nhập lại mật khẩu" value={r.password2} onChangeText={set("password2")} secureTextEntry />
                  <ErrorText text={rErr} />
                  <Btn title="Tạo tài khoản" onPress={doRegister} loading={busy} />
                  <Text style={{ color: C.muted, fontSize: 12, textAlign: "center", marginTop: 10 }}>Sau khi đăng ký, thư viện sẽ cấp quyền mượn sách cho bạn.</Text>
                </FadeIn>
              )}
            </View>
          </FadeIn>
          <Text style={s.foot}>{Store.mode === "firebase" ? "Firebase" : "Chế độ demo"} · © Trường Đại học Văn Hiến</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  top: { alignItems: "center", paddingBottom: 64, overflow: "hidden" },
  blob: { position: "absolute", width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(255,255,255,0.09)" },
  logoRing: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#fff", padding: 5, borderWidth: 6, borderColor: "rgba(255,255,255,0.25)" },
  logo: { width: "100%", height: "100%", borderRadius: 40 },
  brand: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 12, textAlign: "center" },
  brandSub: { color: "rgba(255,255,255,0.85)", fontSize: 13, textAlign: "center" },
  card: { backgroundColor: "#fff", borderRadius: 26, padding: 18, ...shadow, shadowOpacity: 0.16 },
  wide: { width: "100%", height: 48, marginBottom: 16 },
  seg: { flexDirection: "row", backgroundColor: C.sky, borderRadius: 14, padding: 4, marginBottom: 18 },
  pill: { position: "absolute", top: 4, bottom: 4, left: 4, backgroundColor: "#fff", borderRadius: 11, ...shadow },
  segBtn: { flex: 1, paddingVertical: 10, alignItems: "center" },
  segText: { fontWeight: "700", color: C.muted, fontSize: 13.5 },
  eye: { position: "absolute", right: 10, top: 34, padding: 6 },
  demo: { marginTop: 14, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#BBD3F5", borderRadius: 14, padding: 10, backgroundColor: C.sky2 },
  demoAcc: { backgroundColor: "#fff", borderRadius: 11, padding: 10, borderWidth: 1, borderColor: C.line },
  label: { fontSize: 13, fontWeight: "700", color: C.navy, marginBottom: 8 },
  majorWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  majorChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.sky2 },
  majorText: { fontSize: 12.5, fontWeight: "700", color: C.muted },
  foot: { textAlign: "center", color: C.muted, fontSize: 12, marginTop: 18 }
});
