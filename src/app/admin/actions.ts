"use server";

import { eq, inArray, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { feedItems, getDatabase, sources, tools, topics } from "@/db";
import { verifyAdminCredentials } from "@/modules/admin-auth/admins";
import { isLocked, recordFailure, resetFailures } from "@/modules/admin-auth/rate-limit";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/modules/admin-auth/session";
import { triggerStaticDeploy } from "@/modules/admin/deploy";
import {
  failureState,
  feedItemEditFromForm,
  feedItemEditSchema,
  fieldErrorsOf,
  loginSchema,
  sourceInputFromForm,
  sourceInputSchema,
  savedState,
  successState,
  toolInputFromForm,
  toolInputSchema,
  topicInputFromForm,
  topicInputSchema,
  type ActionState,
} from "@/modules/admin/schemas";
import { FEED_ITEM_STATUSES, type FeedItemStatus } from "@/modules/content/contracts";
import { feedItemSearchValues, toolContentValues, topicContentValues } from "@/modules/content/content-values";
import { CONTENT_TAG, FEED_TAG } from "@/modules/content/queries";
import { canonicalizeUrl } from "@/modules/ingest/normalize";
import { runIngest } from "@/modules/ingest/run";
import { asRoute } from "@/lib/routes";
import { acquireIngestLock, releaseIngestLock } from "@/modules/ingest/lock";

/**
 * 后台的全部写操作。
 * 每个操作第一件事都是 requireAdmin()：Server Action 可以被任何人直接 POST 调用，
 * 不能指望"只有登录后才看得到按钮"。
 *
 * 改动公开内容后调用 updateTag 让缓存失效，访客看到的就是新内容。
 */

const POSTGRES_UNIQUE_VIOLATION = "23505";
const MAX_BULK_IDS = 200;

const isSafeNextPath = (value: FormDataEntryValue | null): value is string =>
  typeof value === "string" && value.startsWith("/admin") && !value.startsWith("//");

async function clientIp(): Promise<string> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || store.get("x-real-ip") || "local";
}

/* ---------- 登录 ---------- */

export async function loginAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return failureState("请检查输入", fieldErrorsOf(parsed.error));

  const key = `${parsed.data.email.trim().toLowerCase()}|${await clientIp()}`;
  if (isLocked(key)) return failureState("尝试次数过多，请 15 分钟后再试。");

  const adminId = await verifyAdminCredentials(getDatabase(), parsed.data);
  if (adminId === null) {
    recordFailure(key);
    return failureState("邮箱或密码不对。");
  }
  resetFailures(key);
  await createAdminSession(adminId);

  const next = formData.get("next");
  redirect(isSafeNextPath(next) ? asRoute(next) : "/admin");
}

export async function logoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

/* ---------- 动态条目 ---------- */

async function applyFeedItemStatus(ids: number[], status: FeedItemStatus): Promise<void> {
  const now = new Date();
  await getDatabase()
    .update(feedItems)
    .set({
      status,
      decidedAt: status === "pending" ? null : now,
      approvedAt: status === "approved" ? now : null,
      updatedAt: now,
    })
    .where(inArray(feedItems.id, ids));
  updateTag(FEED_TAG);
}

const isFeedItemStatus = (value: string): value is FeedItemStatus =>
  (FEED_ITEM_STATUSES as readonly string[]).includes(value);

/**
 * 待审池和审核详情页共用的审核动作。同一个表单里的按钮用"名字表示动作、值表示条目"来区分：
 *   <button name="approve" value={id}>通过</button>             处理单条
 *   <button name="bulk" value="approved">批量通过</button>       处理所有勾选的 name="ids"
 */
export async function queueAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const bulk = formData.get("bulk");
  if (typeof bulk === "string" && isFeedItemStatus(bulk)) {
    const ids = formData
      .getAll("ids")
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0)
      .slice(0, MAX_BULK_IDS);
    if (ids.length > 0) await applyFeedItemStatus(ids, bulk);
    return;
  }

  const single: Array<[name: string, status: FeedItemStatus]> = [
    ["approve", "approved"],
    ["reject", "rejected"],
    ["restore", "pending"],
    ["archive", "archived"],
  ];
  for (const [name, status] of single) {
    const raw = formData.get(name);
    if (typeof raw === "string") {
      const id = Number(raw);
      if (Number.isInteger(id) && id > 0) await applyFeedItemStatus([id], status);
      return;
    }
  }
}

