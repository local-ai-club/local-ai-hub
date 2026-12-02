---
name: "Local AI Hub"
description: "设计年鉴的图版页：一张未涂布的近白纸，靠发丝线分区，唯一的强调色是一枚长春花蓝的骑缝章"
# 颜色键沿用 src/app/globals.css 里的变量名：浅色主题（:root）用原名，深色主题（.dark）带 dark- 前缀。
# 角色对应：Primary = seal 一族，Neutral = paper / ink / rule 一族，状态 = amber / red。
colors:
  paper: "#f5f4f6"
  paper-warm: "#faf6f5"
  paper-green: "#eef3ef"
  ink: "#16181a"
  ink-2: "#5c5e61"
  ink-3: "#6a6c6e"
  seal: "#5053a8"
  seal-pale: "#9a9cd9"
  seal-tint: "#dcddf3"
  rule: "#d8d6d4"
  rule-strong: "#c9c7c4"
  amber: "#8a5a12"
  red: "#a32b22"
  red-tint: "#f5ddd9"
  selection: "#dcddf3"
  dark-paper: "#121214"
  dark-paper-warm: "#1b1719"
  dark-paper-green: "#121a1a"
  dark-ink: "#ecebef"
  dark-ink-2: "#b7b6bf"
  dark-ink-3: "#a3a2ad"
  dark-seal: "#b9bbf0"
  dark-seal-pale: "#7d80c4"
  dark-seal-tint: "#26284d"
  dark-rule: "#2c2c31"
  dark-rule-strong: "#41414a"
  dark-amber: "#e2b15c"
  dark-red: "#f0968c"
  dark-red-tint: "#3c211e"
  dark-selection: "#33356b"
typography:
  display:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(28px, 8.2vw, 44px)"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: "28px"
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Menlo, Consolas, Liberation Mono, monospace, PingFang SC, Microsoft YaHei, Noto Sans SC"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "20px"
    letterSpacing: "0.08em"
# 全站只有一档：直角。
rounded:
  none: "0"
# 键是 Tailwind 的数字档位（0.25rem 的倍数），列出公开站的内边距与间距实际用到的档。
spacing:
  "0.5": "2px"
  "1": "4px"
  "1.5": "6px"
  "2": "8px"
  "2.5": "10px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "14": "56px"
  "16": "64px"
  "24": "96px"
components:
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    height: "40px"
    padding: "0 16px"
  button-solid-hover:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "40px"
    padding: "0 16px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "40px"
    padding: "0 16px"
  button-ghost-hover:
    backgroundColor: "{colors.seal-tint}"
    textColor: "{colors.seal}"
  button-danger:
    textColor: "{colors.red}"
    rounded: "{rounded.none}"
    height: "40px"
    padding: "0 16px"
  button-danger-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
  input-search:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "36px"
    padding: "0 12px 0 36px"
  input-text:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "40px"
    padding: "0 12px"
  tag-neutral:
    textColor: "{colors.ink-3}"
  tag-seal:
    textColor: "{colors.seal}"
  tag-amber:
    textColor: "{colors.amber}"
  tag-red:
    textColor: "{colors.red}"
  tag-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "0 6px"
  chip-active:
    backgroundColor: "{colors.seal-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "2px 8px"
  pagination-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    height: "36px"
    padding: "0 8px"
  pagination-arrow:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "44px"
  plate:
    backgroundColor: "transparent"
    rounded: "{rounded.none}"
    padding: "28px 24px 12px"
---

# 设计系统：Local AI Hub

> 本文记录的是已经建成的系统，每个数值都来自 `src/app/globals.css` 和 `src/components/` 里的实际代码。范围是公开站（首页、目录、条目详情、技术方案、动态、搜索、关于、404 与出错页）。后台 `/admin` 用的是同一套变量和基础控件，只在它有独有做法的地方提到。站名 Local AI Hub 是占位名，集中在 `src/lib/site.ts` 一处。

## Overview

**Creative North Star: "设计年鉴的图版页"**

一张未涂布的近白纸，右上偏暖、左下偏绿。这张纸固定在视口上，所以无论页面多长，整张纸始终不中性。纸上只有墨、两级发丝线和一种强调色：长春花蓝的骑缝章。每个条目是一张"图版"——四角有套准十字，框里排着条目自己的信息，章压在角上、一半在框外，写明这条内容对照来源核实过、核实于哪个月。全站没有投影、没有圆角、没有斜体，层次全靠线：细线分行，重线分栏，墨线压住表格的上下沿和搜索框。

访客把这张纸当作一份可用的目录来读：吸顶栏里是站名、导航、搜索和主题切换；往下是分类索引带、一行图版、几条被竖向发丝线分开的清单。数据（许可证、平台、算力门槛、日期、数量）一律用等宽字，成句的中文用系统黑体，拉丁字只有自托管的 Schibsted Grotesk 400 一档字面。密度中等偏紧：行靠发丝线分隔，不靠留白块；列表行的行高是 24px，上下留 10–12px。

深色主题是同一张纸的负片：只换 `:root` 变量在 `.dark` 下的取值，纸墨对调，章色变浅。运动只用来反馈状态：颜色过渡 150ms、按钮 100ms；带装饰性的只有骑缝章——外圈文字 25 秒转一圈。明确不用的做法：带 logo 的卡片墙、整块染色的面板容器、投影、圆角、斜体、第二种强调色。

