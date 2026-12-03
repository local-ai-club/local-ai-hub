import type { ActionState } from "@/modules/admin/schemas";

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

export function errorFor(state: ActionState | null, key: string): string | undefined {
  return state?.fieldErrors?.[key]?.[0];
}