export async function updateFeedItem(id: number, _previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = feedItemEditSchema.safeParse(feedItemEditFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));
  const input = parsed.data;

  const db = getDatabase();
  const existing = await db
    .select({ title: feedItems.title, excerpt: feedItems.excerpt })
    .from(feedItems)
    .where(eq(feedItems.id, id))
    .limit(1);
  const current = existing[0];
  if (!current) return failureState("这条内容不存在。");

  try {
    await db
      .update(feedItems)
      .set({
        titleZh: input.titleZh ?? null,
        summaryZh: input.summaryZh ?? null,
        url: input.url,
        canonicalUrl: canonicalizeUrl(input.url),
        topicSlugs: input.topicSlugs,
        itemType: input.itemType,
        isFeatured: input.isFeatured,
        ...feedItemSearchValues({
          title: current.title,
          titleZh: input.titleZh ?? null,
          excerpt: current.excerpt,
          summaryZh: input.summaryZh ?? null,
        }),
        updatedAt: new Date(),
      })
      .where(eq(feedItems.id, id));
  } catch (error) {
    if ((error as { code?: string }).code === POSTGRES_UNIQUE_VIOLATION) {
      return failureState("已经有另一条内容指向这个地址。", { url: ["换一个地址，或者删掉那条重复的内容"] });
    }
    throw error;
  }

  updateTag(FEED_TAG);
  return savedState;
}

export async function deleteFeedItem(id: number): Promise<void> {
  await requireAdmin();
  await getDatabase().delete(feedItems).where(eq(feedItems.id, id));
  updateTag(FEED_TAG);
}

/* ---------- 目录条目 ---------- */

export async function createTool(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = toolInputSchema.safeParse(toolInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));

  const db = getDatabase();
  const taken = await db.select({ id: tools.id }).from(tools).where(eq(tools.slug, parsed.data.slug)).limit(1);
  if (taken.length > 0) return failureState("保存失败", { slug: ["这个 slug 已经被另一个条目占用了"] });

  const [created] = await db
    .insert(tools)
    .values(toolContentValues({ ...parsed.data, verifiedAt: new Date() }))
    .returning({ id: tools.id });

  updateTag(CONTENT_TAG);
  redirect(asRoute(`/admin/tools/${created?.id ?? ""}`));
}

export async function updateTool(id: number, _previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = toolInputSchema.safeParse(toolInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));

  const db = getDatabase();
  const clash = await db
    .select({ id: tools.id })
    .from(tools)
    .where(eq(tools.slug, parsed.data.slug))
    .limit(1);
  if (clash.some((row) => row.id !== id)) {
    return failureState("保存失败", { slug: ["这个 slug 已经被另一个条目占用了"] });
  }

  await db
    .update(tools)
    .set(toolContentValues({ ...parsed.data, verifiedAt: new Date() }))
    .where(eq(tools.id, id));

  updateTag(CONTENT_TAG);
  return savedState;
}

export async function setToolPublished(id: number, published: boolean): Promise<void> {
  await requireAdmin();
  await getDatabase().update(tools).set({ published, updatedAt: new Date() }).where(eq(tools.id, id));
  updateTag(CONTENT_TAG);
}

export async function deleteTool(id: number): Promise<void> {
  await requireAdmin();
  await getDatabase().delete(tools).where(eq(tools.id, id));
  updateTag(CONTENT_TAG);
  redirect("/admin/tools");
}

/* ---------- 技术方案专题 ---------- */

export async function createTopic(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = topicInputSchema.safeParse(topicInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));

  const db = getDatabase();
  const taken = await db.select({ id: topics.id }).from(topics).where(eq(topics.slug, parsed.data.slug)).limit(1);
  if (taken.length > 0) return failureState("保存失败", { slug: ["这个 slug 已经被另一篇专题占用了"] });

  // 新专题排在最后，不打乱已有的建议阅读顺序。
  const [last] = await db.select({ order: max(topics.sortOrder) }).from(topics);
  const [created] = await db
    .insert(topics)
    .values(topicContentValues({ ...parsed.data, sortOrder: (last?.order ?? 0) + 1 }))
    .returning({ id: topics.id });

  updateTag(CONTENT_TAG);
  redirect(asRoute(`/admin/topics/${created?.id ?? ""}`));
}

