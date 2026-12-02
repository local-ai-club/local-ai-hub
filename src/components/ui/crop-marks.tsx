const CORNERS = [
  "top-[-7px] left-[-7px]",
  "top-[-7px] right-[-7px]",
  "bottom-[-7px] left-[-7px]",
  "bottom-[-7px] right-[-7px]",
] as const;

/** 套准十字：在相对定位的父元素四个角上各画一个，标记这块内容的边界。 */
export function CropMarks() {
  return (
    <>
      {CORNERS.map((position) => (
        <span key={position} aria-hidden className={`crop-mark ${position}`} />
      ))}
    </>
  );
}
