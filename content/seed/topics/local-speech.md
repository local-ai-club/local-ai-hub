---
slug: local-speech
name: 本地语音：识别与合成的选型
kicker: 技术方案
summary: 分清语音识别与语音合成：Whisper 的三种实现怎么取舍，Piper、Kokoro、CosyVoice、GPT-SoVITS 各适合什么场景，中文效果该怎么判断。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

“本地语音”是两件方向相反的事：语音识别把录音变成文字，语音合成把文字变成声音。两边的项目名单都很长，中文用户还多一层疑问：这些模型对中文到底行不行。

这篇做三件事：

- 说清识别和合成的区别，以及“声音克隆”“实时流式”指的是什么。
- 分别梳理识别和合成里可以本地运行的项目，写明定位、许可证、是否支持中文。
- 给出判断中文效果的可行办法，按场景给出起点。

涉及项目的事实都对照过官方仓库、模型卡和文档，截止 2026-11-27。

## 先弄清几个概念

- **ASR**（Automatic Speech Recognition，语音识别）：输入一段录音，输出文字。有些模型还能把语音翻译成英文，Whisper 就带这个功能。
- **TTS**（Text-to-Speech，语音合成）：输入文字，输出声音。声音要么来自模型自带的说话人，要么来自你给的参考音频。
- **声音克隆**：给模型一小段参考音频，让它用这个音色朗读。按 GPT-SoVITS 的 README，5 秒参考音频可以直接合成（零样本）；用 1 分钟数据微调，音色更接近（少样本）。
- **声音转换**：输入已经是人声，输出换了音色的人声。它不经过文字，[[tool:rvc]] 属于这一类，不是 TTS。
- **实时流式**：不等整段处理完，边输入边出结果。识别里指边说边出字，合成里指边读文本边出声音。

### 识别：Whisper 家族的三种实现

[[tool:whisper]] 是 OpenAI 发布的开源模型，MIT 许可，支持 99 种语言。README 列出的模型从 tiny（3900 万参数，约 1GB 显存）到 large（15.5 亿参数，约 10GB 显存），另有 turbo（约 8.09 亿参数，约 6GB 显存）。

另外两个项目没有重新训练模型，而是用不同的方式运行同一套权重：

- [[tool:faster-whisper]] 用 CTranslate2 重写了推理。README 的说法是：相同准确率下比原版最多快 4 倍，内存占用更少，CPU 和 GPU 上都可以用 8-bit 量化。它的 GPU 支持只列了 NVIDIA。
- [[tool:whisper-cpp]] 是不依赖第三方库的 C/C++ 实现。README 把 Apple Silicon 称作“一等公民”，可以借 Core ML 把编码器放到 Apple Neural Engine 上运行；支持 macOS、iOS、Android、Windows、Linux、树莓派和 WebAssembly。内存占用从 tiny 的约 273MB 到 large 的约 3.9GB。

[[tool:sherpa-onnx]] 的定位不同。它是一个用 onnxruntime 运行模型的工具箱，同时覆盖识别、合成、说话人分离和语种识别，Apache-2.0 许可，全程不联网。识别部分同时支持流式和非流式，能加载的模型家族很多，包括 Paraformer、SenseVoice、Zipformer、Whisper、FireRedASR、Qwen3-ASR。它能加载多种中文模型，平台从桌面系统到 Android、iOS、HarmonyOS。

### 中文效果怎么判断

官方和论文给出的都是原则性结论。Whisper 论文里“接近人类转写员”的对比只在英语上进行；模型卡写明各语言表现不均匀，一种语言的效果与训练数据量直接相关，并提醒模型可能出现幻觉（写出音频里没有的内容）和重复。

没有针对具体场景的中文数字，所以建议用自己的音频实测。挑 3 到 5 段有代表性的录音，比如安静的人声、带背景噪音、含专业名词、中英混说，各跑一遍，人工数错字，重点看同音字、专有名词和标点。

SenseVoice 的官方 README 称，它在 AISHELL-1、AISHELL-2、Wenetspeech 等中文测试集上相对 Whisper 有优势。它支持普通话、粤语、英语、日语、韩语，但属于离线模型，单次处理 30 秒以内的音频，长录音要先切段。