**Key Characteristics:**
- 一张不中性的近白纸：右上偏暖、左下偏绿的两处径向色偏；深色主题是它的负片
- 两级发丝线加墨线承担所有分区：细线分行，重线分栏，墨线压住需要分量的边界
- 唯一强调色是长春花蓝的骑缝章，压在图版角上，一半在框外
- 所有矩形都是直角；圆只属于章、7px 的指示点和主题切换按钮的命中区
- 没有投影；层次靠线、实心墨块和纸面的色偏
- 一种拉丁字（Schibsted Grotesk，仅 400 一档）；中文用系统黑体；事实与标签用 JetBrains Mono
- 列表行按自己所在容器的宽度决定数据栏放在右边还是标题下方
- 专题正文每个块最宽 612px，只有对比表用满整栏

## Colors

纸与墨构成中性族，强调色只有长春花蓝一族，琥珀与朱红只在表达状态时出现；每个变量在浅色（`:root`）和深色（`.dark`）下各有一个取值。

### Primary

- **长春花蓝（骑缝章蓝）**（`seal`，#5053a8）：骑缝章的线条与文字、正文里的链接、整行悬停时的标题、页码和小目录链接的悬停色、输入光标、文本输入的焦点环、专题页顶端的阅读进度线。深色主题里它变浅（`dark-seal`，#b9bbf0）。
- **章色淡底**（`seal-tint`，#dcddf3）：只做底色——已选的筛选条件（70% 不透明度，悬停时 100%）、正文里的行内代码、幽灵按钮的悬停、分类索引格的悬停（60%）、搜索页建议词的悬停。
- **浅章蓝**（`seal-pale`，#9a9cd9）：只做 7px 的指示点——选中的筛选项、条目详情亮点列表的圆点。对纸面的对比度只有约 2.4:1，不承载文字。

### Neutral

- **纸白**（`paper`，#f5f4f6）：页面底色；也是实心墨块（主要按钮、当前页码、当前排序项、实心标签）上的文字色。
- **暖角**（`paper-warm`，#faf6f5）与**绿角**（`paper-green`，#eef3ef）：纸面右上、左下两个径向渐变的端点，各约 56rem × 40rem，到 70% 处淡出为透明。
- **墨**（`ink`，#16181a）：标题与正文；需要分量的线——表格与规格表的上下沿、搜索框的描边、描边按钮和描边出口的边框、键盘焦点的外框；实心墨块的底。
- **淡墨**（`ink-2`，#5c5e61）：说明文字——列表行的描述、导读、摘要、页脚链接，以及未选中的页码与排序项。
- **灰墨**（`ink-3`，#6a6c6e）：等宽字的标签与数据（日期、来源、数量、许可证、平台）、占位符、未选中的导航项、表头、区块标题行右侧的说明。
- **发丝线**（`rule`，#d8d6d4）：行与行、格与格之间——列表行的下沿、单元格的下沿、图版里的数据行、分类索引格之间的竖线、页脚底栏的上沿。
- **重发丝线**（`rule-strong`，#c9c7c4）：承担结构的线——顶栏下沿、图版边框、区块标题的下划线、套准十字、输入框与翻页箭头静止时的描边、两栏之间的竖线。
- **选中底**（`selection`，#dcddf3）：浏览器里选中文字的底色（选中文字仍是墨色）。深色主题下它和 `seal-tint` 不是同一个值。
- 吸顶的面另有三个专用变量 `--bar`（底）、`--bar-fg`（字）、`--bar-muted`（次要字）。两种主题下它们分别与纸白、墨、灰墨同值；吸顶的顶栏和专题小目录条一律用它们，不直接用 `paper` 和 `ink`。

### 状态色

- **琥珀**（`amber`，#8a5a12）：待处理或空缺——分类索引里计数为 0 时的"暂无"、后台的"未发布"标签和提示文字。
- **朱红**（`red`，#a32b22）：错误与危险——错误文字、无效输入的描边、危险按钮的描边与悬停底、后台的拒绝状态。
- **朱红底**（`red-tint`，#f5ddd9）：后台错误提示框的底色。

### 深色主题

同一组变量在 `.dark` 下的取值就是 frontmatter 里带 `dark-` 前缀的那些项。纸变成近黑（`dark-paper`，#121214），墨变成偏冷的灰白（`dark-ink`，#ecebef），章色变浅，淡底变成深靛（`dark-seal-tint`，#26284d），两级发丝线分别变成 #2c2c31 和 #41414a。组件里不写任何随主题变化的字面颜色。浅色主题下，按 WCAG 的相对亮度公式计算，`ink`、`ink-2`、`ink-3`、`seal`、`amber`、`red` 对纸面（含两个色偏角落）的对比度都不低于 4.5:1，最低的是灰墨对绿角的 4.7:1；章色对纸面是 6.1:1。

### Named Rules

**The One-Seal Rule.** 唯一强调色：长春花蓝只做一件事——标出"这条内容被核实过"，以及由它延伸的强调（链接、悬停、当前项、选中的底色）。它是纸上的少数派，不铺成大面积底色，不引入第二套配色；琥珀和朱红只在表达状态时出现。

**The Never-Black Rule.** 墨不是黑：文字和线用 `--ink`，全站没有 #000；深色主题是同一张纸的负片，纸墨对调之后同样不是纯白的 #fff。

