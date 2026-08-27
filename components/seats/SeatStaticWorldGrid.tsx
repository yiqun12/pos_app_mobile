import {
  SEAT_GRID_LINE_COLOR,
  SEAT_MAP_HEIGHT,
  SEAT_MAP_WIDTH,
  SEAT_WORLD_GRID_PATH,
} from "@/lib/pos/seatLayout";
import React from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

/** Fixed-size floor grid (1200×900). Pans with GPU transform; no dynamic loading. */
export const SeatStaticWorldGrid = React.memo(function SeatStaticWorldGrid() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: SEAT_MAP_WIDTH,
        height: SEAT_MAP_HEIGHT,
      }}
    >
      <Svg width={SEAT_MAP_WIDTH} height={SEAT_MAP_HEIGHT}>
        <Path
          d={SEAT_WORLD_GRID_PATH}
          stroke={SEAT_GRID_LINE_COLOR}
          strokeWidth={1}
          fill="none"
        />
      </Svg>
    </View>
  );
});
