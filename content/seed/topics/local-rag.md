---
slug: local-rag
name: 本地知识库与 RAG 方案怎么选
kicker: 技术方案
summary: 讲清 RAG 从文档解析到生成回答的七个步骤，对比个人文档问答、团队知识库平台、开发框架三类方案，并给出回答不准时从切分到提示词的排查顺序。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

你想让模型回答“基于我自己的文档”的问题：一份产品手册、几十份会议纪要。把文件贴进对话框，很快会撞上上下文窗口（模型一次能读进的文字上限），每次提问还得重贴。

RAG（检索增强生成）解决的就是这件事：先从文档里找出相关的几段，再把它们连同问题交给模型作答。[[topic:getting-started]] 讲怎样把模型跑起来，这篇讲跑起来之后怎样接上自己的资料。

相关工具分三类：个人文档问答工具、团队知识库平台、开发框架，面向的人完全不同。

## 先弄清几个概念

RAG 分七个步骤，每一步只做一件事：

- 文档解析：把 PDF、Word、扫描件还原成纯文本，表格和图片里的文字最容易在这里丢失。
- 切分（chunking）：把长文档拆成小段，每段叫一个 chunk，是检索的最小单位。
- 嵌入（embedding）：用嵌入模型把每段文字变成一串数字（向量），意思相近，向量也相近。
- 向量库：保存这些向量，能按相近程度快速找出最像的几段。
- 检索：把问题也变成向量，去向量库取回最相关的段落。
- 重排（rerank）：用更重的模型给取回的段落重新打分，把有用的排到前面。
- 生成：把排在前面的段落和问题拼成提示词，交给生成模型作答。

本地化需要三样东西，可以各自独立选择：嵌入模型、向量库、生成模型。以 [[tool:anythingllm]] 为例，嵌入模型可在自带模型、[[tool:ollama]]、[[tool:lm-studio]] 之间选，向量库默认是内置的 LanceDB，生成模型另选。三者不必都在本机。模型怎么跑起来，见 [[topic:inference-engines]]。

三类工具都支持本地模型，方式不同：

- 个人文档问答：[[tool:anythingllm]]、[[tool:khoj]]、[[tool:surfsense]]，以及 [[tool:open-webui]] 的知识库功能。
- 团队与工作流平台：[[tool:dify]]、[[tool:ragflow]]、[[tool:fastgpt]]、[[tool:maxkb]]、[[tool:onyx]]，用 Docker 部署成服务。
- 开发框架：[[tool:llamaindex]]、[[tool:langchain]]、[[tool:txtai]]，七个步骤都要自己用代码拼。

## 方案对比

