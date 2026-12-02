# Local AI Club

面向中文读者的 Local AI（在本地设备上运行 AI 模型）垂直站。把三类东西聚到一处，并保证质量：

- **内容**：资讯、博客、论文、版本发布，来自白名单来源，审核后发布
- **技术方案**：讲清路线与取舍的专题，每篇都有对比表和出处
- **应用**：可按分类、平台、算力门槛等条件筛选的工具目录

站内只做中文导览，原文留在出处。首次内置 102 个工具条目、8 篇专题、31 个抓取来源，逐条联网核实，每个条目标注了核实日期。站名与 GitHub 组织同名，要改只动 `src/lib/site.ts` 一处。

## 功能

**访客端**

| 路由 | 内容 |
|---|---|
| `/` | 精选工具、技术方案、最新动态、分类索引 |
| `/directory` | 目录：搜索，按分类、平台、算力门槛、收费模式、是否开源、所属专题筛选，按推荐、热度、更新时间排序 |
| `/tools/[slug]` | 条目详情：定位、亮点、适合谁、算力要求、关键事实、所属专题、同类工具、相关动态 |
| `/topics`、`/topics/[slug]` | 技术方案专题：长文加对比表，正文里链接到目录条目；标题下有一行小目录，宽屏上吸在顶栏下面，读到哪儿都能跳 |
| `/feed` | 动态流，可按专题、来源、类型筛选 |
| `/search` | 全站搜索，按条目、专题、动态分组 |
| `/about` | 站点说明：内容怎么来的，什么算核实 |
| `/feed.xml`、`/sitemap.xml` | RSS 订阅与站点地图 |

筛选、排序、分页都在 URL 里，结果页可以分享和收录。专题正文提到的条目，会在该条目的详情页上列为“相关专题”，反过来的关联是自动的（见下文“内容是怎么组织的”）。

**管理后台**（`/admin`）

- 待审池：预览原文摘要，改中文标题和导读，选专题，通过、拒绝、打回、批量操作
- 目录条目与专题的新增、编辑、上下线、删除
- 来源管理：启停、自动通过、最低分数、预设专题；查看每个来源的抓取状态
- 抓取记录：每一轮的统计与报错；可手动触发一轮

## 技术栈

Next.js 16（App Router，Cache Components）、React 19、TypeScript、Tailwind CSS 4、Postgres、Drizzle ORM、Zod、Vitest。

这是一个读多写少的内容站，需要“持续更新 + 把住质量关”，所以做成一个带审核流程的模块化单体，不引入缓存服务、独立搜索引擎和消息队列。全文检索用 Postgres 自带的 tsvector，中文在应用层做二元切分，不需要装扩展。

## 本地开发

需要 Node.js 24。没有 Docker 也能跑：`npm run db:start` 会从 `node_modules` 里启动一个真实的 Postgres 进程，数据存在 `.pgdata/`。

```bash
npm install
cp .env.example .env.local      # 填 DATABASE_URL，其余密钥用 openssl rand -hex 32 生成
npm run db:start                # 终端 1：启动本地数据库，保持运行
npm run db:migrate              # 终端 2：建表
npm run db:seed                 # 导入来源清单和 content/seed 下的内容
npm run admin:create            # 按 ADMIN_EMAIL / ADMIN_PASSWORD 创建管理员
npm run ingest                  # 抓一轮，填充待审池
npm run dev                     # http://localhost:3000
```

`.env.local` 里数据库地址用 `postgres://postgres:postgres@127.0.0.1:54329/local_ai_hub`。

常用脚本：

| 命令 | 作用 |
|---|---|
| `npm run typecheck` `npm run lint` `npm run test` | 类型检查、代码规范、单元测试 |
| `npm run db:generate` | 改了 `src/db/schema.ts` 之后生成迁移文件 |
| `npm run db:migrate` | 执行迁移 |
| `npm run db:seed` | 补充缺失的种子内容；加 `-- --update` 用种子文件覆盖已有条目和专题 |
| `npm run db:reset` | 清空本机数据库并重新迁移（只允许本机地址） |
| `npm run seed:import-drafts` | 校验 `content/seed/drafts/` 里的调研草稿，通过的搬进种子目录。不碰数据库 |
| `npm run ingest` | 手动跑一轮抓取 |
| `npm run admin:create` | 新建管理员或重置密码 |
| `npm run check:search` | 对着数据库跑几个搜索词，打印结果数量，用来确认搜索 SQL 正常 |
| `npm run preview:standalone` | 用生产构建的产物在本机启动，和 Docker 镜像的运行方式一致，不需要 Docker |

