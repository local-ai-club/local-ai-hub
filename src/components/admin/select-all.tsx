"use client";

/**
 * 全选框：勾上或取消时，把表单里所有名叫 ids 的复选框设成同样的状态。
 * 只操作当前页面上已经渲染出来的行，不涉及任何数据请求。
 */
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