**The Same-Sheet Rule.** 同一张纸：深色主题只换 `:root` 变量在 `.dark` 下的取值。新组件只引用变量名，不写字面颜色，也不为深色主题单独写样式。

## Typography

**Display Font:** Schibsted Grotesk（自托管，只有拉丁字形、只有 400 一档；回退到 -apple-system、BlinkMacSystemFont、Segoe UI、PingFang SC、Hiragino Sans GB、Microsoft YaHei、Noto Sans SC、Helvetica Neue、Arial、sans-serif）
**Body Font:** 与显示字体是同一条字体栈；中文落到系统黑体（PingFang SC 等）。
**Label/Mono Font:** JetBrains Mono（自托管，可变字重 100–800；回退到 ui-monospace、SF Mono、Menlo、Consolas、Liberation Mono、monospace，中文同样落到 PingFang SC 等）

**Character:** 一种怪诞体从头用到尾，显示和正文不分家；中文全靠系统黑体，所以版面的声音来自字号、字距和等宽字的并置，而不是换字体。等宽字专管事实：日期、数量、字段名、导航项；加宽的字距和全大写只作用于拉丁字母。

### Hierarchy

- **Display**（400，`clamp(28px, 8.2vw, 44px)`，行高 1.2，字距 −0.02em）：页面主标题。首页的 h1 用这个 clamp；目录、技术方案、动态、搜索四页的 h1 经区块标题行取 28px，640px 起 36px，1024px 起 44px；条目详情 36px，640px 起 44px（行高 1.1）；404 与出错页 32px，640px 起 44px。专题页与关于页的 h1 固定 36px（行高 1.15），请求 600。首页、列表页和条目详情的 h1 还用 `text-wrap: balance`。
- **Headline**（400，22px，行高 28px，字距 −0.02em）：区块标题行里的 h2（精选工具、技术方案、关键事实、相关动态）。同一档里更大的两个：专题正文里的 h2（600，28px，行高 1.25）和图版上的名称（28px，640px 起 30px，行高 1.25）。
- **Title**（600，18px，行高 1.5，字距 −0.01em）：专题正文里的 h3。相邻专题的链接和空状态的标题是 20px、行高 1.375、400。
- **Body**（400，16px，行高 1.6）：正文基准。导读与列表标题 15px；列表行的描述和摘要 14px（行高 1.625）；分类索引的标签 14px（行高 24px）；专题正文 17px（行高 1.8）；条目详情的"它是什么"16px（行高 1.85）、亮点 15px（行高 1.8）。
- **Label**（400，JetBrains Mono，12px，行高 20px，字距 0.08em）：标签与数据的主档——日期、来源、类型、许可证、平台、计数、标签（Tag）。相邻的两档：11px 的 `token-label`（行高 1，字距 0.16em，大写）用于筛选组的标题、页脚的栏目标题、"本文小节"、图版的序号和表格的表头（字距 0.12em）；13px 用于按钮（字距 0.08em，大写）、排序项、页码、计数行和列表行的数据栏（字距 0）。

等宽字的字距只用五档：0（排序项、页码、计数）、0.04em（日期、来源）、0.08em（标签、按钮、字段名）、0.12em（表头）、0.16em（导航项、`token-label`）。标题的字距是 −0.02em（站名和正文里的 h3 是 −0.01em）。日期有三种写法：列表里是 `11-27`，详情页和图版里是 `2026年11月27日`，骑缝章上是 `2026.11`。

### Named Rules

**The Single-Weight Rule.** 一档字面：拉丁字只自托管了 400 一档，并且关掉了仿粗（`font-synthesis: none`）。标题请求 600 时，拉丁字形仍是 400 的字面，只有中文落到系统黑体的半粗——这是有意的，为了让中文标题和正文分得开。不要引入第二档拉丁字重，也不要换显示字体。

**The Mono-Facts Rule.** 等宽字记事实：日期、数量、许可证、平台、算力门槛、排序依据、字段名、导航项一律用 JetBrains Mono（11–13px）；成句的中文说明一律用黑体。

**The No-Italic Rule.** 不用斜体：`em`、`i`、`cite`、`var`、`address`、`dfn` 和所有标题都渲染成正体。强调只有一种写法——`strong`（600；正文里的拉丁字在 `strong` 内允许仿粗，否则英文词看不出差别）。

## Layout

**版心。** 全站内容装在一个版心里（`page-container`）：最宽 84rem（1344px，含左右页边）。页边 20px（视口不到 640px）、40px（640px 起）、80px（1024px 起）；1440px 宽的视口下内容宽 1184px。没有固定的十二栏网格，栏是按需分的：

- 两栏对分：首页的"技术方案 | 最新动态"、专题页正文之后的"涉及的工具 | 相关动态"。窄屏上下叠放、间距 48px；1024px 起并排、间距 40px，中间一条 1px 的竖向重发丝线。
- 17rem 的侧栏加弹性主栏：目录页的筛选面板。栏距 40px，竖线在 17rem 之外 20px 处；窄屏时面板排在结果的上方。
- 弹性主栏加 20rem 的侧栏：条目详情的"关键事实"和"相关专题"。栏距 40px，中间没有竖线。
- 等分网格：分类索引窄屏两列、640px 起四列；精选图版 640px 起两列、1280px 起四列；条目详情的图注窄屏两列成五行、640px 起一行五格；同类工具 640px 起两列；页脚 640px 起按 2fr、1fr、1fr 分三栏。