有 Docker 的话，可以改用 `docker compose up db` 起 Postgres，把 `DATABASE_URL` 指到 5432 端口。

## 环境变量

见 `.env.example`。线上必填：`DATABASE_URL`、`SITE_URL`、`SESSION_SECRET`、`CRON_SECRET`，以及首次启动时的 `ADMIN_EMAIL`、`ADMIN_PASSWORD`。

`SITE_URL` 在**构建时**就要有正确的值：静态页面外壳里的规范链接和分享卡片地址是构建时写进去的。Docker 构建通过 compose 的构建参数传入，改域名后要重新构建镜像。

## 内容是怎么组织的

- **条目**在 `content/seed/tools/<分类>.json`，**来源**在 `content/seed/sources.json`，都用 Zod 校验，和后台表单用同一份规则。
- **专题**是 Markdown，在 `content/seed/topics/<slug>.md`。文件开头是 `slug`、`name`、`kicker`、`summary`、`updatedAt` 五个字段，正文必须有六个小节：这篇解决什么问题、先弄清几个概念、方案对比、怎么选、常见误区、延伸阅读。
- 专题正文用 `[[tool:slug]]` 和 `[[topic:slug]]` 引用条目和别的专题，渲染时换成带名称的站内链接。
- **条目归到哪些专题是自动的**：种子脚本读每篇专题正文里的 `[[tool:slug]]`，把引用关系反过来写进条目的所属专题。所以改完专题要重新跑一次 `npm run db:seed -- --update`。
- 没收录进目录的项目在正文里照样可以引用，只是不生成链接，显示的名称写在 `src/modules/content/unlisted-names.ts`。停更的项目就是这样处理的：Continue、Roo Code、GPT4All、Fooocus 等在相关专题里作为事实被提到，并注明了停更时间，但不再作为推荐。
- 对比表不受正文行宽的限制，宽屏上用满整栏并排显示。表格所在的容器窄于 52rem 时（手机和平板竖屏），三列以上的表按行拆成“列名 | 取值”的条目；列名由 `src/components/ui/remark-table-labels.ts` 写在单元格上，样式在 `globals.css` 的 `.table-wrap` 一节。

## 内容是怎么进来、怎么出去的

```
定时任务（每小时） → POST /api/cron/ingest → 逐个来源抓取
  → 地址归一化、按地址和标题去重
  → 用关键词词典判断相关性、归专题、打分
  → 写入：来源设了自动通过的直接发布，其余进待审池，不相关的留痕
  → 刷新目录条目的 GitHub 星标数
后台审核 → 发布 → 页面缓存按标签失效 → 访客看到新内容
```

几条规则值得知道：

- **什么算相关**：来源在白名单内，并且标题或摘要至少命中一个本地 AI 相关词。专题归属和分数只影响排队顺序。词典在 `src/modules/ingest/lexicon.ts`，调规则只改这一个文件。
- **自动通过的条件**：来源开了自动通过，并且这条内容要么命中了关键词，要么是官方项目的稳定版本发布。候选版本、每夜构建和合并提交不算发布。
- **被判为不相关的内容不会删**，在后台的“已拒绝”里能看到，方便回头调词典和阈值。
- **去重**：同一地址只留一条；标题相同且在 14 天内的也只留一条。

## 数据访问规则

这个项目有几条贯穿全站的约定，改动页面之前请先了解：

1. 读数据库的组件必须放在 `<Suspense>` 里，并且在取数前调用 `await atRequestTime()`（或读取 `searchParams`、`params`）。
2. 取数只通过 `src/modules/content/queries.ts` 里带 `"use cache"` 的函数。
3. 后台改动内容后调用 `updateTag`，定时抓取后调用 `revalidateTag`。
4. `generateMetadata` 里不能调用 `connection()`，否则构建报错；需要数据库的元信息放到页面正文里取。
5. 布局里的客户端组件不要在挂前读取 `usePathname()`，那会让整页无法预渲染；需要高亮当前导航时用 `src/lib/mounted.ts` 的 `useMounted` 先过渡一帧。

这样做的好处是 **`next build` 不需要连数据库**：构建阶段只生成静态外壳，取数发生在真实请求到来之后。同一个镜像因此可以部署到任何环境。

一个由此带来的取舍：不存在的详情页返回 `200` 加 `noindex`，而不是 `404`。要做真正的 404 需要在构建期知道所有 slug，那就得让构建依赖数据库。

