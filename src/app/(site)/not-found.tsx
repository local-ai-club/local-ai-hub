import { NotFoundContent } from "@/components/site/not-found-content";

/** 公开站内部没找到的内容（例如不存在或不存在的条目）。保留页眉页脚。 */
export default function NotFound() {
  return (
    <div className="page-container">
      <NotFoundContent />
    </div>
  );
}
