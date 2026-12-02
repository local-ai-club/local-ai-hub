---
slug: local-coding-agents
name: 本地编程 Agent 选型与安全放权
kicker: 技术方案
summary: 分清代码补全、对话式改代码和自主代理三类工具，说明怎样通过 OpenAI 兼容接口接入本地模型，以及放权给 Agent 之前要做的安全准备。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

你想让本地模型帮忙写代码，一搜得到一堆名字：补全插件、编辑器里的聊天助手、终端里的 Agent（代理：能自己调用工具、分多步完成任务的程序）。它们做的事差别很大，从“你写一行它猜下一行”，到“给一个任务，它自己改十几个文件、跑命令”。

这篇先分清三类工具，再讲接入与放权。能改文件、能执行命令的 Agent，用本地模型只解决了代码不外传，没有解决它闯祸的问题。

## 先弄清几个概念

三类工具：

- 代码补全：你打字，工具给出灰色的续写，按 Tab 采纳。[[tool:tabby]] 属于这一类；[[tool:kilo-code]] 这类编辑器插件也带行内补全。
- 在编辑器或终端里对话式改代码：你用自然语言描述任务，它读文件、提出修改、执行命令。[[tool:aider]] 和 [[tool:opencode]] 在终端里；[[tool:cline]]、[[tool:kilo-code]]、[[tool:zoo-code]] 是编辑器插件。
- 自主代理：不依附编辑器，给一个目标，它连续执行多步。[[tool:openhands]]、[[tool:goose]]、[[tool:open-interpreter]] 属于这一类。

接本地模型的通用办法是 OpenAI 兼容接口：服务端按 OpenAI 的接口格式提供对话、补全等接口，[[tool:ollama]] 和 [[tool:lm-studio]] 都能提供。于是工具只要会填“地址加模型名”就能接上。

含义是：工具并不知道背后是本地模型，它只用接口里有的能力。地址写法因工具而异，[[tool:lm-studio]] 是 `http://localhost:1234/v1`，有的工具要填到主机根、由它自己补路径。也有的工具把接口和模型名合在一起写，比如 [[tool:aider]] 连 [[tool:ollama]] 时：

```bash
aider --model ollama_chat/<MODEL_ID>
```

对模型有三点要求。一是 function calling（工具调用）：模型输出结构化的请求，比如“读这个文件”，由工具执行后把结果交回。二是长上下文，要装下多个文件和命令输出。三是指令遵循要稳，让改一个文件就只改一个。

[[tool:kilo-code]] 的文档提醒，本地模型更容易陷入循环、用错工具、写出语法错误。定性地说：解释代码、写单个函数、给一个文件补测试，小一些的模型可以胜任；跨多个文件的重构、连续多步的调试，要求高得多。模型怎么跑、需要多少内存，见 [[topic:inference-engines]] 和 [[topic:hardware-guide]]。

## 方案对比

