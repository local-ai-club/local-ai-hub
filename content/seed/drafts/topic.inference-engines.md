---
slug: inference-engines
name: 本地大模型推理方案怎么选
kicker: 技术方案
summary: llama.cpp、Ollama、LM Studio、vLLM、SGLang、MLX 并不在同一层。这篇讲清推理引擎负责什么，按硬件、模型格式和使用形态梳理各自位置，并按五个场景给出选型建议。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

“本地跑大模型该用哪个？”这个问题的答案清单里，经常同时出现 llama.cpp、Ollama、LM Studio、vLLM、SGLang、MLX、TensorRT-LLM、ONNX Runtime、ExecuTorch。它们都被叫作“推理方案”，但并不在同一个层面上互相替代。

这篇把它们的分工讲清楚：推理引擎到底做什么，一个人在本机用和对外提供服务有什么不同，哪类引擎面向哪类硬件、读哪种模型文件。读完之后，你可以按自己的场景排除掉大部分选项，只留下两三个候选。

还没装过任何东西的读者，先看 [[topic:getting-started]]。

## 先弄清几个概念

**推理引擎负责什么。** 模型文件只是一大堆数字。引擎要把它变成能对话的服务，至少做四件事：

- 加载权重：读取模型文件，按格式解包，放进内存或显存。
- 实现算子：把矩阵乘法、注意力这些基本运算，写成针对某种硬件的代码，例如 CPU 指令集、NVIDIA 的 CUDA、Apple 的 Metal。同一个模型在不同硬件上快慢不同，差别主要在这里。
- 管理 KV cache：它是模型为已经处理过的 token 存下的一组中间结果，有了它，每生成一个新 token 不必重算整段输入。KV cache 随上下文变长而增大，是内存管理的主要对象。vLLM 用 PagedAttention 来管理这块内存。
- 批处理（batching）：把多个请求拼成一批一起计算。

生成过程分两个阶段。prefill 一次性处理完你输入的内容，它决定你等多久才看到第一个字；decode 逐个生成 token，它决定之后的出字速度。按 NVIDIA 的说明，decode 是内存带宽受限的操作，搬运数据的速度主导了延迟。

**两种使用形态。** 第一种是一个人在本机交互：一次只有一个请求，在意的是发出去多久出第一个字。第二种是对外提供服务：多个客户端同时发请求，在意的是单位时间能处理多少请求，也就是吞吐。

服务向的引擎为第二种场景准备了几样东西：

- continuous batching：请求一结束就把它从当前批次里移出，新请求随时加入，不必等整批做完。
- 前缀缓存（prefix caching）：很多请求开头相同，比如共用一段系统提示词，这段内容的 KV cache 算过一次就留下来复用。
- 分块管理 KV cache：vLLM 的 PagedAttention 是代表性做法。

这些机制在单用户场景里基本用不上：一次只有一个请求，没有批次可排，也没有别人的前缀可复用。服务向的引擎还常带有额外前提，比如 vLLM 不原生支持 Windows，TensorRT-LLM 只支持 Linux。这就是“服务器上吞吐很高的引擎，搬到个人电脑上未必更合适”的原因。

**硬件决定可选范围。**

- CPU 与 Apple Silicon：Mac 的 CPU 和 GPU 共用同一块内存，MLX 的数组就放在这块共享内存里，在 CPU 和 GPU 上运算不需要来回搬数据。面向这里的是 llama.cpp 系（CPU、Metal）和 MLX。
- NVIDIA CUDA：选择最多，llama.cpp、vLLM、SGLang、TensorRT-LLM 都支持。
- 其他 GPU 与 NPU：llama.cpp 的构建文档列出了 Vulkan、HIP（AMD）、SYCL（Intel）、CANN（昇腾 NPU）、OpenVINO（Intel）等后端；SGLang 和 vLLM 也各自列出了 AMD、Intel、TPU 等平台；ONNX Runtime 和 ExecuTorch 通过各自的执行提供方（execution provider）和 delegate 机制覆盖手机芯片。