**节奏。** 页面上下留白 40px（1024px 起 56px）。首页从上到下：标题到导读 12px，导读到分类索引 24px，索引到"精选工具" 32px，"精选工具"到两栏清单 48px（1024px 起 40px）。详情页的大块之间 64px，同一大块里的小节之间 48px。区块标题行到它的内容 16px，表格类内容 12px。列表行上下 10px（640px 宽的视口起 12px，紧凑型 8px）。页脚在内容之后 96px。间距都取 4px 的倍数，最常用 8、12、16、24、32、40、48、64px。

**阅读宽度。** 专题正文里每个块（段落、列表、引文、标题）最宽 612px，即 17px 正文下 36 个汉字；对比表不受这个限制。首页导读最宽 42rem；列表行的描述和条目说明最宽 64ch；空状态与出错页的说明最宽 48–52ch；关于页整页最宽 44rem；技术方案列表最宽 48rem。标题、导读和图版名称用 `text-wrap: balance`，段落和列表描述用 `text-wrap: pretty`。

**视口断点。** 用到 Tailwind 默认断点里的三个：`sm` 640px、`lg` 1024px、`xl` 1280px。

| 位置 | 不到 640px | 640px 起 | 1024px 起 | 1280px 起 |
|---|---|---|---|---|
| 顶栏 | 两行：57px 的吸顶行（站名、搜索、主题切换），下面一行不吸顶的导航 | 同左 | 一行 72px：站名居左，导航居中，搜索与切换居右（合计 320px） | 同左 |
| 页边 | 20px | 40px | 80px | 80px |
| 精选图版 | 横向滑动，每张 78vw，间距 24px，强制吸附 | 两列，间距 40px | 两列 | 四列 |
| 分类索引 | 两列 | 四列 | 四列 | 四列 |
| 区块标题行 | 标题与说明上下排 | 同一行，两端对齐 | 同左 | 同左 |
| 目录的筛选面板 | 默认收起，由"筛选条件"开关就地展开 | 同左 | 固定在左栏，开关不出现 | 同左 |
| 专题小目录 | 横向滑动，不吸顶，左右出血到页边 | 同左 | 吸在顶栏下面（`top: 73px`） | 同左 |
| 条目详情的主栏与侧栏 | 上下叠放，间距 48px | 同左 | 并排，间距 40px | 同左 |

**容器断点。** 两处看的是容器自己的宽度，不看视口：

- 列表行：行本身就是容器。容器到 28rem（448px）时数据栏在右侧，固定 256px 宽，左侧一条竖向发丝线；不到 28rem 时数据栏落到标题下方，单独一行，不加竖线。
- 对比表：表格的外层容器（`.table-wrap`）不到 52rem（832px）时，三列以上的表按行拆成"列名 | 取值"的条目。

**层叠顺序。** 纸面的色偏在最底下（z-index −1），往上依次是专题小目录（30）、吸顶栏（40）、阅读进度线（50）。

### Named Rules

**The Row-Follows-Its-Container Rule.** 行随容器：列表行的版式由行自己所在容器的宽度决定（分界 28rem），不看视口。同一个组件放进通栏的清单和 240px 左右的侧栏都不必改动，侧栏里的数据栏也不会把页面撑宽。给行加新的数据栏时沿用这套判断。

**The Table-Escapes-The-Measure Rule.** 表格出栏：正文的每个块最宽 612px，只有对比表用满整栏，宽屏上才能逐列对照。表格所在的容器窄于 52rem 时，三列以上的表拆成条目，每格左边是列名、右边是取值；两列的表在手机上也放得下，不拆。

**The One-Sticky-Row Rule.** 窄屏只吸一行：视口不到 1024px 时，吸顶的只有站名、搜索和主题切换那一行（57px），导航另起一行、随页面滚走，免得一直挡住约七分之一的屏幕。1024px 起合成一条 72px 的栏。专题小目录是唯一的第二层，而且只在 1024px 起吸顶。

## Elevation & Depth

全站没有投影：没有任何带模糊或偏移的阴影，也没有发光。深度由四样东西表达。其一是纸面本身：右上暖、左下绿的两处色偏固定在视口上，让纸有微弱的光。其二是线的分级：细线分行，重线分栏，墨线压住需要分量的边界。其三是实心墨块——主要按钮、当前页码、当前排序项、实心标签——它们是纸上最重的元素。其四是不透明的吸顶面：顶栏用 `--bar` 盖住滚过的内容，专题小目录条用 90% 的 `--bar` 加 8px 的背景模糊。

全站没有任何"抬起"：元素不因悬停而位移，也不叠在别的东西上面。连骑缝章都不响应鼠标——它是证据，不是控件。

键盘焦点有两套画法，都跟随元素的直角外形：

- 默认（链接、按钮、分类索引的格子）：2px 的墨色外框，偏移 3px。列表行的标题链接偏移 4px。
- 文本输入（搜索框、输入框、下拉框、多行框）：不画外框，改画 2px 的章色焦点环，同时描边变成墨色。

滚动条收进这套颜色：细、轨道透明、滑块是重发丝线色（`scrollbar-color: var(--rule-strong) transparent`）。

### Named Rules

**The No-Shadow Rule.** 零阴影：不用投影、发光或模糊制造层次。要分出前后，就用线（细线、重线、墨线）、实心墨块，或者一个不透明的吸顶面。

