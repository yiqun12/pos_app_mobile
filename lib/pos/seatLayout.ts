import type { RawSeatLayout } from "@/lib/firestore/raw-types";
import type { Seat, SeatLayout } from "@/lib/firestore/types";

/** Matches eatifyPos seat.html grid (30px cells, 15px snap). */
export const SEAT_GRID_SIZE = 30;
export const SEAT_GRID_SNAP = SEAT_GRID_SIZE / 2;
export const SEAT_CANVAS_BACKGROUND = "#f8f8f8";
export const SEAT_GRID_LINE_COLOR = "#ebebeb";
/** Fixed floor-plan bounds for this app version (expand later via map settings). */
export const SEAT_MAP_WIDTH = 1200;
export const SEAT_MAP_HEIGHT = 900;

function buildWorldGridPath(width: number, height: number): string {
  const segments: string[] = [];
  for (let x = 0; x <= width; x += SEAT_GRID_SIZE) {
    segments.push(`M${x} 0 L${x} ${height}`);
  }
  for (let y = 0; y <= height; y += SEAT_GRID_SIZE) {
    segments.push(`M0 ${y} L${width} ${y}`);
  }
  return segments.join(" ");
}

export const SEAT_WORLD_GRID_PATH = buildWorldGridPath(
  SEAT_MAP_WIDTH,
  SEAT_MAP_HEIGHT
);
export const SEAT_MIN_TABLE_SIZE = SEAT_GRID_SIZE;
export const SEAT_MAX_TABLE_SIZE = 240;

export function snapToSeatGrid(value: number): number {
  "worklet";
  return Math.round(value / SEAT_GRID_SNAP) * SEAT_GRID_SNAP;
}

export function snapSeatPosition(x: number, y: number): { x: number; y: number } {
  return {
    x: snapToSeatGrid(x),
    y: snapToSeatGrid(y),
  };
}

export function getSeatCanvasSize(
  _viewportWidth?: number,
  _viewportHeight?: number
): {
  width: number;
  height: number;
} {
  return {
    width: SEAT_MAP_WIDTH,
    height: SEAT_MAP_HEIGHT,
  };
}

