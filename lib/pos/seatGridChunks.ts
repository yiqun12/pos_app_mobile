import { SEAT_GRID_SIZE } from "@/lib/pos/seatLayout";

/** One chunk = 20×20 cells (600×600 px). Loaded on demand like map tiles. */
export const SEAT_GRID_CHUNK_SIZE = 600;
export const SEAT_GRID_CHUNK_PADDING = 1;
/** Enough for tablet at min zoom with 1-chunk padding on all sides. */
export const SEAT_GRID_MAX_MOUNTED_CHUNKS = 36;

export type GridChunkCoord = { cx: number; cy: number };

function buildChunkPath(size: number): string {
  const segments: string[] = [];
  for (let x = 0; x <= size; x += SEAT_GRID_SIZE) {
    segments.push(`M${x} 0 L${x} ${size}`);
  }
  for (let y = 0; y <= size; y += SEAT_GRID_SIZE) {
    segments.push(`M0 ${y} L${size} ${y}`);
  }
  return segments.join(" ");
}

/** Shared path for every chunk (same geometry, different world position). */
export const SEAT_GRID_CHUNK_PATH = buildChunkPath(SEAT_GRID_CHUNK_SIZE);

function worldBoundsFromTransform(
  viewportWidth: number,
  viewportHeight: number,
  translateX: number,
  translateY: number,
  scale: number,
  canvasWidth: number,
  canvasHeight: number
) {
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  const worldXFromScreen = (screenX: number) =>
    cx + (screenX - translateX - cx) / scale;
  const worldYFromScreen = (screenY: number) =>
    cy + (screenY - translateY - cy) / scale;

  const left = worldXFromScreen(0);
  const right = worldXFromScreen(viewportWidth);
  const top = worldYFromScreen(0);
  const bottom = worldYFromScreen(viewportHeight);

  return {
    left: Math.min(left, right),
    right: Math.max(left, right),
    top: Math.min(top, bottom),
    bottom: Math.max(top, bottom),
  };
}

function chunkCoordKey(coord: GridChunkCoord): string {
  return `${coord.cx},${coord.cy}`;
}

function collectChunksInRange(
  minCx: number,
  maxCx: number,
  minCy: number,
  maxCy: number
): GridChunkCoord[] {
  const chunks: GridChunkCoord[] = [];
  for (let cx = minCx; cx <= maxCx; cx += 1) {
    for (let cy = minCy; cy <= maxCy; cy += 1) {
      chunks.push({ cx, cy });
    }
  }
  return chunks;
}

function sortChunksByViewportCenter(
  chunks: GridChunkCoord[],
  bounds: { left: number; right: number; top: number; bottom: number }
): GridChunkCoord[] {
  const centerCx = Math.floor(
    (bounds.left + bounds.right) / 2 / SEAT_GRID_CHUNK_SIZE
  );
  const centerCy = Math.floor(
    (bounds.top + bounds.bottom) / 2 / SEAT_GRID_CHUNK_SIZE
  );

  return [...chunks].sort((a, b) => {
    const distA = Math.hypot(a.cx - centerCx, a.cy - centerCy);
    const distB = Math.hypot(b.cx - centerCx, b.cy - centerCy);
    return distA - distB;
  });
}

export function getVisibleGridChunks(
  viewportWidth: number,
  viewportHeight: number,
  translateX: number,
  translateY: number,
  scale: number,
  canvasWidth: number,
  canvasHeight: number
): GridChunkCoord[] {
  if (
    viewportWidth <= 0 ||
    viewportHeight <= 0 ||
    canvasWidth <= 0 ||
    canvasHeight <= 0 ||
    scale <= 0
  ) {
    return [{ cx: 0, cy: 0 }];
  }

  const bounds = worldBoundsFromTransform(
    viewportWidth,
    viewportHeight,
    translateX,
    translateY,
    scale,
    canvasWidth,
    canvasHeight
  );

  const minViewportCx = Math.floor(bounds.left / SEAT_GRID_CHUNK_SIZE);
  const maxViewportCx = Math.floor(bounds.right / SEAT_GRID_CHUNK_SIZE);
  const minViewportCy = Math.floor(bounds.top / SEAT_GRID_CHUNK_SIZE);
  const maxViewportCy = Math.floor(bounds.bottom / SEAT_GRID_CHUNK_SIZE);

  const required = collectChunksInRange(
    minViewportCx,
    maxViewportCx,
    minViewportCy,
    maxViewportCy
  );

  const pad = SEAT_GRID_CHUNK_PADDING;
  const padded = collectChunksInRange(
    minViewportCx - pad,
    maxViewportCx + pad,
    minViewportCy - pad,
    maxViewportCy + pad
  );

  if (padded.length <= SEAT_GRID_MAX_MOUNTED_CHUNKS) {
    return sortChunksByViewportCenter(padded, bounds);
  }

  const requiredKeys = new Set(required.map(chunkCoordKey));
  const optional = sortChunksByViewportCenter(
    padded.filter((coord) => !requiredKeys.has(chunkCoordKey(coord))),
    bounds
  );
  const optionalSlots = Math.max(0, SEAT_GRID_MAX_MOUNTED_CHUNKS - required.length);

  return [...required, ...optional.slice(0, optionalSlots)];
}

export function chunkWorldOrigin(coord: GridChunkCoord): { x: number; y: number } {
  return {
    x: coord.cx * SEAT_GRID_CHUNK_SIZE,
    y: coord.cy * SEAT_GRID_CHUNK_SIZE,
  };
}

export function chunkSetKey(chunks: GridChunkCoord[]): string {
  return chunks
    .map(chunkCoordKey)
    .sort()
    .join("|");
}