## Shapes

**角。** 所有矩形都是直角（0）。全站只有三种圆形：骑缝章（132px 的 SVG 圆）、7px 的指示点、主题切换按钮的 44px 圆形命中区（静止时边框透明，悬停时显出一圈重发丝线）。复选框用原生控件，只把强调色设为章色。

**线。** 一律 1px。三种线色各司其职：`--rule` 分行，`--rule-strong` 分栏和框住东西，`--ink` 压住需要分量的边界。

**套准十字**（`.crop-mark`）：14px 见方的十字，线宽 1px，中心正好落在图版的角上，向框外探出 7px。重发丝线色，不响应鼠标。用在首页的精选图版和条目详情的头部图版上，四角各一个。

**点阵**（`.dot-matrix`）：8px 网格上半径 1.2px 的点，重发丝线色，只用于加载占位。

**图版。** 1px 重发丝线边框的矩形，不填底色。首页精选图版的内边距是上 28、左右 24（窄屏 20）、下 12px；条目详情头部图版是上 40、左右 24、下 40px（640px 起上下 48、左右 40px，1024px 起右侧留 160px 给章）。

**条带。** 图注和分类索引是用竖向发丝线分格的条带，上下各压一条重发丝线。

**图标。** lucide 线性图标，描边 1.5，尺寸 14–20px（14：筛选条件上的叉、下箭头；16：放大镜、输入框的下箭头、右上箭头；18：太阳与月亮；20：翻页箭头）。图标自带圆头圆角的笔画，与直角的容器形成对照。图标一律 `aria-hidden`，旁边总有可见的文字；没有可见文字的只有主题切换（有 `aria-label`）和翻页箭头（有读屏文字）。

### Named Rules

**The Square-Corner Rule.** 直角：按钮、输入框、标签、已选条件、图版、翻页箭头、表格全部是直角。圆只属于三样东西——章、指示点、主题切换的命中区——不要再给别的元素加圆角。

## Components

基础控件在 `src/components/ui/`，站点外壳与列表在 `src/components/site/`。下面每组先说性格，再说形、色与状态。

### Buttons

性格：从纸本身来的直角矩形，安静而肯定。

- **Shape:** 直角（0）。高度三档：小 32px、中 40px（默认）、大 44px；左右内边距 12 / 16 / 20px；图标与文字间距 8px。
- **文字:** JetBrains Mono 13px，行高 1，字距 0.08em，拉丁字母全大写。
- **Primary（solid）:** 实心墨块——`ink` 底、`paper` 字、无边框。条目详情的"访问官网"和出错页的"重新加载"是它。
- **Secondary（outline，默认变体）:** 1px `ink` 描边、透明底、`ink` 字。"源码仓库""文档"和后台的"编辑"是它。
- **Ghost:** 无边框、无底色、`ink` 字；悬停变 `seal-tint` 底、`seal` 字。留给次要的行内动作。
- **Danger:** 1px `red` 描边、`red` 字；悬停变 `red` 底、`paper` 字。只给不可恢复的操作（后台）。
- **Hover / Focus:** 实心与描边在悬停时互换——实心的变成透明底加 1px `ink` 的外框，描边的变成实心；颜色过渡 100ms。键盘焦点沿用全站的 2px 墨色外框（偏移 3px）。禁用时 50% 不透明，不响应鼠标。
- **行为:** 指向站外的按钮总在新标签页打开，并给读屏软件补一句"（在新标签页打开）"。

### Chips

四种小片，都不带圆角：

- **标签（Tag）:** 等宽字 12px、行高 20px、字距 0.08em、不换行、不描边。只有文字颜色带含义：中性 `ink-3`、章色 `seal`（已发布、专题标题旁的 kicker）、琥珀、朱红。`solid` 一档是实心墨块加 6px 左右内边距，留给需要压住视线的地方。
- **已选的筛选条件:** `seal-tint` 70% 的底（悬停 100%）、`ink` 字、13px 黑体、行高 20px、内边距上下 2px 左右 8px，右侧一枚 14px 的叉。每一枚都是一个链接，点一下去掉那个条件。
- **排序项:** 同一排等宽字 13px、高 32px、左右内边距 10px 的链接；当前项是实心墨块（`ink` 底、`paper` 字），其余是 `ink-2` 字、悬停变 `ink`。
- **出口与建议词:** 搜索页的建议词是 1px 重发丝线描边的小片，悬停时描边变 `ink`、底色变 `seal-tint`；"清除全部条件"（目录页、动态页）和 404 页的入口是 1px `ink` 描边的小片，悬停时变成 `ink` 底、`paper` 字。内边距都是上下 4–6px、左右 12px。

### Cards / Containers

全站只有一种卡片：图版。

