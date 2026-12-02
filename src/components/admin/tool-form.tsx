"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";

import { createTool, updateTool } from "@/app/admin/actions";
import { errorFor, FormStatus } from "@/components/admin/form-status";
import { SubmitButton } from "@/components/admin/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { CheckboxField, Field, Input, Select, Textarea } from "@/components/ui/forms";
import {
  HARDWARE_LABELS,
  HARDWARE_TIERS,
  PLATFORMS,
  PLATFORM_LABELS,
  PRICING_LABELS,
  PRICING_MODELS,
  TOOL_CATEGORIES,
} from "@/modules/content/contracts";
import type { ActionState } from "@/modules/admin/schemas";
import type { ToolRow } from "@/modules/content/queries";

type FormAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

const EMPTY: ActionState = { ok: true, error: null, fieldErrors: {} };

/** 多选一组的复选框。 */
function CheckboxGroup({
  name,
  options,
  selected,
  error,
}: {
  name: string;
  options: Array<{ value: string; label: string }>;
  selected: readonly string[];
  error?: string;
}) {
  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options.map((option) => (
          <CheckboxField key={option.value} name={name} value={option.value} defaultChecked={selected.includes(option.value)}>
            {option.label}
          </CheckboxField>
        ))}
      </div>
      {error && <p className="mt-1 text-[13px] leading-5 text-red">{error}</p>}
    </div>
  );
}

function Choices({ label, children, error }: { label: ReactNode; children: ReactNode; error?: string }) {
  return (
    <div>
      <p className="text-sm leading-6 font-medium text-ink">{label}</p>
      <div className="mt-2">{children}</div>
      {error && <p className="mt-1 text-[13px] leading-5 text-red">{error}</p>}
    </div>
  );
}

/**
 * 目录条目的新建和编辑表单。没有传 id 是新建，传了 id 是编辑。
 * 校验在服务端做，这里的 fieldErrors 只是把它标到对应的输入框下面。
 */
