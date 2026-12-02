import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { Suspense } from "react";

export const metadata = { title: "抓取来源" };

import { setSourceAutoApprove, setSourceEnabled } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/form-layout";
import { Button, ButtonLink } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { listAdminSources } from "@/modules/admin/queries";
import { SOURCE_TRUST_LABELS, SOURCE_TYPE_LABELS } from "@/modules/content/contracts";
import { requireAdmin } from "@/modules/admin-auth/session";
import { asRoute } from "@/lib/routes";
import { formatRelativeTime } from "@/lib/format";

async function SourcesBody() {
  await requireAdmin();
  const sourceList = await listAdminSources();

  return (
    <>
      <PageTitle
        title="抓取来源"
        note={`共 ${sourceList.length} 个，${sourceList.filter((source) => source.enabled).length} 个启用中`}
        actions={
          <ButtonLink href="/admin/sources/new" variant="solid" size="sm">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
            新建来源
          </ButtonLink>
        }
      />

      <div className="mt-5 overflow-x-auto">
        <table className="spec-table">
          <thead>
            <tr>
              <th scope="col">名称</th>
              <th scope="col">类型</th>
              <th scope="col">信任</th>
              <th scope="col">自动通过</th>
              <th scope="col">参与抓取</th>
              <th scope="col">最近一轮</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {sourceList.map((source) => (
              <tr key={source.id}>
                <td className="max-w-[18rem]">
                  <Link href={asRoute(`/admin/sources/${source.id}`)} className="font-medium text-ink hover:text-seal hover:underline">
                    {source.name}
                  </Link>
                  {source.lastError && (
                    <p className="mt-0.5 line-clamp-1 font-mono text-xs leading-5 text-red" title={source.lastError}>
                      {source.lastError}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap">{SOURCE_TYPE_LABELS[source.type]}</td>
                <td className="whitespace-nowrap">{SOURCE_TRUST_LABELS[source.trust]}</td>
                <td className="whitespace-nowrap">
                  <form action={setSourceAutoApprove.bind(null, source.id, !source.autoApprove)}>
                    <Button type="submit" size="sm" variant={source.autoApprove ? "solid" : "ghost"}>
                      {source.autoApprove ? "开" : "关"}
                    </Button>
                  </form>
                </td>
                <td className="whitespace-nowrap">
                  <form action={setSourceEnabled.bind(null, source.id, !source.enabled)}>
                    <Button type="submit" size="sm" variant={source.enabled ? "solid" : "ghost"}>
                      {source.enabled ? "是" : "否"}
                    </Button>
                  </form>
                </td>
                <td className="whitespace-nowrap">
                  {source.lastFetchedAt ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Tag tone={source.lastStatus === "ok" ? "seal" : "red"}>
                        {source.lastStatus === "ok" ? "正常" : "出错"}
                      </Tag>
                      <span className="font-mono text-[13px]">{formatRelativeTime(source.lastFetchedAt)}</span>
                    </div>
                  ) : (
                    <span className="text-ink-3">还没抓过</span>
                  )}
                </td>
                <td>
                  <ButtonLink href={asRoute(`/admin/sources/${source.id}`)} size="sm">
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                    编辑
                  </ButtonLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminSourcesPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={10} />}>
      <SourcesBody />
    </Suspense>
  );
}
