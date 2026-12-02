---
version: 1
slug: "src-app-site-page-tsx"
primary_target: "src/app/(site)/page.tsx"
related_targets: ["src/app/(site)/layout.tsx","src/app/(site)/directory/page.tsx","src/app/(site)/tools/[slug]/page.tsx","src/app/(site)/topics/[slug]/page.tsx","src/app/(site)/feed/page.tsx","src/app/(site)/search/page.tsx"]
---

# 首页（公开站的入口）

- 范围与访客模式：`/` 及由它确立的公开站外壳（吸顶栏、页脚、列表行、筛选面板），访客模式 Operate，兼有 Read。
- 受众：使用中文、听说过本地 AI 但未系统入门的开发者，带着问题来（该装什么、我的机器能不能跑）。
- 任务与证据：搜索或按分类筛选；读到经过核实的工具、讲清取舍的专题、审核过的动态。证据是每条内容上的骑缝章与核实日期、每条动态的来源。
- 约束：构建不依赖数据库；SITE_URL 在构建时提供；移动端可用；深浅两种主题；正文中文，名称与数据保留拉丁字。
- 方向由用户在决策页的备选中亲自选定（设计年鉴图版页），不是脚本的指派。

## Direction contract

THESIS: Every entry is a plate that was checked against its own sources, with the date it was checked. A sheet that is almost white but never neutral is held together by hairlines, and one periwinkle stamp is the proof of curation. It refuses the directory default of logo cards and tinted panels.

OWN-WORLD: Uncoated near-white stock drifting warm at one corner and green at the other; ink #16181A never pure black; hairlines 1px #C9C7C4; one accent, the periwinkle seal (ink #5053A8 for text and strokes, tint #DCDDF3 for fills). One self-hosted grotesque at weight 400 carries Latin display and body; the system sans carries Chinese; mono labels of 11 to 12px carry tokens and data. Twelve columns, 40px gutters, no radius, no italics.

STORY: The visitor reads the sheet as a working directory (search, filters, ruled rows), sees on each entry that it was checked against its sources and when, and acts: searches, filters, opens an entry or a chapter.

FIRST VIEWPORT: A sticky bar of mono tokens holds the site name, nav, search and theme. Below, the sheet: a 44px title, a ruled index strip of categories, a row of four plates with crop marks and a credits row under each, the first carrying the stamp half off its corner; then two ruled lists split by a vertical hairline, 技术方案 and 最新动态. The primary action is the search field.

FORM: Dealt challenger design-annual-s-plate-section, chosen by the user over assigned candidate 6. seed: dcf5138065b59f90

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