| 工具 | 形态 | 接入方式 | 审批与隔离机制 | 对本地模型的友好程度 | 适合谁 |
|---|---|---|---|---|---|
| [[tool:tabby]] | 自托管服务端，加 VS Code、Vim、JetBrains 插件 | 模型在服务端运行 | 以补全和聊天为主；沙箱机制未核实 | 设计目标就是本地或内网部署 | 想在自己机器上用补全的个人或团队 |
| [[tool:continue]] | VS Code、JetBrains 插件，命令行；仓库已停止维护 | 配置文件写 `provider: ollama` | 每个工具调用前需许可，可按工具设为自动；Plan 模式只含只读工具 | 文档有 [[tool:ollama]] 专页；工具调用能力需在配置里声明 | 已停止维护，新用户直接看 [[tool:cline]] 或 [[tool:kilo-code]] |
| [[tool:aider]] | 终端命令行 | `ollama_chat/模型名`，或环境变量指向兼容接口 | 改动自动 git 提交，可撤销；沙箱未核实 | 文档有 [[tool:ollama]] 专页，并提示上下文窗口问题 | 习惯命令行和 git 的人 |
| [[tool:opencode]] | 终端命令行，桌面版（Beta） | 自动发现 [[tool:ollama]]、[[tool:lm-studio]]、[[tool:vllm]] 上已加载的模型，也可填 OpenAI 兼容配置 | build 代理可改文件，plan 代理只读；沙箱未核实 | 已加载的模型自动出现；vLLM 发现的模型默认不带工具调用 | 想在终端里用、少做配置的人 |
| [[tool:cline]] | VS Code、JetBrains 插件，命令行，桌面版 | 内置 [[tool:ollama]]、[[tool:lm-studio]]、任意 OpenAI 兼容接口 | 每次改文件、跑命令默认需批准，可开自动批准；有 checkpoint | README 明确列出本地选项 | 想逐条看改动对比再放行的人 |
| [[tool:roo-code]] | VS Code 插件，已关闭 | 未核实 | 未核实 | 未核实 | 新用户直接看 [[tool:cline]] |
| [[tool:kilo-code]] | VS Code、JetBrains 插件，命令行 | 内置 [[tool:ollama]]、[[tool:lm-studio]]、OpenAI Compatible | 有权限确认提示；`--auto` 自动批准；checkpoint 按用户消息粒度 | 有本地供应商专页，明确提示本地模型的局限 | 想在编辑器里用多种模式的人 |
| [[tool:zoo-code]] | VS Code 插件 | 内置 [[tool:ollama]]、[[tool:lm-studio]] 和通用的 OpenAI Compatible | Code、Architect、Ask 多模式，带危险命令拦截；沙箱未核实 | Ollama 默认走原生接口 | 从 Roo Code 转过来的用户 |
| [[tool:openhands]] | 自托管控制台，可接本地或 Docker 后端 | 填 OpenAI 兼容地址，文档覆盖 [[tool:lm-studio]]、[[tool:ollama]]、[[tool:vllm]] | 三种确认策略；可在 Docker 沙箱里跑 | 有本地模型专页，提示功能可能受限 | 想隔离运行、跑长任务的人 |
| [[tool:goose]] | 桌面应用，命令行 | `goose configure` 选 [[tool:ollama]] 或 OpenAI 兼容服务；也可直接加载本地模型 | 三种权限模式，默认完全自主；可用 Docker 做隔离 | 文档覆盖 [[tool:ollama]]、[[tool:lm-studio]] | 想要编辑器之外的通用 Agent 的人 |
| [[tool:open-interpreter]] | 终端命令行 | 内置 [[tool:ollama]]、[[tool:lm-studio]]；可自定义兼容接口 | 系统级沙箱，加三档审批策略 | 内置本地供应商 | 愿意先读安全文档再放权的人 |

三个状态：

- [[tool:roo-code]] 的仓库 README 声明扩展已于 5 月 15 日关闭，并指向社区分支 [[tool:zoo-code]] 和 [[tool:cline]]。
- [[tool:continue]] 的仓库已不再维护、对所有人只读。
- [[tool:open-interpreter]] 现在是基于 OpenAI Codex 重写的 Rust 版本，旧教程讲的多数是原来的 Python 版。

## 怎么选

**只要补全，不想让 AI 碰文件。** [[tool:tabby]]：自己部署服务端，补全模型和对话模型都在你的机器上跑，适合团队内网。

**想在编辑器里对话式改代码，每一步自己把关。** [[tool:cline]]：每次改文件、跑命令默认都要你批准，改动有 checkpoint（快照）可回退。[[tool:kilo-code]] 是同类选择，Ask 模式屏蔽所有写操作，Plan 模式只能写计划文件。[[tool:zoo-code]] 只在 VS Code 里，是 Roo Code 停运后的社区续作。

**习惯终端和 git。** [[tool:aider]]：改动自动做 git 提交，用 git 就能查看和撤销。[[tool:opencode]] 也在终端里，[[tool:ollama]]、[[tool:lm-studio]] 上已加载的模型会自动出现，不用填地址。

**想把长任务交给 Agent，又不想它碰真实环境。** [[tool:openhands]]：可以把每个对话放进独立的 Docker 容器，条件是你愿意先配好 Docker。

**要编辑器之外的通用 Agent。** [[tool:goose]] 或 [[tool:open-interpreter]]，两者都能跑命令，第一次用之前先把权限模式改成逐项确认。

