import "./load-env";

import { closeDatabase, getDatabase } from "../src/db";
import { upsertAdmin } from "../src/modules/admin-auth/admins";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error("请先在环境变量里设置 ADMIN_EMAIL 和 ADMIN_PASSWORD。");
    process.exit(1);
  }
  const result = await upsertAdmin(getDatabase(), { email, password });
  console.log(result === "created" ? `已创建管理员 ${email}。` : `已更新 ${email} 的密码。`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