- **Corner Style:** 直角。
- **Background:** 透明——图版直接坐在带色偏的纸上。
- **Border:** 1px `rule-strong`；悬停时描边变 `ink`、名称变 `seal`，颜色过渡 150ms。
- **Shadow Strategy:** 没有阴影，见 Elevation & Depth。
- **Internal Padding:** 首页精选图版 上 28、左右 24、下 12px；条目详情头部图版 上 40、左右 24、下 40px（宽屏见 Layout）。
- **套准十字:** 四角各一个，标记这块内容的边界。
- **首页精选图版的内容:** 左上角是两位数的序号（11px `token-label`，`ink-3`）；名称 28px（640px 起 30px），最宽 13rem，带章的那张最宽 9.75rem，免得名称伸到章的下面；定位语 14px、`ink-2`；下方是四行"许可证 / 平台 / 算力 / 核实"，每行上方一条发丝线，字段名占 44px 宽、12px `ink-3`，取值等宽字 12px、`ink`。四行推到图版的底部，所以一行的四张图版等高。第一张的右上角压着骑缝章。
- **条目详情的头部图版:** 面包屑之下 36px；里面是 h1、17px 的定位语（`ink-2`，最宽 46ch）、一排按钮（间距 12px）：一个实心的"访问官网"，后面是最多两个描边的"源码仓库""文档"。章压在右上角。
- **图注条带:** 紧接在头部图版下方，五个格子（许可证、平台、开源、收费、算力门槛），窄屏两列成五行、640px 起一行五格，格间竖向发丝线，上下各一条重发丝线；字段名与取值都是 12px、行高 15px，字段名 `ink-3`、取值 `ink`。
- **带边框的小节:** 条目详情的"适合谁"是 1px `rule-strong` 边框、内边距 24px 的方框，里面是一个 22px 的 h2 和一段 15px `ink-2` 的说明。后台的状态提示框同样是 1px 边框的方框（内边距上下 12px、左右 16px）：错误是 `red` 35% 的描边、`red-tint` 的底、`red` 的字；成功是 `seal` 35% 的描边、`seal-tint` 的底、`ink` 的字。

### Inputs / Fields

- **Style:** 直角、透明底、1px 描边；静止时描边是 `rule-strong`，获得焦点时变成 `ink`。输入框与下拉框高 40px，左右内边距 12px，15px 黑体、行高 24px。下拉框右侧 16px 的下箭头，原生外观去掉。多行框上下内边距 8px。
- **Focus:** 不画外框，改画 2px 的 `seal` 焦点环，同时描边变 `ink`。光标是章色。
- **搜索框:** 顶栏、目录页和搜索页的主输入。高 36px，静止时就是 `ink` 描边——它是纸上唯一一个用墨线框住的控件，因为它是全站的主要动作。左侧 16px 的放大镜（`ink-3`），文字左内边距 36px，14px；占位符 `ink-3`；浏览器自带的清除按钮隐藏。它是一个普通的 GET 表单，不依赖 JavaScript。
- **Error / Disabled:** 无效时描边变 `red` 并带 `aria-invalid`；字段下面的错误是 13px `red`（`role="alert"`），提示是 13px `ink-3`。禁用时 50% 不透明，光标显示为禁止。
- **标签:** 14px、请求 500 字重、`ink`。复选框是 16px 的原生控件，强调色设为 `seal`。

### Navigation

- **顶栏:** 吸顶、z-index 40、`--bar` 底、下沿一条重发丝线。视口不到 1024px 时是两行：57px 的吸顶行里站名（18px）在左，搜索框占满中间，主题切换在右；导航是紧挨着的第二行，随页面滚走。1024px 起合成一条 72px 的三栏网格（`1fr auto 1fr`）：站名（20px）居左，导航居中，320px 宽的搜索加切换居右。
- **导航项:** JetBrains Mono 12px、行高 1、字距 0.16em、拉丁字母大写，项间距 36px，上下内边距 8px。静止时是 `--bar-muted`；悬停变 `ink`；当前项是 `ink` 加下划线（偏移 6px，`aria-current="page"`）。
- **站名:** Schibsted Grotesk 18px（1024px 起 20px），字距 −0.01em，请求 600。
- **主题切换:** 44px 的圆形命中区，静止时没有可见边框，悬停时显出一圈 `rule-strong`；18px 的月亮或太阳图标（描边 1.5）。默认浅色，不跟随系统；切换时不做颜色过渡。
- **链接的下划线:** 全站链接的下划线偏移 0.22em，下划线的颜色是重发丝线色，链接自身被悬停时变成墨色。多数链接静止时不带下划线。
- **面包屑:** 等宽字 12px、`ink-3`，用斜杠分隔，当前页是 `ink`；它是详情页和专题页的第一行。
- **专题小目录:** 一行等宽字链接（12px，序号 `ink-3`、标题 `ink-2`，悬停 `seal`），开头是"本文小节"这个 `token-label`。1024px 起吸在顶栏下面（73px）；窄屏横向滑动。
- **相邻专题:** 专题正文之后，"上一篇 · 建议先读"与"下一篇 · 接着读"各占一栏，上面一行等宽字 12px `ink-3`，下面是 20px 的标题；悬停变 `seal` 加下划线。
- **页脚:** 内容之后 96px，上沿一条重发丝线。三栏（间距 40px，上下内边距 48px）：站名（20px）与一句说明（14px `ink-2`，最宽 48ch）；"浏览"与"订阅"两栏的栏目标是 11px `token-label`，下面是 14px `ink-2` 的链接，行与行间隔 8px，悬停变 `ink`。最底下是 12px 等宽字的版权行（上沿一条发丝线，上下内边距 20px，字距 0.04em）。
- **阅读进度:** 只在专题正文页出现。固定在页面顶端的一条 2px 章色线（z-index 50），随阅读进度从左向右伸展。

### 区块标题行（Section Heading）

性格：一条标题下压着一条线，右边是这个区块的依据。