### 合成：六个定位不同的项目

- [[tool:piper]]：轻量的 TTS 引擎。原仓库已在 2025 年 10 月归档，开发迁到了 OHF-Voice/piper1-gpl，许可证从 MIT 变为 GPL-3.0。中文声音有 3 个（chaowen、huayan、xiao_ya）。
- [[tool:kokoro-tts]]：Apache-2.0，8200 万参数。支持的语言里有普通话，需要额外安装 `misaki[zh]`。专门的 v1.1-zh 版本包含 100 位中文说话人，训练数据超过 100 小时，由数据公司 LongMaoData 许可提供。
- [[tool:fish-speech]]：Fish Audio 的模型，当前有 S2-Pro（4B）和 Drama 3（35B-A3B）。自带 API 服务和 WebUI，README 称 S2-Pro 支持约一百种语言，测试覆盖中英文。
- [[tool:cosyvoice]]：FunAudioLLM 组织下的项目，Apache-2.0。Fun-CosyVoice 3.0 是 0.5B 模型，支持 9 种语言和 18 种以上中文方言，README 称支持文本和音频双向流式，延迟可低至 150 毫秒。
- [[tool:gpt-sovits]]：MIT 许可，主打少样本克隆，支持中、英、日、粤、韩五种语言。README 给出的推理速度（RTF，合成 1 秒音频所需的秒数）：4060 Ti 上为 0.028，M4 芯片的 CPU 上为 0.526。
- [[tool:chatterbox-tts]]：Resemble AI 的模型，MIT 许可。多语言版覆盖 23 种语言，其中包括中文，另有中文单语包。README 写明：自 2026 年 8 月起项目归档，不再维护。

许可证有一个共同点：代码的开源许可不等于模型权重和声音的许可。Piper 的许可文档写明：每个声音的许可证取决于它自己的训练数据，商用前要沿着模型卡追溯。Fish Speech 的社区许可允许年收入 50 万美元以下的主体免费商用，但不允许用它提供托管的合成或克隆服务，并要求标注“Built with Fish Audio”；S2-Pro 的权重另按 Fish Audio Research License，条款本文没有读到原文。

### 硬件：哪些 CPU 就够

- **有 CPU 基准可查的**：faster-whisper 的 README 里，small 模型用 int8 在 CPU 上转写 13 分钟音频用了 1 分 42 秒（i7-12700K，8 线程），远快于播放时长。
- **面向 CPU 和低功耗设备的**：Piper（新版 CLI 文档提供树莓派 4 的预编译包）、Kokoro（8200 万参数，社区封装提供 CPU 镜像）、Chatterbox-Nano（README 称在 8 个 CPU 核上比实时快 3 倍，但只支持英语）。它们在你的机器上能否实时，需要实测。
- **有 NVIDIA 显卡体验才好**：大型 Whisper 模型、Fish Speech、CosyVoice。CosyVoice 的部署说明以 NVIDIA GPU 为主，没有给出 CPU 上的表现。
- **Apple Silicon**：whisper.cpp 的 Core ML 路径、Kokoro 和 GPT-SoVITS 的 MPS 路径，都能用上自带的 GPU。

### 部署形态：三种用法

- **命令行和 Python 库**：上面所有项目都支持。
- **桌面应用**：识别侧有 Buzz（MIT，Windows、Linux、macOS，在本机离线转写音频和视频）；GPT-SoVITS 和 CosyVoice 自带网页界面。
- **OpenAI 兼容接口**：把本地服务包装成 OpenAI 的 `/v1/audio/transcriptions` 和 `/v1/audio/speech`，别的软件就能直接连接。speaches（MIT）用 faster-whisper 做识别，用 Piper 和 Kokoro 做合成；Kokoro-FastAPI（Apache-2.0）是 Kokoro 的同类封装；whisper.cpp 自带一个 HTTP 服务，README 称它为 OAI-like API。Open WebUI 的 STT 和 TTS 选“OpenAI”引擎后，可以把 Base URL 指向这些服务。

Piper、Fish Speech、GPT-SoVITS 用的不是这套接口（分别是 `POST /synthesize`、`/v1/tts`、`api_v2`），接入前先看文档。

