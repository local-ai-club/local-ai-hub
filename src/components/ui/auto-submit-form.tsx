"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useTransition } from "react";

import { asRoute } from "@/lib/routes";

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
