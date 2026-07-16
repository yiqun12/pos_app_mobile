import type { RawSeatLayout } from "@/lib/firestore/raw-types";
import type { Seat, SeatLayout } from "@/lib/firestore/types";

/** Matches eatifyPos seat.html grid (30px cells, 15px snap). */
export const SEAT_GRID_SIZE = 30;
export const SEAT_GRID_SNAP = SEAT_GRID_SIZE / 2;
export const SEAT_CANVAS_BACKGROUND = "#f8f8f8";
export const SEAT_GRID_LINE_COLOR = "#ebebeb";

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

export function getSeatCanvasSize(viewportWidth: number, viewportHeight: number): {
  width: number;
  height: number;
} {
  return {
    width: Math.max(viewportWidth * 3, 1800),
    height: Math.max(viewportHeight * 3, 1800),
  };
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
  referenceSeatId?: string | null
): { x: number; y: number } {
  const overlapsAny = (x: number, y: number) => {
    const candidate = { x, y, ...newSeatSize };
    return existingSeats.some((seat) =>
      seatBoxesOverlap(candidate, getSeatBox(seat), SEAT_PLACEMENT_GAP)
    );
  };

  const inBounds = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x + newSeatSize.width <= canvasWidth &&
    y + newSeatSize.height <= canvasHeight;

  if (existingSeats.length === 0) {
    return snapSeatPosition(30, 30);
  }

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
  const refCenterX = refBox.x + refBox.width / 2;
  const refCenterY = refBox.y + refBox.height / 2;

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

        if (!inBounds(x, y) || overlapsAny(x, y)) continue;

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

  for (let y = 30; y + newSeatSize.height <= canvasHeight; y += SEAT_GRID_SNAP) {
    for (let x = 30; x + newSeatSize.width <= canvasWidth; x += SEAT_GRID_SNAP) {
      const snapped = snapSeatPosition(x, y);
      if (!overlapsAny(snapped.x, snapped.y)) return snapped;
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

  const minTranslateX = viewportWidth - halfCanvasW * (1 + nextScale);
  const maxTranslateX = -halfCanvasW * (1 - nextScale);
  const minTranslateY = viewportHeight - halfCanvasH * (1 + nextScale);
  const maxTranslateY = -halfCanvasH * (1 - nextScale);

  translateX = Math.max(minTranslateX, Math.min(maxTranslateX, translateX));
  translateY = Math.max(minTranslateY, Math.min(maxTranslateY, translateY));

  return { translateX, translateY, scale: nextScale };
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

  const minTranslateX = viewportWidth - halfCanvasW * (1 + scale);
  const maxTranslateX = -halfCanvasW * (1 - scale);
  const minTranslateY = viewportHeight - halfCanvasH * (1 + scale);
  const maxTranslateY = -halfCanvasH * (1 - scale);

  translateX = Math.max(minTranslateX, Math.min(maxTranslateX, translateX));
  translateY = Math.max(minTranslateY, Math.min(maxTranslateY, translateY));

  return { translateX, translateY, scale };
}