**无论选哪个，放权之前先做四件事。**

1. 查默认值。[[tool:goose]] 默认是完全自主模式，改文件、删文件都不需要批准；[[tool:cline]] 默认逐项批准，自动批准是开关。
2. 加一层隔离。沙箱（把 Agent 能碰的文件和网络限定在一定范围内）不依赖注意力，审批则靠你每次都看得准。[[tool:openhands]] 可用 Docker 沙箱；[[tool:open-interpreter]] 有系统级沙箱，分只读、仅工作区可写、完全访问三档。只在编辑器里跑的工具没有这层，快照是回退，不是隔离：命令删掉的文件、发出去的请求都回退不了。
3. 别在有密钥的环境里放权。.env 文件、SSH 私钥、云平台的登录态、git 凭据，Agent 读得到就用得到。[[tool:kilo-code]] 的快照还遵循 .gitignore，.env 改坏了不能靠它恢复。
4. 先在可丢弃的仓库里试。重新 clone 一份，不登录云服务，不放真实数据，看它在你的模型上会不会卡循环、乱改文件。[[tool:open-interpreter]] 的文档写得很直白：关闭审批和沙箱的开关，只应在一次性的虚拟机或隔离容器里用。

隐私上的收益是代码不出本机，前提是模型和补全都走本地。代价是算力自己出，模型能力有上限，还要检查工具自身的遥测，比如已停止维护的 [[tool:continue]]，到最终版才移除匿名遥测。

## 常见误区

接上了，效果就和云端模型一样。接上只说明接口通了。[[tool:kilo-code]] 的文档建议上下文至少 32k 才能有像样的结果；[[tool:aider]] 的文档也提醒，[[tool:ollama]] 默认会悄悄丢弃超出的上下文。

有 checkpoint 就安全。它能恢复文件，不能撤销命令的副作用，也拦不住密钥外泄。

它动手前总会先问我。不一定。[[tool:goose]] 默认完全自主，另一些工具提供自动批准开关。

代码在本机，就没有隐私问题。模型走云端、工具自带遥测、挂上去的 MCP 服务（给 Agent 接外部工具的协议），任何一处都可能把内容带出去。

## 延伸阅读

- [Cline 仓库](https://github.com/cline/cline)：审批与本地接口。
- [Continue：Agent 机制](https://docs.continue.dev/ide-extensions/agent/how-it-works)：许可与 Plan 模式。
- [Kilo Code：Ollama](https://kilo.ai/docs/ai-providers/ollama)：本地模型局限。
- [Kilo Code：快照](https://kilo.ai/docs/code-with-ai/features/checkpoints)：粒度与回退。
- [aider：连接 Ollama](https://aider.chat/docs/llms/ollama.html)：写法与上下文。
- [Continue：Ollama 配置](https://docs.continue.dev/customize/model-providers/top-level/ollama)：配置文件的写法。
- [Continue 仓库](https://github.com/continuedev/continue)：只读与最终版声明。
- [Roo Code 仓库](https://github.com/RooCodeInc/Roo-Code)：已关闭的声明。
- [Zoo Code 仓库](https://github.com/Zoo-Code-Org/Zoo-Code)：Roo Code 的社区续作与本地模型接入。
- [OpenCode 文档](https://opencode.ai/docs/providers)：本地模型的自动发现。
- [goose：权限模式](https://goose-docs.ai/docs/guides/managing-tools/goose-permissions)：模式与默认值。
- [goose：Docker 运行](https://goose-docs.ai/docs/tutorials/goose-in-docker)：隔离教程。
- [OpenHands：本地模型](https://docs.openhands.dev/openhands/usage/llms/local-llms)：接入方法。
- [OpenHands：确认策略](https://docs.openhands.dev/sdk/guides/security)：三种策略。
- [Open Interpreter：沙箱](https://www.openinterpreter.com/docs/terminal/sandbox)：审批与风险。
- [LM Studio：接口文档](https://lmstudio.ai/docs/developer/openai-compat)：服务地址。
- [Tabby 仓库](https://github.com/TabbyML/tabby)：部署方式。