export function ToolForm({
  tool,
  id,
  topics,
}: {
  tool?: ToolRow | null;
  id?: number;
  /** 可选的专题，用名称而不是 slug 作为勾选项的文字。 */
  topics: Array<{ slug: string; name: string }>;
}) {
  const action: FormAction = tool && id !== undefined ? updateTool.bind(null, id) : createTool;
  const [state, formAction] = useActionState(action, EMPTY);

  return (
    <form action={formAction} className="space-y-9" noValidate>
      <FormStatus state={state} />

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">基本</h2>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="名称" htmlFor="name" error={errorFor(state, "name")}>
            <Input id="name" name="name" defaultValue={tool?.name} required maxLength={60} invalid={!!errorFor(state, "name")} />
          </Field>
          <Field label="slug" htmlFor="slug" hint="地址里的一段，如 ollama" error={errorFor(state, "slug")}>
            <Input id="slug" name="slug" defaultValue={tool?.slug} required pattern="[a-z0-9\-]+" invalid={!!errorFor(state, "slug")} className="font-mono" />
          </Field>
        </div>
        <Field label="定位语" htmlFor="tagline" hint="一句话说清它是什么、用来做什么，40 字以内" error={errorFor(state, "tagline")}>
          <Input id="tagline" name="tagline" defaultValue={tool?.tagline} required maxLength={40} invalid={!!errorFor(state, "tagline")} />
        </Field>
        <Field label="简介" htmlFor="summary" hint="先说是什么，再说和同类的差别，最后说当前状态。80 到 200 字" error={errorFor(state, "summary")}>
          <Textarea id="summary" name="summary" defaultValue={tool?.summary} required rows={5} invalid={!!errorFor(state, "summary")} />
        </Field>
        <Field label="适合谁" htmlFor="bestFor" error={errorFor(state, "bestFor")}>
          <Input id="bestFor" name="bestFor" defaultValue={tool?.bestFor} required maxLength={60} invalid={!!errorFor(state, "bestFor")} />
        </Field>
        <Field label="亮点" htmlFor="highlights" hint="恰好三行，每行一条。每条都要带一个具体事实" error={errorFor(state, "highlights")}>
          <Textarea id="highlights" name="highlights" defaultValue={tool?.highlights.join("\n")} required rows={3} invalid={!!errorFor(state, "highlights")} />
        </Field>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">归类</h2>
        <Field label="分类" htmlFor="category" error={errorFor(state, "category")}>
          <Select id="category" name="category" defaultValue={tool?.category} required invalid={!!errorFor(state, "category")}>
            <option value="">请选择</option>
            {TOOL_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </Select>
        </Field>
        <Choices label="支持的平台" error={errorFor(state, "platforms")}>
          <CheckboxGroup name="platforms" options={PLATFORMS.map((p) => ({ value: p, label: PLATFORM_LABELS[p] }))} selected={tool?.platforms ?? []} />
        </Choices>
        <Choices label="所属专题" error={errorFor(state, "topicSlugs")}>
          <CheckboxGroup name="topicSlugs" options={topics.map((topic) => ({ value: topic.slug, label: topic.name }))} selected={tool?.topicSlugs ?? []} />
        </Choices>
        <div className="flex flex-wrap gap-5">
          <CheckboxField name="featured" defaultChecked={tool?.featured ?? false}>
            精选：出现在首页
          </CheckboxField>
          <CheckboxField name="published" defaultChecked={tool?.published ?? true}>
            发布：访客可见
          </CheckboxField>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">属性</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="许可证" htmlFor="license" error={errorFor(state, "license")}>
            <Input id="license" name="license" defaultValue={tool?.license} required maxLength={40} invalid={!!errorFor(state, "license")} />
          </Field>
          <Field label="算力门槛" htmlFor="hardware" error={errorFor(state, "hardware")}>
            <Select id="hardware" name="hardware" defaultValue={tool?.hardware} required invalid={!!errorFor(state, "hardware")}>
              {HARDWARE_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {HARDWARE_LABELS[tier]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="收费模式" htmlFor="pricing" error={errorFor(state, "pricing")}>
            <Select id="pricing" name="pricing" defaultValue={tool?.pricing} required invalid={!!errorFor(state, "pricing")}>
              {PRICING_MODELS.map((model) => (
                <option key={model} value={model}>
                  {PRICING_LABELS[model]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end pb-2.5">
            <CheckboxField name="isOpenSource" defaultChecked={tool?.isOpenSource ?? true}>
              源代码公开
            </CheckboxField>
          </div>
        </div>
        <Field label="算力要求说明" htmlFor="hardwareNote" hint="可选。写数字必须有来源" error={errorFor(state, "hardwareNote")}>
          <Input id="hardwareNote" name="hardwareNote" defaultValue={tool?.hardwareNote ?? ""} maxLength={120} invalid={!!errorFor(state, "hardwareNote")} />
        </Field>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-ink pb-1.5 text-base leading-6 font-semibold">链接</h2>
        <Field label="官网" htmlFor="websiteUrl" error={errorFor(state, "websiteUrl")}>
          <Input id="websiteUrl" name="websiteUrl" type="url" defaultValue={tool?.websiteUrl} required invalid={!!errorFor(state, "websiteUrl")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="源码仓库" htmlFor="repoUrl" hint="可选。填 GitHub 地址后会自动抓取星标数" error={errorFor(state, "repoUrl")}>
            <Input id="repoUrl" name="repoUrl" type="url" defaultValue={tool?.repoUrl ?? ""} invalid={!!errorFor(state, "repoUrl")} />
          </Field>
          <Field label="文档" htmlFor="docsUrl" error={errorFor(state, "docsUrl")}>
            <Input id="docsUrl" name="docsUrl" type="url" defaultValue={tool?.docsUrl ?? ""} invalid={!!errorFor(state, "docsUrl")} />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        <SubmitButton variant="solid" pendingLabel="保存中…">
          {tool ? "保存修改" : "创建条目"}
        </SubmitButton>
        <ButtonLink href="/admin/tools" variant="ghost">
          返回列表
        </ButtonLink>
        {tool?.published && (
          <Link href={`/tools/${tool.slug}`} className="text-sm text-seal hover:underline" target="_blank">
            查看访客看到的页面
          </Link>
        )}
      </div>
    </form>
  );
}
