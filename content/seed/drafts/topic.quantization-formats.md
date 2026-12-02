---
slug: quantization-formats
name: 量化与模型格式入门：GGUF、GPTQ、FP8、MLX
kicker: 技术方案
summary: 模型装不装得下看内存，跑得快不快看内存带宽，两者都和权重位宽有关。这篇讲清每种位宽占多少字节，GGUF、GPTQ、AWQ、FP8、MLX 各归哪个引擎，以及怎么按内存挑档位。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

在 Hugging Face（[[tool:hugging-face]]）上搜一个开源模型，结果往往不是一个仓库，而是一串：名字后面挂着 `-GGUF`、`-AWQ`，或者带 `GPTQ`、`FP8` 字样，又或者以 `-4bit`、`-mlx` 结尾。

它们多半是同一个模型的不同打包方式。选错了，下载半天，引擎却打不开。选对了，一台普通笔记本也能跑起来。

这篇回答三个问题：

1. 为什么要量化，位宽和内存是什么关系。
2. GGUF、GPTQ、AWQ、FP8、MLX 分别属于哪个引擎生态，谁能加载谁。
3. 怎么看懂 `Q4_K_M` 这类后缀，并按自己的内存挑档位。

## 先弄清几个概念

**权重是一堆数字。** 模型文件里占空间的主体是权重，也就是训练出来的参数。名字里的 “7B” 指约有 70 亿个参数。

**位宽决定每个参数占几个字节。**

- BF16、FP16：16 位浮点，每个参数 2 字节。
- FP8：8 位浮点。INT8：8 位整数。每个参数 1 字节。
- INT4：4 位整数，每个参数 0.5 字节。

FP 是浮点，INT 是整数。整数权重要配一个缩放因子才能还原成近似的小数，所以实际占用略高于名义位数。

**量化就是降低位宽。** 把 16 位的权重压到 8 位或 4 位，文件变小，质量通常略有下降。

**量化为什么有用：有两道关卡。**

第一道是容量。权重必须放进内存：独立显卡看显存，Mac 和 CPU 看系统内存。装不下就得靠交换空间，会明显变慢。

第二道是带宽。每生成一个 token，引擎都要把权重从内存读一遍。NVIDIA 的技术博客把这一步称为 memory-bound（受内存限制）操作，并指出量化后同样的带宽能传输更多参数。

**估算方法：** 权重大小 ≈ 参数量 × 每参数字节数。以 7B 模型为例：

| 位宽 | 每参数字节数 | 7B 权重约多大 |
| --- | --- | --- |
| BF16 / FP16 | 2 | 约 14 GB |
| FP8 / INT8 | 1 | 约 7 GB |
| INT4 | 0.5 | 约 3.5 GB |

这只是权重。推理时还要另算两块：

- KV cache：缓存上下文中间结果的内存，随上下文长度增长。
- 运行时开销：引擎自己的缓冲区、计算用的临时空间等。

所以 8 GB 显存装 7 GB 的权重并不宽裕。

## 方案对比

| 格式 | 主要归属的引擎生态 | 典型位宽 | 对硬件的要求 | 适合谁 | 去哪里下载 |
| --- | --- | --- | --- | --- | --- |
| GGUF | [[tool:llama-cpp]] 及其衍生：[[tool:ollama]]、[[tool:lm-studio]]、[[tool:koboldcpp]] | F16、Q8_0、Q4_K 系、IQ 系、MXFP4 | CPU、Apple、NVIDIA、AMD、Intel 都有后端 | 想在一台机器上装好就用的人 | Hugging Face 上带 GGUF 标签的仓库 |
| GPTQ | [[tool:vllm]]、[[tool:sglang]] | 常见 4 位 | vLLM 兼容表：NVIDIA Volta 到 Hopper、Intel GPU、x86 CPU | 已经在用 vLLM 或 SGLang 的人 | Hugging Face 上名字带 GPTQ 的仓库 |
| AWQ | [[tool:vllm]]、[[tool:sglang]] | 4 位 | vLLM 兼容表：NVIDIA Turing 到 Hopper、Intel GPU、x86 CPU | 同上 | Hugging Face 上名字带 AWQ 的仓库 |
| FP8 / INT4 | [[tool:vllm]]、[[tool:tensorrt-llm]]、[[tool:sglang]] | 8 位浮点、4 位整数 | FP8 需要 Ada 或 Hopper 级别的 NVIDIA GPU | 有较新 NVIDIA 显卡、要服务多个请求的场景 | Hugging Face 上的 FP8 版本仓库 |
| MLX | mlx-lm、[[tool:lm-studio]] 的 MLX 引擎 | 常见 4 位 | 以 Apple silicon 为主 | Mac 用户 | Hugging Face 的 mlx-community |

