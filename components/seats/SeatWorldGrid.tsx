import {
  chunkWorldOrigin,
  chunkSetKey,
  getVisibleGridChunks,
  type GridChunkCoord,
} from "@/lib/pos/seatGridChunks";
import React, {
  forwardRef,
  startTransition,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { InteractionManager, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { SeatGridChunk } from "./SeatGridChunk";

export type SeatWorldGridHandle = {
  refresh: () => void;
};

type SeatWorldGridProps = {
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  translateX: SharedValue<number>;
  translateY: SharedValue<number>;
  scale: SharedValue<number>;
  onLoadingChange?: (loading: boolean) => void;
};

function chunkKey(coord: GridChunkCoord): string {
  return `${coord.cx},${coord.cy}`;
}

export const SeatWorldGrid = React.memo(
  forwardRef<SeatWorldGridHandle, SeatWorldGridProps>(function SeatWorldGrid(
    {
      viewportWidth,
      viewportHeight,
      canvasWidth,
      canvasHeight,
      translateX,
      translateY,
      scale,
      onLoadingChange,
    },
    ref
  ) {
    const [chunks, setChunks] = useState<GridChunkCoord[]>(() =>
      getVisibleGridChunks(
        viewportWidth,
        viewportHeight,
        0,
        0,
        1,
        canvasWidth,
        canvasHeight
      )
    );

    const chunksRef = useRef(chunks);
    chunksRef.current = chunks;

    const onLoadingChangeRef = useRef(onLoadingChange);
    onLoadingChangeRef.current = onLoadingChange;

    const loadingInteractionRef = useRef<{ cancel: () => void } | null>(null);

    const clearLoadingWait = useCallback(() => {
      loadingInteractionRef.current?.cancel();
      loadingInteractionRef.current = null;
    }, []);

    const finishLoading = useCallback(() => {
      onLoadingChangeRef.current?.(false);
    }, []);

    const refreshChunks = useCallback(
      (tx: number, ty: number, s: number) => {
        const next = getVisibleGridChunks(
          viewportWidth,
          viewportHeight,
          tx,
          ty,
          s,
          canvasWidth,
          canvasHeight
        );

        if (chunkSetKey(chunksRef.current) === chunkSetKey(next)) {
          finishLoading();
          return;
        }

        clearLoadingWait();
        onLoadingChangeRef.current?.(true);

        startTransition(() => {
          chunksRef.current = next;
          setChunks(next);
        });

        loadingInteractionRef.current = InteractionManager.runAfterInteractions(() => {
          requestAnimationFrame(() => {
            finishLoading();
          });
        });
      },
      [
        canvasHeight,
        canvasWidth,
        clearLoadingWait,
        finishLoading,
        viewportHeight,
        viewportWidth,
      ]
    );

    useImperativeHandle(
      ref,
      () => ({
        refresh: () => refreshChunks(translateX.value, translateY.value, scale.value),
      }),
      [refreshChunks, scale, translateX, translateY]
    );

    useEffect(() => {
      refreshChunks(translateX.value, translateY.value, scale.value);
    }, [canvasHeight, canvasWidth, refreshChunks, viewportHeight, viewportWidth]);

    useEffect(() => clearLoadingWait, [clearLoadingWait]);

    if (viewportWidth <= 0 || viewportHeight <= 0) {
      return null;
    }

    return (
      <>
        {chunks.map((coord) => {
          const origin = chunkWorldOrigin(coord);
          return (
            <View
              key={chunkKey(coord)}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: origin.x,
                top: origin.y,
              }}
            >
              <SeatGridChunk />
            </View>
          );
        })}
      </>
    );
  })
);
