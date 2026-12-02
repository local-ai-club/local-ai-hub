---
slug: local-image-generation
name: 本地图像生成：工具链与模型选择
kicker: 技术方案
summary: 本地出图由哪些部件组成、显存花在哪里？对比 ComfyUI、Invoke、Draw Things 等工具，梳理 SDXL、FLUX、Qwen-Image 的许可证，按硬件和用途给出起点。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

第一次接触本地出图，卡住人的往往不是“装不上”，而是说法互相矛盾。有人说 8GB 显存就够，有人说要 24GB；有人推荐节点工作台，有人推荐一个填提示词的窗口；同属 FLUX 家族，有的版本能商用，有的不能。

这篇只回答三件事：

- 一张图是怎么在本机生成的，显存主要花在哪些部件上。
- 现在有哪些可以合法在本地使用的模型家族，各自的许可证说了什么。
- 几类工具分别适合谁，你的硬件该从哪一个开始。

文中涉及产品、模型、硬件的陈述，都对照过官方仓库、模型卡或文档，截止 2026-11-27。显存数字只写量级并附前提：同一个模型换一种精度、换一个工具，占用会差很多。

## 先弄清几个概念

### 出图要经过三个部件

主流的文生图模型大多采用“潜空间扩散”的思路，一次生成分三步：

1. **文本编码器**把提示词变成向量。它是一个语言模型，CLIP、T5 都常见。
2. **去噪网络**从一张纯噪声出发，一步步减去噪声，得到一张压缩过的“潜图”。这一步计算量最大。它可能是 UNet（卷积网络），也可能是以 transformer 为主干的结构，FLUX 系列属于后者。
3. **VAE**（变分自编码器，可以理解为解压器）把潜图还原成像素。

显存主要花在前两个部件的**权重**上，再加上每一步算出来的**中间结果**。以 SD 1.5 为例，潜图的边长是原图的八分之一，一张 512×512 的图对应 64×64 的潜图。去噪全程在潜图上做，只有最后 VAE 解码时才处理像素。

### 权重是大头，文本编码器也别忽略

去噪网络通常最占显存：FLUX.1 是 12B（120 亿）参数，FLUX.2 [dev] 是 32B，Qwen-Image 是 20B。权重体积的下限等于参数量乘以每个参数的字节数：16 位精度下每个参数 2 字节，FP8（8 位浮点格式）减半。

文本编码器有时同样可观。FLUX 3 Image Klein 的主网络是 5.6B，另配一个 Qwen3-VL-4B 文本编码器。FLUX 的文档还提醒，开启提示词改写功能会多加载一个 9B 模型。

### 分辨率和步数影响的不是同一件事

分辨率主要影响**中间结果**和 VAE 解码。边长翻倍，像素量变成四倍。

步数影响的是**时间**。每多一步，去噪网络就多跑一遍；峰值显存变化不大，因为权重只加载一次，每一步的中间结果用完即释放。不同模型的步数差别很大：FLUX.1 [schnell] 是 1 到 4 步，FLUX 3 Image Klein 的蒸馏版（用少步数训练出来的版本）是 16 步。

### “能下载”和“能商用”是两回事

许可证写在各自的模型卡上，同一家族里不同版本常常不同：

- **允许商用、附带用途限制**：SD 1.5 的 CreativeML OpenRAIL-M，SDXL（Stable Diffusion XL）的 CreativeML Open RAIL++-M。两者授予永久、免版税的版权和专利许可，同时列出禁止用途，并要求下家一并遵守。
- **Apache-2.0**：FLUX.1 [schnell]、FLUX.2 [klein] 4B、Qwen-Image 系列、Z-Image-Turbo。
- **仅限非商业**：FLUX.1 [dev]、FLUX.2 [klein] 9B、FLUX.2 [dev]。
- **带收入门槛**：FLUX 3 Image Klein 的 FLUX Kommunity License 允许年收入低于 500 万美元的用户把产出用于商业，但写明这不等同于允许商业微调（比如训练 LoRA，一种只训练少量附加参数的文件）或再分发；SD 3.5 Large 的 Stability Community License 门槛是年收入 100 万美元。

下表是撰写时各模型卡上的内容，下载前请再看一眼。

