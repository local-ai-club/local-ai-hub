const TZ = "Asia/Shanghai";

const shortDate = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", timeZone: TZ });
const fullDate = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", timeZone: TZ });
const fullDateTime = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TZ,
});

export const formatShortDate = (date: Date) => shortDate.format(date).replace("/", "-");

export const formatFullDate = (date: Date) => fullDate.format(date);

export const formatDateTime = (date: Date) => fullDateTime.format(date);

export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} 天前`;
  return formatFullDate(date);
}
