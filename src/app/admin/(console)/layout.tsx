import type { Metadata } from "next";

import { AdminHeader } from "@/components/admin/admin-header";

export const metadata: Metadata = {
  title: { default: "管理后台", template: "%s · 管理后台" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <AdminHeader />
      <main className="page-container w-full flex-1 py-8 lg:py-10">{children}</main>
    </>
  );
}