export async function updateTopic(id: number, _previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = topicInputSchema.safeParse(topicInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));

  const db = getDatabase();
  const clash = await db.select({ id: topics.id }).from(topics).where(eq(topics.slug, parsed.data.slug)).limit(1);
  if (clash.some((row) => row.id !== id)) {
    return failureState("保存失败", { slug: ["这个 slug 已经被另一篇专题占用了"] });
  }

  await db.update(topics).set(topicContentValues(parsed.data)).where(eq(topics.id, id));

  updateTag(CONTENT_TAG);
  return savedState;
}

export async function setTopicPublished(id: number, published: boolean): Promise<void> {
  await requireAdmin();
  await getDatabase().update(topics).set({ published, updatedAt: new Date() }).where(eq(topics.id, id));
  updateTag(CONTENT_TAG);
}

export async function deleteTopic(id: number): Promise<void> {
  await requireAdmin();
  await getDatabase().delete(topics).where(eq(topics.id, id));
  updateTag(CONTENT_TAG);
  redirect("/admin/topics");
}

/* ---------- 抓取来源 ---------- */

export async function createSource(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = sourceInputSchema.safeParse(sourceInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));
  const input = parsed.data;

  await getDatabase().insert(sources).values({
    name: input.name,
    type: input.type,
    url: input.url ?? null,
    query: input.query ?? null,
    homeUrl: input.homeUrl ?? null,
    trust: input.trust,
    autoApprove: input.autoApprove,
    enabled: input.enabled,
    topicHints: input.topicHints,
    minScore: input.minScore ?? null,
    note: input.note ?? null,
  });

  redirect("/admin/sources");
}

export async function updateSource(id: number, _previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = sourceInputSchema.safeParse(sourceInputFromForm(formData));
  if (!parsed.success) return failureState("请检查标出的字段", fieldErrorsOf(parsed.error));
  const input = parsed.data;

  await getDatabase()
    .update(sources)
    .set({
      name: input.name,
      type: input.type,
      url: input.url ?? null,
      query: input.query ?? null,
      homeUrl: input.homeUrl ?? null,
      trust: input.trust,
      autoApprove: input.autoApprove,
      enabled: input.enabled,
      topicHints: input.topicHints,
      minScore: input.minScore ?? null,
      note: input.note ?? null,
      updatedAt: new Date(),
    })
    .where(eq(sources.id, id));

  return successState;
}

export async function setSourceEnabled(id: number, enabled: boolean): Promise<void> {
  await requireAdmin();
  await getDatabase().update(sources).set({ enabled, updatedAt: new Date() }).where(eq(sources.id, id));
}

/** 自动通过的开关。只对"命中关键词"或"官方稳定版本发布"的内容生效。 */
export async function setSourceAutoApprove(id: number, autoApprove: boolean): Promise<void> {
  await requireAdmin();
  await getDatabase().update(sources).set({ autoApprove, updatedAt: new Date() }).where(eq(sources.id, id));
}

/** 删除来源会连同它抓来的所有动态一起删掉（数据库层面是级联删除）。界面上要先确认。 */
export async function deleteSource(id: number): Promise<void> {
  await requireAdmin();
  await getDatabase().delete(sources).where(eq(sources.id, id));
  updateTag(FEED_TAG);
  redirect("/admin/sources");
}

/* ---------- 手动抓取 ---------- */

export async function runIngestAction(): Promise<ActionState> {
  await requireAdmin();
  if (!acquireIngestLock()) return failureState("已有一轮抓取正在运行，请等它结束后再刷新。");

  try {
    const summary = await runIngest(getDatabase(), {
      trigger: "manual",
      githubToken: process.env.GITHUB_TOKEN ?? null,
    });
    if (summary.inserted > 0 || summary.starsRefreshed > 0) {
      updateTag(FEED_TAG);
      updateTag(CONTENT_TAG);
    }
    const trouble = summary.errors.length > 0 ? ` 有 ${summary.errors.length} 个来源出错，详见"抓取记录"。` : "";
    return {
      ok: true,
      error: null,
      message: `取回 ${summary.fetched} 条，新写入 ${summary.inserted} 条：待审 ${summary.pending}，自动通过 ${summary.autoApproved}，判为不相关 ${summary.rejected}。${trouble}`,
    };
  } finally {
    releaseIngestLock();
  }
}

/* ---------- 触发线上静态发布 ---------- */

export async function triggerStaticDeployAction(): Promise<ActionState> {
  await requireAdmin();
  const result = await triggerStaticDeploy();
  if (!result.ok) return failureState(result.message);
  return { ok: true, error: null, message: result.message };
}
