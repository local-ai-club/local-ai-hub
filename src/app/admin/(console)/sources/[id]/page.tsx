import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata = { title: "编辑来源" };

import { deleteSource } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EditHeader, EditLayout } from "@/components/admin/form-layout";
import { SourceForm } from "@/components/admin/source-form";
import { ArticleSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { getAdminSource, getFeedItemCountsBySource } from "@/modules/admin/queries";
import { SOURCE_TRUST_LABELS, SOURCE_TYPE_LABELS } from "@/modules/content/contracts";
import { listTopics } from "@/modules/content/queries";
import { requireAdmin } from "@/modules/admin-auth/session";
import { formatRelativeTime } from "@/lib/format";

async function SourceEditBody({ id }: { id: number }) {
  await requireAdmin();
  const [source, topicList, counts] = await Promise.all([
    getAdminSource(id),
    listTopics(),
    getFeedItemCountsBySource(id),
  ]);
  if (!source) notFound();

  return (
    <>
      <EditHeader
        title={source.name}
        meta={`${SOURCE_TYPE_LABELS[source.type]} · ${SOURCE_TRUST_LABELS[source.trust]}${
          source.minScore !== null ? ` · 最低分数 ${source.minScore}` : ""
        }`}
      />

      <EditLayout
        form={
          <SourceForm
            source={source}
            id={source.id}
            topics={topicList.map((topic) => ({ slug: topic.slug, name: topic.name }))}
          />
        }
        side={
          <>
            <section>
              <SectionHeading title="最近一轮" />
              {source.lastFetchedAt ? (
                <dl className="mt-3 space-y-2 font-mono text-[13px] leading-6 text-ink-2">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-3">结果</dt>
                    <dd>
                      <Tag tone={source.lastStatus === "ok" ? "seal" : "red"}>
                        {source.lastStatus === "ok" ? "正常" : "出错"}
                      </Tag>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-3">时间</dt>
                    <dd>{formatRelativeTime(source.lastFetchedAt)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-3">新写入</dt>
                    <dd>{source.lastItemCount ?? 0} 条</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-3">这个来源还没有被抓取过。</p>
              )}
              {source.lastError && <p className="mt-3 text-[13px] leading-5 wrap-break-word text-red">{source.lastError}</p>}
            </section>

            <section>
              <SectionHeading title="删除" />
              <p className="mt-3 text-sm leading-relaxed text-ink-3">
                这个来源一共留下了 {counts.total} 条动态，其中 {counts.approved} 条已发布。
                <strong className="font-medium text-ink">删除来源会把这些动态一起删掉，包括已经发布的。</strong>
                只是想暂停的话，把“参与抓取”关掉就够了。
              </p>
              <form action={deleteSource.bind(null, source.id)} className="mt-3">
                <ConfirmButton
                  action={deleteSource.bind(null, source.id)}
                  confirm={`确定删除来源“${source.name}”吗？它留下的 ${counts.total} 条动态（含 ${counts.approved} 条已发布）会一起被删除，不能恢复。`}
                >
                  删除这个来源和它的全部动态
                </ConfirmButton>
              </form>
            </section>
          </>
        }
      />
    </>
  );
}

async function SourceEditResolver({ params }: Pick<PageProps<"/admin/sources/[id]">, "params">) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();
  return <SourceEditBody id={numericId} />;
}

export default function AdminSourceEditPage({ params }: PageProps<"/admin/sources/[id]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <SourceEditResolver params={params} />
    </Suspense>
  );
}
