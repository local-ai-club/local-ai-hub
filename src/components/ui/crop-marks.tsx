const CORNERS = [
  "top-[-7px] left-[-7px]",
  "top-[-7px] right-[-7px]",
  "bottom-[-7px] left-[-7px]",
  "bottom-[-7px] right-[-7px]",
] as const;

export function CropMarks() {
  return (
    <>
      {CORNERS.map((position) => (
        <span key={position} aria-hidden className={`crop-mark ${position}`} />
      ))}
    </>
  );
}
