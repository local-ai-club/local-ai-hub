---
slug: hardware-guide
name: 按硬件选型：Mac、NVIDIA、AMD 与纯 CPU
kicker: 技术方案
summary: 模型能不能跑，先看内存容量够不够，再看内存带宽高不高。这篇按 Apple silicon、NVIDIA、AMD、Intel、各家 NPU 和纯 CPU，逐个说明可用内存、常用引擎和限制。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

“我这台电脑能跑多大的模型？” “想本地跑 AI，该添什么硬件？”

这两个问题的答案，主要看两项指标：内存容量和内存带宽。CPU 核数、显卡的算力数字，都不是最先卡住你的东西。

这篇按平台过一遍：Apple silicon、NVIDIA、AMD、Intel 显卡与各家 NPU、纯 CPU。每个平台说清三件事：内存怎么算、哪些引擎能用、限制在哪里。型号和驱动版本变化很快，所以写的是判断方法，不是具体型号。

## 先弄清几个概念

**内存容量决定“能不能装下”。** 模型权重必须完整放进某一种内存里：

- 独立显卡：显存（VRAM）。
- Apple silicon：统一内存。
- 纯 CPU：系统内存。

估算方法和 [[topic:quantization-formats]] 里一样：权重大小 ≈ 参数量 × 每参数字节数，再加 KV cache（缓存上下文中间结果的内存）和运行时开销。

**内存带宽在很大程度上决定“生成速度”。** 每生成一个 token，引擎都要把权重从内存读一遍。NVIDIA 的技术博客把这一步称为受内存限制的操作。可以粗算：权重 4 GB、带宽 100 GB/s，每秒最多读 25 遍，生成速度的上限约 25 token/s，实际还要扣除其他开销。权重减半，上限翻倍。

**为什么显存比算力先被卡住。** 处理提示词的阶段是矩阵乘矩阵，能把显卡算力用满；逐个生成 token 的阶段是矩阵乘向量，算力大量闲置。显存不够时，放不下的部分要落到系统内存，每个 token 都得在显卡和内存之间搬运。

**统一内存是什么。** 传统 PC 里 CPU 用内存、显卡用显存，两边要互相拷贝。Apple silicon 的 CPU 和 GPU 直接访问同一块内存。MLX 文档的原话是 “The CPU and GPU have direct access to the same memory pool.”

**软件栈的名字。** CUDA 属于 NVIDIA，ROCm 和 HIP 属于 AMD，Metal 属于 Apple。引擎能不能用上你的硬件，取决于它有没有对应的后端。

## 方案对比

| 平台 | 可用内存的典型范围 | 软件生态成熟度 | 常用的引擎 | 选购或使用时要注意的点 |
| --- | --- | --- | --- | --- |
| Apple silicon Mac | 统一内存。LM Studio 建议 16 GB 以上 | [[tool:llama-cpp]] 的 Metal 后端在 macOS 上默认开启；MLX 原生 | [[tool:mlx]]、[[tool:llama-cpp]]、[[tool:lm-studio]]、[[tool:ollama]] | GPU 能用的内存有上限；LM Studio 不支持 Intel 芯片的 Mac |
| NVIDIA 独立显卡 | 显存由显卡决定。LM Studio 建议 Windows 至少 4 GB | [[tool:vllm]]、[[tool:sglang]]、[[tool:tensorrt-llm]] 的官方文档都列出 NVIDIA 显卡 | llama.cpp（CUDA）、vLLM、SGLang | vLLM、TensorRT-LLM 要求 Linux |
| AMD 独立显卡 | 显存由显卡决定 | ROCm 官方支持部分 Radeon；Windows 上支持的型号更少 | llama.cpp（HIP 或 Vulkan）、Ollama、LM Studio | 先查 ROCm 或 HIP SDK 的支持列表 |
| 大统一内存 APU（如 Ryzen AI Max） | 共享系统内存。ROCm 页面写最高 128 GB | ROCm 官方列出 Ryzen AI Max 300 系列 | llama.cpp、Ollama | 速度按系统内存的带宽估，不能套用独显的数字 |
| Intel 显卡和核显 | 核显共享系统内存 | llama.cpp 有 SYCL、OpenVINO 后端；Intel 的 IPEX-LLM 已归档 | llama.cpp（SYCL、OpenVINO、Vulkan） | 核显的执行单元太少会很慢 |
| 各家 NPU | 共享系统内存 | 多走 ONNX Runtime 的各家执行提供程序；llama.cpp 有 OpenVINO、Hexagon 后端 | [[tool:onnx-runtime]]、llama.cpp 的 NPU 后端 | 模型、量化类型、上下文长度都有限制 |
| 纯 CPU | 系统内存 | 所有 GGUF 引擎都能做 CPU 推理 | llama.cpp、Ollama、LM Studio | 速度慢，适合小模型 |

