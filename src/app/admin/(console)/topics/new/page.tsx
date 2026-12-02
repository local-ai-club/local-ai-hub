import { Suspense } from "react";

import { TopicForm } from "@/components/admin/topic-form";
import { PageTitle } from "@/components/admin/form-layout";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/modules/admin-auth/session";

export const metadata = { title: "新建专题" };

async function NewTopicBody() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="新建专题" note="新专题排在建议阅读顺序的最后" />
      <div className="mt-8 max-w-3xl">
        <TopicForm />
      </div>
    </>
  );
}

export default function AdminNewTopicPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={8} />}>
      <NewTopicBody />
    </Suspense>
  );
}