| 模型 | 参数量 | 许可证 | 商用 |
|---|---|---|---|
| SD 1.5 | 未核实 | CreativeML OpenRAIL-M | 允许，附用途限制 |
| SDXL 1.0 | 未核实 | CreativeML Open RAIL++-M | 允许，附用途限制 |
| FLUX.1 [schnell] | 12B | Apache-2.0 | 允许 |
| FLUX.1 [dev] | 12B | FLUX.1 [dev] Non-Commercial License | 不允许 |
| FLUX.2 [klein] 4B | 4B | Apache-2.0 | 允许 |
| FLUX.2 [klein] 9B | 9B | FLUX Non-Commercial License | 不允许 |
| FLUX.2 [dev] | 32B | FLUX Non-Commercial License | 不允许 |
| FLUX 3 Image Klein | 5.6B | FLUX Kommunity License | 年收入低于 500 万美元可 |
| Qwen-Image、Qwen-Image-Edit | 20B | Apache-2.0 | 允许 |
| Z-Image-Turbo | 6B | Apache-2.0 | 允许 |
| SD 3.5 Large | 8B | Stability Community License | 年收入低于 100 万美元免费 |

### 位宽的概念在这里同样适用

[[topic:quantization-formats]] 讲的量化，也就是用更少的位来存权重，在图像模型上主要对应 FP8，以及语言模型那边常用的 GGUF 文件格式。ComfyUI 的 FLUX 示例页对 FP8 的描述是：显存占用大约减半，质量可能略有下降。GGUF 在 ComfyUI 里靠社区的自定义节点加载，作者说明它更适合 transformer 主干的模型，对传统的卷积 UNet 帮助有限，格式本身见 [[tool:gguf]]。

## 方案对比

工具分为三层，外加一类插件。单元格只填核实过的内容。

| 工具 | 形态 | 支持的平台 | 对显存的要求 | 适合谁 | 许可证 |
|---|---|---|---|---|---|
| [[tool:comfyui]] | 节点式工作台 | Windows、Linux、macOS | README：最低 4GB 显存 + 8GB 内存 | 要控制流程细节的人 | GPL-3.0 |
| [[tool:swarmui]] | 表单界面，后端 ComfyUI | Windows、Linux、macOS（M 系列） | 未核实 | 先用表单、再转工作流的人 | MIT |
| [[tool:draw-things]] | Apple 平台应用 | macOS、iOS、iPadOS | Qwen Image 8-bit 峰值约 16GiB | 只有 Apple 设备的人 | 未核实 |
| [[tool:invoke]] | 启动器 + Web 界面 + 画布 | Windows 10+、Linux、macOS 14+（Apple Silicon） | 官方表：SDXL 8GB、FLUX.2 klein 4B 12GB | 以重绘、扩图为主的人 | Apache-2.0 |
| [[tool:fooocus]] | 表单界面 | Windows、Linux（Mac 非官方） | README：RTX 最低 4GB | 只想填提示词的人 | GPL-3.0 |
| [[tool:diffusers]] | Python 库 | 取决于 PyTorch | 取决于模型与设置 | 要把出图写进程序的人 | Apache-2.0 |
| [[tool:krita-ai-diffusion]] | Krita 插件，后端 ComfyUI | Windows、Linux、macOS | README：建议至少 6GB | 已在用 Krita 的人 | GPL-3.0 |

几类形态的区别：

- **节点式**：把每个步骤画成节点、用线连起来。每一步都看得见、能改，代价是先要理解流程本身。SwarmUI 在 ComfyUI 外面包了一层表单界面，两种方式可以切换。
- **表单式**：一个窗口，填提示词、选尺寸、点生成。Invoke 多一块统一画布，可以局部重绘、扩图。Fooocus 的 README 写明项目处于“仅修 bug 的长期支持”状态，最新版本停在 2024 年 8 月，没有计划支持新的模型架构，默认预设仍是 SDXL。
- **开发者库**：Diffusers 用几行 Python 加载模型，加载、调度、省显存都有现成 API，适合接进自己的程序。
- **编辑器插件**：Krita 插件自己不跑模型，它连接一个 ComfyUI 服务，在画布选区内生成或重绘。

