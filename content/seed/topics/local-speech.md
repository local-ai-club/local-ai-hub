---
slug: local-speech
name: 本地语音：识别与合成的选型
kicker: 技术方案
summary: 厘清本地语音识别（ASR）与语音合成（TTS）两条路线：对比 Whisper 三种推理实现与 sherpa-onnx，梳理 Piper、Kokoro、CosyVoice、GPT-SoVITS 的中文表现与许可边界。
updatedAt: "2026-11-27"
---

## 这篇解决什么问题

“本地语音”实际上包含两个方向相反的任务：**语音识别（ASR）**把录音转成文字，**语音合成（TTS）**把文字读成声音。两条路线的开源项目都很多，而中文用户往往还要多问一句：这些模型在普通话、方言和中英混说场景下到底好不好用？

本文集中解决三件事：

- 分清语音识别、语音合成、音色克隆与声音转换的边界，讲明“实时流式”在两侧各自的含义。
- 盘点可在本地离线运行的识别与合成方案，逐一标明平台范围、中文支持与许可证限制。
- 给出低成本实测中文准确率的办法，并按硬件和业务场景推荐起步方案。

## 先弄清几个概念

- **ASR（Automatic Speech Recognition，语音识别）**：输入音频，输出转写文本（部分多语言模型如 Whisper 还支持直接将非英语语音译成英文文本）。
- **TTS（Text-to-Speech，语音合成）**：输入文本，输出人声朗读音频；音色可取自模型内置说话人，也可取自用户提供的参考音频。
- **音色克隆（Voice Cloning）**：提供一小段目标人声参考音频，让 TTS 模型模仿该音色朗读新文本。以 GPT-SoVITS 为例，输入 5 秒参考音频即可直接零样本（Zero-shot）合成；收集约 1 分钟音频做少样本（Few-shot）微调，音色还原度更高。
- **声音转换（Voice Conversion）**：输入一段现成的人声录音，保持说话内容与韵律不变而替换音色。整个过程不经过文本，[[tool:rvc]] 属于此类变声工具而非 TTS。
- **实时流式（Streaming）**：无需等整段输入结束，边输入边产出结果——在识别侧体现为“边说边出字”，在合成侧体现为“首句未生成完即开始播放音频”。

### 识别侧：Whisper 三种实现与 sherpa-onnx

[[tool:whisper]] 是 OpenAI 以 MIT 许可证开源的多语种识别模型，覆盖 99 种语言，官方权重从 `tiny`（3900 万参数，约需 1 GB 显存）到 `large`（15.5 亿参数，约需 10 GB 显存），另提供兼顾速度的 `turbo`（约 8.09 亿参数，约需 6 GB 显存）。

社区围绕同一套 Whisper 权重衍生出两款高频推理实现，无需重新训练即可降低资源占用并提升速度：

- [[tool:faster-whisper]]：基于 `CTranslate2` 重写推理引擎，官方基准在相同准确率下速度最高可达原版 4 倍且内存占用更低，支持在 CPU 与 NVIDIA GPU 上开启 8-bit 量化（GPU 加速仅支持 NVIDIA）。
- [[tool:whisper-cpp]]：无第三方重依赖的纯 C/C++ 实现，原生针对 Apple Silicon 优化（可通过 Core ML 将编码器交由 Apple Neural Engine 加速），跨平台覆盖 macOS、iOS、Android、Windows、Linux、树莓派与 WebAssembly，运行内存占用从 `tiny` 的约 273 MB 到 `large` 的约 3.9 GB。

[[tool:sherpa-onnx]] 则走工具箱路线：基于 ONNX Runtime 统一封装语音识别、语音合成、说话人分离与语种识别，采用 Apache-2.0 许可且全程无需联网。其识别模块同时支持流式与非流式，可加载 Paraformer、SenseVoice、Zipformer、Whisper、FireRedASR、Qwen3-ASR 等多个对中文友好的模型家族，部署目标横跨桌面系统与 Android、iOS、HarmonyOS 移动端。

### 中文识别效果怎么实测判断

论文与榜单分数很难直接套用到具体业务录音上——例如 Whisper 论文中“接近人类转写员”的对比仅在英语数据集上得出，其模型卡也明确指出各语种表现与训练语料规模直接相关，且静音或嘈杂段落可能触发幻觉（凭空补出录音里没有的句子）与重复循环。此外，SenseVoice 官方虽然给出了在 AISHELL-1、AISHELL-2、WenetSpeech 等中文基准上优于 Whisper 的结论（覆盖普通话、粤语、英、日、韩），但它属于单次处理 30 秒以内音频的离线模型，长录音需先做语音活动检测（VAD）切段。

