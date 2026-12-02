"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * 组件是否已经在浏览器里挂载。服务端渲染和首次客户端渲染都返回 false。
 *
 * 用途：当前路径这类只有运行时才知道的值不能出现在预渲染的静态外壳里，
 * 否则构建会报错。需要它们的组件先渲染一份不带这些值的版本，挂载之后再换成带的那一份。
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
