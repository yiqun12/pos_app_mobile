import { SEAT_GRID_CHUNK_PATH, SEAT_GRID_CHUNK_SIZE } from "@/lib/pos/seatGridChunks";
import { SEAT_GRID_LINE_COLOR } from "@/lib/pos/seatLayout";
import React from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

/** Single 600×600 grid tile — path is module-cached, reused for every chunk. */
export const SeatGridChunk = React.memo(function SeatGridChunk() {
  return (
    <View
      pointerEvents="none"
      style={{ width: SEAT_GRID_CHUNK_SIZE, height: SEAT_GRID_CHUNK_SIZE }}
    >
      <Svg width={SEAT_GRID_CHUNK_SIZE} height={SEAT_GRID_CHUNK_SIZE}>
        <Path
          d={SEAT_GRID_CHUNK_PATH}
          stroke={SEAT_GRID_LINE_COLOR}
          strokeWidth={1}
          fill="none"
        />
      </Svg>
    </View>
  );
});