具体怎么挑硬件见 [[topic:hardware-guide]]，这篇只讨论哪类引擎面向哪类硬件。

**三类定位。**

- 桌面友好型：[[tool:ollama]] 和 [[tool:lm-studio]]。引擎、模型下载、默认参数都包好了，装上就能用。
- 库与服务型：[[tool:llama-cpp]]、[[tool:mlx]]、[[tool:vllm]]、[[tool:sglang]]、[[tool:tensorrt-llm]]。你要自己准备 Python 或编译环境，换来更多可调的参数。
- 跨平台部署型：[[tool:onnx-runtime]] 和 [[tool:executetorch]]。模型要先转换或导出成它们认识的格式，换来的是能在手机、开发板这类设备上运行。

**界面和引擎是两层。** [[tool:open-webui]] 这类聊天界面自己不做计算，它把消息发给引擎，再把回复显示出来。连接的条件只有一个：引擎要暴露一个界面认识的 HTTP 接口。最常见的是 OpenAI 兼容接口：LM Studio 的示例地址是 `http://localhost:1234/v1`，Ollama 是 `http://localhost:11434/v1`。Open WebUI 的文档写明，它会自动连接本机的 Ollama，其他引擎填入提供方地址和密钥即可。

## 方案对比

下表只写官方文档里核实到的内容，核实不到的单元格标“未核实”。

| 方案 | 定位 | 主要目标硬件 | 支持的模型格式 | 单机交互还是并发服务 | 上手门槛 | 许可证 |
|---|---|---|---|---|---|---|
| [[tool:llama-cpp]] | C/C++ 推理库，自带服务端 | CPU、Apple Metal、NVIDIA CUDA、AMD HIP、Vulkan 等 | GGUF | 以单机为主，服务端支持并行槽位 | 需编译或取预编译包 | MIT |
| [[tool:ollama]] | 基于 llama.cpp 的本地运行环境，带模型库与 API | CPU、Apple Metal、NVIDIA、AMD（ROCm）、Vulkan | GGUF；可导入 safetensors | 单机交互 | 低，一条命令 | MIT |
| [[tool:lm-studio]] | 桌面应用，内置模型搜索、聊天、本地服务 | macOS、Windows、Linux；Apple Silicon 另有 MLX 引擎 | GGUF；Apple Silicon 另支持 MLX | 单机交互，可开 OpenAI 兼容接口 | 低，图形界面 | 桌面应用非开源；lms CLI 为 MIT |
| [[tool:mlx]] | Apple 的数组计算框架；MLX LM 负责文本生成与微调 | Apple Silicon | Hugging Face safetensors，可转 4-bit | 单机交互；自带 server，文档称不建议用于生产 | 需 Python 环境 | MIT |
| [[tool:vllm]] | 高吞吐推理与服务引擎 | NVIDIA、AMD、Intel GPU、x86/ARM/PowerPC CPU | Hugging Face 模型；GPTQ、AWQ、FP8 等；GGUF 为实验性 | 并发服务 | 需 Linux 与 Python 环境 | Apache-2.0 |
| [[tool:sglang]] | 高性能服务框架 | NVIDIA、AMD、Intel Xeon、TPU、昇腾 NPU 等 | FP8、AWQ、GPTQ、GGUF 等 | 并发服务 | 需 Python 环境，常以 Docker 部署 | Apache-2.0 |
| [[tool:tensorrt-llm]] | NVIDIA 的推理优化库，自带 trtllm-serve | NVIDIA GPU（Ampere 及之后的架构） | FP8、FP4、GPTQ、AWQ | 并发服务 | 需 Linux；模型按其格式准备 | Apache-2.0 |
| [[tool:onnx-runtime]] | 跨平台推理引擎；GenAI 接口负责文本生成 | CPU、CUDA、DirectML、CoreML、QNN、XNNPACK 等 | ONNX 格式 | 由上层应用决定 | 需先把模型转成 ONNX | MIT |
| [[tool:executetorch]] | PyTorch 的端侧推理栈 | 手机与嵌入式芯片（XNNPACK、Core ML、Qualcomm 等） | 导出的 .pte 文件 | 设备端单次调用 | 需走导出流程 | BSD |