| 工具 | 定位 | 部署方式 | 能否完全本地运行 | 个人 / 团队 | 上手门槛 | 开源许可证 |
|---|---|---|---|---|---|---|
| [[tool:anythingllm]] | 文档问答，按工作区管理 | 桌面安装包、Docker | 能：自带本地推理引擎、本地嵌入、内置向量库 | 个人；多用户仅 Docker 版 | 桌面版装好即用 | MIT |
| [[tool:khoj]] | 个人“第二大脑”，搜文档和网页 | Docker、pip、桌面客户端 | 能：文档写明可断网使用 | 个人；托管云端已停服，只能自托管 | 需命令行 | AGPL-3.0 |
| [[tool:surfsense]] | 桌面文档研究应用，自带本地模型 | 桌面安装包（Windows、macOS、Linux），另有 Docker | 能：内置 llama.cpp，模型和索引留在本机 | 个人 | 装安装包即可 | Apache-2.0 |
| [[tool:open-webui]] | 聊天界面，带知识库 | pip、Docker、桌面版 | 能：README 称可完全离线 | 两者皆可，知识库可设权限 | 一条 pip 命令或 Docker | 自定义，含品牌保留条款 |
| [[tool:dify]] | LLM 应用平台：工作流、知识库、Agent | Docker Compose | 能：OpenAI 兼容接口或 [[tool:ollama]] 插件 | 团队；SSO、RBAC 在企业版 | 需 Docker | Apache 2.0 加附加条件 |
| [[tool:ragflow]] | 以文档解析和检索为核心的 RAG 引擎 | Docker Compose | 能：接 [[tool:ollama]] 或 [[tool:vllm]] | 多用户权限未核实 | 需 Docker，推荐 4 核 16 GB | Apache-2.0 |
| [[tool:fastgpt]] | 知识库问答与可视化工作流 | Docker Compose | 能：经 AI Proxy 接 [[tool:ollama]] | 权限细节未核实 | 需 Docker | Apache 2.0 加附加条件 |
| [[tool:maxkb]] | 企业知识库与 Agent 平台 | 单个 Docker 容器 | 能：官网称支持本地大模型 | 团队；社区版无角色管理 | 需 Docker | GPL-3.0 |
| [[tool:onyx]] | 团队知识检索问答，连接多种 SaaS | Docker、Kubernetes、Helm | 能：支持 [[tool:ollama]]、[[tool:vllm]]，嵌入可本地 | 团队，权限随来源同步 | 标准版最低 4 核 10 GB | MIT（社区版） |
| [[tool:llamaindex]] | 开发框架 | Python 库 | 能：官方文档有 [[tool:ollama]] 示例 | 开发者 | 要写代码 | MIT |
| [[tool:langchain]] | 开发框架，面向 Agent 与 LLM 应用 | Python、JS/TS 库 | 能：官方文档有 [[tool:ollama]] 示例 | 开发者 | 要写代码 | MIT |
| [[tool:txtai]] | 开发库，自带嵌入数据库 | Python 库，可起 API 服务 | 能：README 写明可本地运行 | 开发者 | 要写代码 | Apache-2.0 |

[[tool:dify]] 和 [[tool:fastgpt]] 的附加条件：不得未经授权做多租户服务，不得移除 LOGO 和版权信息。

[[tool:khoj]] 的托管云端在 2026 年 4 月 15 日停服，项目仍开源，但只剩自托管这一条路。[[tool:gpt4all]] 没有列进上表：它的最新版本停在 2025 年 2 月。

**隐私：什么数据会离开本机。** 用了本地模型，只说明生成这一步在本机。嵌入模型和重排模型走云端接口时，文档内容会先被发出去，三个模型要逐个确认。

重排还有一个坑：2026-11-27 核对时，[[tool:ollama]] 的官方接口里没有 rerank 端点。重排也想留在本机，要换一个提供 rerank 接口的推理服务，比如 Xinference。[[tool:anythingllm]] 会收集匿名遥测（使用统计，可关闭），其余工具的遥测行为本文没有逐一核实。

团队场景还要看权限。检索默认不理解权限：文档进了同一个知识库，能提问的人就可能检索到它。[[tool:onyx]] 会把来源系统的权限随文档同步，[[tool:open-webui]] 可按知识库设权限。

## 怎么选

**只有自己用，不想碰命令行。** 从 [[tool:anythingllm]] 桌面版起步：装好即可导入文档，嵌入在本机完成。想要 NotebookLM 式的笔记本体验，看 [[tool:surfsense]]，模型和索引都留在本机。

**已经在用 [[tool:ollama]] 或 [[tool:lm-studio]]，想在聊天界面里挂知识库。** 选 [[tool:open-webui]]：知识库在工作区的 Knowledge 页面，带关键词加向量的混合检索开关。

**要给非技术同事用，手头只有一台机器。** 不需要复杂的角色划分，就用 [[tool:maxkb]]，单个容器就能跑；需要工作流编排则看 [[tool:fastgpt]] 或 [[tool:dify]]。如果文档权限必须跟着来源系统走，比如只有销售能看到销售部的资料，这时 [[tool:onyx]] 更贴合。

**文档格式复杂：合同、报表、扫描件。** 条件是内存够用，[[tool:ragflow]] 官方推荐 16 GB 起步。它侧重文档解析和基于模板的切分，结果可以可视化。

