"use client";

import { useActionState } from "react";

import { createSource, updateSource } from "@/app/admin/actions";
import { errorFor, FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { CheckboxField, Field, Input, Select, Textarea } from "@/components/ui/forms";
import { SOURCE_TRUST_LABELS, SOURCE_TRUST_LEVELS, SOURCE_TYPE_LABELS, SOURCE_TYPES } from "@/modules/content/contracts";
import type { ActionState } from "@/modules/admin/schemas";
import type { sources } from "@/db";

type FormAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

const EMPTY: ActionState = { ok: true, error: null, fieldErrors: {} };

/** 抓取来源的新建和编辑表单。 */
export function SourceForm({
  source,
  id,
  topics,
}: {
  source?: typeof sources.$inferSelect | null;
  id?: number;
  topics: Array<{ slug: string; name: string }>;
}) {
  const action: FormAction = source && id !== undefined ? updateSource.bind(null, id) : createSource;
  const [state, formAction] = useActionState(action, EMPTY);
  const isQuery = source?.type === "hn_query" || source?.type === "arxiv_query";

  return (
    <form action={formAction} className="space-y-9" noValidate>
      <FormStatus state={state} />

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">来源</h2>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <Field label="名称" htmlFor="name" error={errorFor(state, "name")}>
            <Input id="name" name="name" defaultValue={source?.name} required maxLength={60} invalid={!!errorFor(state, "name")} />
          </Field>
          <Field label="类型" htmlFor="type" error={errorFor(state, "type")}>
            <Select id="type" name="type" defaultValue={source?.type} required invalid={!!errorFor(state, "type")}>
              {SOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {SOURCE_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          label="订阅地址"
          htmlFor="url"
          hint="RSS、Atom 或 GitHub 的 releases.atom。检索类来源不用填"
          error={errorFor(state, "url")}
        >
          <Input id="url" name="url" type="url" defaultValue={source?.url ?? ""} className="font-mono text-[13px]" invalid={!!errorFor(state, "url")} />
        </Field>
        <Field
          label="检索词"
          htmlFor="query"
          hint="Hacker News 或 arXiv 的检索词。订阅类来源不用填"
          error={errorFor(state, "query")}
        >
          <Input id="query" name="query" defaultValue={source?.query ?? ""} maxLength={200} className="font-mono text-[13px]" invalid={!!errorFor(state, "query")} />
        </Field>
        <Field label="主页" htmlFor="homeUrl" hint="可选。来源所属站点的地址" error={errorFor(state, "homeUrl")}>
          <Input id="homeUrl" name="homeUrl" type="url" defaultValue={source?.homeUrl ?? ""} className="font-mono text-[13px]" invalid={!!errorFor(state, "homeUrl")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="信任级别" htmlFor="trust" error={errorFor(state, "trust")}>
            <Select id="trust" name="trust" defaultValue={source?.trust} required invalid={!!errorFor(state, "trust")}>
              {SOURCE_TRUST_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {SOURCE_TRUST_LABELS[level]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="最低分数" htmlFor="minScore" hint="可选，0 到 20。留空用默认；产量大的来源可以调高" error={errorFor(state, "minScore")}>
            <Input id="minScore" name="minScore" type="number" min={0} max={20} defaultValue={source?.minScore ?? ""} className="font-mono" invalid={!!errorFor(state, "minScore")} />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">处理方式</h2>
        <div className="space-y-2">
          <p className="text-sm leading-6 font-medium text-ink">预设专题</p>
          <p className="text-[13px] leading-5 text-ink-3">
            版本发布类来源的内容直接归到这些专题；其他来源在关键词认不出专题时退回到它们。
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {topics.map((topic) => (
              <CheckboxField key={topic.slug} name="topicHints" value={topic.slug} defaultChecked={source?.topicHints.includes(topic.slug) ?? false}>
                {topic.name}
              </CheckboxField>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-5">
          <CheckboxField name="autoApprove" defaultChecked={source?.autoApprove ?? false}>
            自动通过：抓到就直接发布，不用人工审核
          </CheckboxField>
          <CheckboxField name="enabled" defaultChecked={source?.enabled ?? true}>
            启用：参与定时抓取
          </CheckboxField>
        </div>
        <Field label="备注" htmlFor="note" error={errorFor(state, "note")}>
          <Textarea id="note" name="note" defaultValue={source?.note ?? ""} rows={2} maxLength={200} invalid={!!errorFor(state, "note")} />
        </Field>
        {isQuery && source?.query && (
          <p className="text-[13px] leading-5 text-ink-3">这是一个检索类来源，改动检索词后要等下一轮抓取才会生效。</p>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        <SubmitButton variant="solid" pendingLabel="保存中…">
          {source ? "保存修改" : "创建来源"}
        </SubmitButton>
        <ButtonLink href="/admin/sources" variant="ghost">
          返回列表
        </ButtonLink>
      </div>
    </form>
  );
}
