// 转义 < 为 \u003c，防止 JSON 中出现 </script> 提前闭合脚本标签导致 XSS。
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
