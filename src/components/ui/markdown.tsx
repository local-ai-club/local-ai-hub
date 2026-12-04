import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import type { Root } from "mdast";

import { asRoute } from "@/lib/routes";
import { MarkdownCell, MarkdownTable } from "@/components/ui/markdown-table";
import { remarkTableLabels } from "@/components/ui/remark-table-labels";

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

const components: Components = {
  a({ node, href, title, className, children, ...rest }) {
    void node;
    if (!href) return <>{children}</>;
    if (href.startsWith("#")) {
      return (
        <a href={href} title={title} className={className} {...rest}>
          {children}
        </a>
      );
    }
    if (href.startsWith("/")) {
      return (
        <Link href={asRoute(href)} title={title} className={className}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} title={title} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
        <span className="sr-only">（在新标签页打开）</span>
      </a>
    );
  },
  table: MarkdownTable,
  td: MarkdownCell,
};

export function TopicMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="article-body">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkHeadingIds, remarkTableLabels]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
