/* =========================================================
   VHU Library – Ứng dụng di động (Expo / React Native)
   Chạy bằng Expo Go trên iPhone & Android: npm start → quét mã QR
   ========================================================= */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { AppCtx } from "./src/ctx";
import { Store } from "./src/store";
import { C } from "./src/theme";
import { Confirm, confirmState, LOGO, Sheet, useToast, FadeIn, Tap } from "./src/ui";
import { isStaff, notifications } from "./src/logic";
import Auth from "./src/screens/Auth";
import { BookSheet, BorrowSheet, Books, Home, MyLoans } from "./src/screens/Student";
import { AdminBooks, AdminLoans, AdminUsers, BookFormSheet, Dashboard } from "./src/screens/Admin";
import Profile from "./src/screens/Profile";

const ND = Platform.OS !== "web";
// Bản web: ẩn thanh cuộn cho giống app điện thoại
if (Platform.OS === "web" && typeof document !== "undefined") {
  const st = document.createElement("style");
  st.textContent = "*{scrollbar-width:none}*::-webkit-scrollbar{display:none}";
  document.head.appendChild(st);
}

const TABS = {
  student: [["home", "Trang chủ"], ["books", "Kho sách"], ["loans", "Phiếu mượn"], ["profile", "Tài khoản"]],
  librarian: [["dashboard", "Tổng quan"], ["loans", "Phiếu mượn"], ["books", "Kho sách"], ["profile", "Tài khoản"]],
  admin: [["dashboard", "Tổng quan"], ["loans", "Phiếu"], ["books", "Sách"], ["users", "Người dùng"], ["profile", "Tài khoản"]]
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Root />
    </SafeAreaProvider>
  );
}

function Splash() {
  const scale = useRef(new Animated.Value(0.3)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: ND, bounciness: 12 }).start();
    Animated.timing(fade, { toValue: 1, duration: 600, delay: 250, useNativeDriver: ND }).start();
    Animated.loop(Animated.timing(bar, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: ND })).start();
  }, []);
  return (
    <LinearGradient colors={[C.blue2, C.blue, C.navy, C.navy2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.splash}>
      <Animated.View style={[s.splashRing, { transform: [{ scale }] }]}><Image source={LOGO} style={{ width: "100%", height: "100%", borderRadius: 60 }} /></Animated.View>
      <Animated.View style={{ opacity: fade, alignItems: "center", transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Text style={s.splashTitle}>VHU Library</Text>
        <Text style={s.splashSub}>Thư viện Khoa Công nghệ thông tin</Text>
        <View style={s.splashBar}><Animated.View style={[s.splashBarIn, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-70, 170] }) }] }]} /></View>
      </Animated.View>
    </LinearGradient>
  );
}

function Root() {
  const [booting, setBooting] = useState(true);
  const [me, setMe] = useState(null);
  const [data, setData] = useState({ books: [], loans: [], users: [], logins: [] });
  const [tab, setTab] = useState("home");
  const [filter, setFilter] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [bookId, setBookId] = useState(null);
  const [borrowId, setBorrowId] = useState(null);
  const [form, setForm] = useState({ visible: false, id: null });
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirm, setConfirm] = useState(confirmState());
  const [toast, toastNode] = useToast();
  const { width } = useWindowDimensions();
  const meRef = useRef(null);
  meRef.current = me;

  const refresh = useCallback(async (user) => {
    const u = user || meRef.current;
    if (!u) return;
    const d = await Store.load(u);
    setData(d);
    const fresh = d.users.find((x) => x && x.id === u.id);
    if (fresh) setMe(fresh);
  }, []);

  useEffect(() => {
    (async () => {
      const t0 = Date.now();
      let u = null;
      try { u = await Store.restore(); } catch { u = null; }
      if (u) { try { await refresh(u); } catch {} setMe(u); setTab(TABS[u.role][0][0]); }
      setTimeout(() => setBooting(false), Math.max(0, 1300 - (Date.now() - t0)));
    })();
  }, []);

  /* Quản trị viên: tự cập nhật mỗi 30 giây để thấy yêu cầu mới */
  const lastPending = useRef(-1);
  useEffect(() => {
    if (!me || !isStaff(me)) return;
    const timer = setInterval(async () => {
      try {
        const d = await Store.load(meRef.current);
        setData(d);
        const p = d.loans.filter((l) => l.status === "pending").length;
        if (lastPending.current >= 0 && p > lastPending.current) toast(`Có ${p - lastPending.current} yêu cầu mượn mới`, "warn");
        lastPending.current = p;
      } catch {}
    }, 30000);
    return () => clearInterval(timer);
  }, [me && me.id, me && me.role]);

  const ctx = useMemo(() => ({
    me, data, width, filter, refreshing,
    getBook: (id) => data.books.find((b) => b.id === id),
    go: (t, f = null) => { setFilter(f); setTab(t); },
    pull: async () => { setRefreshing(true); try { await refresh(); } catch (e) { toast(e.message, "error"); } setRefreshing(false); },
    run: async (fn, okMsg, reload = true) => {
      try { await fn(); if (reload) await refresh(); if (okMsg) toast(okMsg); return true; }
      catch (e) { toast(e.message || "Có lỗi xảy ra.", "error"); return false; }
    },
    ask: (title, text, ok = "Xác nhận", danger = false) => new Promise((resolve) => setConfirm({ visible: true, title, text, ok, danger, resolve })),
    openBook: (id) => setBookId(id),
    startBorrow: (id) => setTimeout(() => setBorrowId(id), 350),
    editBook: (id) => setTimeout(() => setForm({ visible: true, id }), 300),
    notifs: notifications(me, data),
    openNotifs: () => setNotifOpen(true),
    logout: async () => { await Store.signOut(); setMe(null); setData({ books: [], loans: [], users: [], logins: [] }); }
  }), [me, data, width, filter, refreshing]);

  if (booting) return <Splash />;
  if (!me) {
    return (
      <View style={{ flex: 1 }}>
        <Auth onLogin={async (u, msg) => {
          try { await refresh(u); } catch (e) { toast(e.message, "error"); }
          setMe(u); setTab(TABS[u.role][0][0]); setFilter(null);
          lastPending.current = -1;
          toast(msg);
        }} />
        {toastNode}
      </View>
    );
  }

  const tabs = TABS[me.role] || TABS.student;
  const current = tabs.some((t) => t[0] === tab) ? tab : tabs[0][0];
  const screen = {
    home: <Home />, books: isStaff(me) ? <AdminBooks /> : <Books />, loans: isStaff(me) ? <AdminLoans /> : <MyLoans />,
    profile: <Profile />, dashboard: <Dashboard />, users: <AdminUsers />
  }[current];

  return (
    <AppCtx.Provider value={ctx}>
      <View style={{ flex: 1, backgroundColor: C.sky2 }}>
        <View style={{ flex: 1 }} key={current + (filter || "")}>
          <FadeIn from={10} style={{ flex: 1 }}>{screen}</FadeIn>
        </View>
        <TabBar tabs={tabs} current={current} onChange={(t) => { setFilter(null); setTab(t); }} badges={{
          loans: isStaff(me) ? data.loans.filter((l) => l.status === "pending").length : data.loans.filter((l) => l.status === "borrowing" && Date.now() > l.dueDate).length,
          users: data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked).length
        }} />
        <BookSheet id={bookId} onClose={() => setBookId(null)} />
        <BorrowSheet id={borrowId} onClose={(sent) => { setBorrowId(null); if (sent) { setFilter(null); setTab("loans"); } }} />
        <BookFormSheet visible={form.visible} id={form.id} onClose={() => setForm({ visible: false, id: null })} />
        <Sheet visible={notifOpen} onClose={() => setNotifOpen(false)} title={`Thông báo (${ctx.notifs.length})`}>
          {ctx.notifs.length === 0 ? <Text style={{ color: C.muted, textAlign: "center", paddingVertical: 30 }}>Không có thông báo mới.</Text> :
            ctx.notifs.map((n, i) => (
              <FadeIn key={i} index={i}>
                <Tap onPress={() => { setNotifOpen(false); ctx.go(n.go[0], n.go[1] || null); }} scale={0.98}>
                  <View style={s.notif}><View style={[s.dot, { backgroundColor: n.color }]} /><Text style={{ flex: 1, color: C.text, lineHeight: 20 }}>{n.text}</Text></View>
                </Tap>
              </FadeIn>
            ))}
        </Sheet>
        <Confirm state={confirm} setState={setConfirm} />
        {toastNode}
      </View>
    </AppCtx.Provider>
  );
}

