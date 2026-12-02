"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useTransition } from "react";

import { asRoute } from "@/lib/routes";

/**
 * 用下拉框筛选的 GET 表单。没有 JavaScript 时是一个带"应用"按钮的普通表单；
 * 有 JavaScript 时一改就提交，并且不把空值的参数带进地址。
 */
export function AutoSubmitForm({
  action,
  className,
  submitLabel = "应用筛选",
  children,
}: {
  action: string;
  className?: string;
  submitLabel?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const submit = (form: HTMLFormElement) => {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form).entries()) {
      if (typeof value === "string" && value.trim() !== "") params.set(key, value.trim());
    }
    const query = params.toString();
    startTransition(() => {
      router.push(asRoute(query ? `${action}?${query}` : action));
    });
  };

  return (
    <form
      action={action}
      method="get"
      className={className}
      aria-busy={pending || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
      onChange={(event) => {
        if ((event.target as HTMLElement).tagName === "SELECT") submit(event.currentTarget);
      }}
    >
      {children}
      <noscript>
        <button type="submit">{submitLabel}</button>
      </noscript>
    </form>
  );
}