模型文件格式是选型的硬条件：引擎读不了这个文件，其他都无从谈起。[[tool:gguf]] 是 llama.cpp 这一系使用的格式；GPTQ、AWQ、FP8 的含义见 [[topic:quantization-formats]]。下面是逐个核对官方文档的结果。

| 方案 | GGUF | GPTQ | AWQ | FP8 |
|---|---|---|---|---|
| llama.cpp | 原生格式，其他格式需先转换 | 未核实 | 未核实 | 未核实 |
| Ollama | 支持，可导入 | 未核实 | 未核实 | 未核实 |
| LM Studio | 支持 | 未核实 | 未核实 | 未核实 |
| MLX LM | README 未提及 | 未核实 | 未核实 | 未核实 |
| vLLM | 实验性，需另装插件 | 支持 | 支持 | 支持 |
| SGLang | 支持（NVIDIA、昇腾；AMD 不支持） | 支持（NVIDIA 上用 gptq_marlin） | 支持 | 支持 |
| TensorRT-LLM | 量化文档未提及 | 支持（W4A16、W4A8） | 支持（W4A16、W4A8） | 支持 |

ONNX Runtime 和 ExecuTorch 没有放进这张表：它们各自使用 ONNX 格式和 .pte 文件，模型都要先经过转换或导出。

## 怎么选

**场景一：一个人在自己的电脑上用。** 条件是单用户、一次一个请求，你在意的是发出去多久出第一个字。Mac 和 Windows 都能装的 [[tool:lm-studio]]，官方文档称它是最容易的起点；习惯终端，或者需要其他软件通过接口调用，选 [[tool:ollama]]。两者底层都是 llama.cpp。只有 Apple Silicon，又想用 Python 写脚本调用，可以用 MLX LM。

**场景二：一台 Linux 服务器加 NVIDIA 显卡，给多人或多个程序提供接口。** 这时才轮到 vLLM 和 SGLang。两者都兼容 OpenAI API，都带前缀缓存。vLLM 的安装文档要求 NVIDIA 显卡的 compute capability 在 7.5 及以上。SGLang 的量化文档按硬件列了一张表，如果你用的是昇腾这类非 NVIDIA 平台，先查这张表再定。

**场景三：只有 NVIDIA 显卡，在意更低的单次响应延迟，并且有人维护。** TensorRT-LLM 面向这种情况，`trtllm-serve` 直接提供 OpenAI 兼容接口。前提是 Linux 和 Ampere 及之后的架构，模型也要用它支持的格式准备，例如 W4A16 AWQ 或 FP8。在它的支持矩阵里，Ampere 架构的精度列表中没有 FP8。

**场景四：把模型放进手机 App 或小型设备。** 模型本来就是 PyTorch 写的，选 ExecuTorch：用 `torch.export` 导出成 .pte 文件，再交给 XNNPACK、Core ML、Qualcomm 这类 delegate 执行。手上已有一份 ONNX 模型，想在多个系统上复用，选 ONNX Runtime：Windows 上用 DirectML，Qualcomm 芯片用 QNN。它的 generate() 接口在文档里仍标为 preview。

**场景五：没有独显，或者显卡不是 NVIDIA。** 留在 llama.cpp 这一家。它的后端覆盖 CPU、Vulkan、AMD、Intel，也提供预编译包。vLLM 也有 CPU 版本，但文档的表述是“基础的推理与服务”，x86 上推荐带 AVX-512 的处理器。

## 常见误区

