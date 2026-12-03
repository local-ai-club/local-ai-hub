"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ConfirmButton({
  action,
  confirm,
  children,
  className,
}: {
  action: (formData: FormData) => Promise<void> | void;
  confirm: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      formAction={action}
      onClick={(event) => {
        if (!window.confirm(confirm)) event.preventDefault();
      }}
      className={cn(
        "cursor-pointer rounded-none border border-red px-4 py-2 text-sm font-medium text-red transition-colors hover:bg-red-tint",
        className,
      )}
    >
      {children}
    </button>
  );
}
