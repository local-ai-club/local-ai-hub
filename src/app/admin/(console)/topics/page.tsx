import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { Suspense } from "react";

export const metadata = { title: "技术方案专题" };

import { setTopicPublished } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/form-layout";
import { Button, ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { listAdminTopics } from "@/modules/admin/queries";
import { requireAdmin } from "@/modules/admin-auth/session";
import { asRoute } from "@/lib/routes";
import { formatFullDate } from "@/lib/format";

async function TopicsBody() {
  await requireAdmin();
  const topicList = await listAdminTopics();

  return (
    <>
      <PageTitle
        title="技术方案专题"
        note={`共 ${topicList.length} 篇 · 按建议阅读顺序`}
        actions={
          <ButtonLink href="/admin/topics/new" variant="solid" size="sm">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
            新建专题
          </ButtonLink>
        }
      />

      <div className="mt-5 overflow-x-auto">
        <table className="spec-table">
          <thead>
            <tr>
              <th scope="col">顺序</th>
              <th scope="col">标题</th>
              <th scope="col">标签</th>
              <th scope="col">状态</th>
              <th scope="col">更新于</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {topicList.map((topic, index) => (
              <tr key={topic.id}>
                <td className="font-mono text-[13px] tabular-nums">{String(index + 1).padStart(2, "0")}</td>
                <td className="max-w-[26rem]">
                  <Link href={asRoute(`/admin/topics/${topic.id}`)} className="font-medium text-ink hover:text-seal hover:underline">
                    {topic.name}
                  </Link>
                  <p className="font-mono text-xs leading-5 text-ink-3">{topic.slug}</p>
                </td>
                <td className="whitespace-nowrap">{topic.kicker}</td>
                <td className="whitespace-nowrap">
                  {topic.published ? <Tag tone="seal">已发布</Tag> : <Tag tone="neutral">未发布</Tag>}
                </td>
                <td className="whitespace-nowrap font-mono text-[13px]">{formatFullDate(topic.updatedAt)}</td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <ButtonLink href={asRoute(`/admin/topics/${topic.id}`)} size="sm">
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      编辑
                    </ButtonLink>
                    <form action={setTopicPublished.bind(null, topic.id, !topic.published)}>
                      <Button type="submit" size="sm" variant={topic.published ? "ghost" : "outline"}>
                        {topic.published ? "下线" : "发布"}
                      </Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminTopicsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} />}>
      <TopicsBody />
    </Suspense>
  );
}
