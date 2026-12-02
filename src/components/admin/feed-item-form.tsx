"use client";

import { useActionState } from "react";

import { updateFeedItem } from "@/app/admin/actions";
import { errorFor, FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";
import { CheckboxField, Field, Input, Select, Textarea } from "@/components/ui/forms";
import { FEED_ITEM_TYPES, FEED_ITEM_TYPE_LABELS } from "@/modules/content/contracts";
import type { ActionState } from "@/modules/admin/schemas";
import type { FeedItemRow } from "@/modules/content/queries";

type FormAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

const EMPTY: ActionState = { ok: true, error: null, fieldErrors: {} };

/** 审核时可以改的部分：中文标题和导读、地址、类型、专题、是否精选。原标题和原文摘要不能改。 */
export function FeedItemForm({
  item,
  topics,
}: {
  item: FeedItemRow;
  topics: Array<{ slug: string; name: string }>;
}) {
  const action: FormAction = updateFeedItem.bind(null, item.id);
  const [state, formAction] = useActionState(action, EMPTY);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <FormStatus state={state} />

      <Field label="中文标题" htmlFor="titleZh" hint="可选。留空就显示原标题" error={errorFor(state, "titleZh")}>
        <Input id="titleZh" name="titleZh" defaultValue={item.titleZh ?? ""} maxLength={200} invalid={!!errorFor(state, "titleZh")} />
      </Field>
      <Field
        label="中文导读"
        htmlFor="summaryZh"
        hint="可选。一两句话说明这条内容讲什么、为什么值得看；留空就显示原文摘要"
        error={errorFor(state, "summaryZh")}
      >
        <Textarea id="summaryZh" name="summaryZh" defaultValue={item.summaryZh ?? ""} rows={4} maxLength={500} invalid={!!errorFor(state, "summaryZh")} />
      </Field>
      <Field label="地址" htmlFor="url" error={errorFor(state, "url")}>
        <Input id="url" name="url" type="url" defaultValue={item.url} required className="font-mono text-[13px]" invalid={!!errorFor(state, "url")} />
      </Field>
      <Field label="类型" htmlFor="itemType" error={errorFor(state, "itemType")}>
        <Select id="itemType" name="itemType" defaultValue={item.itemType} required invalid={!!errorFor(state, "itemType")}>
          {FEED_ITEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {FEED_ITEM_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="专题" error={errorFor(state, "topicSlugs")}>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {topics.map((topic) => (
            <CheckboxField key={topic.slug} name="topicSlugs" value={topic.slug} defaultChecked={item.topicSlugs.includes(topic.slug)}>
              {topic.name}
            </CheckboxField>
          ))}
        </div>
      </Field>
      <CheckboxField name="isFeatured" defaultChecked={item.isFeatured}>
        精选：优先展示
      </CheckboxField>

      <SubmitButton variant="solid" pendingLabel="保存中…">
        保存修改
      </SubmitButton>
    </form>
  );
}
