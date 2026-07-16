import { BottomTabTokens } from "@/constants/theme";

/** Matches seats canvas `m-4` margin from screen edges. */
const CANVAS_SCREEN_MARGIN = 16;
/** Matches seats zoom controls `bottom-3` / `right-3`. */
const ZOOM_CONTROL_INSET = 12;
/** Matches zoom `+` / `-` button stack gap. */
const ZOOM_STACK_GAP = 8;
/** Space between AI FAB bottom and the zoom `+` button top. */
export const FAB_ABOVE_PLUS_GAP = 50;

export const AI_FAB_SIZE = 56;

export type FabAnchorInput = {
  screenWidth: number;
  screenHeight: number;
  insetsBottom: number;
  insetsTop?: number;
  isTablet: boolean;
};

export type FabDragBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export const AI_FAB_POSITION_STORAGE_KEY = "ai_chat_fab_position";
export const FAB_SCREEN_MARGIN = 20;

export function getFabDragBounds({
  screenWidth,
  screenHeight,
  insetsBottom,
  insetsTop = 0,
  isTablet,
}: FabAnchorInput): FabDragBounds {
  const tabSizeKey = isTablet ? "tablet" : "phone";
  const tabTokens = BottomTabTokens[tabSizeKey];
  const tabBarBottomInset = Math.max(insetsBottom, tabSizeKey === "phone" ? 8 : 0);
  const tabBarTotal = tabTokens.barHeight + tabBarBottomInset;

  return {
    minX: FAB_SCREEN_MARGIN,
    maxX: Math.max(FAB_SCREEN_MARGIN, screenWidth - AI_FAB_SIZE - FAB_SCREEN_MARGIN),
    minY: insetsTop + FAB_SCREEN_MARGIN,
    maxY: Math.max(
      insetsTop + FAB_SCREEN_MARGIN,
      screenHeight - tabBarTotal - AI_FAB_SIZE - FAB_SCREEN_MARGIN
    ),
  };
}

export function clampFabPosition(
  x: number,
  y: number,
  bounds: FabDragBounds
): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(y, bounds.minY), bounds.maxY),
  };
}

/** Default AI FAB position: right side, slightly above seats zoom "+". */
export function getAiFabAnchorPosition({
  screenWidth,
  screenHeight,
  insetsBottom,
  isTablet,
}: FabAnchorInput): { x: number; y: number } {
  const tabSizeKey = isTablet ? "tablet" : "phone";
  const tabTokens = BottomTabTokens[tabSizeKey];
  const tabBarBottomInset = Math.max(insetsBottom, tabSizeKey === "phone" ? 8 : 0);
  const tabBarTotal = tabTokens.barHeight + tabBarBottomInset;

  const zoomBtnSize = isTablet ? 48 : 44;
  const zoomSmallBtnSize = zoomBtnSize - 8;

  const plusTopFromScreenBottom =
    tabBarTotal +
    CANVAS_SCREEN_MARGIN +
    ZOOM_CONTROL_INSET +
    zoomSmallBtnSize +
    ZOOM_STACK_GAP +
    zoomBtnSize;

  const fabBottomFromScreenBottom = plusTopFromScreenBottom + FAB_ABOVE_PLUS_GAP;

  return {
    x: screenWidth - CANVAS_SCREEN_MARGIN - ZOOM_CONTROL_INSET - AI_FAB_SIZE,
    y: screenHeight - fabBottomFromScreenBottom - AI_FAB_SIZE,
  };
}
