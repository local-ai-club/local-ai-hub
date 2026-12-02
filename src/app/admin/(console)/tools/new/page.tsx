import { Suspense } from "react";

import { ToolForm } from "@/components/admin/tool-form";
import { PageTitle } from "@/components/admin/form-layout";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/modules/admin-auth/session";
import { listTopics } from "@/modules/content/queries";

export const metadata = { title: "新建工具条目" };

async function NewToolBody() {
  await requireAdmin();
  const topicList = await listTopics();
  return (
    <>
      <PageTitle title="新建工具条目" note="保存后可以直接在后台继续修改" />
      <div className="mt-8">
        <ToolForm topics={topicList.map((topic) => ({ slug: topic.slug, name: topic.name }))} />
      </div>
    </>
  );
}

export default function AdminNewToolPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} />}>
      <NewToolBody />
    </Suspense>
  );
}