## 方案对比

识别侧：

| 项目 | 任务 | 支持的平台 | 是否支持中文 | 模型大小量级 | 许可证 | 适合谁 |
|---|---|---|---|---|---|---|
| [[tool:whisper]] | 转写、译成英文 | Python 包，取决于 PyTorch | 支持（多语言模型） | 3900 万至 15.5 亿参数；显存约 1–10GB | MIT | 读论文、要改模型代码的人 |
| [[tool:faster-whisper]] | 转写 | NVIDIA GPU、CPU | 支持（同一套权重） | 同上 | MIT | 有 NVIDIA 显卡、要批量转写的人 |
| [[tool:whisper-cpp]] | 转写 | macOS、iOS、Android、Windows、Linux、树莓派 | 支持（多语言模型） | 内存约 273MB–3.9GB | MIT | Mac、没有显卡、移动端 |
| [[tool:sherpa-onnx]] | 流式与非流式转写 | Linux、macOS、Windows、Android、iOS、HarmonyOS | 支持（Paraformer、SenseVoice 等） | 取决于所选模型 | Apache-2.0 | 要中文流式识别、要嵌进 App |

合成侧：

| 项目 | 任务 | 支持的平台 | 是否支持中文 | 模型大小量级 | 许可证 | 适合谁 |
|---|---|---|---|---|---|---|
| [[tool:piper]] | TTS | Linux 预编译包；pip 安装 | 支持（zh_CN 有 3 个声音） | 未核实 | 引擎 GPL-3.0；声音逐个定 | 低功耗设备、只要几个固定声音 |
| [[tool:kokoro-tts]] | TTS | CPU、NVIDIA GPU、Apple Silicon | 支持（需装 `misaki[zh]`） | 8200 万参数 | Apache-2.0 | 轻量、多语种、许可简单 |
| [[tool:fish-speech]] | TTS、音色克隆 | NVIDIA GPU；有 ROCm 部署文件 | 支持（测试覆盖中英文） | 4B；35B-A3B | Fish Audio Community License；S2-Pro 另定 | 中文为主、要自带 API 服务 |
| [[tool:cosyvoice]] | TTS、零样本克隆、流式 | README 以 NVIDIA GPU 部署为主 | 支持（含 18 种以上方言） | 0.5B | Apache-2.0 | 中文多方言、要流式 |
| [[tool:gpt-sovits]] | TTS、少样本克隆 | NVIDIA、AMD ROCm、Apple Silicon、CPU | 支持 | 未核实 | MIT | 用 1 分钟数据训练专属音色 |
| [[tool:chatterbox-tts]] | TTS、零样本克隆 | CUDA、CPU、Apple Silicon | 支持（多语言版或中文单语包） | 1.1 亿至 5 亿参数 | MIT；2026 年 8 月起归档 | 实验与研究 |
| [[tool:rvc]] | 声音转换（不是 TTS） | NVIDIA CUDA；AMD、Intel 走 CPU 或 DirectML | 与语言无关 | 未核实 | MIT | 给已有录音换音色 |

## 怎么选

**给会议录音、课程录像做中文转写，有 NVIDIA 显卡。** 从 [[tool:faster-whisper]] 加 turbo 模型开始：它的显存参考约为 large 的六成，速度更快，官方称质量只有小幅下降。对中文效果不满意时，再到 [[tool:sherpa-onnx]] 里试 SenseVoice 或 Paraformer，用上面说的办法对比错字。

**用 Mac，不想折腾显卡。** 识别用 [[tool:whisper-cpp]]，Core ML 路径是它为 Apple Silicon 准备的。合成用 [[tool:piper]]：默认 CPU 推理，不用碰显卡，简体中文有 3 个音色。想要更多中文音色，可以看 [[tool:kokoro-tts]]，它的 README 专门写了 Apple Silicon 上的 GPU 加速方法。

**要一边说一边出字，或者嵌进手机 App。** 选 [[tool:sherpa-onnx]]，它的流式识别和移动端支持是其他几个不具备的。注意 SenseVoice 是离线模型，流式要选 Zipformer 这类流式模型。