/** Keep the viewport inside the fixed map while panning/zooming (JS thread). */
export function clampCanvasTransform(
  translateX: number,
  translateY: number,
  scale: number,
  viewportWidth: number,
  viewportHeight: number,
  mapWidth: number = SEAT_MAP_WIDTH,
  mapHeight: number = SEAT_MAP_HEIGHT
): { translateX: number; translateY: number } {
  if (viewportWidth <= 0 || viewportHeight <= 0 || scale <= 0) {
    return { translateX, translateY };
  }

  const halfMapW = mapWidth / 2;
  const halfMapH = mapHeight / 2;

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

/** Screen-space grid lines for an infinite world grid (viewport-fixed, transform-aware). */
export function computeViewportGridLines(
  viewportWidth: number,
  viewportHeight: number,
  translateX: number,
  translateY: number,
  scale: number,
  canvasWidth: number,
  canvasHeight: number,
  gridSize: number = SEAT_GRID_SIZE
): { vertical: number[]; horizontal: number[] } {
  if (
    viewportWidth <= 0 ||
    viewportHeight <= 0 ||
    canvasWidth <= 0 ||
    canvasHeight <= 0 ||
    scale <= 0
  ) {
    return { vertical: [], horizontal: [] };
  }

  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  const worldXFromScreen = (screenX: number) => cx + (screenX - translateX - cx) / scale;
  const worldYFromScreen = (screenY: number) => cy + (screenY - translateY - cy) / scale;
  const screenXFromWorld = (worldX: number) => translateX + cx + (worldX - cx) * scale;
  const screenYFromWorld = (worldY: number) => translateY + cy + (worldY - cy) * scale;

  const worldLeft = worldXFromScreen(0);
  const worldRight = worldXFromScreen(viewportWidth);
  const worldTop = worldYFromScreen(0);
  const worldBottom = worldYFromScreen(viewportHeight);

  const minWorldX = Math.min(worldLeft, worldRight);
  const maxWorldX = Math.max(worldLeft, worldRight);
  const minWorldY = Math.min(worldTop, worldBottom);
  const maxWorldY = Math.max(worldTop, worldBottom);

  const vertical: number[] = [];
  const startWorldX = Math.floor(minWorldX / gridSize) * gridSize;
  for (let worldX = startWorldX; worldX <= maxWorldX + gridSize; worldX += gridSize) {
    const screenX = screenXFromWorld(worldX);
    if (screenX >= -gridSize && screenX <= viewportWidth + gridSize) {
      vertical.push(screenX);
    }
  }

  const horizontal: number[] = [];
  const startWorldY = Math.floor(minWorldY / gridSize) * gridSize;
  for (let worldY = startWorldY; worldY <= maxWorldY + gridSize; worldY += gridSize) {
    const screenY = screenYFromWorld(worldY);
    if (screenY >= -gridSize && screenY <= viewportHeight + gridSize) {
      horizontal.push(screenY);
    }
  }

  return { vertical, horizontal };
}

/** Convert the viewport center to a point on the 1200×900 seat canvas. */
export function canvasPointFromViewportCenter(
  viewportWidth: number,
  viewportHeight: number,
  translateX: number,
  translateY: number,
  scale: number,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  if (viewportWidth <= 0 || viewportHeight <= 0 || scale <= 0) {
    return { x: canvasWidth / 2, y: canvasHeight / 2 };
  }
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  return {
    x: cx + (viewportWidth / 2 - translateX - cx) / scale,
    y: cy + (viewportHeight / 2 - translateY - cy) / scale,
  };
}

/** Convert a canvas point to viewport/screen coordinates. */
export function canvasPointToViewport(
  canvasX: number,
  canvasY: number,
  translateX: number,
  translateY: number,
  scale: number,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  return {
    x: translateX + cx + (canvasX - cx) * scale,
    y: translateY + cy + (canvasY - cy) * scale,
  };
}

export function isSeatVisibleInViewport({
  seatX,
  seatY,
  seatWidth,
  seatHeight,
  translateX,
  translateY,
  scale,
  viewportWidth,
  viewportHeight,
  canvasWidth,
  canvasHeight,
  margin = 24,
}: {
  seatX: number;
  seatY: number;
  seatWidth: number;
  seatHeight: number;
  translateX: number;
  translateY: number;
  scale: number;
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  margin?: number;
}): boolean {
  if (viewportWidth <= 0 || viewportHeight <= 0 || scale <= 0) return false;
  const center = canvasPointToViewport(
    seatX + seatWidth / 2,
    seatY + seatHeight / 2,
    translateX,
    translateY,
    scale,
    canvasWidth,
    canvasHeight
  );
  return (
    center.x >= margin &&
    center.x <= viewportWidth - margin &&
    center.y >= margin &&
    center.y <= viewportHeight - margin
  );
}

export function generateSeatId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function serializeSeatLayout(layout: SeatLayout): RawSeatLayout {
  return {
    table: layout.tables.map((seat) => {
      const base = {
        id: seat.id,
        tableName: seat.name,
        left: Math.round(seat.x),
        top: Math.round(seat.y),
        scaleX: 1,
        scaleY: 1,
        snapAngle: 45,
        angle: 0,
      };

      if (seat.type === "circle") {
        return {
          ...base,
          type: "circle" as const,
          radius: seat.radius ?? 30,
        };
      }

      return {
        ...base,
        type: "rect" as const,
        width: seat.width,
        height: seat.height,
      };
    }),
    chair: [],
    wall: [],
  };
}

export function stripSeatForEditing(seat: Seat): Seat {
  const { status: _status, itemCount: _itemCount, ...rest } = seat;
  return { ...rest };
}

export function defaultPlacement(index: number): { x: number; y: number } {
  const rawX = 30 + (index % 5) * 70;
  const rawY = 30 + Math.floor(index / 5) * 70;
  return snapSeatPosition(rawX, rawY);
}

const DEFAULT_SEAT_SIZE = 60;
const SEAT_PLACEMENT_GAP = 12;
const SEAT_PLACEMENT_STEP = 70;

type PlacementSeat = {
  id?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
};

function getSeatBox(seat: PlacementSeat): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  return {
    x: seat.x,
    y: seat.y,
    width: seat.width ?? DEFAULT_SEAT_SIZE,
    height: seat.height ?? DEFAULT_SEAT_SIZE,
  };
}

function seatBoxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  gap: number
): boolean {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

/** Place a new table in the nearest open grid slot without overlapping existing tables. */
export function findNonOverlappingPlacement(
  existingSeats: PlacementSeat[],
  newSeatSize: { width: number; height: number },
  canvasWidth: number,
  canvasHeight: number,
  referenceSeatId?: string | null,
  preferredCenter?: { x: number; y: number } | null
): { x: number; y: number } {
  const overlapsAny = (x: number, y: number) => {
    const candidate = { x, y, ...newSeatSize };
    return existingSeats.some((seat) =>
      seatBoxesOverlap(candidate, getSeatBox(seat), SEAT_PLACEMENT_GAP)
    );
  };

  const fallback = snapSeatPosition(
    Math.max(0, Math.min(canvasWidth - newSeatSize.width, 30)),
    Math.max(0, Math.min(canvasHeight - newSeatSize.height, 30))
  );

  if (existingSeats.length === 0 && !preferredCenter) {
    return fallback;
  }

  let refCenterX: number;
  let refCenterY: number;

  if (preferredCenter) {
    refCenterX = preferredCenter.x;
    refCenterY = preferredCenter.y;
  } else {
    const referenceSeat =
      (referenceSeatId
        ? existingSeats.find((seat) => seat.id === referenceSeatId)
        : null) ??
      existingSeats.reduce((closest, seat) => {
        const box = getSeatBox(seat);
        const closestBox = getSeatBox(closest);
        const seatScore = box.x + box.y;
        const closestScore = closestBox.x + closestBox.y;
        return seatScore < closestScore ? seat : closest;
      });

    const refBox = getSeatBox(referenceSeat);
    refCenterX = refBox.x + refBox.width / 2;
    refCenterY = refBox.y + refBox.height / 2;
  }

  const candidates: { x: number; y: number; dist: number }[] = [];

  for (let ring = 0; ring <= 36; ring += 1) {
    for (let dx = -ring; dx <= ring; dx += 1) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        if (ring > 0 && Math.abs(dx) !== ring && Math.abs(dy) !== ring) continue;

        const rawX =
          refCenterX - newSeatSize.width / 2 + dx * SEAT_PLACEMENT_STEP;
        const rawY =
          refCenterY - newSeatSize.height / 2 + dy * SEAT_PLACEMENT_STEP;
        const { x, y } = snapSeatPosition(rawX, rawY);

        if (
          x < 0 ||
          y < 0 ||
          x + newSeatSize.width > canvasWidth ||
          y + newSeatSize.height > canvasHeight
        ) {
          continue;
        }

        if (overlapsAny(x, y)) continue;

        const centerX = x + newSeatSize.width / 2;
        const centerY = y + newSeatSize.height / 2;
        candidates.push({
          x,
          y,
          dist: Math.hypot(centerX - refCenterX, centerY - refCenterY),
        });
      }
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.dist - b.dist);
      return { x: candidates[0].x, y: candidates[0].y };
    }
  }

  return defaultPlacement(existingSeats.length);
}

type CanvasZoomAtPointInput = {
  anchorX: number;
  anchorY: number;
  currentScale: number;
  nextScale: number;
  currentTranslateX: number;
  currentTranslateY: number;
  canvasWidth: number;
  canvasHeight: number;
  viewportWidth: number;
  viewportHeight: number;
};

/** Zoom in/out while keeping a canvas anchor point fixed on screen. */
export function computeCanvasZoomAtPoint({
  anchorX,
  anchorY,
  currentScale,
  nextScale,
  currentTranslateX,
  currentTranslateY,
  canvasWidth,
  canvasHeight,
  viewportWidth,
  viewportHeight,
}: CanvasZoomAtPointInput): {
  translateX: number;
  translateY: number;
  scale: number;
} {
  const halfCanvasW = canvasWidth / 2;
  const halfCanvasH = canvasHeight / 2;

  let translateX =
    currentTranslateX + (currentScale - nextScale) * (anchorX - halfCanvasW);
  let translateY =
    currentTranslateY + (currentScale - nextScale) * (anchorY - halfCanvasH);

  const clamped = clampCanvasTransform(
    translateX,
    translateY,
    nextScale,
    viewportWidth,
    viewportHeight,
    canvasWidth,
    canvasHeight
  );

  return { ...clamped, scale: nextScale };
}

type CanvasFocusInput = {
  seatX: number;
  seatY: number;
  seatWidth: number;
  seatHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  targetScale?: number;
};

/** Pan/zoom the seat canvas so a table appears centered in the viewport. */
export function computeCanvasFocusTransform({
  seatX,
  seatY,
  seatWidth,
  seatHeight,
  viewportWidth,
  viewportHeight,
  canvasWidth,
  canvasHeight,
  targetScale = 1.25,
}: CanvasFocusInput): { translateX: number; translateY: number; scale: number } {
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return { translateX: 0, translateY: 0, scale: 1 };
  }

  const scale = Math.min(Math.max(targetScale, 0.5), 3);
  const seatCenterX = seatX + seatWidth / 2;
  const seatCenterY = seatY + seatHeight / 2;
  const halfCanvasW = canvasWidth / 2;
  const halfCanvasH = canvasHeight / 2;

  // React Native applies scale around the canvas view center (not top-left).
  let translateX =
    viewportWidth / 2 - scale * seatCenterX + halfCanvasW * (scale - 1);
  let translateY =
    viewportHeight / 2 - scale * seatCenterY + halfCanvasH * (scale - 1);

  const clamped = clampCanvasTransform(
    translateX,
    translateY,
    scale,
    viewportWidth,
    viewportHeight,
    canvasWidth,
    canvasHeight
  );

  return { ...clamped, scale };
}
