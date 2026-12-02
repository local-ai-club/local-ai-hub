/**
 * 没有收录进目录、但专题正文里会提到的项目。
 * 多数是因为已经停止维护，专题把它们当作例子或者历史来提。
 * 引用它们时不生成链接，只显示这里写的名称；不在这个表里的未收录引用，把 slug 里的连字符换成空格后显示。
 */
export const UNLISTED_TOOL_NAMES: Record<string, string> = {
  automatic1111: "AUTOMATIC1111",
  chatterbox: "Chatterbox",
  "chatterbox-tts": "Chatterbox",
  continue: "Continue",
  fooocus: "Fooocus",
  gpt4all: "GPT4All",
  kokoro: "Kokoro",
  "kokoro-tts": "Kokoro",
  "roo-code": "Roo Code",
};
