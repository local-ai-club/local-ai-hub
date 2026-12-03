import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/section-heading";

export function EditLayout({ form, side }: { form: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
      <div className="min-w-0 space-y-9">{form}</div>
      <aside className="space-y-8 lg:sticky lg:top-6">{side}</aside>
    </div>
  );
}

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
