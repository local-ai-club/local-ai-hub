"use client";

import { useActionState } from "react";

import { runIngestAction } from "@/app/admin/actions";
import { FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";

export function RunIngestButton({ className }: { className?: string }) {
  const [state, action] = useActionState(runIngestAction, null);

  return (
    <form action={action} className={className}>
      <SubmitButton variant="solid" pendingLabel="抓取中，大约需要一分钟…" className="w-full">
        立即抓取一轮
      </SubmitButton>
      <FormStatus state={state} className="mt-3" />
    </form>
  );
}
