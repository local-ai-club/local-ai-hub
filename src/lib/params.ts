export type ParamValue = string | string[] | undefined;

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
