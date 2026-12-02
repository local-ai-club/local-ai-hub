---
slug: getting-started
name: 新手入门：从零跑通第一个本地模型
kicker: 入门路线
summary: 想在自己电脑上跑本地大模型，却不知道配置够不够、该装什么、选哪个模型。这篇按三类电脑给出可参考的量级，对比 LM Studio 与 Ollama 的上手路径，并讲清几个绕不开的术语。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

第一次想在自己电脑上跑一个大模型，搜一下就会撞上一串词：llama.cpp、GGUF、7B、Q4、KV cache。它们各有用处，但新手不需要一次弄懂全部。

这篇只回答三个问题：

- 我的电脑能不能跑，能跑到多大的模型？
- 第一个软件装什么，怎么装？
- 第一个模型选哪个？

部署服务器、微调、搭知识库，这里都不展开，文末给了接着读的路线。

先说走通之后是什么样：一台 16 GB 内存的笔记本，装好一个软件，下载一个几 GB 的模型文件，就能在断网状态下和一个模型对话，全程不用写代码。快慢取决于硬件，但流程是一样的。

## 先弄清几个概念

**参数量（B）。** B 是 billion，10 亿。7B 就是约 70 亿个参数，参数是模型训练时学到的数字。一般来讲，参数越多，模型越能处理复杂任务，也越吃内存。

**模型文件有多大。** 可以用一条算式估算：文件大小 ≈ 参数量 × 每个参数占的字节数。16 位浮点数占 2 字节，4 位量化约 0.5 字节。所以一个 8B 模型，16 位版本约 16 GB，4 位版本约 4 GB。

这是估算，不是精确值。它只算了权重，没算运行时的开销，也没算 KV cache（模型为已读内容缓存的一组中间结果）。选模型时要给文件大小留余量。

**量化。** 把每个参数从 16 位压到更少的位数，文件随之变小，效果会有一定损失。LM Studio 的文档把它概括为“压缩模型文件，同时让出一部分质量”。文件名里的 Q4、Q8 指的就是每个参数大约用几位。各种格式的差别见 [[topic:quantization-formats]]。

**上下文窗口。** 模型一次能“看到”的内容上限，按 token 计数。Ollama 的文档说法是：上下文长度是模型在内存中能访问的最大 token 数。

**tokens/s。** 生成速度，每秒输出多少 token。token 是模型处理文本的小片段，英文里大致是一个词。这个数字决定了你是打字机式地等，还是很快看到回答。

**统一内存。** Apple Silicon 的 Mac 里，CPU 和 GPU 共用同一块内存。所以 Mac 看内存容量，带独立显卡的 Windows/Linux 机器主要看显存容量。

**推理引擎。** 真正负责把权重装进内存、算出下一个 token 的程序。[[tool:lm-studio]] 和 [[tool:ollama]] 都是把引擎包装成好用的产品。引擎之间怎么区分，见 [[topic:inference-engines]]。

## 方案对比

第一次上手，[[tool:lm-studio]] 和 [[tool:ollama]] 是两条最短的路。先看它们差在哪。

| 维度 | LM Studio | Ollama |
|---|---|---|
| 上手方式 | 装好应用，在界面里搜索、下载、对话 | 终端执行 `ollama run <模型名>`，模型不存在时自动下载 |
| 是否有图形界面 | 有，内置聊天界面和模型管理 | 以命令行为主；有托盘应用的设置界面，聊天界面需另装 |
| 支持的系统 | macOS 14 及以上（仅 Apple Silicon）、Windows（x64 与 ARM）、Linux | macOS、Windows（10 22H2 及以上）、Linux，另有 Docker 镜像 |
| 适合谁 | 想全程用鼠标操作的人 | 愿意敲命令，或想让其他软件调用本地模型的人 |

**LM Studio 的流程。**

1. 到官网下载对应系统的安装包。Mac 需要 Apple Silicon 芯片和 macOS 14 或更新版本，Intel 芯片的 Mac 目前不在支持范围内。
2. 打开应用，进入 Discover 标签页（快捷键 ⌘+2 或 Ctrl+2）。
3. 用关键词搜索，也可以输入 `用户名/模型名`，或者直接粘贴 Hugging Face 的模型链接。
4. 同一个模型通常有 Q3、Q4、Q8 等多个版本。官方文档的建议是：机器带得动，就选 4-bit 或更高的版本。
5. 回到 Chat 标签页，打开模型加载器，选中刚下载的模型，开始对话。

**Ollama 的流程。**

1. 到 ollama.com/download 下载安装。macOS 和 Linux 也可以在终端里执行 `curl -fsSL https://ollama.com/install.sh | sh`。
2. 执行 `ollama run <模型名>`。本地没有这个模型时，它会先下载，然后直接进入对话。
3. 输入 `/bye` 退出对话。
4. 之后常用三个命令：`ollama pull <模型名>` 只下载不对话，`ollama ls` 列出已下载的模型，`ollama ps` 查看正在运行的模型，以及它被放在 GPU 还是 CPU 上。

**第一次用怎么选。** 完全不想碰终端，选 LM Studio，下载、配置、对话都在一个窗口里完成。打算以后让编辑器插件、知识库工具这类软件通过接口调用本地模型，选 Ollama，装好之后它就在本机提供了一个 API。拿不准的话，先用 LM Studio 把流程走通，之后再按需要加 Ollama。

## 怎么选

