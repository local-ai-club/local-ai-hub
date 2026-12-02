import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Suspense } from "react";

export const metadata = { title: "编辑专题" };

import { deleteTopic, setTopicPublished } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EditHeader, EditLayout } from "@/components/admin/form-layout";
import { TopicForm } from "@/components/admin/topic-form";
import { Button, ButtonAnchor } from "@/components/ui/button";
import { ArticleSkeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Tag } from "@/components/ui/tag";
import { getAdminTopic } from "@/modules/admin/queries";
import { TOPIC_SECTIONS } from "@/modules/content/topic-file";
import { requireAdmin } from "@/modules/admin-auth/session";
import { formatFullDate } from "@/lib/format";

async function TopicEditBody({ id }: { id: number }) {
  await requireAdmin();
  const topic = await getAdminTopic(id);
  if (!topic) notFound();

  // 六个必备小节缺了哪个，在保存之前就提醒。
  const present = new Set([...topic.body.matchAll(/^## (.+)$/gm)].map((match) => (match[1] as string).trim()));
  const missing = TOPIC_SECTIONS.filter((section) => !present.has(section));

  return (
    <>
      <EditHeader
        title={topic.name}
        meta={`${topic.slug} · ${topic.kicker} · 更新于 ${formatFullDate(topic.updatedAt)}`}
        links={
          topic.published ? (
            <ButtonAnchor href={`/topics/${topic.slug}`}>
              查看访客看到的页面
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </ButtonAnchor>
          ) : undefined
        }
      />

      <EditLayout
        form={<TopicForm topic={topic} id={topic.id} />}
        side={
          <>
            <section>
              <SectionHeading title="状态" />
              <div className="mt-3">
                {topic.published ? <Tag tone="seal">已发布</Tag> : <Tag tone="amber">未发布</Tag>}
              </div>
              <form action={setTopicPublished.bind(null, topic.id, !topic.published)} className="mt-4">
                <Button type="submit" variant={topic.published ? "outline" : "solid"}>
                  {topic.published ? "下线：访客不再可见" : "发布：访客可见"}
                </Button>
              </form>
            </section>

            <section>
              <SectionHeading title="结构检查" />
              {missing.length === 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-ink-2">六个必备小节都在。</p>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-amber">
                  正文里还缺少这些二级标题：{missing.join("、")}。这不影响保存，但专题页的小目录和阅读节奏会不完整。
                </p>
              )}
            </section>

            <section>
              <SectionHeading title="删除" />
              <p className="mt-3 text-sm leading-relaxed text-ink-3">删除后这篇专题从站内消失，不能恢复。只是暂时不想展示的话，用下线。</p>
              <form action={deleteTopic.bind(null, topic.id)} className="mt-3">
                <ConfirmButton action={deleteTopic.bind(null, topic.id)} confirm={`确定删除“${topic.name}”吗？删除后不能恢复。`}>
                  删除这篇专题
                </ConfirmButton>
              </form>
            </section>
          </>
        }
      />
    </>
  );
}

async function TopicEditResolver({ params }: Pick<PageProps<"/admin/topics/[id]">, "params">) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();
  return <TopicEditBody id={numericId} />;
}

export default function AdminTopicEditPage({ params }: PageProps<"/admin/topics/[id]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <TopicEditResolver params={params} />
    </Suspense>
  );
}
