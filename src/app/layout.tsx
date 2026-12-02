import type { Metadata } from "next";
import localFont from "next/font/local";

import { ThemeProvider } from "@/components/theme-provider";
import { SITE } from "@/lib/site";

import "./globals.css";

// 字体自托管，构建时不需要访问任何字体服务。
// 拉丁字只声明 400 这一档：标题请求 600 时拉丁字不做仿粗，中文照常用半粗以外的真实字重见全局样式。
const grotesk = localFont({
  src: "./fonts/SchibstedGrotesk-latin.woff2",
  variable: "--font-grotesk",
  weight: "400",
  display: "swap",
  adjustFontFallback: "Arial",
});

const jetbrainsMono = localFont({
  src: "./fonts/JetBrainsMono-latin.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
  display: "swap",
  adjustFontFallback: false,
});

// 根布局的元数据会被预渲染进静态外壳，所以这里只放不随请求和部署环境变化的字段；
// canonical 和分享卡片的绝对地址由各页面的 generateMetadata 给出，SITE_URL 因此要在构建时就读得到。
export const metadata: Metadata = {
  title: {
    default: `${SITE.name} · ${SITE.title}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${grotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
