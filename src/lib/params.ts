/** 列表页查询参数的读取。任何不合法的取值都当作没填，不抛错。 */

export type ParamValue = string | string[] | undefined;

/** 同一个参数出现多次时取第一个。 */
export function paramString(value: ParamValue): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export function paramPositiveInt(value: ParamValue): number | undefined {
  const parsed = Number(paramString(value));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export function paramPage(value: ParamValue): number {
  return paramPositiveInt(value) ?? 1;
}
