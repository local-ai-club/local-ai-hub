"use client";

import { useActionState } from "react";

import { triggerStaticDeployAction } from "@/app/admin/actions";
import { FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";

export function DeployStaticButton({ className }: { className?: string }) {
  const [state, action] = useActionState(triggerStaticDeployAction, null);

  return (
    <form action={action} className={className}>
      <SubmitButton pendingLabel="正在触发线上发布…" className="w-full">
        发布最新内容到线上
      </SubmitButton>
      <FormStatus state={state} className="mt-3" />
    </form>
  );
}