最稳妥的选型办法是用自己的真实音频做小样本盲测：挑出 3–5 段典型录音（安静口播、带环境底噪、含行业专有名词、中英夹杂），放入候选模型各跑一遍，人工核对同音错字、英文术语拼写与标点断句。

### 合成侧：六款定位各异的本地 TTS

- [[tool:piper]]：主打低算力设备的轻量 TTS 引擎。原仓库已于 2025 年 10 月归档，后续开发迁移至 `OHF-Voice/piper1-gpl`，引擎许可证也由 MIT 变更为 GPL-3.0；内置 3 款简体中文音色（`chaowen`、`huayan`、`xiao_ya`）。
- [[tool:kokoro-tts]]：Apache-2.0 许可的 8200 万参数轻量模型，安装 `misaki[zh]` 分词依赖后支持普通话合成；专用中文版 `Kokoro-82M-v1.1-zh` 提供 100 位中文说话人（基于 LongMaoData 授权的超 100 小时语料训练）。
- [[tool:fish-speech]]：Fish Audio 推出的多语种合成与克隆方案，包含 `S2-Pro`（4B，支持约百种语言并覆盖中英文测试）与 `Drama 3`（35B-A3B），自带 API 服务端与 WebUI。
- [[tool:cosyvoice]]：FunAudioLLM 开源的 Apache-2.0 项目，`Fun-CosyVoice 3.0` 参数量 0.5B，支持 9 种语言及 18 种以上中文方言，具备文本输入与音频输出双向流式能力（官方标称首包延迟可低至 150 毫秒）。
- [[tool:gpt-sovits]]：MIT 许可的少样本音色克隆与合成工具，覆盖中、英、日、粤、韩五语种；官方给出的实时率（RTF，合成 1 秒语音耗时秒数，越小越快）在 RTX 4060 Ti 上为 `0.028`，在 Apple M4 纯 CPU 上为 `0.526`。
- [[tool:chatterbox-tts]]：Resemble AI 开源的 MIT 许可模型，多语种版覆盖含中文在内的 23 种语言并提供独立中文单语包，但官方仓库已自 2026 年 8 月起归档停更。

语音项目商用前务必拆分核查**引擎代码许可**与**模型权重 / 音色许可**：例如 Piper 引擎为 GPL-3.0，而每个音色包各自继承训练数据集的独立许可证，必须沿模型卡逐个追溯；Fish Speech 代码仓采用 `Fish Audio Community License`（允许年收入低于 50 万美元的主体免费商用，但禁止对外提供托管合成或克隆服务，且须保留 `Built with Fish Audio` 署名），而 `S2-Pro` 权重另适用 `Fish Audio Research License`（具体条款未核实，使用前需查阅权重仓库原文）。

### 硬件门槛与三种接入形态

按算力需求可将常见方案分为四档：

- **纯 CPU 即可快速跑完批处理**：如 `faster-whisper` 的 `small` 模型开启 `int8` 量化后，在 8 线程 i7-12700K CPU 上转写 13 分钟音频仅需 1 分 42 秒。
- **面向树莓派与轻量 CPU 终端**：如提供树莓派 4 预编译包的 Piper、仅 8200 万参数的 Kokoro，以及仅支持英语的 `Chatterbox-Nano`（标称 8 核 CPU 速度达实时 3 倍）；具体机器能否做到低延迟实时响应仍需实测。
- **依赖 NVIDIA 独显获得完整体验**：如 `large` 级别 Whisper、Fish Speech，以及官方部署文档围绕 NVIDIA GPU 编写的 CosyVoice。
- **Apple Silicon 原生加速**：`whisper.cpp` 的 Core ML 路径，以及 Kokoro、GPT-SoVITS 的 PyTorch MPS 路径均可直接调用内置 GPU / NPU。

在实际接入时，常见三种部署形态：

1. **命令行与 Python SDK**：上述全部项目均原生提供。
2. **独立图形界面**：识别侧可用桌面离线转写应用 `Buzz`（MIT，支持 Windows、Linux、macOS）；合成侧 GPT-SoVITS、CosyVoice 与 Fish Speech 均自带本地 WebUI。
3. **OpenAI 兼容语音接口**：将本地引擎封装为标准的 `/v1/audio/transcriptions` 与 `/v1/audio/speech` 端点，供上层应用零改造调用。常用封装包括集成 `faster-whisper` + `Piper` / `Kokoro` 的 `speaches`（MIT）、专跑 Kokoro 的 `Kokoro-FastAPI`（Apache-2.0），以及自带类 OpenAI HTTP 服务的 `whisper.cpp`——在 Open WebUI 中将 STT / TTS 引擎选为 `OpenAI` 并把 Base URL 指向上述本地地址即可接通。注意 Piper 原生 HTTP 服务（`POST /synthesize`）、Fish Speech（`/v1/tts`）与 GPT-SoVITS（`api_v2`）采用各自私有协议，不能直接填入 OpenAI 兼容栏位。

