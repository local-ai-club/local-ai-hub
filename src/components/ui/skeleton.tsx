import { cn } from "@/lib/utils";

/** 取数期间的占位：一块 8px 的点阵，形状和它要替换的内容一致，内容到达时不会跳动。 */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={cn("dot-matrix block", className)} style={style} />;
}

const WIDTHS = [34, 46, 28, 52, 40, 30, 44, 38];

export function ListSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <ul className={className} aria-hidden>
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-baseline gap-4 border-b border-rule py-3">
          <Skeleton className="h-5" style={{ width: `${WIDTHS[index % 8]}%` }} />
          <Skeleton className="ml-auto h-4 w-24" />
        </li>
      ))}
    </ul>
  );
}

export function ArticleSkeleton() {
  return (
    <div aria-hidden className="space-y-5">
      <Skeleton className="h-10 w-3/5" />
      <Skeleton className="h-4 w-1/3" />
      <div className="border-t border-rule-strong pt-10">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-3 h-4 w-11/12" />
        <Skeleton className="mt-3 h-4 w-4/5" />
        <Skeleton className="mt-10 h-7 w-2/5" />
        <Skeleton className="mt-5 h-4 w-full" />
        <Skeleton className="mt-3 h-4 w-10/12" />
      </div>
    </div>
  );
}
