import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

/** 后台表单的一栏：栏目标题下压一条细线，下面是字段。 */
export function FormSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-5", className)}>
      <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** 编辑页的两栏：左边是表单，右边是状态和操作。 */
export function EditLayout({ form, side }: { form: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
      <div className="min-w-0 space-y-9">{form}</div>
      <aside className="space-y-8 lg:sticky lg:top-6">{side}</aside>
    </div>
  );
}

/** 编辑页的标题行：名称、站内链接、一行说明。 */
export function EditHeader({
  title,
  meta,
  links,
}: {
  title: ReactNode;
  meta?: ReactNode;
  links?: ReactNode;
}) {
  return (
    <header className="mb-8 border-b border-rule-strong pb-6">
      <h1 className="font-display text-[32px] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">{title}</h1>
      {meta && <p className="mt-2 font-mono text-[13px] leading-6 text-ink-3">{meta}</p>}
      {links && <div className="mt-4 flex flex-wrap gap-2">{links}</div>}
    </header>
  );
}

export function PageTitle({ title, note, actions }: { title: ReactNode; note?: ReactNode; actions?: ReactNode }) {
  return <SectionHeading as="h1" compact title={title} note={note} actions={actions} />;
}
