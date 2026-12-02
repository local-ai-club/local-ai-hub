import { Suspense } from "react";

import { PageTitle } from "@/components/admin/form-layout";
import { SourceForm } from "@/components/admin/source-form";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/modules/admin-auth/session";
import { listTopics } from "@/modules/content/queries";

export const metadata = { title: "新建抓取来源" };

async function NewSourceBody() {
  await requireAdmin();
  const topicList = await listTopics();
  return (
    <>
      <PageTitle title="新建抓取来源" note="保存后从下一轮抓取开始生效" />
      <div className="mt-8 max-w-3xl">
        <SourceForm topics={topicList.map((topic) => ({ slug: topic.slug, name: topic.name }))} />
      </div>
    </>
  );
}

export default function AdminNewSourcePage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} />}>
      <NewSourceBody />
    </Suspense>
  );
}