上一代的 [[tool:automatic1111]] 和 [[tool:sd-webui-forge]] 仍能使用，但前者默认分支最后一次提交在 2024 年 7 月，后者在 2025 年 6 月。

### 显存不够时的四种手段

1. **量化权重**：把去噪网络或文本编码器换成 FP8、GGUF 版本。Invoke 的需求表里，FLUX.2 [klein] 4B 从 12GB 显存降到“FP8 下 8GB 以上”。
2. **更换注意力实现**：ComfyUI 有 `--use-pytorch-cross-attention`、`--use-sage-attention` 等启动参数；Diffusers 用 `set_attention_backend()` 在 FlashAttention、xFormers、SageAttention 和 PyTorch 原生实现之间切换。
3. **分块解码**：VAE 逐块解码，而不是整张一起。Diffusers 里叫 `enable_tiling()`，ComfyUI 有 `VAEDecodeTiled` 节点。文档提醒块与块之间可能有轻微色调差异。
4. **卸载与放大**：ComfyUI 默认把用完的权重卸载到内存，“最低 4GB 显存”的代价是速度。另一条路是先在较低分辨率出图，再用放大工具把尺寸提上去。

### 平台差异

- **NVIDIA**：所有工具的第一支持对象，上面的显存数字基本按它给出。
- **AMD**：ComfyUI 的安装文档覆盖 Linux 和 Windows 上的 ROCm（AMD 的 GPU 计算平台）；Invoke 官方写的是 AMD GPU 仅在 Linux 上支持；Fooocus 在 Windows 上走 DirectML，README 标注为测试阶段。
- **Apple Silicon**：内存和显存共用，PyTorch 通过 MPS 后端调用 Metal。ComfyUI、Invoke、Krita 插件都支持。Invoke 只支持 Apple Silicon，不支持 Intel，建议 16GB 以上内存；Fooocus 的 Mac 支持是非官方的。[[tool:mlx]] 的示例库也带 Stable Diffusion 示例。

具体的显卡与内存搭配见 [[topic:hardware-guide]]。

## 怎么选

**只有 Mac，或者 iPhone、iPad。** 从 [[tool:draw-things]] 开始，免费版就在本机生成。官方给 Qwen-Image 的参考是：8-bit 量化峰值约 16GiB，建议 24GiB 以上内存；6-bit 约 11GiB，建议 16GiB 以上；16 位版本约 30GiB。内存不到 16GB 的机器，先选 SDXL 一类的模型。想要节点工作流，再装 ComfyUI。

**有 NVIDIA 显卡。** 8GB 到 12GB 这一档，按 [[tool:invoke]] 的官方表跑 SDXL（8GB）或 FLUX.2 [klein] 4B（12GB），想省事就用 Invoke 或 ComfyUI；FLUX.2 [klein] 4B 和 Z-Image-Turbo 都是 Apache-2.0。16GB 以上，可以在 [[tool:comfyui]] 里尝试 FLUX 系列和 Qwen-Image，显存吃紧就换 FP8 版本，GGUF 版本需要另装自定义节点。要出带中文文字的图，先试 Qwen-Image，它的模型卡把中文文字渲染列为重点。

**要写进自己的程序。** 用 [[tool:diffusers]]。先确认目标模型在它的文档里有对应的 pipeline，再决定模型。省显存直接调用它现成的方法，比如 `enable_model_cpu_offload()` 和 `enable_tiling()`。

**平时在 Krita 里画画。** 装 [[tool:krita-ai-diffusion]]。它会自动安装或连接 ComfyUI，在选区里做局部重绘，或者用线稿、姿势等控制层引导生成。

**图要用于商业项目。** 先看许可证，再看效果。Apache-2.0 的四个模型许可条款最简单；OpenRAIL 系列也可以，但要读一遍用途限制；名字里带 Non-Commercial 的版本直接排除。

## 常见误区

**误区：模型能在 [[tool:hugging-face]] 上下载，就能拿来做生意。** 纠正：下载权限和许可证是两回事。FLUX.1 [dev] 任何人都能下载，许可证却写明仅限非商业。换一个新模型，先看模型页顶部的 License 一栏。

**误区：显存不到某个数字就完全跑不了。** 纠正：官方表里的数字指“完整载入、速度正常”。借助量化和卸载到内存，更小的显存也能跑，只是更慢。

