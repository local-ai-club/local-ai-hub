import type { ActionState } from "@/modules/admin/schemas";

/** 操作之后的反馈：失败说明是哪里出了问题，成功显示一句话。 */
export function FormStatus({ state, className }: { state: ActionState | null; className?: string }) {
  if (!state || !state.error && !state.message) return null;
  if (!state.ok) {
    return (
      <p
        role="alert"
        className={`border border-red/35 bg-red-tint px-4 py-3 text-sm leading-relaxed text-red ${className ?? ""}`}
      >
        {state.error}
      </p>
    );
  }
  return (
    <p
      role="status"
      className={`border border-seal/35 bg-seal-tint px-4 py-3 text-sm leading-relaxed text-ink ${className ?? ""}`}
    >
      {state.message}
    </p>
  );
}

/** 某个字段的第一条错误，贴在输入框下面。 */
export function errorFor(state: ActionState | null, key: string): string | undefined {
  return state?.fieldErrors?.[key]?.[0];
}
