"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

import { Button, type ButtonAppearance } from "@/components/ui/button";

/** 提交按钮：提交期间禁用并改写文字，避免重复提交。 */
export function SubmitButton({
  children,
  pendingLabel = "处理中…",
  className,
  variant,
  size,
}: ButtonAppearance & { children: ReactNode; pendingLabel?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
