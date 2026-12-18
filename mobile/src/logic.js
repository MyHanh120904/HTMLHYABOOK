/* Nghiệp vụ dùng chung: tính toán từ dữ liệu, giống bản web */
import { RULES, MAJORS } from "./shared";
import { sod, daysBetween, fmtDate } from "./theme";

export const isStaff = (me) => !!me && (me.role === "admin" || me.role === "librarian");
export const isAdmin = (me) => !!me && me.role === "admin";
export const available = (b) => Math.max(0, Number(b.qty) - Number(b.borrowed || 0));
export const isOverdue = (l) => l.status === "borrowing" && sod(Date.now()) > sod(l.dueDate);
export const isActive = (l) => l.status === "pending" || l.status === "borrowing";
// Quá hạn trả sách: trừ điểm rèn luyện (mỗi phiếu). Đã trả thì dùng số điểm đã chốt lúc trả.
export const fineOf = (l) => {
  if (l.status === "returned" && typeof l.penalty === "number") return l.penalty;
  const end = l.status === "returned" ? l.returnedAt : Date.now();
  const late = daysBetween(l.dueDate, end);
  return late > 0 ? RULES.penaltyPoints : 0;
};
export const pts = (n) => `${n} điểm`; // điểm rèn luyện
export const fineDue = (l) => l.status === "returned" && fineOf(l) > 0 && !l.penaltyDone; // đã trả sách, chưa ghi nhận trừ điểm
export const booksOfMajor = (books, mid) => (mid === "all" ? books : books.filter((b) => b.major === mid || b.major === "all"));

export function loanStatus(l) {
  if (l.status === "pending") return { text: "Chờ duyệt", color: "#C77C02", bg: "#FFF4DB" };
  if (l.status === "borrowing") {
    if (isOverdue(l)) return { text: "Quá hạn", color: "#D93636", bg: "#FFEFEF" };
    if (sod(l.borrowDate) > sod(Date.now())) return { text: "Đã duyệt · chờ nhận", color: "#1565D8", bg: "#E8F1FF" };
    return { text: "Đang mượn", color: "#1565D8", bg: "#E8F1FF" };
  }
  if (l.status === "returned") return { text: "Đã trả", color: "#0F9D58", bg: "#E7F7EF" };
  if (l.status === "rejected") return { text: "Từ chối", color: "#5A6E8C", bg: "#EEF2F7" };
  return { text: "Đã huỷ", color: "#5A6E8C", bg: "#EEF2F7" };
}
export function availTag(b) {
  const a = available(b);
  if (a === 0) return { text: "Hết sách", color: "#D93636", bg: "#FFEFEF" };
  if (a <= 2) return { text: "Còn " + a, color: "#C77C02", bg: "#FFF4DB" };
  return { text: "Còn " + a, color: "#0F9D58", bg: "#E7F7EF" };
}

export const LOAN_TABS = [
  ["all", "Tất cả", () => true],
  ["pending", "Chờ duyệt", (l) => l.status === "pending"],
  ["today", "Nhận hôm nay", (l) => l.status === "borrowing" && sod(l.borrowDate) === sod(Date.now())],
  ["borrowing", "Đang mượn", (l) => l.status === "borrowing" && !isOverdue(l)],
  ["soon", "Sắp đến hạn", (l) => l.status === "borrowing" && !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays],
  ["overdue", "Quá hạn", isOverdue],
  ["fine", "Chờ trừ điểm RL", (l) => fineDue(l)],
  ["returned", "Đã trả", (l) => l.status === "returned"],
  ["other", "Từ chối / Huỷ", (l) => l.status === "rejected" || l.status === "cancelled"]
];

/* Danh sách thông báo: { color, text, go: [tab, filter] } */
export function notifications(me, data) {
  if (!me) return [];
  const out = [];
  const today = sod(Date.now());
  if (isStaff(me)) {
    const p = data.loans.filter((l) => l.status === "pending").length;
    if (p) out.push({ color: "#F5A524", text: `${p} yêu cầu mượn đang chờ duyệt`, go: ["loans", "pending"] });
    const w = data.users.filter((u) => u.role === "student" && !u.canBorrow && !u.locked).length;
    if (isAdmin(me) && w) out.push({ color: "#5B4FD6", text: `${w} tài khoản sinh viên mới chờ cấp quyền mượn`, go: ["users", "waiting"] });
    const pick = data.loans.filter((l) => l.status === "borrowing" && sod(l.borrowDate) === today).length;
    if (pick) out.push({ color: "#1565D8", text: `${pick} sinh viên hẹn nhận sách hôm nay`, go: ["loans", "today"] });
    data.loans.filter((l) => l.status === "borrowing" && !isOverdue(l) && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays).slice(0, 5)
      .forEach((l) => out.push({ color: "#F5A524", text: `${l.userName} (${l.mssv}) cần trả “${l.bookTitle}” ngày ${fmtDate(l.dueDate)}`, go: ["loans", "soon"] }));
    data.loans.filter(isOverdue).slice(0, 5)
      .forEach((l) => out.push({ color: "#D93636", text: `${l.userName} (${l.mssv}) trễ hạn ${daysBetween(l.dueDate, Date.now())} ngày – “${l.bookTitle}”`, go: ["loans", "overdue"] }));
  } else {
    if (!me.canBorrow) out.push({ color: "#F5A524", text: "Tài khoản đang chờ thư viện cấp quyền mượn sách.", go: ["profile"] });
    data.loans.forEach((l) => {
      const recent = Date.now() - (l.updatedAt || 0) < 3 * 86400000;
      if (isOverdue(l)) out.push({ color: "#D93636", text: `“${l.bookTitle}” đã quá hạn ${daysBetween(l.dueDate, Date.now())} ngày`, go: ["loans"] });
      else if (l.status === "borrowing" && daysBetween(Date.now(), l.dueDate) <= RULES.dueSoonDays) out.push({ color: "#F5A524", text: `Hạn trả “${l.bookTitle}”: ${fmtDate(l.dueDate)}`, go: ["loans"] });
      if (l.status === "borrowing" && sod(l.borrowDate) === today) out.push({ color: "#0F9D58", text: `Hôm nay là ngày nhận “${l.bookTitle}” tại thư viện`, go: ["loans"] });
      else if (l.status === "borrowing" && recent && sod(l.borrowDate) > today) out.push({ color: "#0F9D58", text: `Phiếu mượn “${l.bookTitle}” đã được duyệt – nhận sách ngày ${fmtDate(l.borrowDate)}`, go: ["loans"] });
      if (l.status === "rejected" && recent) out.push({ color: "#D93636", text: `Yêu cầu mượn “${l.bookTitle}” bị từ chối${l.note ? ": " + l.note : ""}`, go: ["loans"] });
    });
  }
  return out;
}

export const majorStats = (data, getBook) => MAJORS.map((m) => ({
  m, n: data.loans.filter((l) => { const b = getBook(l.bookId); return b && b.major === m.id && l.status !== "rejected" && l.status !== "cancelled"; }).length
}));