**Apple silicon。** 统一内存的意思是 CPU 和 GPU 共用同一块内存，所以只看“内存多大”这一项，没有单独的显存。[[tool:llama-cpp]] 的构建文档写着，macOS 上 Metal 后端默认开启。[[tool:lm-studio]] 除了 llama.cpp 的各种版本，还带一个 MLX 引擎。[[tool:ollama]] 的 GPU 文档写明，它通过 Metal 在 Apple 设备上做 GPU 加速。

但 GPU 能用到的内存有上限。Apple 的 Metal 文档把 `recommendedMaxWorkingSetSize` 描述为“不影响运行性能时，这块 GPU 大约能分配多少内存”的近似值，这个页面没有给出具体比例。MLX 的文档写明，系统的 wired limit（允许驻留的内存上限）可以用 `sudo sysctl iogpu.wired_limit_mb=<MB>` 提高，但应当严格小于机器总内存。

**NVIDIA。** 消费级显卡的可用内存就是显存，软件以 CUDA 为核心。一个人日常用，llama.cpp 的 CUDA 后端、[[tool:ollama]]、[[tool:lm-studio]] 都够了。要服务多个请求，再看三个引擎：[[tool:vllm]]、[[tool:sglang]] 和 [[tool:tensorrt-llm]]，它们的官方文档都对 NVIDIA 显卡列了支持范围。

**AMD。** AMD 的软件栈是 ROCm。ROCm 的 Radeon 页面写明，它支持 Radeon 9000 系列和部分 7000 系列显卡，以及 Ryzen AI Max 300 系列等 APU。Windows 上有单独的 HIP SDK，但系统要求页写得很直接：不在列表里的显卡，AMD 不提供官方支持。ROCm 页面还显示，Windows 上只支持 PyTorch，Linux 上另有 TensorFlow、JAX 和 ONNX Runtime。

不在支持列表里的显卡，可以退到 Vulkan 后端。llama.cpp 的构建文档有 Windows、Linux、macOS 的 Vulkan 说明。

大统一内存 APU 是另一种形态：GPU 直接用系统内存，ROCm 页面写的是 “up to 128GB of shared memory”。速度则要按系统内存的带宽来估。

**Intel 显卡与各家 NPU。** Intel 这边，llama.cpp 有 SYCL 后端，文档说它“主要为 Intel GPU 设计”，覆盖 Arc 显卡和较新的 Core 核显，支持 Linux 和 Windows 11。OpenVINO 后端则写明，同一份 GGUF 文件可以在 Intel 的 CPU、GPU 和 NPU 上运行。另外，Intel 的 IPEX-LLM 仓库已在 2026 年 1 月归档。

NPU 的情况要分开看：

