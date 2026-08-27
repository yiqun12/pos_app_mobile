import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import type { Seat } from "@/lib/firestore/types";
import { snapToSeatGrid } from "@/lib/pos/seatLayout";
import React, { useEffect, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

interface EditableSeatProps {
  seat: Seat;
  isSelected: boolean;
  onUpdatePosition: (id: string, x: number, y: number) => void;
  onUpdateSize: (
    id: string,
    size: { width: number; height: number; radius?: number }
  ) => void;
  onSelect: (id: string) => void;
  canvasScale: SharedValue<number>;
  isSeatDragging: SharedValue<boolean>;
}

function clampSeatPosition(x: number, y: number, seatWidth: number, seatHeight: number) {
  "worklet";
  const mapWidth = 1200;
  const mapHeight = 900;
  const maxX = Math.max(0, mapWidth - seatWidth);
  const maxY = Math.max(0, mapHeight - seatHeight);
  return {
    x: snapToSeatGrid(Math.min(Math.max(x, 0), maxX)),
    y: snapToSeatGrid(Math.min(Math.max(y, 0), maxY)),
  };
}

function clampSeatSize(value: number) {
  "worklet";
  const snapped = snapToSeatGrid(value);
  return Math.max(30, Math.min(240, snapped));
}

export const EditableSeat = React.memo(function EditableSeat({
  seat,
  isSelected,
  onUpdatePosition,
  onUpdateSize,
  onSelect,
  canvasScale,
  isSeatDragging,
}: EditableSeatProps) {
  const responsive = useResponsiveLayout();
  const seatWidth = seat.width || responsive.seatSize;
  const seatHeight = seat.height || responsive.seatSize;
  const isCircle = seat.type === "circle";

  const translateX = useSharedValue(seat.x);
  const translateY = useSharedValue(seat.y);
  const boxWidth = useSharedValue(seatWidth);
  const boxHeight = useSharedValue(seatHeight);
  const isDragging = useSharedValue(false);
  const isResizing = useSharedValue(false);
  const dragScale = useSharedValue(1);
  const startX = useSharedValue(seat.x);
  const startY = useSharedValue(seat.y);
  const startWidth = useSharedValue(seatWidth);
  const startHeight = useSharedValue(seatHeight);

  const onSelectRef = useRef(onSelect);
  const onUpdatePositionRef = useRef(onUpdatePosition);
  const onUpdateSizeRef = useRef(onUpdateSize);
  const seatIdRef = useRef(seat.id);
  const isSelectedRef = useRef(isSelected);
  const isCircleRef = useRef(isCircle);

  onSelectRef.current = onSelect;
  onUpdatePositionRef.current = onUpdatePosition;
  onUpdateSizeRef.current = onUpdateSize;
  seatIdRef.current = seat.id;
  isSelectedRef.current = isSelected;
  isCircleRef.current = isCircle;

  useEffect(() => {
    if (isDragging.value || isResizing.value) return;

    translateX.value = seat.x;
    translateY.value = seat.y;
    boxWidth.value = seatWidth;
    boxHeight.value = seatHeight;
    startX.value = seat.x;
    startY.value = seat.y;
    startWidth.value = seatWidth;
    startHeight.value = seatHeight;
  }, [seat.x, seat.y, seatWidth, seatHeight]);

  const minSide = Math.min(seatWidth, seatHeight);
  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);
  const nameFontSize = Math.round(clamp(minSide * 0.34, 12, responsive.isTablet ? 20 : 18));
  const nameLineHeight = Math.round(nameFontSize * 1.12);

  const moveGesture = useMemo(() => {
    const pan = Gesture.Pan()
      .maxPointers(1)
      .activateAfterLongPress(300)
      .minDistance(0)
      .onStart(() => {
        isDragging.value = true;
        isSeatDragging.value = true;
        dragScale.value = withSpring(1.06);
        startX.value = translateX.value;
        startY.value = translateY.value;
        if (!isSelectedRef.current) {
          runOnJS(onSelectRef.current)(seatIdRef.current);
        }
      })
      .onUpdate((event) => {
        const scaleFactor = canvasScale.value > 0 ? canvasScale.value : 1;
        const snapped = clampSeatPosition(
          startX.value + (event.translationX ?? 0) / scaleFactor,
          startY.value + (event.translationY ?? 0) / scaleFactor,
          boxWidth.value,
          boxHeight.value
        );
        translateX.value = snapped.x;
        translateY.value = snapped.y;
      })
      .onEnd(() => {
        isDragging.value = false;
        isSeatDragging.value = false;
        dragScale.value = withSpring(1);
        runOnJS(onUpdatePositionRef.current)(
          seatIdRef.current,
          translateX.value,
          translateY.value
        );
      })
      .onFinalize(() => {
        isDragging.value = false;
        isSeatDragging.value = false;
      });

    const tap = Gesture.Tap()
      .maxDuration(200)
      .maxDistance(10)
      .onEnd(() => {
        runOnJS(onSelectRef.current)(seatIdRef.current);
      });

    return Gesture.Exclusive(pan, tap);
  }, [canvasScale, dragScale, isDragging, isResizing, isSeatDragging, startX, startY, translateX, translateY]);

  const resizeGesture = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .minDistance(0)
        .onStart(() => {
          isResizing.value = true;
          isSeatDragging.value = true;
          startWidth.value = boxWidth.value;
          startHeight.value = boxHeight.value;
        })
        .onUpdate((event) => {
          const scaleFactor = canvasScale.value > 0 ? canvasScale.value : 1;
          const deltaX = (event.translationX ?? 0) / scaleFactor;
          const deltaY = (event.translationY ?? 0) / scaleFactor;

          if (isCircleRef.current) {
            const delta = Math.max(deltaX, deltaY);
            const nextSize = clampSeatSize(startWidth.value + delta);
            boxWidth.value = nextSize;
            boxHeight.value = nextSize;
            return;
          }

          boxWidth.value = clampSeatSize(startWidth.value + deltaX);
          boxHeight.value = clampSeatSize(startHeight.value + deltaY);
        })
        .onEnd(() => {
          isResizing.value = false;
          isSeatDragging.value = false;
          const width = boxWidth.value;
          const height = boxHeight.value;
          runOnJS(onUpdateSizeRef.current)(seatIdRef.current, {
            width,
            height,
            radius: isCircleRef.current ? width / 2 : undefined,
          });
        })
        .onFinalize(() => {
          isResizing.value = false;
          isSeatDragging.value = false;
        }),
    [boxHeight, boxWidth, canvasScale, isResizing, isSeatDragging, startHeight, startWidth]
  );

  const animatedStyle = useAnimatedStyle(() => ({
    left: translateX.value,
    top: translateY.value,
    width: boxWidth.value,
    height: boxHeight.value,
    transform: [{ scale: dragScale.value }],
    zIndex: isDragging.value || isResizing.value || isSelected ? 100 : 1,
    opacity: isDragging.value || isResizing.value ? 0.9 : 1,
  }));

  const rectBorderRadius = responsive.seatBorderRadius;

  const animatedBorderRadius = useAnimatedStyle(() => {
    const side = Math.min(boxWidth.value, boxHeight.value);
    return {
      borderRadius: isCircle ? side / 2 : rectBorderRadius,
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: seat.x,
          top: seat.y,
          width: seatWidth,
          height: seatHeight,
        },
        animatedStyle,
      ]}
    >
      <GestureDetector gesture={moveGesture}>
        <Animated.View
          style={[
            {
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: isSelected ? 3 : 1,
              backgroundColor: "rgba(150, 111, 51, 0.85)",
              borderColor: isSelected ? "#6699FF" : "#805c28",
            },
            animatedBorderRadius,
          ]}
          className="shadow-sm"
        >
          <Text
            style={{
              fontSize: nameFontSize,
              lineHeight: nameLineHeight,
              textAlign: "center",
              paddingHorizontal: 2,
            }}
            className="font-bold text-white"
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {seat.name}
          </Text>
        </Animated.View>
      </GestureDetector>

      {isSelected ? (
        <GestureDetector gesture={resizeGesture}>
          <View
            style={{
              position: "absolute",
              right: -10,
              bottom: -10,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: "#6699FF",
              borderWidth: 2,
              borderColor: "#ffffff",
              zIndex: 120,
            }}
          />
        </GestureDetector>
      ) : null}
    </Animated.View>
  );
});