**误区一：vLLM、SGLang 是更高级的引擎，本机用它们一定更快。** 它们为并发吞吐设计，主要面向 Linux 和服务器级显卡，vLLM 不原生支持 Windows。单人交互没有批次可排，Ollama、LM Studio、llama.cpp 通常更对口。GGUF 在 vLLM 里也只是实验性支持，文档原话是“高度实验性、尚未充分优化”。

**误区二：模型文件拿到哪个引擎都能跑。** 格式是硬条件。GGUF 对应 llama.cpp 这一系；vLLM、SGLang、TensorRT-LLM 主要读 Hugging Face 上的权重以及 GPTQ、AWQ、FP8 量化版本；ONNX Runtime 和 ExecuTorch 各有专属格式。选引擎之前，先看手上的模型是什么格式。

**误区三：Ollama、LM Studio 和 llama.cpp 是并列的三种引擎。** 它们是 llama.cpp 之上的封装。Ollama 的 README 把后端列为 llama.cpp，LM Studio 的文档写明用 llama.cpp 运行 LLM。LM Studio 在 Apple Silicon 上另外支持 MLX。

**误区四：装了聊天界面就等于装了引擎。** 界面和引擎是两层。Open WebUI 自己不带模型，除非用的是内置 Ollama 的 `:ollama` 镜像。否则要在同一台机器上装好 Ollama 或 LM Studio 并打开服务，或者自己启动 `llama serve`。

**误区五：CPU 版 vLLM 可以直接替代 llama.cpp。** vLLM 的 CPU 支持是“基础的推理与服务”，x86 上推荐 AVX-512。llama.cpp 的构建文档里 CPU 是基线配置，另外给出了 Arm、AMD、Intel 的多种加速选项。日常在个人电脑上用 CPU 跑小模型，llama.cpp 这一系的路径更短。

## 延伸阅读

- [llama.cpp 仓库](https://github.com/ggml-org/llama.cpp)：项目定位与快速上手命令，`llama serve` 启动的是 OpenAI 兼容服务。
- [llama.cpp 构建文档](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md)：全部硬件后端的列表。
- [vLLM 仓库](https://github.com/vllm-project/vllm)：特性列表与支持的硬件。
- [vLLM 安装：GPU](https://docs.vllm.ai/en/latest/getting_started/installation/gpu.html)：各硬件的系统要求，以及“不原生支持 Windows”的说明。
- [vLLM：GGUF 支持](https://docs.vllm.ai/en/latest/features/quantization/gguf.html)：实验性状态的原文和插件安装方式。
- [SGLang 文档](https://docs.sglang.io/)：定位、快速上手与各硬件平台页面。
- [SGLang：量化](https://docs.sglang.io/docs/advanced_features/quantization.md)：按硬件列出支持哪些量化方法。
- [MLX 仓库](https://github.com/ml-explore/mlx) 与 [MLX LM 仓库](https://github.com/ml-explore/mlx-lm)：Apple Silicon 上的共享内存设计，以及文本生成、微调和服务端命令。
- [MLX LM 服务端说明](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/SERVER.md)：接口形态与“不建议用于生产”的提示。
- [TensorRT-LLM 支持矩阵](https://nvidia.github.io/TensorRT-LLM/reference/support-matrix.html)：支持的 GPU 架构、系统与各架构的精度。
- [trtllm-serve 命令](https://nvidia.github.io/TensorRT-LLM/commands/trtllm-serve/trtllm-serve.html)：OpenAI 兼容服务端与端点。
- [ONNX Runtime：执行提供方](https://onnxruntime.ai/docs/execution-providers/)：全部硬件加速后端的清单。
- [ONNX Runtime generate() API](https://onnxruntime.ai/docs/genai/)：preview 状态与功能范围。
- [ExecuTorch 文档](https://docs.pytorch.org/executorch/)：导出流程与各 delegate。
- [ExecuTorch：LLM 入门](https://docs.pytorch.org/executorch/main/llm/getting-started.html)：LLM 导出到 .pte 的两条路径。
- [NVIDIA：LLM 推理优化基础](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)：prefill 与 decode，以及 in-flight batching 的说明。
