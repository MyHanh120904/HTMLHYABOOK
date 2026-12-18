import { MAJORS, COMMON } from "./shared";

export const C = {
  navy: "#0A3A82",
  navy2: "#0B2A5E",
  blue: "#1565D8",
  blue2: "#2D7FF9",
  cyan: "#38BDF8",
  sky: "#E8F1FF",
  sky2: "#F5F9FF",
  line: "#DCE6F5",
  text: "#0F2747",
  muted: "#5A6E8C",
  green: "#0F9D58",
  amber: "#C77C02",
  red: "#D93636",
  white: "#FFFFFF"
};

export const GRAD = [C.blue2, C.blue, C.navy];

export const shade = (hex, pct) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (c * pct) / 100)));
  return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((x) => x.toString(16).padStart(2, "0")).join("");
};

export const majorOf = (id) => (id === "all" ? COMMON : MAJORS.find((m) => m.id === id) || COMMON);

export const shadow = {
  shadowColor: "#0A3A82",
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3
};

/* ---- Ngày tháng ---- */
export const DAY = 86400000;
export const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const daysBetween = (a, b) => Math.round((sod(b) - sod(a)) / DAY);
const p2 = (n) => String(n).padStart(2, "0");
export const fmtDate = (t) => { if (!t) return "—"; const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const fmtTime = (t) => { if (!t) return "—"; const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())} ${fmtDate(t)}`; };
const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export const weekday = (t) => WD[new Date(t).getDay()];
export const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
export const ago = (t) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "vừa xong";
  if (s < 3600) return Math.floor(s / 60) + " phút trước";
  if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
  if (s < 86400 * 7) return Math.floor(s / 86400) + " ngày trước";
  return fmtDate(t);
};
export const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
export const initials = (name) => (String(name || "U").trim().split(/\s+/).pop() || "U")[0].toUpperCase();
