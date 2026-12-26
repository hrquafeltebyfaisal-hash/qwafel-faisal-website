import type { CSSProperties } from "react";

const TOP_SAFE_AREA_SCRIM_HEIGHT =
  "calc(var(--twsa-safe-area-inset-top) + min(2rem, var(--twsa-safe-area-inset-top)))";
const TOP_SAFE_AREA_GRADIENT_MASK =
  "linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.99) 10%, rgba(0, 0, 0, 0.96) 20%, rgba(0, 0, 0, 0.90) 30%, rgba(0, 0, 0, 0.80) 40%, rgba(0, 0, 0, 0.67) 50%, rgba(0, 0, 0, 0.52) 60%, rgba(0, 0, 0, 0.36) 70%, rgba(0, 0, 0, 0.20) 80%, rgba(0, 0, 0, 0.08) 90%, rgba(0, 0, 0, 0) 100%)";

/** Same top safe-area scrim geometry as the live page. */
export function SafeAreaTopScrim({
  backgroundColor,
}: {
  backgroundColor?: string;
}) {
  const style: CSSProperties = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
    pointerEvents: "none",
    height: TOP_SAFE_AREA_SCRIM_HEIGHT,
    backgroundColor: backgroundColor ?? "var(--bg)",
    maskImage: TOP_SAFE_AREA_GRADIENT_MASK,
    WebkitMaskImage: TOP_SAFE_AREA_GRADIENT_MASK,
  };
  return <div aria-hidden style={style} />;
}
