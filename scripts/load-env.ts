// 独立脚本不会自动加载 .env.local，须作为首条 import 引入。
try {
  process.loadEnvFile(".env.local");
} catch (error) {
  const code = (error as NodeJS.ErrnoException).code;
  if (code !== "ENOENT") throw error;
}
