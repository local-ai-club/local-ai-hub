import type { ComponentProps } from "react";
import type { ExtraProps } from "react-markdown";

// 解构剔除 react-markdown 传入的 AST node，避免透传到 DOM。
export function MarkdownTable({ node, children, ...props }: ComponentProps<"table"> & ExtraProps) {
  return (
    <div className="table-wrap overflow-x-auto">
      <table {...props}>{children}</table>
    </div>
  );
}

// 内层 span 将子内容聚拢，使窄屏网格布局中整体落入取值列。
export function MarkdownCell({ node, children, ...props }: ComponentProps<"td"> & ExtraProps) {
  return (
    <td {...props}>
      <span>{children}</span>
    </td>
  );
}
