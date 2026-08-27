/** Worklet-safe canvas clamp (keep free of type imports / default params). */
export const SEAT_MAP_W = 1200;
export const SEAT_MAP_H = 900;

export function clampCanvasTransformWorklet(
  translateX: number,
  translateY: number,
  scale: number,
  viewportWidth: number,
  viewportHeight: number
): { translateX: number; translateY: number } {
  "worklet";

  if (viewportWidth <= 0 || viewportHeight <= 0 || scale <= 0) {
    return { translateX, translateY };
  }

  const halfMapW = SEAT_MAP_W / 2;
  const halfMapH = SEAT_MAP_H / 2;

  const minTranslateX = viewportWidth - halfMapW * (scale + 1);
  const maxTranslateX = halfMapW * (1 - scale);
  const minTranslateY = viewportHeight - halfMapH * (scale + 1);
  const maxTranslateY = halfMapH * (1 - scale);

  const loX = Math.min(minTranslateX, maxTranslateX);
  const hiX = Math.max(minTranslateX, maxTranslateX);
  const loY = Math.min(minTranslateY, maxTranslateY);
  const hiY = Math.max(minTranslateY, maxTranslateY);

  return {
    translateX: Math.min(Math.max(translateX, loX), hiX),
    translateY: Math.min(Math.max(translateY, loY), hiY),
  };
}
