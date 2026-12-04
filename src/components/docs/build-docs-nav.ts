import { TOOL_CATEGORIES } from "@/modules/content/contracts";
import type { TopicListItem } from "@/modules/content/queries";

import type { DocsPageGroup } from "./docs-types";

export function buildDocsPageGroups(topics: readonly TopicListItem[]): DocsPageGroup[] {
  return [
    {
      id: "overview",
      label: "阅读起点",
      items: [{ href: "/topics", title: "技术方案总览" }],
    },
    {
      id: "topics",
      label: "技术方案",
      items: topics.map((topic, index) => ({
        href: `/topics/${topic.slug}`,
        title: topic.name,
        index: String(index + 1).padStart(2, "0"),
      })),
    },
    {
      id: "directory",
      label: "工具目录分类",
      items: TOOL_CATEGORIES.map((category) => ({
        href: `/directory?category=${category.id}`,
        title: category.label,
      })),
    },
    {
      id: "reference",
      label: "站内参考",
      items: [
        { href: "/feed", title: "最新动态" },
        { href: "/about", title: "关于本站" },
      ],
    },
  ];
}
