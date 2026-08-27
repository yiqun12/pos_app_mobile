import { SEAT_GRID_LINE_COLOR, SEAT_GRID_SIZE } from "@/lib/pos/seatLayout";
import React, { useMemo } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

interface SeatCanvasGridProps {
  width: number;
  height: number;
}

function buildGridPath(width: number, height: number): string {
  const segments: string[] = [];

  for (let x = 0; x <= width; x += SEAT_GRID_SIZE) {
    segments.push(`M${x} 0 L${x} ${height}`);
  }

  for (let y = 0; y <= height; y += SEAT_GRID_SIZE) {
    segments.push(`M0 ${y} L${width} ${y}`);
  }

  return segments.join(" ");
}

/** Legacy fixed-size grid (prefer SeatWorldGrid for production). */
export const SeatCanvasGrid = React.memo(function SeatCanvasGrid({
  width,
  height,
}: SeatCanvasGridProps) {
  const safeWidth = Math.min(Math.max(width, 0), 600);
  const safeHeight = Math.min(Math.max(height, 0), 600);
  const path = useMemo(
    () => buildGridPath(safeWidth, safeHeight),
    [safeWidth, safeHeight]
  );

  if (safeWidth <= 0 || safeHeight <= 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={{ width: safeWidth, height: safeHeight }}>
      <Svg width={safeWidth} height={safeHeight}>
        <Path
          d={path}
          stroke={SEAT_GRID_LINE_COLOR}
          strokeWidth={1}
          fill="none"
        />
      </Svg>
    </View>
  );
});
