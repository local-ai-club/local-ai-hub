"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/submit-button";
import { Field, Input } from "@/components/ui/forms";
import type { ActionState } from "@/modules/admin/schemas";

const INITIAL: ActionState = { ok: true, error: null, fieldErrors: {} };

/** 登录表单。是否已经登录由页面在服务端判断，这里只负责收集邮箱和密码。 */
export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(loginAction, INITIAL);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && (
        <p role="alert" className="border border-red/35 bg-red-tint px-4 py-3 text-sm leading-relaxed text-red">
          {state.error}
        </p>
      )}
      <Field label="邮箱" htmlFor="email" error={state.fieldErrors?.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="username" required invalid={!!state.fieldErrors?.email} />
      </Field>
      <Field label="密码" htmlFor="password" error={state.fieldErrors?.password?.[0]}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          invalid={!!state.fieldErrors?.password}
        />
      </Field>
      {next && <input type="hidden" name="next" value={next} />}
      <SubmitButton variant="solid" pendingLabel="登录中…" className="w-full">
        登录
      </SubmitButton>
    </form>
  );
}