## 设计

视觉方向是“设计年鉴的图版页”：接近纸白的底色、一条发丝线分栏、唯一的强调色是一枚长春花蓝的印章。每个条目是一张逐条核实的图版，角上有裁切标记和一枚转动的“已核实”骑缝章，章上写着核实的年月。

- 设计变量（颜色、字体、发丝线）都在 `src/app/globals.css` 顶部的 `:root` 里，深色主题是同一组变量的另一套取值。
- 基础组件在 `src/components/ui/`，站点组件在 `src/components/site/`。
- 全站没有圆角：按钮、输入框、翻页箭头都是直角。列表行按自己所在容器的宽度决定数据栏放在右侧还是标题下方（`list-row.tsx` 里的容器查询），所以同一个组件放进窄侧栏也不会撑宽页面。
- 窄屏上吸顶的只有一行（站名、搜索、主题切换），导航在它下面单独一行、不吸顶。
- 拉丁字用自托管的 Schibsted Grotesk（只有 400 一档，`font-synthesis: none`），中文用系统黑体，标签和数据用 JetBrains Mono。
- 完整的设计说明见 [DESIGN.md](DESIGN.md)。

## 部署

```bash
cp .env.example .env        # 填好必填项，SITE_URL 写成线上的 https 地址
docker compose up -d --build
```

三个服务：`db`（Postgres 18）、`app`（应用）、`cron`（每小时调用一次抓取接口）。应用启动时会自动执行迁移；管理员表为空时用环境变量创建第一个管理员。

**线上必须在前面放一个反向代理终止 HTTPS。** 登录 Cookie 在生产环境带 `Secure` 标记，浏览器只会在 HTTPS 下发送它。

cron 服务只是循环执行：

```bash
curl -X POST https://你的域名/api/cron/ingest -H "Authorization: Bearer $CRON_SECRET"
```

想用自己的定时系统，去掉 `cron` 服务、换成系统 crontab 也可以。

备份只需要备 Postgres 的数据卷 `pgdata`。应用本身没有状态。

## 已知取舍

- **默认不收 llama.cpp 的版本发布**：它发版太频繁，会刷屏。要收的话在后台添加 `https://github.com/ggml-org/llama.cpp/releases.atom`。
- **GitHub 星标数**：没有 `GITHUB_TOKEN` 时每小时只能请求 60 次，所以每轮只刷新最久没更新的一小批。配上令牌后会每轮刷新更多。
- **arXiv 和 Hacker News** 是检索类来源，产量大，默认设了最低分数来收紧。在后台的来源管理里可以调。
- **`db:seed --update` 会覆盖后台对种子条目和专题的修改**，包括条目的所属专题。种子文件是这些内容的源头，长期改动应该改文件再入库；后台的直接修改适合抓取来的动态和临时的上下线。
- **目录只收仍在维护的项目**。个别条目有已知状况：ONNX Runtime 的 GitHub 仓库自 2026 年 11 月 17 日起无法访问（返回 404，原因未见官方说明），条目保留但没有仓库链接；Aider、Tabby、CosyVoice 更新放缓，条目里写明了最近一次发布或提交的时间。
- **“已核实”不等于有人签字审核**。条目是对照官网、仓库和文档逐条核对出来的，章上和文案里只写“核实”和日期。如果以后要对外承诺“人工签审”，流程里得真的加上这一步，再改印章和文案。
- **手机上的导航不吸顶**。吸顶的只有站名、搜索和主题切换那一行；翻回页面顶部才能换栏目。
- **中文没有用衬线字体**：不同系统的中文衬线字体可用性不一致，界面正文统一用系统黑体。

## 目录结构

```
src/
  app/            路由：公开站、admin、api/cron/ingest、feed.xml、sitemap
  components/     界面组件（ui/ 基础组件，site/ 访客端，admin/ 后台）
  modules/
    content/      条目、专题的查询、筛选解析、Markdown 渲染
    ingest/       抓取：适配器、归一化、去重、词典、打分
    search/       分词与相关性排序
    admin/        后台查询与表单校验
    admin-auth/   登录会话、密码哈希、限流
  db/             Drizzle schema、迁移、连接
  lib/            站点配置等
content/seed/     种子内容：来源清单、目录条目、专题；drafts/ 是调研草稿
scripts/          数据库、抓取、种子脚本
drizzle/          迁移文件（服务启动时自动执行）
tests/            单元测试
```
