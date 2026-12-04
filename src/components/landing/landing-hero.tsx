import Link from "next/link";

import { VantageCloud } from "@/components/landing/vantage-cloud";

export function LandingHero() {
  return (
    <section className="v-hero" aria-labelledby="hero-title">
      <div className="v-container v-hero__grid">
        <div className="v-hero__copy">
          <h1 id="hero-title">
            把 AI 跑在
            <br />
            自己的设备上
          </h1>
          <p className="v-lead v-hero__lead">
            Local AI Club 是面向中文实践者的本地 AI 社区，共享开源工具目录、技术方案拆解与一线版本动态。
          </p>

          <div className="v-hero__actions">
            <Link href="/directory" className="v-btn">
              探索工具目录
            </Link>
            <Link href="/feed" className="v-text-link">
              浏览最新动态
            </Link>
          </div>
        </div>

        <VantageCloud />
      </div>
    </section>
  );
}