**要做成产品或嵌进已有应用。** 用 [[tool:llamaindex]]、[[tool:langchain]] 或 [[tool:txtai]] 自己写，每一步都能控制，也都要自己调试。

效果不好时，按这个顺序排查。先准备五个你知道答案在哪一段的问题，看检索结果里有没有那一段。有却答错，问题在生成；没有，问题在检索。

1. 切分粒度。看切出来的段：答案是否被切断，或混进了无关内容。段大则上下文完整但带进杂讯，段小则匹配更准但可能失去意义。改了设置只影响之后嵌入的文档，旧的要重新嵌入。
2. 嵌入模型对中文的表现。有的默认嵌入模型以英文为主，比如 [[tool:anythingllm]] 默认的 all-MiniLM-L6-v2。中文资料换多语言模型（如 bge-m3）或中文专用模型（如 bge-large-zh-v1.5），换完全部重新嵌入。
3. 混合检索与重排。问题里有型号、人名、编号这类精确的词时，纯向量检索容易漏，加上关键词检索会有帮助；段落取多了，再加重排（如多语言模型 bge-reranker-v2-m3）。
4. 提示词。要求模型只依据给定资料回答，没有就明说。提示词能让回答守规矩，补不回没检索到的内容。

## 常见误区

回答不准，换个更大的模型就好。多数时候问题在检索：相关段落没被取回，模型只能编。

装了本地模型，数据就都在本机。嵌入和重排是另外两个模型，可能默认走云端；工具本身还可能有遥测。

[[tool:ollama]] 能顺带跑重排。它提供对话和嵌入接口，没有 rerank 接口。

有登录，文档放一起没关系。登录只挡住没账号的人，限制登录用户之间的检索范围要靠权限过滤。

## 延伸阅读

- [Ollama API 文档](https://docs.ollama.com/api)：无 rerank 端点。
- [Dify 的 Ollama 插件](https://marketplace.dify.ai/plugin/langgenius/ollama)：同样写明。
- [AnythingLLM：文本切分](https://docs.anythingllm.com/setup/embedder-configuration/text-splitting)：粒度取舍。
- [AnythingLLM：默认嵌入模型](https://docs.anythingllm.com/setup/embedder-configuration/local/built-in)：以英文为主。
- [AnythingLLM：隐私](https://docs.anythingllm.com/features/privacy-and-data-handling)：遥测可关闭。
- [SurfSense 仓库](https://github.com/MODSetter/SurfSense)：本地运行方式与许可证。
- [Khoj Cloud 停服公告](https://app.khoj.dev/)：2026 年 4 月 15 日停服，仍可自托管。
- [GPT4All 发布记录](https://github.com/nomic-ai/gpt4all/releases)：最新版本停在 2025 年 2 月。
- [Open WebUI：知识库](https://docs.openwebui.com/features/workspace/knowledge)：权限与混合检索。
- [Open WebUI：许可证](https://docs.openwebui.com/license)：品牌条款。
- [Dify 许可证](https://github.com/langgenius/dify/blob/main/LICENSE)、[FastGPT 许可证](https://github.com/labring/FastGPT/blob/main/LICENSE)：附加条件原文。
- [RAGFlow 仓库](https://github.com/infiniflow/ragflow)：推荐配置；[部署本地模型](https://ragflow.io/docs/deploy_local_llm)：接入步骤。
- [FastGPT：接入 Ollama](https://doc.fastgpt.io/self-host/custom-models/ollama)：经 AI Proxy 接入。
- [Onyx 资源](https://docs.onyx.app/deployment/getting_started/resourcing.md)：最低配置。
- [MaxKB：版本对比](https://www.maxkb.cn/price)：版本差别。
- [bge-m3](https://huggingface.co/BAAI/bge-m3)、[bge-reranker-v2-m3](https://huggingface.co/BAAI/bge-reranker-v2-m3)：模型卡。