**场景一：Apple Silicon 的 Mac。** 看内存容量。LM Studio 推荐 16 GB 以上；对于 8 GB 的 Mac，官方的说法是只适合跑较小的模型，并把上下文设得保守一些。按前面的算式估算：8 GB 内存适合几 B 的小模型；16 GB 可以把 7–8B 模型的 4-bit 版本（权重约 4 GB）当作日常主力；32 GB 及以上可以尝试十几 B 到 30B 一级的 4-bit 版本。这些是量级，不是硬指标，实际以你下载的文件大小为准。

**场景二：带独立显卡的 Windows/Linux 台式机。** 看显存。LM Studio 的推荐配置里写了“至少 4 GB 独立显存”。模型能整个放进显存时，会全部在 GPU 上运行，Ollama 文档说这样性能最好，`ollama ps` 会显示 `100% GPU`。放不下时，引擎会把一部分层交给 CPU 和内存，速度随之下降。量级参考：4 GB 显存跑几 B 的小模型，8–12 GB 跑 7–8B 的 4-bit 版本，16 GB 以上可以跑十几 B 的模型。显卡兼容性方面，Ollama 支持 NVIDIA，通过 ROCm 支持 AMD，其他显卡走 Vulkan。

**场景三：只有核显或纯 CPU 的机器。** 能跑，但只适合小模型。原因在于生成阶段主要受内存带宽限制：decode 阶段是内存带宽受限的操作，搬运数据的速度主导了延迟。在这类机器上，先用 1–4B 的 4-bit 模型把流程走通，例如 [[tool:phi]] 家族里 3.8B 的 phi-4-mini-instruct。想要 7–8B 级别的效果，通常要靠升级硬件。

**场景四：第一个模型选哪个。** 先按上面三档确定参数量，再按用途选家族。这里不做排名，只给方向。

- 通用对话：选名字里带 Instruct 的版本。[[tool:gemma]] 有面向端侧设备的小尺寸版本 E2B、E4B；[[tool:llama]] 从 1B 到 405B 都有；[[tool:phi]] 走的是小尺寸路线。
- 写代码：找名字里带 Coder 的专用版本，例如 [[tool:qwen]] 家族的 Qwen3-Coder。Ollama 文档提到，编程工具这类任务建议把上下文设到至少 64000 token，这会增加内存占用。
- 中文场景：先看模型卡里的语言说明。Qwen3 的发布说明写明支持 119 种语言和方言，其中包括简体中文、繁体中文和粤语。

去哪里看信息：[[tool:hugging-face]] 上每个模型的页面是一份模型卡，顶部元数据里有许可证和任务类型，不少模型卡还会列出参数量和上下文长度。Ollama 的模型库则在每个条目上标出能力标签（如 tools、vision）、参数规模和更新时间。

**场景五：跑通之后往哪走。** 条件是你已经能稳定对话，想往某个具体方向深入。

- 想换设备或加显卡：读 [[topic:hardware-guide]]。
- 想让它回答自己文档里的问题：读 [[topic:local-rag]]。
- 想接进编辑器写代码：读 [[topic:local-coding-agents]]。
- 想在本机生成图片：读 [[topic:local-image-generation]]。
- 想做语音识别或配音：读 [[topic:local-speech]]。

## 常见误区

**误区一：参数量越大越好，直接下最大的。** 超出内存或显存的模型，要么加载失败，要么把一部分计算挤到 CPU 上而明显变慢。先按容量定参数量，再在同一个参数量里挑量化版本和家族。

**误区二：文件多大，就只需要多少内存。** 权重之外还有 KV cache 和运行时开销。Ollama 文档明确写到，把上下文长度调大会增加运行模型所需的内存。给文件大小留出余量，或者先用 4-bit 版本。

**误区三：Base 和 Instruct 随便选。** 名字里带 Instruct 或 Chat 的版本经过对话训练，会按指令回答；带 Base 的是没有经过这一步的底模，主要给继续训练或微调用。日常对话选 Instruct。

**误区四：对话窗口里能记住整本资料。** 模型能看到的只有上下文窗口以内的内容。Ollama 的文档写明，显存小于 24 GiB 时默认上下文是 4k token。要处理长文档，得先调大上下文，并接受更高的内存占用。

**误区五：跑得慢，说明这台电脑彻底没戏。** 先用 `ollama ps` 看模型是不是全在 GPU 上。如果显示一部分在 CPU 上，换一个小一点的模型，或者更低比特的量化版本，速度通常会回来。

## 延伸阅读

- [LM Studio 系统要求](https://lmstudio.ai/docs/app/system-requirements)：三大系统的最低配置与推荐内存。
- [LM Studio：下载模型](https://lmstudio.ai/docs/app/basics/download-model)：Discover 页的用法，以及“选 4-bit 或更高”的原始说法。
- [Ollama Quickstart](https://docs.ollama.com/quickstart)：安装与 `ollama run` 的最短流程。
- [Ollama GPU 文档](https://docs.ollama.com/gpu)：支持的显卡与驱动要求。
- [Ollama 上下文长度](https://docs.ollama.com/context-length)：默认值与调大后的内存影响。
- [Hugging Face：模型卡说明](https://huggingface.co/docs/hub/model-cards)：模型页每个字段的含义。
- [Qwen3 发布说明](https://qwenlm.github.io/blog/qwen3/)：语言支持与各尺寸模型。
- [NVIDIA：LLM 推理优化基础](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)：解释 prefill 与 decode 两个阶段，以及 decode 为什么受内存带宽限制。
