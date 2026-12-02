import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { Suspense } from "react";

export const metadata = { title: "工具条目" };

import { setToolPublished } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/form-layout";
import { Button, ButtonLink } from "@/components/ui/button";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { Input, Select } from "@/components/ui/forms";
import { Pagination } from "@/components/ui/pagination";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { ADMIN_PAGE_SIZE, listAdminTools } from "@/modules/admin/queries";
import { TOOL_CATEGORIES, toolCategory } from "@/modules/content/contracts";
import { totalPages } from "@/modules/content/filters";
import { requireAdmin } from "@/modules/admin-auth/session";
import { asRoute } from "@/lib/routes";
import { formatFullDate } from "@/lib/format";
import { paramPage, paramString } from "@/lib/params";

async function ToolsBody({ searchParams }: Pick<PageProps<"/admin/tools">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const page = paramPage(params.page);
  const category = TOOL_CATEGORIES.some((item) => item.id === paramString(params.category))
    ? paramString(params.category)
    : undefined;
  const q = paramString(params.q).trim();

  const { items, total } = await listAdminTools({ page, category, q });
  const keep = (overrides: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ category, q: q || undefined, ...overrides })) {
      if (value !== undefined && value !== "") search.set(key, String(value));
    }
    const query = search.toString();
    return query ? `/admin/tools?${query}` : "/admin/tools";
  };

  return (
    <>
      <PageTitle
        title="工具条目"
        note={`共 ${total} 个`}
        actions={
          <ButtonLink href="/admin/tools/new" variant="solid" size="sm">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
            新建条目
          </ButtonLink>
        }
      />

      <AutoSubmitForm action="/admin/tools" className="mt-5 flex flex-wrap items-center gap-3">
        <span className="w-64">
          <Input name="q" defaultValue={q} placeholder="按名称搜索" aria-label="按名称搜索" />
        </span>
        <span className="w-52">
          <Select name="category" defaultValue={category ?? ""} aria-label="按分类筛选">
            <option value="">全部分类</option>
            {TOOL_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
        </span>
      </AutoSubmitForm>

      <div className="mt-4 overflow-x-auto">
        <table className="spec-table">
          <thead>
            <tr>
              <th scope="col">名称</th>
              <th scope="col">分类</th>
              <th scope="col">状态</th>
              <th scope="col">星标</th>
              <th scope="col">核实于</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td className="max-w-[22rem]">
                  <Link href={asRoute(`/admin/tools/${item.id}`)} className="font-medium text-ink hover:text-seal hover:underline">
                    {item.name}
                  </Link>
                  <p className="font-mono text-xs leading-5 text-ink-3">{item.slug}</p>
                </td>
                <td className="whitespace-nowrap">{toolCategory(item.category).label}</td>
                <td className="whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {item.published ? <Tag tone="seal">已发布</Tag> : <Tag tone="neutral">未发布</Tag>}
                    {item.featured && <Tag tone="solid">精选</Tag>}
                  </div>
                </td>
                <td className="font-mono text-[13px] tabular-nums">{item.stars?.toLocaleString("en-US") ?? "—"}</td>
                <td className="whitespace-nowrap font-mono text-[13px]">
                  {item.verifiedAt ? formatFullDate(item.verifiedAt) : "—"}
                </td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <ButtonLink href={asRoute(`/admin/tools/${item.id}`)} size="sm">
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      编辑
                    </ButtonLink>
                    <form action={setToolPublished.bind(null, item.id, !item.published)}>
                      <Button type="submit" size="sm" variant={item.published ? "ghost" : "outline"}>
                        {item.published ? "下线" : "发布"}
                      </Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="border-b border-rule py-6 text-sm leading-relaxed text-ink-2">没有符合条件的条目。</p>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages(total, ADMIN_PAGE_SIZE * 2)} hrefFor={(next) => keep({ page: next > 1 ? next : undefined })} />
    </>
  );
}

export default function AdminToolsPage({ searchParams }: PageProps<"/admin/tools">) {
  return (
    <Suspense fallback={<ListSkeleton rows={10} />}>
      <ToolsBody searchParams={searchParams} />
    </Suspense>
  );
}