- 多数 NPU 走 [[tool:onnx-runtime]] 的路线。Qualcomm 对应 QNN 执行提供程序，文档写明它把计算卸载到 NPU，并且“只支持量化过的模型”。Intel 对应 OpenVINO 执行提供程序。AMD 的 Ryzen AI 软件用的是 ONNX Runtime 加 VitisAI 执行提供程序，文档还注明 llama.cpp 这条路“只支持核显”。
- Apple 的神经引擎不在 llama.cpp 的后端列表里，MLX 的设备也只有 CPU 和 GPU，所以 Mac 上跑 LLM 用的是 GPU。ONNX Runtime 的 CoreML 执行提供程序可以用神经引擎，但文档提醒不保证整个模型都在上面执行。
- llama.cpp 自己也有 NPU 后端：Intel 走 OpenVINO，骁龙平台走 Hexagon，后者标注为实验性。OpenVINO 后端的文档列了不少限制，比如 NPU 上不支持多路并行序列，embedding 也会失败。

**纯 CPU。** 没有显卡也能跑，LM Studio 要求 x64 的 CPU 支持 AVX2。速度受系统内存带宽限制，适合小模型和不赶时间的后台任务。llama.cpp 的提示文档建议，线程数设为物理核心数。

**没有合适硬件时的替代。** 一是选 [[tool:gguf]] 格式的小模型，在 CPU 上跑。二是用 [[tool:transformers-js]] 在浏览器里跑：它用 ONNX Runtime，默认在 CPU 上以 WASM 执行，设置 `device: 'webgpu'` 可以改用 GPU。

## 怎么选

**场景一：只有普通笔记本，核显，没有独立显卡。** 条件：内存不大，也不想添硬件。走纯 CPU 或核显路线：GGUF 格式的小模型，4 位量化，上下文不要开太长。引擎用 [[tool:ollama]] 或 [[tool:llama-cpp]]。只想体验一下，可以在支持 WebGPU 的浏览器里试 [[tool:transformers-js]]，不用安装引擎。

**场景二：Apple silicon Mac。** 条件：M 系列芯片。两条路都通：[[tool:lm-studio]] 或 [[tool:ollama]] 装 GGUF，或者找 MLX 格式的模型。选模型时按“内存减去系统占用”来算。

**场景三：有 NVIDIA 显卡的台式机。** 条件：显存能装下目标模型。一个人用，llama.cpp、[[tool:ollama]] 或 [[tool:lm-studio]] 配 GGUF 就够。要给多个客户端提供服务，再考虑 [[tool:vllm]] 或 [[tool:sglang]]，并准备好 Linux 环境。购置时先看显存容量，再看显存带宽，最后才看算力。

**场景四：AMD 平台。** 条件：已有 Radeon 显卡，或者想用大内存 APU。Linux 加受 ROCm 支持的显卡，可以用 HIP 后端。Windows 上先查 HIP SDK 的支持列表，不在列表里就走 Vulkan。想要大内存又不想买专业显卡，Ryzen AI Max 这类 APU 可以考虑，但速度要按系统内存的带宽估。

**场景五：带 NPU 的新设备。** 条件：骁龙 X 系列的 Windows on ARM 笔记本，或带 NPU 的轻薄本。LLM 先交给 GPU 或 CPU：llama.cpp 在骁龙上有 Adreno GPU 的 OpenCL 后端，在 Intel 上有 SYCL 和 OpenVINO 后端。走 NPU 的话，模型要先转成 ONNX，Qualcomm 这条路还要求模型是量化过的。

各平台通用的装法见 [[topic:getting-started]]，引擎之间怎么选见 [[topic:inference-engines]]。

## 常见误区

**误区一：Mac 有多少内存，GPU 就能用多少。** macOS 对 GPU 能占用的内存设有上限，我查到的 Apple Metal 文档只把它描述为一个近似值，没有写具体比例。MLX 文档说明上限可以提高，但必须小于总内存。mlx-lm 的 README 也说，相对内存偏大的模型会变慢。LM Studio 的要求页提醒，8 GB 的 Mac 要用更小的模型和适中的上下文。

**误区二：算力越高，生成越快。** 逐个生成 token 的阶段受内存带宽限制，算力大量闲置，日常对话的快慢主要取决于内存和带宽。

