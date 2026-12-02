import { createHash } from "node:crypto";

import { load } from "cheerio";
import { decodeHTML } from "entities";

/** 只用于追踪来源的查询参数，去掉之后同一个页面在不同渠道的链接才能合并成一条。 */
const TRACKING_PARAMS = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "msclkid",
  "mc_cid",
  "mc_eid",
  "ref",
  "ref_src",
  "fref",
  "fef",
  "spm",
  "share_source",
  "share_medium",
  "si",
  "tfns",
  "subaction",
  "_hsenc",
  "_hsmi",
  "mkt_tok",
  "igshid",
]);

/** 这些站点同时提供 http 和 https，统一成 https 以免同一条内容被记两次。 */
const ALWAYS_HTTPS = new Set([
  "github.com",
  "arxiv.org",
  "huggingface.co",
  "news.ycombinator.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "medium.com",
  "reddit.com",
  "www.reddit.com",
  "openai.com",
  "simonwillison.net",
]);

const isTrackingParam = (name: string) =>
  name.startsWith("utm_") || TRACKING_PARAMS.has(name.toLowerCase());

/** 把不同来源指向同一页面的各种写法归一成一个地址。无法解析时原样返回。 */
export function canonicalizeUrl(input: string): string {
  const trimmed = input.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return trimmed;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return trimmed;

  const host = url.hostname.toLowerCase();
  if (ALWAYS_HTTPS.has(host)) url.protocol = "https:";
  if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) {
    url.port = "";
  }
  url.username = "";
  url.password = "";
  url.hash = "";

  // YouTube 的短链、带时间戳的链接都归到同一个观看页。
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return id ? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}` : trimmed;
  }
  if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com") {
    const id = url.searchParams.get("v");
    return id ? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}` : trimmed;
  }

  // arXiv 的 v1、v2 是同一篇论文的修订版，取不带版本号的摘要页。
  if (host === "arxiv.org") {
    // 新式编号是 2401.12345，旧式编号带分类目录，如 cs/0112017。
    const match = url.pathname.match(/^\/(?:abs|pdf)\/((?:[a-z-]+\/)?\d+\.\d+)(?:v\d+)?/i);
    if (match) return `https://arxiv.org/abs/${match[1]}`;
  }

  const kept: Array<[string, string]> = [];
  url.searchParams.sort();
  for (const [name, value] of url.searchParams) {
    if (!isTrackingParam(name)) kept.push([name, value]);
  }
  url.search = kept.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`).join("&");
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) url.pathname = url.pathname.slice(0, -1);

  return url.toString().replace(/%7E/gi, "~");
}

export const sha1 = (value: string) => createHash("sha1").update(value).digest("hex");

/** 去重键：规范地址的哈希。 */
export const dedupeKeyFor = (canonicalUrl: string) => sha1(canonicalUrl);

/** 标题归一化：去掉大小写、标点和空白，用来发现"换了地址但讲的是同一件事"的条目。 */
export function normalizeTitle(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export const titleKeyFor = (title: string) => {
  const normalized = normalizeTitle(title);
  return normalized.length >= 12 ? sha1(normalized) : null;
};

/** 把来源给的 HTML 或纯文本整理成适合列表页显示的纯文本摘要。 */
export function htmlToText(html: string): string {
  if (!html) return "";
  let text: string;
  if (/<[a-z!/][^>]*>/i.test(html)) {
    // 块级元素和换行标签本身不产生文字，但前后两段文字之间需要断开，否则会粘成一个词。
    const withBreaks = html.replace(/<\/?(?:p|div|li|ul|ol|h[1-6]|tr|td|th|table|blockquote|pre|section|article|aside|header|footer|figure|figcaption|dd|dt|dl)\b[^>]*>|<br\s*\/?>/gi, "\n");
    const $ = load(withBreaks, null, false);
    $("script, style, noscript").remove();
    text = $.root().text();
  } else {
    // 没有标签时不走 HTML 解析（避免把 "a < b" 里的 "< b" 当成标签吃掉），只解码实体。
    text = decodeHTML(html);
  }
  return text.replace(/\s+/g, " ").trim();
}

/** 按字符截断，尽量停在句子或词的边界上。 */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const cut = Math.max(head.lastIndexOf("。"), head.lastIndexOf("！"), head.lastIndexOf("？"), head.lastIndexOf(". "));
  return `${cut >= max * 0.5 ? head.slice(0, cut + 1) : head.trimEnd()}…`;
}
