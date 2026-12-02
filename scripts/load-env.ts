/**
 * 独立脚本不会像 next dev 那样自动读取 .env.local，这里补上。
 * 必须是每个脚本的第一个 import，后面的模块才能读到环境变量。
 * 已经在进程环境里设置的变量优先，不会被文件覆盖。
 */
try {
  process.loadEnvFile(".env.local");
} catch (error) {
  const code = (error as NodeJS.ErrnoException).code;
  if (code !== "ENOENT") throw error;
}
