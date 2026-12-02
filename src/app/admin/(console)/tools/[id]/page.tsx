import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Suspense } from "react";

export const metadata = { title: "编辑工具条目" };

import { deleteTool, setToolPublished } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EditHeader, EditLayout } from "@/components/admin/form-layout";
import { ToolForm } from "@/components/admin/tool-form";
import { Button, ButtonAnchor } from "@/components/ui/button";
import { ArticleSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { getAdminTool } from "@/modules/admin/queries";
import { toolCategory } from "@/modules/content/contracts";
import { listTopics } from "@/modules/content/queries";
import { requireAdmin } from "@/modules/admin-auth/session";
import { formatFullDate } from "@/lib/format";

async function ToolEditBody({ id }: { id: number }) {
  await requireAdmin();
  const [tool, topicList] = await Promise.all([getAdminTool(id), listTopics()]);
  if (!tool) notFound();
  const topics = topicList.map((topic) => ({ slug: topic.slug, name: topic.name }));

  return (
    <>
      <EditHeader
        title={tool.name}
        meta={`${tool.slug} · ${toolCategory(tool.category).label}${tool.verifiedAt ? ` · 信息核实于 ${formatFullDate(tool.verifiedAt)}` : ""}`}
        links={
          tool.published ? (
            <ButtonAnchor href={`/tools/${tool.slug}`}>
              查看访客看到的页面
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </ButtonAnchor>
          ) : undefined
        }
      />

      <EditLayout
        form={<ToolForm tool={tool} id={tool.id} topics={topics} />}
        side={
          <>
            <section>
              <SectionHeading title="状态" />
              <div className="mt-3 flex flex-wrap gap-2">
                {tool.published ? <Tag tone="seal">已发布</Tag> : <Tag tone="amber">未发布</Tag>}
                {tool.featured && <Tag tone="solid">精选</Tag>}
              </div>
              <form action={setToolPublished.bind(null, tool.id, !tool.published)} className="mt-4">
                <Button type="submit" variant={tool.published ? "outline" : "solid"}>
                  {tool.published ? "下线：访客不再可见" : "发布：访客可见"}
                </Button>
              </form>
            </section>

            <section>
              <SectionHeading title="抓取到的数据" />
              <dl className="mt-3 space-y-2 font-mono text-[13px] leading-6 text-ink-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-3">GitHub 星标</dt>
                  <dd>{tool.stars?.toLocaleString("en-US") ?? "还没有抓到"}</dd>
                </div>
                {tool.starsFetchedAt && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-3">抓取时间</dt>
                    <dd>{formatFullDate(tool.starsFetchedAt)}</dd>
                  </div>
                )}
              </dl>
              {!tool.repoUrl && (
                <p className="mt-2 text-[13px] leading-5 text-ink-3">填写 GitHub 仓库地址后，下一轮抓取会开始刷新星标数。</p>
              )}
            </section>

            <section>
              <SectionHeading title="删除" />
              <p className="mt-3 text-sm leading-relaxed text-ink-3">
                删除后条目从目录和所有专题里消失，不能恢复。只是暂时不想展示的话，用下线。
              </p>
              <form action={deleteTool.bind(null, tool.id)} className="mt-3">
                <ConfirmButton action={deleteTool.bind(null, tool.id)} confirm={`确定删除“${tool.name}”吗？删除后不能恢复。`}>
                  删除这个条目
                </ConfirmButton>
              </form>
            </section>
          </>
        }
      />
    </>
  );
}

async function ToolEditResolver({ params }: Pick<PageProps<"/admin/tools/[id]">, "params">) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();
  return <ToolEditBody id={numericId} />;
}

export default function AdminToolEditPage({ params }: PageProps<"/admin/tools/[id]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <ToolEditResolver params={params} />
    </Suspense>
  );
}
