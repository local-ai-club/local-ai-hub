"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

import { Button, type ButtonAppearance } from "@/components/ui/button";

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