- 标题、说明、出口在同一行（640px 起），行的下方 8px 处一条重发丝线。窄屏时标题在上、说明在下。
- 说明与出口是等宽字 12px、行高 20px、字距 0.08em、`ink-3`；出口悬停变 `ink`。
- h1 是 28 → 36 → 44px（行高 1.2，字距 −0.02em）；h2 是 22px、行高 28px。后台的页面标题用紧凑的 h1，26px。
- 区块的内容从线下 16px 处开始。

**The Note-Beside-The-Title Rule.** 说明与标题同行：排序依据、数量、"全部"一类的出口和标题排在同一行，用等宽字、灰墨。顺序本身就是设计的一部分，所以它不是标题上方的一个小标签。

### 列表行（List Row）

性格：写法来自图注那一行——左边是条目，右边用一条竖向发丝线隔出一栏等宽字的数据。

- 多数清单在整体上方加一条发丝线，每行下方一条，所以清单上下都是封口的；行上下 10px（640px 宽的视口起 12px；`size="sm"` 紧凑型 8px）。
- 标题链接 16px、行高 24px（紧凑型 15px）、`ink`；默认单行截断，传 `wrap` 时换行并 `text-wrap: balance`。整行悬停时标题变 `seal` 并加下划线；键盘焦点是 2px 墨色外框、偏移 4px。
- 描述在标题下 2px，14px、行高 1.625、`ink-2`（紧凑型 13px、行高 20px），最宽 64ch，`text-wrap: pretty`。
- 数据栏（folio）是等宽字 13px、行高 24px、`ink-3`（紧凑型 12px）。所在的容器到 28rem 时它在右侧，宽 256px，左侧一条竖向发丝线、左内边距 16px；工具目录里它放许可证、平台、算力三行。不到 28rem 时它落到标题下方，只留一行（许可证 · 算力）。
- 可选的行首是两位数的序号（等宽字，字距 0.16em）：首页是 12px `ink-3`，技术方案列表是 14px `seal`。

### 动态行（Feed Row）

- 一行三栏：类型标签（等宽字 12px、`ink-3`、固定 56px 宽）、标题、日期（等宽字 12px、`ink-3`、字距 0.04em）。标题 15px、行高 24px，最多两行；整行悬停时变 `seal` 加下划线。行上下 10px，下沿一条发丝线。
- 标题下面可以带一行来源（12px 等宽字、`ink-3`）；带摘要时（条目详情、动态页、搜索页）再接一行最多两行的摘要（14px、`ink-2`、最宽 72ch），前面是 `seal` 色的来源标签。

### 筛选面板与目录骨架

- 每一组是一个 11px `token-label` 的组标题（下沿一条发丝线）加一列选项；组与组之间 32px。每组的第一项是"不限"，指向去掉这个条件之后的地址。
- 选项是链接：14px、行高 24px、上下 6px；未选中 `ink-2`，悬停 `seal`；选中时 `ink`、请求 500 字重、`aria-current="true"`，左侧一枚 7px 的 `seal-pale` 圆点（未选中时圆点透明，位置不变）。右侧是等宽字 12px 的计数。
- 计数行在右栏结果的上方："共 N 个工具"（等宽字 13px、`ink-2`）加已选的条件，下沿一条重发丝线，最小高度 36px。
- 窄屏的开关："筛选条件"是 1px `ink` 描边的小按钮（13px，内边距上下 2px、左右 10px），右侧一枚 14px 的下箭头，展开时旋转 180°（150ms）；悬停变 `ink` 底、`paper` 字。

### 表格

- 骨架：上下各一条 1px 墨线，行与行之间是发丝线；14px、行高 1.55；单元格上对齐、左对齐，内边距上下 10.4px、左右 12–16px；第一列不换行。
- 表头是等宽字 11px、字距 0.12em、大写、`ink-3`、不换行。
- 对比表是专题正文里三列以上的表。表格所在的容器到 52rem 时它并排、用满整栏；不到 52rem 时拆成条目——表头隐藏，每一行变成一条（上下内边距 13.6px 和 4.8px，下沿一条重发丝线），第一格是这一条的标题（15px、请求 600），其余每格左边是列名（等宽字 11px、`ink-3`，列宽 5–8em）、右边是取值。
- 规格表（`.spec-table`）用在条目详情的"关键事实"和后台的数据表里，骨架相同。行头宽 9em，等宽字 12px、字距 0.08em、`ink-3`；取值 14px、`ink`。

### 分页（Pagination）

- 列表之后 24px。两端是 44px 见方的直角箭头按钮（1px `rule-strong` 描边，悬停时描边变 `ink`，20px 的箭头图标）；到了头的那一端保留位置、40% 不透明。
- 中间是页码：等宽字 13px、高 36px、最小宽 36px。当前页是实心墨块（`paper` 字，`aria-current="page"`），其余是 `ink-2`、悬停 `seal`。两端各有一条 20px 高的竖向重发丝线把页码和箭头隔开，省略处是一个"…"。

### 骑缝章（Verify Stamp）

全站的标志性元素，也是这套颜色里唯一的强调色得名的地方。

