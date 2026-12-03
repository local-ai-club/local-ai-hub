"use client";

export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="全选本页条目"
      className="h-4 w-4 rounded-none border-rule-strong accent-seal"
      onChange={(event) => {
        const form = event.currentTarget.form;
        if (!form) return;
        for (const box of form.querySelectorAll<HTMLInputElement>('input[name="ids"]')) {
          box.checked = event.currentTarget.checked;
        }
      }}
    />
  );
}