## 方案对比

### 语音识别（ASR）对照

| 项目 | 核心任务 | 支持平台 | 中文支持 | 参数与内存量级 | 许可证 | 适用人群 |
|---|---|---|---|---|---|---|
| [[tool:whisper]] | 语音转写、语音译英 | Python 环境（随 PyTorch） | 支持（多语言权重） | 3900 万–15.5 亿参数；显存约 1–10 GB | MIT | 对照论文复现或修改模型结构的研究者 |
| [[tool:faster-whisper]] | 高速离线转写 | NVIDIA GPU、CPU | 支持（共用 Whisper 权重） | 同上（支持 8-bit 压缩） | MIT | 配备 NVIDIA 显卡、批量转写长录音的用户 |
| [[tool:whisper-cpp]] | 轻量跨端转写 | macOS、iOS、Android、Windows、Linux、树莓派 | 支持（多语言权重） | 内存约 273 MB–3.9 GB | MIT | Mac 用户、无独显设备与端侧集成开发者 |
| [[tool:sherpa-onnx]] | 流式与非流式语音工具箱 | Linux、macOS、Windows、Android、iOS、HarmonyOS | 支持（可载入 SenseVoice、Paraformer 等） | 视所加载的具体模型而定 | Apache-2.0 | 需要中文实时流式听写或移动端 App 集成的团队 |

### 语音合成（TTS）与变声对照

| 项目 | 核心任务 | 支持平台 | 中文支持 | 参数量级 | 许可证 | 适用人群 |
|---|---|---|---|---|---|---|
| [[tool:piper]] | 轻量固定音色 TTS | Linux 预编译包、`pip` 安装 | 支持（`zh_CN` 含 3 个音色） | 未核实 | 引擎 GPL-3.0；音色包按数据集单独授权 | 树莓派等低功耗设备、仅需固定播报音色的场景 |
| [[tool:kokoro-tts]] | 轻量多语种 TTS | CPU、NVIDIA GPU、Apple Silicon | 支持（需安装 `misaki[zh]`） | 8200 万参数 | Apache-2.0 | 追求小体积、多中文音色与宽松开源协议的用户 |
| [[tool:fish-speech]] | 多语种 TTS 与音色克隆 | NVIDIA GPU（另含 ROCm 部署配置） | 支持（中英主力覆盖） | 4B / 35B-A3B | Fish Audio Community License；S2-Pro 权重另计 | 以自然中文合成为主、需要自带 WebUI 与 API 的用户 |
| [[tool:cosyvoice]] | 多方言 TTS、零样本克隆与双向流式 | 官方部署方案以 NVIDIA GPU 为主 | 支持（含 18 种以上中文方言） | 0.5B | Apache-2.0 | 需要中文方言表现力或低延迟流式语音对话的场景 |
| [[tool:gpt-sovits]] | 少样本专属音色微调与 TTS | NVIDIA、AMD ROCm、Apple Silicon、CPU | 支持（中 / 英 / 日 / 粤 / 韩） | 未核实 | MIT | 手头有 1 分钟干净干声、希望定制专属音色的创作者 |
| [[tool:chatterbox-tts]] | 多语种 TTS 与零样本克隆 | CUDA、CPU、Apple Silicon | 支持（多语种版或中文单语包） | 1.1 亿–5 亿参数 | MIT（2026 年 8 月起已归档） | 离线实验与算法研究参考 |
| [[tool:rvc]] | 实时与离线声音转换（非 TTS） | NVIDIA CUDA；AMD / Intel 可走 CPU 或 DirectML | 与语种无关（输入输出均为人声） | 未核实 | MIT | 将已有干声录音替换为目标音色的音频制作场景 |

## 怎么选

- **配备 NVIDIA 显卡，批量转写中文会议录音或课程视频**：先从 [[tool:faster-whisper]] 搭配 `large-v3-turbo` 模型起步（显存占用约为 `large` 的六成，速度明显更快而精度接近）；若发现专有名词或口音错字偏多，再切到 [[tool:sherpa-onnx]] 加载 SenseVoice 或 Paraformer 做实测比对。
- **使用 Apple Silicon Mac，希望免折腾跑通识别与朗读**：识别侧选 [[tool:whisper-cpp]] 并启用 Core ML 加速；合成侧若只需轻量提示播报可用内置 3 款中文音色的 [[tool:piper]]，若希望更多中文音色并利用 Mac GPU（MPS）加速，优先选 [[tool:kokoro-tts]]。
- **需要“边说边出字”的实时字幕，或打包进手机 App**：选 [[tool:sherpa-onnx]]，其跨端与流式管线最完整；选模型时注意避开仅支持离线整段识别的 SenseVoice，改选 Zipformer 等原生流式模型。
- **给 Open WebUI 等本地聊天前端接上语音对话**：用 `speaches` 或 `Kokoro-FastAPI` 在本机启动 OpenAI 兼容语音服务，随后在前端语音设置中将 STT 与 TTS 的 Base URL 指向本地端口即可。
- **制作中文有声读物或定制个人音色**：追求多方言与流式低延迟选 [[tool:cosyvoice]]；想用 1 分钟录音微调出高还原度专属音色选 [[tool:gpt-sovits]]；已有现成配音只想换声线选 [[tool:rvc]]。克隆他人声音前必须取得本人明确授权——除法律合规要求外，Fish Speech 等项目也在许可证中明文禁止未经本人同意克隆可识别人声。

