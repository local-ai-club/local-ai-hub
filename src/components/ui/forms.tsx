import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/* 输入控件：直角，1px 描边，静止时是发丝线，获得焦点时变成墨线。 */
const controlClass =
  "w-full border border-rule-strong bg-transparent px-3 text-[15px] leading-6 text-ink " +
  "placeholder:text-ink-3 focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-seal " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export function Input({ className, invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(controlClass, "h-10", invalid && "border-red", className)}
      {...props}
    />
  );
}

export function Textarea({ className, invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(controlClass, "block py-2 leading-relaxed", invalid && "border-red", className)}
      {...props}
    />
  );
}

export function Select({ className, invalid, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <span className="relative block">
      <select
        aria-invalid={invalid || undefined}
        className={cn(controlClass, "h-10 appearance-none pr-9", invalid && "border-red", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-3"
        strokeWidth={1.5}
      />
    </span>
  );
}

/** 原生的复选框，只用强调色把它归入这套色板。 */
export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      className={cn("h-4 w-4 shrink-0 accent-[var(--seal)]", className)}
      {...props}
    />
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("block text-sm leading-6 font-medium text-ink", className)} {...props} />;
}

/** 一个勾选项：复选框和文字包在同一个 label 里，点文字也能勾。 */
export function CheckboxField({ className, children, ...props }: ComponentProps<"input"> & { children: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm leading-6 text-ink", className)}>
      <Checkbox {...props} />
      <span>{children}</span>
    </label>
  );
}

/** 表单里的一栏：标签、控件、提示和错误。 */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] leading-5 text-red" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] leading-5 text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}