function TabBar({ tabs, current, onChange, badges }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const idx = Math.max(0, tabs.findIndex((t) => t[0] === current));
  const x = useRef(new Animated.Value(idx)).current;
  useEffect(() => { Animated.spring(x, { toValue: idx, useNativeDriver: ND, bounciness: 8, speed: 14 }).start(); }, [idx]);
  const tw = (w - 12) / tabs.length;
  return (
    <View style={[s.tabWrap, { bottom: Math.max(insets.bottom, 10) }]}>
      <View style={s.tabBar} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Animated.View style={[s.pill, { width: tw, transform: [{ translateX: x.interpolate({ inputRange: [0, Math.max(1, tabs.length - 1)], outputRange: [0, tw * Math.max(1, tabs.length - 1)] }) }] }]}>
            <LinearGradient colors={[C.blue, C.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 16 }} />
          </Animated.View>
        )}
        {tabs.map(([k, label]) => {
          const on = k === current;
          const b = badges[k];
          return (
            <Pressable key={k} style={s.tab} onPress={() => onChange(k)}>
              <Text style={[s.tabText, on && { color: "#fff" }]} numberOfLines={1}>{label}</Text>
              {b > 0 && <View style={s.badge}><Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{b}</Text></View>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  splash: { flex: 1, alignItems: "center", justifyContent: "center" },
  splashRing: { width: 124, height: 124, borderRadius: 62, backgroundColor: "#fff", padding: 6, borderWidth: 8, borderColor: "rgba(255,255,255,0.25)" },
  splashTitle: { color: "#fff", fontSize: 28, fontWeight: "800", marginTop: 22 },
  splashSub: { color: "rgba(255,255,255,0.85)", marginTop: 2 },
  splashBar: { width: 170, height: 4, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.22)", marginTop: 22, overflow: "hidden" },
  splashBarIn: { width: 70, height: 4, borderRadius: 4, backgroundColor: "#fff" },
  tabWrap: { position: "absolute", left: 12, right: 12 },
  tabBar: { flexDirection: "row", backgroundColor: "rgba(255,255,255,0.97)", borderRadius: 22, padding: 6, borderWidth: 1, borderColor: C.line,
    shadowColor: C.navy, shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  pill: { position: "absolute", top: 6, bottom: 6, left: 6, borderRadius: 16 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 13 },
  tabText: { fontSize: 12.5, fontWeight: "700", color: C.muted },
  badge: { position: "absolute", top: 3, right: 6, backgroundColor: C.red, borderRadius: 9, minWidth: 18, height: 18, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  notif: { flexDirection: "row", gap: 12, padding: 12, borderRadius: 14, backgroundColor: C.sky2, marginBottom: 8, alignItems: "flex-start" },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 }
});
