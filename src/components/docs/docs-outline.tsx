"use client";

import { useEffect, useState } from "react";

import { subscribeActiveHeading } from "./docs-scroll-spy";
import type { DocsHeading } from "./docs-types";

export function DocsOutline({ headings }: { headings: readonly DocsHeading[] }) {
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);

  useEffect(() => {
    return subscribeActiveHeading(headings, setActiveId);
  }, [headings]);

  if (headings.length === 0) {
    return <aside className="docs-outline docs-outline--empty" aria-hidden="true" />;
  }

  return (
    <aside className="docs-outline" aria-label="本文小节">
      <p className="docs-outline__label">本文小节</p>
      <nav aria-label="本页大纲">
        <ol className="docs-outline__list">
          {headings.map((heading) => {
            const isCurrent = activeId === heading.id;
            return (
              <li key={heading.id} className="docs-outline__item" data-level={heading.level}>
                <a
                  href={`#${heading.id}`}
                  aria-current={isCurrent ? "location" : undefined}
                  className="docs-outline__link"
                >
                  {heading.text}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
