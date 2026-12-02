import Link from "next/link";
import { Rss } from "lucide-react";
import type { ReactNode } from "react";
import type { Metadata } from "next";

import { SectionHeading } from "@/components/ui/section-heading";
import { SITE, SITE_URL } from "@/lib/site";

/**
 * 元数据属于预渲染的静态外壳，所以这里不读任何请求阶段才有的值。
 * 站点的公开地址 SITE_URL 因此必须在构建时就存在。
 */
export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(SITE_URL),
    title: "关于本站",
    description: "这个站是什么、内容从哪里来、质量是怎么保证的，以及它不做什么。",
    alternates: { canonical: "/about" },
  };
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <SectionHeading title={title} />
      <div className="mt-4 space-y-3 text-[15px] leading-[1.85]">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="page-container py-10 lg:py-14">
      <div className="max-w-[44rem] space-y-12">
        <header>
          <h1 className="font-display text-[36px] leading-[1.15] font-semibold tracking-[-0.02em]">关于本站</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-2">
            {SITE.name} 只关注一件事：在自己的设备上运行 AI 模型。这里把三样东西放在一处：可以挑选的工具、讲清取舍的技术方案、审核后发布的动态。
          </p>
        </header>

        <Block title="这里有什么">
          <p>
            <Link href="/directory" className="text-seal hover:underline">
              工具目录
            </Link>
            收录推理引擎、聊天客户端、知识库、编程助手、图像生成、语音等分类下的应用，可以按分类、平台、算力门槛、收费模式和所属专题筛选。
          </p>
          <p>
            <Link href="/topics" className="text-seal hover:underline">
              技术方案
            </Link>
            用长文和对比表讲清一条路线上的取舍，比如推理引擎怎么选、量化格式怎么看、按自己的硬件该怎么选型。
          </p>
          <p>
            <Link href="/feed" className="text-seal hover:underline">
              动态
            </Link>
            汇集版本发布、博客文章、论文和社区讨论，可以按专题、来源和类型筛选。
          </p>
        </Block>

        <Block title="质量是怎么保证的">
          <p>内容只来自一份来源白名单，由程序定时抓取，不会漫无目的地从整个互联网上收集。</p>
          <p>
            少数官方来源（Ollama、vLLM、Qwen、LM Studio 的博客和版本发布）的相关内容会直接发布，其余来源的内容都要经过审核。审核时可以改写中文标题和导读、归到对应专题，不合适的直接拒绝。
          </p>
          <p>每个工具条目都标注了核实日期。信息会过时，所以详情页总是给出官网、仓库和文档的链接，以原文为准。</p>
        </Block>

        <Block title="收录标准">
          <ul className="list-disc space-y-2 pl-5">
            <li>与在本地或自托管环境运行 AI 直接相关。纯云端服务不收。</li>
            <li>仍在维护：近半年内有提交或发版。</li>
            <li>事实可以核实：许可证、支持的平台、当前定位都能在官方渠道查到。</li>
            <li>同类工具择优，不为了数量凑条目。</li>
          </ul>
        </Block>

        <Block title="这个站不做什么">
          <p>不搬运原文。每条内容只有一段中文导览和指向原文的链接。</p>
          <p>不做跑分和排名。工具之间的差别写在对比表里，结论留给读者。</p>
          <p>不发布没有核实过的数字。</p>
        </Block>

        <Block title="保持关注">
          <p>
            <a href="/feed.xml" className="inline-flex items-center gap-1.5 text-seal hover:underline">
              <Rss className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              用 RSS 订阅全部已发布的动态
            </a>
            。站内没有账号系统，也不发送邮件。
          </p>
        </Block>
      </div>
    </div>
  );
}