## 常见误区

**看到 Whisper 论文写“接近人类准确率”，就默认中文转写也同样零失误**：论文中的人类对比实验仅针对英语测试集；官方模型卡明确提示不同语种准确率受训练数据规模制约，中文长音频还需防范静音段幻觉与复读。

**把 `faster-whisper` 与 `whisper.cpp` 当成另外训练的新模型**：它们加载的都是同一套 Whisper 权重，差异仅在于底层推理框架、量化方式、内存占用与支持的硬件平台。

**以为项目代码是 MIT 或 Apache-2.0，里面的模型权重和音色包就能随意商用**：代码、模型权重与内置音色往往适用三套独立条款（如 Piper 音色包需逐个核对训练语料许可，Fish Speech 代码与部分权重许可分离），商用落地前须逐项排查。

**默认所有本地 TTS 都能做到边生成边播放的实时流式**：流式合成需要架构与服务端专门配合——例如 CosyVoice 3.0 原生支持双向流式，而 Piper 需将模型拆分为编码器与解码器分段导出后才能按块流式返回音频。

**觉得随便截取一段网上的公开音频就能拿来做音色克隆**：未经权利人许可克隆他人音色既触及人格权等法律红线，也直接违反主流开源语音模型的许可证禁止条款。

## 延伸阅读

- [Whisper 仓库 README](https://github.com/openai/whisper)：各尺寸模型参数量与显存占用参考表。
- [Whisper 论文](https://arxiv.org/abs/2212.04356)、[large-v3-turbo 模型卡](https://huggingface.co/openai/whisper-large-v3-turbo) 与 [large-v3 模型卡](https://huggingface.co/openai/whisper-large-v3)：英语人类水平对比的实验前提，以及多语言差异、幻觉与重复现象说明。
- [faster-whisper README](https://github.com/SYSTRAN/faster-whisper)：CTranslate2 加速机制及 GPU / CPU 转写耗时基准。
- [whisper.cpp README](https://github.com/ggml-org/whisper.cpp)：各档位内存占用、Apple Silicon Core ML 加速与内置类 OpenAI HTTP 服务说明。
- [sherpa-onnx 文档](https://k2-fsa.github.io/sherpa/onnx/index.html)：跨平台离线识别、合成接口及支持的中文模型家族列表。
- [SenseVoice README](https://github.com/FunAudioLLM/SenseVoice)：多语种离线识别表现、中文测试集对比及模型权重许可。
- [Piper 许可说明](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md)、[HTTP API 文档](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/API_HTTP.md) 与 [中文音色目录](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN)：引擎 GPL-3.0 协议、各音色数据集许可证追溯规则及服务端接口定义。
- [Kokoro-82M-v1.1-zh 模型卡](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)：100 位中文说话人配置与训练语料授权说明。
- [Fish Speech 仓库](https://github.com/fishaudio/fish-speech) 与 [许可证原文](https://github.com/fishaudio/fish-speech/blob/main/LICENSE)：社区许可营收门槛、禁止托管服务条款与署名要求。
- [CosyVoice README](https://github.com/FunAudioLLM/CosyVoice) 与 [GPT-SoVITS README](https://github.com/RVC-Boss/GPT-SoVITS)：双向流式延迟说明、少样本微调流程及各硬件平台实测配置。
- [Chatterbox README](https://github.com/resemble-ai/chatterbox)：多语言音色克隆版本说明及 2026 年 8 月归档声明。
- [speaches](https://github.com/speaches-ai/speaches) 与 [Kokoro-FastAPI](https://github.com/remsky/Kokoro-FastAPI)：将本地 ASR / TTS 封装为 OpenAI 兼容接口的服务端工具。
- Open WebUI 文档：[OpenAI STT 配置](https://docs.openwebui.com/features/chat-conversations/audio/speech-to-text/openai-stt-integration) 与 [OpenAI TTS 配置](https://docs.openwebui.com/features/chat-conversations/audio/text-to-speech/openai-tts-integration)：将前端语音接口指向本地兼容服务的配置方法。
