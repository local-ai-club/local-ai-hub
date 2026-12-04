"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { asRoute } from "@/lib/routes";
import { prefersReducedMotion } from "./docs-scroll-spy";
import type { DocsPageGroup } from "./docs-types";

const STORAGE_KEY = "local-ai-docs-pagelist-scroll";
const EDGE_THRESHOLD = 2;

function readSavedScroll(): number | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveScroll(scrollTop: number): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(Math.round(scrollTop)));
  } catch {
    // Ignore storage quota or privacy-mode restrictions
  }
}

export function DocsPageList({
  groups,
  currentHref,
}: {
  groups: readonly DocsPageGroup[];
  currentHref: string;
}) {
  const searchId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [moreAbove, setMoreAbove] = useState(false);
  const [moreBelow, setMoreBelow] = useState(false);

  const syncEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const above = el.scrollTop > EDGE_THRESHOLD;
    const below = el.scrollTop + el.clientHeight < el.scrollHeight - EDGE_THRESHOLD;
    setMoreAbove((prev) => (prev === above ? prev : above));
    setMoreBelow((prev) => (prev === below ? prev : below));
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const saved = readSavedScroll();
    if (saved !== null) {
      el.scrollTop = saved;
    }

    const active = el.querySelector<HTMLElement>('a[aria-current="page"]');
    if (active && el.clientHeight > 0) {
      const containerRect = el.getBoundingClientRect();
      const itemRect = active.getBoundingClientRect();
      const itemTop = itemRect.top - containerRect.top + el.scrollTop;
      const itemBottom = itemTop + itemRect.height;

      if (saved === null) {
        const centered = Math.max(0, itemTop - (el.clientHeight - itemRect.height) / 2);
        el.scrollTop = centered;
      } else if (itemBottom <= el.scrollTop || itemTop >= el.scrollTop + el.clientHeight) {
        const centered = Math.max(0, itemTop - (el.clientHeight - itemRect.height) / 2);
        el.scrollTop = centered;
      }
    }

    saveScroll(el.scrollTop);
    const frameId = window.requestAnimationFrame(syncEdges);

    const onScroll = () => {
      syncEdges();
      saveScroll(el.scrollTop);
    };

    const observer = new ResizeObserver(syncEdges);
    observer.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncEdges);

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncEdges);
    };
  }, [currentHref, syncEdges]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const input = searchRef.current;
      if (!input || input.offsetParent === null) return;
      event.preventDefault();
      input.focus();
      input.select();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.round(el.clientHeight * 0.6) * direction;
    el.scrollBy({
      top: distance,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <aside className="docs-pagelist" aria-label="文档目录">
      <form action="/search" role="search" className="docs-search">
        <label htmlFor={searchId} className="sr-only">
          搜索专题与工具
        </label>
        <Search className="docs-search__icon" size={14} strokeWidth={1.5} aria-hidden="true" />
        <input
          ref={searchRef}
          id={searchId}
          name="q"
          type="search"
          placeholder="搜索专题与工具"
          autoComplete="off"
          className="docs-search__input"
        />
        <kbd className="docs-search__kbd" aria-hidden="true">
          /
        </kbd>
      </form>

      <div className="docs-pagelist__viewport">
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-visible={moreAbove ? "true" : "false"}
          className="docs-pagelist__arrow docs-pagelist__arrow--up"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => scrollByStep(-1)}
        >
          <ChevronUp size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>

        <div
          ref={scrollRef}
          className="docs-pagelist__scroll"
          data-more-above={moreAbove ? "true" : "false"}
          data-more-below={moreBelow ? "true" : "false"}
        >
          <nav aria-label="页面列表">
            {groups.map((group) => (
              <div key={group.id} className="docs-pagelist__group">
                <p className="docs-pagelist__group-label">{group.label}</p>
                <ul className="docs-pagelist__items">
                  {group.items.map((item) => {
                    const active = item.href === currentHref;
                    return (
                      <li key={item.href}>
                        <Link
                          href={asRoute(item.href)}
                          aria-current={active ? "page" : undefined}
                          className="docs-pagelist__link"
                          onClick={() => {
                            if (scrollRef.current) saveScroll(scrollRef.current.scrollTop);
                          }}
                        >
                          {item.index && <span className="docs-pagelist__index">{item.index}</span>}
                          <span className="docs-pagelist__text">{item.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-visible={moreBelow ? "true" : "false"}
          className="docs-pagelist__arrow docs-pagelist__arrow--down"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => scrollByStep(1)}
        >
          <ChevronDown size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
