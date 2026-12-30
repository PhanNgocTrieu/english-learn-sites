const TIME_ZONE = "Asia/Ho_Chi_Minh";

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: TIME_ZONE });

export const formatDateTime = (date: Date) => dateTime.format(date);

export function formatMinutes(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} giây`;
  return rest === 0 ? `${minutes} phút` : `${minutes} phút ${rest} giây`;
}

const isoDate = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

/** Ngày hiện tại ở Việt Nam, dạng `YYYY-MM-DD`. */
export const todayInVietnam = (now = new Date()) => isoDate.format(now);

/** Đổi `2027-01-31` thành `31/1/2027`. */
export const formatDate = (date: string) => date.split("-").map(Number).reverse().join("/");

/** Số ngày từ `from` đến `to`, cả hai dạng `YYYY-MM-DD`. */
export const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)}%`;