**给本地聊天客户端加语音输入和朗读。** 用 speaches 或 Kokoro-FastAPI 起一个 OpenAI 兼容服务，再到客户端里把 STT、TTS 引擎设为 OpenAI，Base URL 指向本地地址。

**做中文有声内容，或者要训练自己的音色。** 要多方言和流式，选 [[tool:cosyvoice]]。手头只有 1 分钟左右的录音，选 [[tool:gpt-sovits]]，它的 README 列了 NVIDIA、Apple Silicon、纯 CPU 三种测试配置和 AMD ROCm 选项。已有录音只想换音色，用 [[tool:rvc]]。先确认拿到了被克隆者的同意，Fish Speech 的许可证禁止未经同意克隆可识别的人声。

## 常见误区

**误区：Whisper 论文说效果接近人类，所以中文也一样准。** 纠正：那个对比实验只在英语上进行；官方模型卡的说法是各语言表现不均匀。

**误区：faster-whisper、whisper.cpp 是另外训练的模型。** 纠正：它们是同一套权重的不同实现。区别在速度、内存占用和能运行的硬件。

**误区：代码是 MIT 或 Apache，模型和声音就能随便用。** 纠正：三者要分开看。Piper 的引擎是 GPL，声音各有各的许可证；Fish Speech 的代码和不同权重的条款不一样。商用前逐项确认。

**误区：语音合成都能实时流式。** 纠正：只有部分项目支持。CosyVoice 3.0 的 README 称支持双向流式；Piper 要先把声音模型拆成编码器和解码器两部分，才能分块返回音频。

**误区：随便找一段别人的录音就能克隆音色。** 纠正：需要本人同意。除了法律风险，几个项目的许可证也写明了这一点。

## 延伸阅读

- [Whisper 仓库 README](https://github.com/openai/whisper)：模型大小与显存参考表。
- [Whisper 论文](https://arxiv.org/abs/2212.04356)、[large-v3-turbo 模型卡](https://huggingface.co/openai/whisper-large-v3-turbo)、[large-v3 模型卡](https://huggingface.co/openai/whisper-large-v3)：“接近人类”结论的原始出处，以及各语言表现不均、幻觉与重复的提醒。
- [faster-whisper README](https://github.com/SYSTRAN/faster-whisper)：与原版的关系，GPU 和 CPU 基准。
- [whisper.cpp README](https://github.com/ggml-org/whisper.cpp)：内存占用表、Core ML 支持与自带的 HTTP 服务。
- [sherpa-onnx 文档](https://k2-fsa.github.io/sherpa/onnx/index.html)：支持的平台、编程接口和模型家族。
- [SenseVoice README](https://github.com/FunAudioLLM/SenseVoice)：支持的语言、与 Whisper 的对比说明、权重许可。
- [Piper 许可说明](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md)、[HTTP API 文档](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/API_HTTP.md)、[中文声音目录](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN)：声音许可证为什么要逐个追溯，以及服务的接口。
- [Kokoro-82M-v1.1-zh 模型卡](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)：中文声音数量与训练数据来源。
- [Fish Speech 仓库](https://github.com/fishaudio/fish-speech) 与 [许可证原文](https://github.com/fishaudio/fish-speech/blob/main/LICENSE)：商用门槛、托管服务限制与标注要求。
- [CosyVoice README](https://github.com/FunAudioLLM/CosyVoice) 与 [GPT-SoVITS README](https://github.com/RVC-Boss/GPT-SoVITS)：流式说明；少样本克隆与各平台的测试配置。
- [Chatterbox README](https://github.com/resemble-ai/chatterbox)：模型版本、支持的语言与归档声明。
- [speaches](https://github.com/speaches-ai/speaches) 与 [Kokoro-FastAPI](https://github.com/remsky/Kokoro-FastAPI)：OpenAI 兼容的本地语音服务。
- Open WebUI 文档：[OpenAI STT 配置](https://docs.openwebui.com/features/chat-conversations/audio/speech-to-text/openai-stt-integration) 与 [OpenAI TTS 配置](https://docs.openwebui.com/features/chat-conversations/audio/text-to-speech/openai-tts-integration)：把 Base URL 指向本地服务。
