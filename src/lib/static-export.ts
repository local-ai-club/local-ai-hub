/**
 * 是否处于纯静态导出构建模式（STATIC_EXPORT=1）。
 * 动态模式（npm run dev / standalone）保持原有 Next.js 16 Cache Components + /admin 能力。
 */
export const IS_STATIC_EXPORT = process.env.STATIC_EXPORT === "1";
