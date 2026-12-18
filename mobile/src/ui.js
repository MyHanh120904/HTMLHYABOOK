/* Thành phần giao diện dùng chung + hiệu ứng chuyển động */
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ActivityIndicator, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, shade, majorOf, shadow } from "./theme";

export const LOGO = require("../assets/logo-vhu-tron.png");
export const LOGO_WIDE = require("../assets/logo-vhu.png");
const ND = Platform.OS !== "web"; // useNativeDriver

/* Hiện dần + trượt lên, có độ trễ theo thứ tự */
export function FadeIn({ delay = 0, index = 0, children, style, from = 18 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 480, delay: delay + Math.min(index, 12) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/* Vùng bấm có hiệu ứng thu nhỏ */
export function Tap({ onPress, style, children, disabled, scale = 0.96 }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (x) => Animated.spring(s, { toValue: x, useNativeDriver: ND, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable onPress={onPress} disabled={disabled} onPressIn={() => to(scale)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }, disabled && { opacity: 0.5 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Btn({ title, onPress, kind = "primary", small, loading, disabled, style }) {
  const txt = { primary: "#fff", outline: C.blue, ghost: C.muted, danger: C.red, success: C.green, white: C.navy }[kind];
  const inner = loading ? <ActivityIndicator color={txt} /> : <Text style={[st.btnText, { color: txt }, small && { fontSize: 13 }]}>{title}</Text>;
  const pad = small ? st.btnSmall : st.btn;
  if (kind === "primary")
    return (
      <Tap onPress={onPress} disabled={disabled || loading} style={style}>
        <LinearGradient colors={[C.blue2, C.blue, C.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[pad, st.btnShadow]}>{inner}</LinearGradient>
      </Tap>
    );
  const bg = { outline: { backgroundColor: "#fff", borderWidth: 1.5, borderColor: "#BFD4F4" }, ghost: { backgroundColor: C.sky2, borderWidth: 1, borderColor: C.line },
    danger: { backgroundColor: "#FFEFEF" }, success: { backgroundColor: "#E7F7EF" }, white: { backgroundColor: "#fff" } }[kind];
  return <Tap onPress={onPress} disabled={disabled || loading} style={style}><View style={[pad, bg]}>{inner}</View></Tap>;
}

export function Card({ children, style }) {
  return <View style={[st.card, style]}>{children}</View>;
}

export function Tag({ text, color = C.blue, bg = C.sky, dot = true }) {
  return (
    <View style={[st.tag, { backgroundColor: bg }]}>
      {dot && <View style={[st.tagDot, { backgroundColor: color }]} />}
      <Text style={[st.tagText, { color }]}>{text}</Text>
    </View>
  );
}

export function Field({ label, hint, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={st.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#94A3B8" {...props} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={[st.input, focus && st.inputFocus, props.editable === false && { opacity: 0.6 }, props.style]} />
      {hint ? <Text style={st.hint}>{hint}</Text> : null}
    </View>
  );
}

export function ErrorText({ text }) {
  if (!text) return null;
  return <FadeIn from={6}><View style={st.err}><Text style={{ color: C.red, fontSize: 13 }}>{text}</Text></View></FadeIn>;
}

/* Bìa sách tự sinh theo màu ngành */
export function BookCover({ book, size = "md", style }) {
  const m = majorOf(book && book.major);
  const big = size === "lg", mini = size === "sm";
  return (
    <LinearGradient colors={[m.color, shade(m.color, -45)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[mini ? st.coverSm : big ? st.coverLg : st.cover, style]}>
      <View style={st.coverSpine} />
      <View style={[st.ring, mini && { display: "none" }]} />
      {mini ? <Text style={st.coverSmText}>{m.short}</Text> : (
        <>
          <View style={st.coverTop}>
            <Text style={st.coverCode}>{m.short}</Text>
            <Image source={LOGO} style={st.coverLogo} />
          </View>
          <Text style={[st.coverTitle, big && { fontSize: 19 }]} numberOfLines={5}>{book ? book.title : ""}</Text>
          <Text style={st.coverAuthor} numberOfLines={2}>{book ? book.author : ""}</Text>
        </>
      )}
    </LinearGradient>
  );
}

/* Header gradient có logo */
export function Header({ title, subtitle, right, children }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[C.blue2, C.blue, C.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.header, { paddingTop: insets.top + 14 }]}>
      <View style={st.headerBlob} />
      <View style={st.headerRow}>
        <Image source={LOGO} style={st.headerLogo} />
        <View style={{ flex: 1 }}>
          <Text style={st.headerTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={st.headerSub} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </LinearGradient>
  );
}

export function Section({ title, right, children, style }) {
  return (
    <View style={[{ marginTop: 22 }, style]}>
      <View style={st.sectionHead}>
        <Text style={st.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Empty({ title, text, action }) {
  return (
    <FadeIn>
      <View style={st.empty}>
        <Text style={st.emptyTitle}>{title}</Text>
        {text ? <Text style={st.emptyText}>{text}</Text> : null}
        {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
      </View>
    </FadeIn>
  );
}

export function Chips({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}>
      {items.map((it) => {
        const on = it.value === value;
        return (
          <Tap key={it.value} onPress={() => onChange(it.value)}>
            <View style={[st.chip, on && st.chipOn]}>
              <Text style={[st.chipText, on && { color: "#fff" }]}>{it.label}{it.count !== undefined ? <Text style={{ opacity: 0.7, fontWeight: "500" }}>{"  " + it.count}</Text> : null}</Text>
            </View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

export function Notice({ text, kind = "info" }) {
  const c = { info: [C.sky, C.blue, C.navy], warn: ["#FFF8E6", "#F5A524", "#6E4700"], danger: ["#FFF1F1", C.red, "#8F1F1F"] }[kind];
  return (
    <FadeIn>
      <View style={[st.notice, { backgroundColor: c[0] }]}>
        <View style={[st.noticeBar, { backgroundColor: c[1] }]} />
        <Text style={{ color: c[2], fontSize: 13.5, flex: 1, lineHeight: 20 }}>{text}</Text>
      </View>
    </FadeIn>
  );
}

/* Bảng trượt từ dưới lên */
export function Sheet({ visible, onClose, title, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} />
      <View style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={st.grab} />
        <View style={st.sheetHead}>
          <Text style={st.sheetTitle} numberOfLines={2}>{title}</Text>
          <Tap onPress={onClose}><View style={st.close}><Text style={{ color: C.muted, fontSize: 16 }}>✕</Text></View></Tap>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 10 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

/* Hộp xác nhận */
export function confirmState() {
  return { visible: false, title: "", text: "", ok: "Xác nhận", danger: false, resolve: null };
}
export function Confirm({ state, setState }) {
  const done = (v) => { state.resolve && state.resolve(v); setState(confirmState()); };
  return (
    <Modal visible={state.visible} transparent animationType="fade" onRequestClose={() => done(false)}>
      <View style={st.center}>
        <FadeIn from={30}>
          <View style={st.dialog}>
            <Text style={st.sheetTitle}>{state.title}</Text>
            <Text style={{ color: C.muted, marginTop: 8, marginBottom: 18, lineHeight: 20 }}>{state.text}</Text>
            <View style={{ flexDirection: "row", gap: 10, justifyContent: "flex-end" }}>
              <Btn title="Huỷ" kind="ghost" small onPress={() => done(false)} />
              <Btn title={state.ok} kind={state.danger ? "danger" : "primary"} small onPress={() => done(true)} />
            </View>
          </View>
        </FadeIn>
      </View>
    </Modal>
  );
}

/* Thông báo nhỏ (toast) */
export function useToast() {
  const [msg, setMsg] = useState(null);
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  const show = (text, type = "success") => {
    clearTimeout(timer.current);
    setMsg({ text, type });
    Animated.spring(v, { toValue: 1, useNativeDriver: ND, bounciness: 8 }).start();
    timer.current = setTimeout(() => Animated.timing(v, { toValue: 0, duration: 250, useNativeDriver: ND }).start(() => setMsg(null)), 2600);
  };
  const insets = useSafeAreaInsets();
  const node = msg ? (
    <Animated.View pointerEvents="none" style={[st.toast, { top: insets.top + 10, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
      borderLeftColor: msg.type === "error" ? C.red : msg.type === "warn" ? "#F5A524" : C.green }]}>
      <Text style={{ color: C.text, fontSize: 14 }}>{msg.text}</Text>
    </Animated.View>
  ) : null;
  return [show, node];
}

/* Số đếm tăng dần */
export function CountUp({ value, style, format }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf, t0;
    const step = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / 800);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <Text style={style}>{format ? format(n) : n}</Text>;
}

export function Stat({ label, value, color, index, format }) {
  return (
    <FadeIn index={index} style={{ flexBasis: "47%", flexGrow: 1 }}>
      <View style={st.stat}>
        <View style={[st.statBar, { backgroundColor: color }]} />
        <Text style={st.statLabel}>{label}</Text>
        <CountUp value={value} style={st.statValue} format={format} />
        <View style={[st.statBlob, { backgroundColor: color }]} />
      </View>
    </FadeIn>
  );
}

export function Switch({ value, onChange, disabled }) {
  const v = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.spring(v, { toValue: value ? 1 : 0, useNativeDriver: false, bounciness: 6 }).start(); }, [value]);
  return (
    <Pressable onPress={() => !disabled && onChange(!value)} style={{ opacity: disabled ? 0.5 : 1 }}>
      <Animated.View style={[st.sw, { backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ["#CBD5E3", C.green] }) }]}>
        <Animated.View style={[st.swKnob, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }]} />
      </Animated.View>
    </Pressable>
  );
}

export const st = StyleSheet.create({
  btn: { paddingVertical: 13, paddingHorizontal: 20, borderRadius: 14, alignItems: "center", justifyContent: "center", minHeight: 48 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 11, alignItems: "center", justifyContent: "center", minHeight: 36 },
  btnText: { fontWeight: "700", fontSize: 15 },
  btnShadow: { shadowColor: C.blue, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line, ...shadow },
  tag: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, gap: 5 },
  tagDot: { width: 6, height: 6, borderRadius: 3 },
  tagText: { fontSize: 12, fontWeight: "700" },
  label: { fontSize: 13, fontWeight: "700", color: C.navy, marginBottom: 6 },
  input: { borderWidth: 1.5, borderColor: C.line, backgroundColor: C.sky2, borderRadius: 13, paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 13 : 10, fontSize: 15, color: C.text },
  inputFocus: { borderColor: C.blue, backgroundColor: "#fff" },
  hint: { fontSize: 12, color: C.muted, marginTop: 5 },
  err: { backgroundColor: "#FFF2F2", borderRadius: 10, padding: 10, marginBottom: 12 },
  cover: { aspectRatio: 3 / 4, borderRadius: 14, padding: 12, paddingLeft: 18, justifyContent: "space-between", overflow: "hidden" },
  coverLg: { width: 150, aspectRatio: 3 / 4, borderRadius: 16, padding: 14, paddingLeft: 20, justifyContent: "space-between", overflow: "hidden", ...shadow },
  coverSm: { width: 44, height: 58, borderRadius: 8, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  coverSmText: { color: "#fff", fontWeight: "800", fontSize: 9, letterSpacing: 0.5 },
  coverSpine: { position: "absolute", left: 0, top: 0, bottom: 0, width: 8, backgroundColor: "rgba(0,0,0,0.2)" },
  ring: { position: "absolute", width: 150, height: 150, borderRadius: 75, borderWidth: 18, borderColor: "rgba(255,255,255,0.1)", right: -60, bottom: -55 },
  coverTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  coverCode: { color: "#fff", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  coverLogo: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" },
  coverTitle: { color: "#fff", fontWeight: "800", fontSize: 14, lineHeight: 18 },
  coverAuthor: { color: "rgba(255,255,255,0.85)", fontSize: 10.5, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.3)", paddingTop: 5 },
  header: { paddingHorizontal: 18, paddingBottom: 20, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, overflow: "hidden" },
  headerBlob: { position: "absolute", width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(255,255,255,0.08)", right: -80, top: -90 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerLogo: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff" },
  headerTitle: { color: "#fff", fontSize: 19, fontWeight: "800" },
  headerSub: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 1 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: C.navy },
  empty: { margin: 16, padding: 28, borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.line, backgroundColor: "#fff", alignItems: "center" },
  emptyTitle: { fontWeight: "800", color: C.navy, fontSize: 16, textAlign: "center" },
  emptyText: { color: C.muted, marginTop: 4, textAlign: "center" },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 30, backgroundColor: "#fff", borderWidth: 1.5, borderColor: C.line },
  chipOn: { backgroundColor: C.blue, borderColor: C.blue },
  chipText: { fontWeight: "700", fontSize: 13, color: C.muted },
  notice: { flexDirection: "row", gap: 10, marginHorizontal: 16, marginTop: 14, padding: 12, borderRadius: 14 },
  noticeBar: { width: 4, borderRadius: 4 },
  backdrop: { flex: 1, backgroundColor: "rgba(11,42,94,0.45)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "92%", backgroundColor: "#fff", borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 8 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 10 },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  sheetTitle: { flex: 1, fontSize: 19, fontWeight: "800", color: C.navy },
  close: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.sky2, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, backgroundColor: "rgba(11,42,94,0.45)", alignItems: "center", justifyContent: "center", padding: 24 },
  dialog: { backgroundColor: "#fff", borderRadius: 22, padding: 22, width: 320, maxWidth: "100%" },
  toast: { position: "absolute", left: 16, right: 16, zIndex: 100, backgroundColor: "#fff", borderLeftWidth: 4, borderRadius: 14, padding: 14, ...shadow, shadowOpacity: 0.2, elevation: 8 },
  stat: { backgroundColor: "#fff", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line, overflow: "hidden", ...shadow },
  statBar: { width: 30, height: 4, borderRadius: 4, marginBottom: 10 },
  statLabel: { color: C.muted, fontSize: 12.5, fontWeight: "600" },
  statValue: { color: C.navy, fontSize: 26, fontWeight: "800", marginTop: 2 },
  statBlob: { position: "absolute", width: 80, height: 80, borderRadius: 40, right: -24, top: -24, opacity: 0.08 },
  sw: { width: 46, height: 26, borderRadius: 13, padding: 3 },
  swKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", ...shadow, shadowOpacity: 0.2 }
});
