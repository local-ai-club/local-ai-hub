import type { Metadata } from "next";

import { AdminHeader } from "@/components/admin/admin-header";

// 后台所有页面共用这个标题模板，并且一律不进搜索索引。
export const metadata: Metadata = {
  title: { default: "管理后台", template: "%s · 管理后台" },
  robots: { index: false, follow: false },
};

/** 后台各页面的外壳：一条吸顶的顶栏加版心。登录页不经过这里。 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <AdminHeader />
      <main className="page-container w-full flex-1 py-8 lg:py-10">{children}</main>
    </>
  );
}
