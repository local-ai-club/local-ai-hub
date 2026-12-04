import type { ReactNode } from "react";

import "@/components/effect/effect.css";
import "./landing.css";

export default function LandingLayout({ children }: { children: ReactNode }) {
  return <div className="vantage-root">{children}</div>;
}
