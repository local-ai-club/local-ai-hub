import { visit } from "unist-util-visit";
import type { Nodes, Root, Table } from "mdast";

/** 单元格里的纯文字，用来当列名。链接、加粗这类行内节点只取其中的文字。 */
function nodeText(node: Nodes): string {
  switch (node.type) {
    case "text":
    case "inlineCode":
      return node.value;
    case "image":
      return node.alt ?? "";
    case "html":
      return node.value.replace(/<[^>]*>/g, "");
    case "break":
      return "";
    default:
      return "children" in node ? node.children.map(nodeText).join("") : "";
  }
}

/**
 * 给表格正文里的每个单元格写上它所在的列名（data-label）。
 * 窄栏下对比表按行拆成条目，每格前面要显示列名，见 globals.css 里的 .table-wrap。
 * 三列以上的表标上 table-compare：只有它们需要拆，两列的表在手机上也放得下。
 * 表头行不动，宽屏上它照常显示在表格顶部。
 */
export function remarkTableLabels() {
  return (tree: Root) => {
    visit(tree, "table", (table: Table) => {
      const [head, ...body] = table.children;
      if (!head) return;
      const labels = head.children.map(nodeText);
      // 两列的表在手机上也放得下，不拆，也就不用写列名。
      if (labels.length < 3) return;
      table.data = { ...table.data, hProperties: { ...table.data?.hProperties, className: ["table-compare"] } };
      for (const row of body) {
        row.children.forEach((cell, column) => {
          const label = labels[column];
          if (!label) return;
          cell.data = { ...cell.data, hProperties: { ...cell.data?.hProperties, dataLabel: label } };
        });
      }
    });
  };
}
