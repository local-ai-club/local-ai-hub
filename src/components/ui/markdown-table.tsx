import type { ComponentProps } from "react";
import type { ExtraProps } from "react-markdown";

/**
 * 正文表格的容器。宽表在它里面横向滚动；它按文章栏的实际宽度决定表格要不要拆成条目，
 * 见 globals.css 里的 .table-wrap。它同时是绝对定位后代的包含块，
 * 表格里外链给读屏软件用的隐藏文字才不会越过它、把整页撑宽。
 * react-markdown 额外传进来的 node 不是 DOM 属性，要单独取出来，其余属性原样放到 table 上：
 * remark-table-labels 写的 table-compare 类名就在其中。
 */
export function MarkdownTable({ node, children, ...props }: ComponentProps<"table"> & ExtraProps) {
  return (
    <div className="table-wrap overflow-x-auto">
      <table {...props}>{children}</table>
    </div>
  );
}

/** 单元格。保留插件写在它上面的列名；内容包进一层元素，窄栏下才能整体落在"取值"那一栏。 */
export function MarkdownCell({ node, children, ...props }: ComponentProps<"td"> & ExtraProps) {
  return (
    <td {...props}>
      <span>{children}</span>
    </td>
  );
}
