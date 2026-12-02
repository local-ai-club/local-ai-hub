/**
 * 站点的名称、描述和公开地址。要改站名只改这一个文件。
 */

const rawUrl = process.env.SITE_URL ?? "http://localhost:3000";

/** 站点的公开地址，不带末尾斜杠。用于 RSS、sitemap 和结构化数据里的绝对链接。 */
export const SITE_URL = rawUrl.replace(/\/+$/, "");

export const SITE = {
  name: "Local AI Club", // 与 GitHub 组织同名
  title: "本地 AI 的内容、技术方案与应用目录",
  description:
    "只做本地 AI（Local AI）这一个方向：经过核实的工具目录、讲清取舍的技术方案专题，以及来自白名单来源的最新动态。",
} as const;