**GGUF：llama.cpp 这一系的格式。** [[tool:gguf]] 的官方定义是“为 GGML 及基于 GGML 的执行器存储模型的文件格式”。它是单文件：权重、分词器和加载所需的元数据都在里面，设计上支持用 mmap 加载。

能加载它的引擎：[[tool:llama-cpp]] 本体，以及基于它的 [[tool:ollama]]（官方文档有 GGUF 导入流程）、[[tool:lm-studio]] 和 [[tool:koboldcpp]]。[[tool:vllm]] 也能加载 GGUF，但官方文档把它标为“高度实验性、未经优化”，并且已迁到单独的插件。

GGUF 内部的量化类型大致分三组：

- 旧式类型：`Q4_0`、`Q5_1`、`Q8_0` 等。Hugging Face 的文档称它们为 legacy。
- k-quant：`Q2_K` 到 `Q8_K`。以 `Q4_K` 为例，每 256 个权重组成一个超级块，块内再分 8 个小块，各带缩放参数，所以实际是 4.5 位/权重。
- i-quant：`IQ1_S` 到 `IQ4_XS`。非线性的量化方式，用在 2 到 4 位的低比特区间。`IQ4_XS` 是 4.25 位/权重。

**importance matrix（imatrix）。** imatrix 是 `llama-imatrix` 针对某个模型和一段校准文本算出来的一份数据。llama.cpp 的说明是：它用来提升量化模型的质量，量化带来的精度损失可以靠合适的 imatrix 文件降到最小。两份 README 都没有规定哪些档位必须用它。

**GPTQ 与 AWQ：给服务端引擎用的低位宽格式。** 两者都是校准式量化：先拿一批样本数据跑一遍模型，再决定权重怎么取整。GPTQModel 把 GPTQ 描述为“由校准驱动的低位宽权重量化”。AWQ 全称是 Activation-aware Weight Quantization。

加载它们的主要是 [[tool:vllm]] 和 [[tool:sglang]]。制作工具方面：原来的 AutoAWQ 仓库已在 2025 年 5 月归档，README 写明不再维护；GPTQ 现在常用 GPTQModel，它的文档称 GPTQ 和 AWQ 格式可以经 vLLM 与 SGLang 部署。

**FP8 与 INT4：给较新的 NVIDIA 显卡。** FP8 是 8 位浮点，需要硬件支持。[[tool:tensorrt-llm]] 的支持矩阵里，FP8 出现在 Hopper 和 Ada 两栏，Ampere 一栏没有。vLLM 的兼容表把 LLM Compressor 的 FP8 列在 Ada、Hopper 和 AMD GPU 上。

**MLX：Apple silicon 的格式。** [[tool:mlx]] 是 Apple 的数组计算框架，官方定义为“面向 Apple silicon 的机器学习数组框架”，CPU 和 GPU 共用一块内存。用 `mlx_lm.convert` 加 `-q`，可以把 Hugging Face 上的原始仓库转成 4 位模型，并上传到 `mlx-community`。

能加载 MLX 模型的有 mlx-lm 自带的 `mlx_lm.generate`、`mlx_lm.chat` 等命令，以及 [[tool:lm-studio]] 的 MLX 引擎。Ollama 的 FAQ 和 SGLang 的 README 也提到在 Mac 上走 MLX。

## 怎么选

**先会读后缀。** 以 `Q4_K_M` 为例，分成四段看：

- `Q`：已量化。
- `4`：名义位宽。
- `_K`：k-quant 这一代。带 `I` 的是 i-quant，不带的是旧式类型。
- `_M`、`_S`：同一档位的两种搭配。`llama-quantize` 的 `--pure` 选项说明写着，默认会混合多种 k-quant，加这个开关才让所有张量用同一种类型。以 Llama-3-8B 为例，`Q4_K_S` 是 4.37 GB，`Q4_K_M` 是 4.58 GB。

所以 `Q8_0` 是旧式的 8 位，`IQ4_XS` 是 i-quant 里 4.25 位的那一档。

官方解释看两处：Hugging Face Hub 文档的 Quantization Types 表，以及 `llama-quantize --help` 打印的列表。不少旧文章引用的 `llama.cpp` 的 `docs/quantization.md`，现在已经不在该仓库的 docs 目录里。

**按内存选档位的步骤：**

1. 确定可用内存。独立显卡看显存，Mac 和 CPU 看系统内存，再减去系统和其他程序的占用。
2. 估算权重。参数量 × 位宽 ÷ 8。k-quant 档位按 4.5 位这类实际值算，不要按名义的 4 位。
3. 扣掉余量。KV cache 和运行时开销都要留地方，上下文开得越长，留给权重的空间越少。
4. 对照文件大小。仓库的文件列表会标出每个文件多大，以它为准。

