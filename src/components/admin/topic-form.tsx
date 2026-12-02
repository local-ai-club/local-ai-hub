"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createTopic, updateTopic } from "@/app/admin/actions";
import { errorFor, FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { CheckboxField, Field, Input, Textarea } from "@/components/ui/forms";
import type { ActionState } from "@/modules/admin/schemas";
import type { TopicRow } from "@/modules/content/queries";
import { TOPIC_SECTIONS } from "@/modules/content/topic-file";

type FormAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

const EMPTY: ActionState = { ok: true, error: null, fieldErrors: {} };

/** 专题的新建和编辑表单。正文是 Markdown。 */
export function TopicForm({ topic, id }: { topic?: TopicRow | null; id?: number }) {
  const action: FormAction = topic && id !== undefined ? updateTopic.bind(null, id) : createTopic;
  const [state, formAction] = useActionState(action, EMPTY);

  return (
    <form action={formAction} className="space-y-9" noValidate>
      <FormStatus state={state} />

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">标题与摘要</h2>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="标题" htmlFor="name" error={errorFor(state, "name")}>
            <Input id="name" name="name" defaultValue={topic?.name} required maxLength={40} invalid={!!errorFor(state, "name")} />
          </Field>
          <Field label="slug" htmlFor="slug" error={errorFor(state, "slug")}>
            <Input id="slug" name="slug" defaultValue={topic?.slug} required pattern="[a-z0-9\-]+" className="font-mono" invalid={!!errorFor(state, "slug")} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <Field label="分类标签" htmlFor="kicker" hint="入门路线 或 技术方案" error={errorFor(state, "kicker")}>
            <Input id="kicker" name="kicker" defaultValue={topic?.kicker} required maxLength={12} invalid={!!errorFor(state, "kicker")} />
          </Field>
          <Field label="摘要" htmlFor="summary" hint="60 到 100 字，用在列表页和搜索摘要里" error={errorFor(state, "summary")}>
            <Textarea id="summary" name="summary" defaultValue={topic?.summary} required rows={3} invalid={!!errorFor(state, "summary")} />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">正文</h2>
        <Field
          label="Markdown 正文"
          htmlFor="body"
          hint={
            <>
              需要包含六个二级标题：{TOPIC_SECTIONS.join("、")}。写到工具时用 <code className="font-mono text-seal">[[{"tool:slug"}]]</code>
              ，写到另一篇专题时用 <code className="font-mono text-seal">[[{"topic:slug"}]]</code>
              ，保存后会变成带名称的站内链接。
            </>
          }
          error={errorFor(state, "body")}
        >
          <Textarea
            id="body"
            name="body"
            defaultValue={topic?.body}
            required
            rows={24}
            spellCheck={false}
            className="min-h-[28rem] font-mono text-[13px] leading-relaxed"
            invalid={!!errorFor(state, "body")}
          />
        </Field>
        <CheckboxField name="published" defaultChecked={topic?.published ?? true}>
          发布：访客可见
        </CheckboxField>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        <SubmitButton variant="solid" pendingLabel="保存中…">
          {topic ? "保存修改" : "创建专题"}
        </SubmitButton>
        <ButtonLink href="/admin/topics" variant="ghost">
          返回列表
        </ButtonLink>
        {topic?.published && (
          <Link href={`/topics/${topic.slug}`} className="text-sm text-seal hover:underline" target="_blank">
            查看访客看到的页面
          </Link>
        )}
      </div>
    </form>
  );
}