**误区三：有 NPU 就该用 NPU 跑大模型。** NPU 路线目前限制多。Qualcomm 的 QNN 执行提供程序只支持量化过的模型。llama.cpp 的 OpenVINO 后端在 NPU 上不支持多路并行序列。Hexagon 后端标注为实验性。

**误区四：Windows 和 Linux 的支持一样。** vLLM 官方写明不支持 Windows 原生运行，TensorRT-LLM 的支持矩阵只列了 Linux。AMD 的 ROCm 在 Windows 上支持的显卡和框架都比 Linux 少。

**误区五：换了硬件就一定要换模型文件。** 不一定。GGUF 在 CPU、Apple、NVIDIA、AMD、Intel 上都有 llama.cpp 的后端。同一份 GGUF 文件，从纯 CPU 的机器换到 Mac 或 NVIDIA 显卡上仍然能用，变的只是速度。

## 延伸阅读

- [Apple Metal：recommendedMaxWorkingSetSize](https://developer.apple.com/documentation/metal/mtldevice/recommendedmaxworkingsetsize)：Apple 对 GPU 可分配内存的官方描述。
- [MLX：Unified Memory](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html)：Apple silicon 统一内存的解释。
- [MLX：set_wired_limit](https://ml-explore.github.io/mlx/build/html/python/_autosummary/mlx.core.set_wired_limit.html)：wired limit 的含义和提高上限的命令。
- [mlx-lm README](https://github.com/ml-explore/mlx-lm)：Large Models 一节讲内存吃紧时为什么变慢。
- [llama.cpp 构建文档](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md)：全部硬件后端一览。
- [llama.cpp OpenVINO 后端](https://github.com/ggml-org/llama.cpp/blob/master/docs/backend/OPENVINO.md)：Intel CPU、GPU、NPU 的支持和限制。
- [llama.cpp 骁龙平台说明](https://github.com/ggml-org/llama.cpp/blob/master/docs/backend/snapdragon/README.md)：CPU、Adreno GPU、Hexagon NPU 三个后端。
- [Ollama GPU 文档](https://docs.ollama.com/gpu)：按厂商列出的显卡支持范围。
- [LM Studio 系统要求](https://lmstudio.ai/docs/app/system-requirements)：各平台的内存和系统要求。
- [vLLM 安装要求](https://docs.vllm.ai/en/latest/getting_started/installation/gpu.html)：支持的 GPU 与操作系统。
- [TensorRT-LLM 支持矩阵](https://nvidia.github.io/TensorRT-LLM/reference/support-matrix.html)：支持的 NVIDIA 架构与系统。
- [SGLang 硬件平台](https://docs.sglang.io/docs/hardware-platforms/overview.md)：SGLang 官方列出的硬件平台。
- [ROCm on Radeon](https://rocm.docs.amd.com/projects/radeon/en/latest/index.html)：AMD 对 Radeon 和 APU 的支持说明。
- [HIP SDK for Windows 系统要求](https://rocm.docs.amd.com/projects/install-on-windows/en/latest/reference/system-requirements.html)：Windows 上的官方显卡支持列表。
- [ONNX Runtime：QNN](https://onnxruntime.ai/docs/execution-providers/QNN-ExecutionProvider.html)、[CoreML](https://onnxruntime.ai/docs/execution-providers/CoreML-ExecutionProvider.html)、[OpenVINO](https://onnxruntime.ai/docs/execution-providers/OpenVINO-ExecutionProvider.html)：三家 NPU 的执行提供程序文档。
- [AMD Ryzen AI 软件](https://ryzenai.docs.amd.com/)：AMD NPU 的官方软件栈。
- [IPEX-LLM（已归档）](https://github.com/intel/ipex-llm)：Intel 的 LLM 加速库，仓库已停止维护。
- [Transformers.js 文档](https://huggingface.co/docs/transformers.js/index)：在浏览器里运行模型的方式。
- [NVIDIA：Inference Optimization](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)：解释解码阶段为什么受内存带宽限制。