**误区：步数调高会更占显存。** 纠正：步数主要增加时间。峰值显存由权重体积、分辨率和一次生成的张数决定，吃紧时先降分辨率或者开分块解码。

**误区：分辨率直接拉到 2K，画面会更细。** 纠正：模型有训练时的分辨率，SD 1.5 是 512×512，SDXL 是 1024 这一档，离开太远效果没有保证。更稳的做法是先在训练分辨率附近出图，再用放大工具。

**误区：随便挑一个教程里的工具，就能跑所有新模型。** 纠正：工具对新模型的支持有先后。Fooocus 写明不计划支持新的模型架构，A1111 的默认分支停在 2024 年 7 月。想用 FLUX、Qwen-Image 这类模型，选仍在持续更新的工具。

## 延伸阅读

- [ComfyUI 仓库 README](https://github.com/comfyanonymous/ComfyUI)：支持的平台，以及最低配置的原始说法。
- [ComfyUI 启动参数源码](https://github.com/comfyanonymous/ComfyUI/blob/master/comfy/cli_args.py)：显存卸载、FP8 存储、注意力实现的参数原文。
- [ComfyUI FLUX 示例](https://comfyanonymous.github.io/ComfyUI_examples/flux/) 与 [Qwen Image 示例](https://comfyanonymous.github.io/ComfyUI_examples/qwen_image/)：FP8 文件、质量说明和各部件的下载位置。
- [ComfyUI-GGUF](https://github.com/city96/ComfyUI-GGUF)：GGUF 量化模型的自定义节点。
- [Invoke 系统需求](https://invoke.ai/start-here/system-requirements/)：各模型对应的显存与内存表，含 AMD 和 Apple Silicon 的说明。
- [Draw Things 发布说明](https://drawthings.ai/downloads) 与 [Qwen-Image 支持公告](https://releases.drawthings.ai/p/introducing-qwen-image-support)：支持的模型、各量化档位的峰值内存。
- [BFL FLUX.2 概览](https://docs.bfl.ai/flux_2/flux2_overview.md)、[FLUX 3 Image Klein 文档](https://docs.bfl.ai/flux_3/flux3_image_klein.md)、[开放权重许可页](https://bfl.ai/open-weights)：FLUX 各版本的许可证与本地运行方式。
- 模型卡（许可证以这里为准）：[FLUX.1 [schnell]](https://huggingface.co/black-forest-labs/FLUX.1-schnell)、[FLUX.1 [dev]](https://huggingface.co/black-forest-labs/FLUX.1-dev)、[FLUX.2 [klein] 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)、[FLUX.2 [klein] 9B](https://huggingface.co/black-forest-labs/FLUX.2-klein-9B)、[FLUX.2 [dev]](https://huggingface.co/black-forest-labs/FLUX.2-dev)、[FLUX 3 Image Klein](https://huggingface.co/black-forest-labs/flux-3-image-klein)、[Qwen-Image](https://huggingface.co/Qwen/Qwen-Image)、[Qwen-Image-Edit](https://huggingface.co/Qwen/Qwen-Image-Edit)、[SDXL](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0)、[SD 1.5 镜像](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5)、[Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo)、[SD 3.5 Large](https://huggingface.co/stabilityai/stable-diffusion-3.5-large)。
- [Diffusers：减少内存占用](https://huggingface.co/docs/diffusers/optimization/memory)、[注意力后端](https://huggingface.co/docs/diffusers/optimization/attention_backends)、[量化概览](https://huggingface.co/docs/diffusers/quantization/overview)：省显存手段的原始文档。
- [PyTorch MPS 后端](https://docs.pytorch.org/docs/stable/notes/mps.html) 与 [ROCm 简介](https://rocm.docs.amd.com/en/latest/what-is-rocm.html)：Apple 和 AMD 的底层支持。
- [Stability generative-models](https://github.com/Stability-AI/generative-models)：SDXL 的训练分辨率与许可证。
- [Fooocus 仓库](https://github.com/lllyasviel/Fooocus) 与 [Krita AI Diffusion 插件](https://github.com/Acly/krita-ai-diffusion)：维护状态、硬件要求与安装方式。
