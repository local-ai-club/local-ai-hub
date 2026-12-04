export type ToolLogoTone = "normal" | "dark" | "dark-ink" | "deep-color";

export interface ToolLogoAsset {
  readonly src: string;
  readonly tone?: ToolLogoTone;
}

export const TOOL_LOGOS: Readonly<Record<string, ToolLogoAsset>> = {
  "accurate-gguf-vram-calculator": { src: "/images/tools/accurate-gguf-vram-calculator.png" },
  "agent-zero": { src: "/images/tools/agent-zero.svg" },
  aider: { src: "/images/tools/aider.png" },
  alpaca: { src: "/images/tools/alpaca.svg" },
  anythingllm: { src: "/images/tools/anythingllm.png" },
  "artificial-analysis": { src: "/images/tools/artificial-analysis.svg" },
  "big-agi": { src: "/images/tools/big-agi.svg", tone: "dark" },
  "browser-use": { src: "/images/tools/browser-use.png" },
  candle: { src: "/images/tools/candle.svg" },
  chatbox: { src: "/images/tools/chatbox.svg" },
  "cherry-studio": { src: "/images/tools/cherry-studio.svg" },
  cline: { src: "/images/tools/cline.svg", tone: "dark" },
  "codex-cli": { src: "/images/tools/codex-cli.svg" },
  comfyui: { src: "/images/tools/comfyui.svg" },
  cosyvoice: { src: "/images/tools/cosyvoice.svg", tone: "deep-color" },
  deepseek: { src: "/images/tools/deepseek.svg" },
  diffusers: { src: "/images/tools/diffusers.svg" },
  dify: { src: "/images/tools/dify.svg", tone: "deep-color" },
  "draw-things": { src: "/images/tools/draw-things.png" },
  executetorch: { src: "/images/tools/executetorch.png", tone: "dark-ink" },
  exo: { src: "/images/tools/exo.png" },
  "faster-whisper": { src: "/images/tools/faster-whisper.png" },
  fastgpt: { src: "/images/tools/fastgpt.svg" },
  "fastsd-cpu": { src: "/images/tools/fastsd-cpu.svg" },
  "fish-speech": { src: "/images/tools/fish-speech.svg", tone: "dark" },
  funasr: { src: "/images/tools/funasr.png" },
  gemma: { src: "/images/tools/gemma.svg" },
  gguf: { src: "/images/tools/gguf.png" },
  glm: { src: "/images/tools/glm.svg" },
  goose: { src: "/images/tools/goose.svg", tone: "dark" },
  "gpt-oss": { src: "/images/tools/gpt-oss.svg", tone: "dark" },
  "gpt-sovits": { src: "/images/tools/gpt-sovits.svg" },
  "hugging-face": { src: "/images/tools/hugging-face.svg" },
  "index-tts": { src: "/images/tools/index-tts.svg", tone: "dark" },
  invoke: { src: "/images/tools/invoke.svg" },
  jan: { src: "/images/tools/jan.png" },
  khoj: { src: "/images/tools/khoj.png", tone: "dark-ink" },
  "kilo-code": { src: "/images/tools/kilo-code.svg" },
  koboldcpp: { src: "/images/tools/koboldcpp.png" },
  "krita-ai-diffusion": { src: "/images/tools/krita-ai-diffusion.png" },
  langchain: { src: "/images/tools/langchain.svg" },
  librechat: { src: "/images/tools/librechat.svg" },
  lightrag: { src: "/images/tools/lightrag.png" },
  llama: { src: "/images/tools/llama.svg" },
  "llama-cpp": { src: "/images/tools/llama-cpp.svg", tone: "dark" },
  "llama-swap": { src: "/images/tools/llama-swap.png" },
  llamafile: { src: "/images/tools/llamafile.png" },
  llamaindex: { src: "/images/tools/llamaindex.svg" },
  "llm-stats": { src: "/images/tools/llm-stats.svg" },
  "lm-studio": { src: "/images/tools/lm-studio.png" },
  lmarena: { src: "/images/tools/lmarena.svg", tone: "dark" },
  lobechat: { src: "/images/tools/lobechat.svg" },
  localai: { src: "/images/tools/localai.svg" },
  maxkb: { src: "/images/tools/maxkb.svg" },
  minicpm: { src: "/images/tools/minicpm.svg" },
  mistral: { src: "/images/tools/mistral.svg" },
  "mlc-llm": { src: "/images/tools/mlc-llm.png" },
  mlx: { src: "/images/tools/mlx.png" },
  msty: { src: "/images/tools/msty.svg" },
  mteb: { src: "/images/tools/mteb.png" },
  muse: { src: "/images/tools/muse.svg" },
  nemotron: { src: "/images/tools/nemotron.svg" },
  ollama: { src: "/images/tools/ollama.svg", tone: "dark" },
  "onnx-runtime": { src: "/images/tools/onnx-runtime.png" },
  onyx: { src: "/images/tools/onyx.svg", tone: "dark" },
  "open-interpreter": { src: "/images/tools/open-interpreter.svg" },
  "open-webui": { src: "/images/tools/open-webui.svg", tone: "dark" },
  opencode: { src: "/images/tools/opencode.svg" },
  openhands: { src: "/images/tools/openhands.svg" },
  "page-assist": { src: "/images/tools/page-assist.png" },
  phi: { src: "/images/tools/phi.svg" },
  piper: { src: "/images/tools/piper.png" },
  privategpt: { src: "/images/tools/privategpt.png" },
  qwen: { src: "/images/tools/qwen.svg", tone: "deep-color" },
  "qwen3-asr": { src: "/images/tools/qwen3-asr.svg", tone: "deep-color" },
  ragflow: { src: "/images/tools/ragflow.svg" },
  reins: { src: "/images/tools/reins.png" },
  rvc: { src: "/images/tools/rvc.png" },
  "sd-webui-forge": { src: "/images/tools/sd-webui-forge.svg" },
  "self-llm": { src: "/images/tools/self-llm.png" },
  sglang: { src: "/images/tools/sglang.png" },
  "sherpa-onnx": { src: "/images/tools/sherpa-onnx.png" },
  sillytavern: { src: "/images/tools/sillytavern.svg", tone: "dark-ink" },
  "smol-course": { src: "/images/tools/smol-course.png" },
  smollm: { src: "/images/tools/smollm.png" },
  "stability-matrix": { src: "/images/tools/stability-matrix.svg" },
  "stable-diffusion-cpp": { src: "/images/tools/stable-diffusion-cpp.png" },
  surfsense: { src: "/images/tools/surfsense.png" },
  swarmui: { src: "/images/tools/swarmui.png" },
  tabby: { src: "/images/tools/tabby.png" },
  tabbyapi: { src: "/images/tools/tabbyapi.png" },
  "tensorrt-llm": { src: "/images/tools/tensorrt-llm.svg" },
  "transformers-js": { src: "/images/tools/transformers-js.svg" },
  txtai: { src: "/images/tools/txtai.png" },
  vllm: { src: "/images/tools/vllm.svg" },
  "wan2-2": { src: "/images/tools/wan2-2.png" },
  wangp: { src: "/images/tools/wangp.png" },
  whisper: { src: "/images/tools/whisper.svg", tone: "dark" },
  "whisper-cpp": { src: "/images/tools/whisper-cpp.png" },
  "willitrun-ai": { src: "/images/tools/willitrun-ai.svg" },
  zed: { src: "/images/tools/zed.svg", tone: "dark" },
  "zoo-code": { src: "/images/tools/zoo-code.png" },
};

export function getToolLogo(slug: string): ToolLogoAsset | null {
  return TOOL_LOGOS[slug] ?? null;
}

export function toolMonogram(name: string): string {
  const cleaned = name.replace(/[（(][^）)]*[）)]/g, "").trim();
  const words = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    const first = words[0]?.[0] ?? "";
    const second = words[1]?.[0] ?? "";
    if (/^[a-zA-Z0-9]$/.test(first) && /^[a-zA-Z0-9]$/.test(second)) {
      return `${first}${second}`.toUpperCase();
    }
  }
  const letters = cleaned.replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, "");
  return (letters.slice(0, 2) || name.slice(0, 2) || "?").toUpperCase();
}