**场景一：想在一台机器上装好就用。** 条件：Mac、Windows 或 Linux，CPU 或单张显卡，一个人用。选 GGUF，从 `Q4_K_M` 起步。[[tool:llama-cpp]]、[[tool:ollama]]、[[tool:lm-studio]] 都能打开同一个文件。内存吃紧就降到 `IQ4_XS` 或 IQ3 系列，宽裕就升到 `Q6_K` 或 `Q8_0`。

**场景二：Mac 用户，想用 MLX。** 条件：Apple silicon，习惯命令行或 [[tool:lm-studio]]。直接找 `mlx-community` 里转好的 4 位模型，用 `mlx_lm.chat` 运行。GGUF 在 Mac 上同样能跑，两种格式可以并存。

**场景三：有 NVIDIA 显卡，要同时服务多个请求。** 条件：Linux，显存较大，用 [[tool:vllm]]、[[tool:sglang]] 或 [[tool:tensorrt-llm]]。选 FP8、AWQ 或 GPTQ 的版本。vLLM 的兼容表列出了每种方法支持的显卡世代，下载前先对一遍。

**场景四：内存很紧。** 条件：可用内存不足 8 GB。先按公式算一遍：7B 模型用 `IQ4_XS`，权重约 3.7 GB（70 亿 × 4.25 ÷ 8），再扣 KV cache。仍不够就换参数量更小的模型，而不是继续压位数。

格式选定后，引擎怎么装、怎么配，见 [[topic:inference-engines]]。不同硬件上内存怎么算，见 [[topic:hardware-guide]]。

## 常见误区

**误区一：`Q4_K_M` 就是每个参数 4 位。** 实际是 4.5 位左右，混合方案还会再大一点。按 4 位估算会低估，以仓库文件列表里的大小为准。

**误区二：位数越低越划算。** `llama-quantize` 的帮助文本里，Llama-3-8B 的困惑度增量，`Q8_0` 约 0.003，`Q4_K_M` 约 0.18，`Q4_0` 约 0.47。位数越低，损失越大，越值得自己出几道题试一试。

**误区三：GGUF 是一种量化算法。** GGUF 是文件格式，相当于容器。里面可以装 F16 的原始权重，也可以装 `Q8_0` 或 `IQ2_XS`。看到 `.gguf` 后缀只说明引擎能打开，还要看后缀里的档位。

**误区四：下了 GPTQ 版，用 Ollama 也能跑。** 格式决定引擎。llama.cpp 这一系加载的是 GGUF；GPTQ、AWQ 主要交给 vLLM 和 SGLang。拿不准时，先看引擎文档列出的格式，再下载。

**误区五：显存等于模型文件大小就够。** 还要给 KV cache 和运行时开销留余量。Ollama 的 FAQ 写明，KV cache 量化到 `q8_0` 约占 `f16` 的一半内存，到 `q4_0` 约占四分之一，代价是精度损失。

## 延伸阅读

- [GGUF 文件格式说明](https://github.com/ggml-org/ggml/blob/master/docs/gguf.md)：ggml 仓库里的官方定义，讲单文件、mmap 加载和文件结构。
- [Hugging Face Hub：GGUF](https://huggingface.co/docs/hub/gguf)：Quantization Types 表，逐个解释 `Q4_K`、`IQ4_XS` 等类型的块结构和位数。
- [llama-quantize 说明](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md)：llama.cpp 量化工具的 README，讲 `--imatrix`、`--pure` 等选项。
- [llama-quantize 帮助文本源码](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/quantize.cpp)：文件大小和困惑度增量那张表就在这里。
- [llama-imatrix 说明](https://github.com/ggml-org/llama.cpp/blob/master/tools/imatrix/README.md)：imatrix 工具的 README，讲怎么生成校准数据。
- [llama.cpp 构建文档](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md)：列出 GGUF 引擎支持的各种硬件后端。
- [vLLM 量化概览](https://docs.vllm.ai/en/latest/usage/quantization/)：各量化方法与硬件世代的兼容表。
- [vLLM 加载 GGUF](https://docs.vllm.ai/en/latest/usage/quantization/gguf.html)：官方对 GGUF 支持状态的说明。
- [SGLang 量化文档](https://github.com/sgl-project/sglang/blob/main/docs/docs/advanced_features/quantization.mdx)：按平台列出支持的量化方法。
- [TensorRT-LLM 支持矩阵](https://nvidia.github.io/TensorRT-LLM/reference/support-matrix.html)：各 NVIDIA 架构支持的精度和操作系统要求。
- [mlx-lm](https://github.com/ml-explore/mlx-lm)：MLX 模型的转换、量化、运行说明。
- [GPTQModel](https://github.com/ModelCloud/GPTQModel)：GPTQ 的制作工具，说明可部署到哪些引擎。
- [AutoAWQ（已归档）](https://github.com/casper-hansen/AutoAWQ)：AWQ 的原始实现，仓库已停止维护。
- [NVIDIA：Inference Optimization](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)：解释为什么解码阶段受内存带宽限制。
