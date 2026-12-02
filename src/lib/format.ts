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

/** 列表里用的短日期：11-27。 */
export const formatShortDate = (date: Date) => shortDate.format(date).replace("/", "-");

/** 详情页和标注用的完整日期：2026年11月27日。 */
export const formatFullDate = (date: Date) => fullDate.format(date);

/** 后台用的日期时间：2026/11/27 14:05。 */
export const formatDateTime = (date: Date) => fullDateTime.format(date);

/** 星标数：1234 显示为 1.2k，一万以上显示为 1.2 万。 */
export function formatStars(stars: number | null): string | null {
  if (stars === null) return null;
  if (stars < 1000) return String(stars);
  if (stars < 10_000) return `${(stars / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(stars / 10_000).toFixed(1).replace(/\.0$/, "")} 万`;
}

/** 相对时间：3 小时前、5 天前。超过一周就显示具体日期。 */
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

export const formatNumber = (value: number) => new Intl.NumberFormat("zh-CN").format(value);
