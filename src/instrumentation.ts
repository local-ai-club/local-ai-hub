/**
 * 服务进程启动时执行一次，就绪之前必须跑完。
 * 数据库相关代码放在单独的文件里按需加载，见 instrumentation-node.ts。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}
