import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import type { Root } from "mdast";

import { asRoute } from "@/lib/routes";
import { MarkdownCell, MarkdownTable } from "@/components/ui/markdown-table";
import { remarkTableLabels } from "@/components/ui/remark-table-labels";

/**
 * 给二、三级标题按出现顺序编号，锚点是 h-1、h-2……
 * 中文标题做不成稳定的拼音锚点，顺序编号在任何语言里都成立。
 * 正文上方的小目录按同样的顺序取标题，两边一一对上。
 */
function remarkHeadingIds() {
  return (tree: Root) => {
    let index = 0;
    visit(tree, "heading", (node) => {
      index += 1;
      node.data = {
        ...node.data,
        hProperties: { ...(node.data?.hProperties ?? {}), id: `h-${index}` },
      };
    });
  };
}

// 覆盖某个标签时要把它已有的属性带上，否则插件写在节点上的类名和列名会在这一步丢掉。
const components: Components = {
  a({ href, title, children }) {
    if (!href) return <>{children}</>;
    if (href.startsWith("/")) {
      return (
        <Link href={asRoute(href)} title={title}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} title={title} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="sr-only">（在新标签页打开）</span>
      </a>
    );
  },
  table: MarkdownTable,
  td: MarkdownCell,
};

/** 专题正文的渲染。Markdown 是站方自己写的，不解析其中的原始 HTML。 */
export function TopicMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="article-body">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkHeadingIds, remarkTableLabels]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