- 一枚 132px 的 SVG 圆章，整体旋转 −12°，只用 `seal` 一种颜色：外圈是 1.5px 的圆，内圈是 1px 的圆，沿圆周排着环文字"已核实 · VERIFIED · SOURCES CHECKED ·"（等宽字 9px、字距 3.2px），中心是"已核实"（17px、请求 600）和日期（等宽字 12px，写作 `2026.11`；没有日期时写"未标注"）。
- 环文字 25 秒转一圈（线性、无限循环）。系统开启"减少动态效果"时，动画和过渡都缩到 0.01ms。
- 位置：压在图版的右上角，一半在框外。首页第一张精选图版上是上 −60px、右 −36px（640px 以下 96px 大小，上 −36px、右 −20px）；条目详情的头部图版上是上 −44px、右 −44px（640px 以下 96px，上 −36px、右 −8px）。
- 章不响应鼠标（`pointer-events: none`），`role="img"`，读屏文字是"核由于 2026.11"。它没有悬停效果；复用这枚章时同样不要让它截走点击。

**The Seal-Names-No-One Rule.** 章上不署名：骑缝章和公开文案只写"核实"和日期，不写"人工""签字""审核人"。条目是对照官网、仓库和文档逐条核对出来的，没有签字人；如果将来要对外承诺人工签审，流程里得先真的加上这一步，再改章和文案。

### 加载、空状态与出错页

- **加载:** 取数期间用点阵占位（`.dot-matrix`），块的形状和它要替换的内容一致（列表行、标题、正文段落），对读屏软件隐藏，内容到达时版面不跳动。
- **空状态:** 不留空白。一段说明（14px、`ink-2`）讲清为什么是空的，并给出下一步——一个 `seal` 色的链接（首页各区块）、"清除全部条件"（目录、动态）或几个建议词（搜索页）；标题是 20px 的一句陈述，例如"没有符合这些条件的工具"。
- **404 与出错页:** 保留页眉页脚。上下留白 96px；h1 是 32px（640px 起 44px，行高 1.2）；说明是 15px、`ink-2`、最宽 48–52ch；动作是实心的"重新加载"（出错页）或一排 `ink` 描边的入口链接（404 页，内边距上下 6px、左右 12px，间距 12px）。

### 正文里的细节

- 正文里的链接是 `seal` 色、不带下划线；站外链接在新标签页打开，并给读屏软件补一句"（在新标签页打开）"。
- 行内代码：等宽字 0.84em、`seal-tint` 底、内边距上下 0.1em、左右 0.35em。代码块：等宽字 13px、行高 1.65，1px `rule-strong` 边框，内边距上下 1em、左右 20px，横向滚动。
- 引文：左侧一条 1px `rule-strong` 竖线，左内边距 20px，`ink-2`。
- 专题正文里的标题：h2 是 28px（请求 600，行高 1.25，上距 2.6em，下沿一条重发丝线）；h3 是 18px（请求 600，行高 1.5，上距 1.8em）。块与块之间 1.1em。点小目录跳到某一节时，标题停在吸顶的顶栏下面（上留 4.5rem，1024px 起 7.75rem）。

## Do's and Don'ts

### Do:

- **Do** 用两级发丝线分区：`--rule` 分行，`--rule-strong` 分栏和框住东西；只有需要分量的边界（表格的上下沿、主要输入框）才用 `--ink`。
- **Do** 让每个条目图版带上它的核实证据：骑缝章，或者图版里的一行"核实 + 日期"；章压在右上角，一半在框外。
- **Do** 把事实交给等宽字：日期、数量、许可证、平台、算力门槛、字段名、导航项用 JetBrains Mono（11–13px，字距 0.04–0.16em），成句的中文留给系统黑体。
- **Do** 让列表行随容器：数据栏放在右边还是标题下方，由行所在容器的宽度（28rem）决定，放进侧栏也不改组件。
- **Do** 把说明放在标题的同一行：排序依据、数量、"全部"一类的出口用 12px 等宽字、灰墨，和区块标题组成一行。
- **Do** 标题和短说明用 `text-wrap: balance`，正文段落和列表描述用 `text-wrap: pretty`；中文标题里不能拆开的短语包进不换行的跨度。
- **Do** 给每个交互元素两种状态：悬停变色（150ms）或变章色加下划线；键盘焦点是 2px 墨色外框（偏移 3px），文本输入是 2px 章色焦点环。
- **Do** 图标只用 lucide 线性图标，描边 1.5，14–20px，对读屏软件隐藏，旁边带可见的文字。
- **Do** 加载时用点阵占位，形状和要替换的内容一致；空状态用一段话讲清情况并给出下一步。
- **Do** 深色主题只改变量的取值；新组件里只引用变量名，不写字面颜色。

### Don't:

- **Don't** 给任何矩形加圆角。圆只属于骑缝章、7px 的指示点和主题切换按钮的命中区。
- **Don't** 用投影、发光或模糊制造层次——全站没有一处阴影。
- **Don't** 引入第二种强调色，或把长春花蓝铺成大面积底色；琥珀与朱红只表达状态。
- **Don't** 用 #000 或 #fff：墨是 `--ink`，纸是 `--paper`。
- **Don't** 做带 logo 的卡片墙或整块染色的面板容器；条目是带套准十字的图版，分区靠线。
- **Don't** 用斜体，也不要给拉丁字换更粗的字重——字体只自托管了 400 一档，`strong` 里的仿粗是唯一的例外。
- **Don't** 在标题的上方另起一行小标签；等宽字的小标签只作为一组或一栏的标题出现（筛选组、页脚栏目、"本文小节"）。
- **Don't** 在骑缝章或公开文案里写"人工""签字""审核人"；只写"核实"和日期。
