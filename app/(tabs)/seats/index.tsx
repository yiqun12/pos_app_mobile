import {
  EditableSeat,
  SeatStaticWorldGrid,
  SeatsLegend,
  ViewOnlySeat,
} from "@/components/seats";
import { AddTableModal } from "@/components/seats/modals/AddTableModal";
import { Button } from "@/components/ui/Button";
import { CurrentStoreBadge } from "@/components/ui/CurrentStoreBadge";
import { ScreenHeader } from "@/components/ui/Header";
import { useAuth } from "@/context/auth";
import { useStoreSelection } from "@/context/store";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { useSeats } from "@/hooks/firestore/useSeats";
import { useTableStatus } from "@/hooks/firestore/useTableStatus";
import { saveSeatLayout } from "@/lib/firestore/repositories/store";
import { MOCK_SEATS } from "@/lib/firestore/mocks";
import type { Seat as FsSeat } from "@/lib/firestore/types";
import { clampCanvasTransformWorklet } from "@/lib/pos/seatCanvasWorklets";
import {
  generateSeatId,
  getSeatCanvasSize,
  computeCanvasFocusTransform,
  computeCanvasZoomAtPoint,
  findNonOverlappingPlacement,
  canvasPointFromViewportCenter,
  isSeatVisibleInViewport,
  clampCanvasTransform,
  SEAT_CANVAS_BACKGROUND,
  SEAT_MAP_HEIGHT,
  SEAT_MAP_WIDTH,
  snapSeatPosition,
  stripSeatForEditing,
} from "@/lib/pos/seatLayout";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEP = 1.2;

export default function SeatsScreen() {
  const { data: layout, loading: layoutLoading, error: layoutError } = useSeats();
  const { data: liveStatus } = useTableStatus();
  const { user } = useAuth();
  const { currentStoreId } = useStoreSelection();

  const baseTables: FsSeat[] = useMemo(() => {
    if (layout?.tables && layout.tables.length > 0) return layout.tables;
    if (layoutError && __DEV__) return MOCK_SEATS;
    return [];
  }, [layout, layoutError]);

  const seats: FsSeat[] = useMemo(() => {
    if (!liveStatus) return baseTables;
    const statusByName = new Map(liveStatus.map((s) => [s.name, s]));
    return baseTables.map((seat) => {
      const live = statusByName.get(seat.name);
      return live
        ? { ...seat, status: live.status, itemCount: live.itemCount }
        : seat;
    });
  }, [baseTables, liveStatus]);

  const [isAdminMode, setIsAdminMode] = useState(false);
  const [editingSeats, setEditingSeats] = useState<FsSeat[]>([]);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [addTableModalVisible, setAddTableModalVisible] = useState(false);
  const [pendingTableShape, setPendingTableShape] = useState<"rect" | "circle" | null>(null);
  const [saving, setSaving] = useState(false);
  const pendingFocusSeatIdRef = useRef<string | null>(null);

  const [containerLayout, setContainerLayout] = useState({
    width: 0,
    height: 0,
  });

  const router = useRouter();
  const responsive = useResponsiveLayout();
  const { t } = useTranslation();

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const isSeatDragging = useSharedValue(false);
  const viewportWidth = useSharedValue(0);
  const viewportHeight = useSharedValue(0);

  const canvasSize = useMemo(() => getSeatCanvasSize(), []);

  useEffect(() => {
    if (containerLayout.width <= 0 || containerLayout.height <= 0) return;

    const clamped = clampCanvasTransform(
      translateX.value,
      translateY.value,
      scale.value,
      containerLayout.width,
      containerLayout.height
    );
    translateX.value = clamped.translateX;
    translateY.value = clamped.translateY;
    savedTranslateX.value = clamped.translateX;
    savedTranslateY.value = clamped.translateY;
  }, [containerLayout.width, containerLayout.height]);

  const handleViewportLayout = useCallback(
    (width: number, height: number) => {
      setContainerLayout({ width, height });
      viewportWidth.value = width;
      viewportHeight.value = height;
    },
    [viewportHeight, viewportWidth]
  );

  const displaySeats = isAdminMode ? editingSeats : seats;

  const handleSeatPress = (nextSeatId: string) => {
    if (isAdminMode) {
      setSelectedSeatId(nextSeatId);
      return;
    }
    router.push(`/(tabs)/seats/${nextSeatId}`);
  };

  const handleNewPickupOrder = () => {
    router.push("/pickup/new");
  };

  const handleResetView = useCallback(() => {
    scale.value = withSpring(1);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    savedScale.value = 1;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  }, []);

  const applyZoomStep = useCallback(
    (direction: "in" | "out") => {
      if (containerLayout.width <= 0 || containerLayout.height <= 0) return;

      const factor = direction === "in" ? ZOOM_STEP : 1 / ZOOM_STEP;
      const currentScale = savedScale.value;
      const newScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, currentScale * factor)
      );
      if (Math.abs(newScale - currentScale) < 0.001) return;

      const seatList = isAdminMode ? editingSeats : seats;
      const selected = selectedSeatId
        ? seatList.find((seat) => seat.id === selectedSeatId)
        : null;

      const halfCanvasW = canvasSize.width / 2;
      const halfCanvasH = canvasSize.height / 2;

      let anchorX: number;
      let anchorY: number;

      if (selected) {
        const w = selected.width ?? 60;
        const h = selected.height ?? 60;
        anchorX = selected.x + w / 2;
        anchorY = selected.y + h / 2;
      } else {
        anchorX =
          (containerLayout.width / 2 - savedTranslateX.value - halfCanvasW) /
            currentScale +
          halfCanvasW;
        anchorY =
          (containerLayout.height / 2 - savedTranslateY.value - halfCanvasH) /
            currentScale +
          halfCanvasH;
      }

      const {
        translateX: nextX,
        translateY: nextY,
        scale: nextScale,
      } = computeCanvasZoomAtPoint({
        anchorX,
        anchorY,
        currentScale,
        nextScale: newScale,
        currentTranslateX: savedTranslateX.value,
        currentTranslateY: savedTranslateY.value,
        canvasWidth: canvasSize.width,
        canvasHeight: canvasSize.height,
        viewportWidth: containerLayout.width,
        viewportHeight: containerLayout.height,
      });

      scale.value = withSpring(nextScale);
      translateX.value = withSpring(nextX);
      translateY.value = withSpring(nextY);
      savedScale.value = nextScale;
      savedTranslateX.value = nextX;
      savedTranslateY.value = nextY;
    },
    [
      canvasSize.height,
      canvasSize.width,
      containerLayout.height,
      containerLayout.width,
      editingSeats,
      isAdminMode,
      seats,
      selectedSeatId,
    ]
  );

  const focusOnSeat = useCallback(
    (seat: FsSeat, options?: { keepScale?: boolean; onlyIfNeeded?: boolean }) => {
      if (containerLayout.width <= 0 || containerLayout.height <= 0) return;

      const seatWidth = seat.width ?? 60;
      const seatHeight = seat.height ?? 60;
      const currentScale = savedScale.value || scale.value || 1;
      const currentX = savedTranslateX.value;
      const currentY = savedTranslateY.value;

      if (options?.onlyIfNeeded) {
        const alreadyVisible = isSeatVisibleInViewport({
          seatX: seat.x,
          seatY: seat.y,
          seatWidth,
          seatHeight,
          translateX: currentX,
          translateY: currentY,
          scale: currentScale,
          viewportWidth: containerLayout.width,
          viewportHeight: containerLayout.height,
          canvasWidth: canvasSize.width,
          canvasHeight: canvasSize.height,
        });
        if (alreadyVisible) return;
      }

      const { translateX: nextX, translateY: nextY, scale: nextScale } =
        computeCanvasFocusTransform({
          seatX: seat.x,
          seatY: seat.y,
          seatWidth,
          seatHeight,
          viewportWidth: containerLayout.width,
          viewportHeight: containerLayout.height,
          canvasWidth: canvasSize.width,
          canvasHeight: canvasSize.height,
          targetScale: options?.keepScale ? currentScale : undefined,
        });

      const visibleAfterFocus = isSeatVisibleInViewport({
        seatX: seat.x,
        seatY: seat.y,
        seatWidth,
        seatHeight,
        translateX: nextX,
        translateY: nextY,
        scale: nextScale,
        viewportWidth: containerLayout.width,
        viewportHeight: containerLayout.height,
        canvasWidth: canvasSize.width,
        canvasHeight: canvasSize.height,
      });
      if (!visibleAfterFocus) return;

      scale.value = withSpring(nextScale);
      translateX.value = withSpring(nextX);
      translateY.value = withSpring(nextY);
      savedScale.value = nextScale;
      savedTranslateX.value = nextX;
      savedTranslateY.value = nextY;
    },
    [canvasSize.height, canvasSize.width, containerLayout.height, containerLayout.width]
  );

  const handleEnterAdminMode = () => {
    setEditingSeats(baseTables.map(stripSeatForEditing));
    setSelectedSeatId(null);
    setIsAdminMode(true);
  };

  const handleDiscardChanges = () => {
    setIsAdminMode(false);
    setEditingSeats([]);
    setSelectedSeatId(null);
  };

  const handleSaveLayout = async () => {
    if (!user || !currentStoreId) return;
    setSaving(true);
    try {
      await saveSeatLayout(
        user.uid,
        currentStoreId,
        { tables: editingSeats },
        layout
      );
      Alert.alert(t("seats.admin.saveSuccess"));
      setIsAdminMode(false);
      setEditingSeats([]);
      setSelectedSeatId(null);
      handleResetView();
    } catch {
      Alert.alert(t("common.error"), t("seats.admin.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedSeatId) {
      Alert.alert(t("seats.admin.selectTableToDelete"));
      return;
    }
    setEditingSeats((prev) => prev.filter((seat) => seat.id !== selectedSeatId));
    setSelectedSeatId(null);
  };

  const handleUpdatePosition = useCallback((id: string, x: number, y: number) => {
    const snapped = snapSeatPosition(x, y);
    setEditingSeats((prev) =>
      prev.map((seat) => (seat.id === id ? { ...seat, ...snapped } : seat))
    );
  }, []);

  const handleUpdateSize = useCallback(
    (
      id: string,
      size: { width: number; height: number; radius?: number }
    ) => {
      setEditingSeats((prev) =>
        prev.map((seat) => {
          if (seat.id !== id) return seat;
          if (seat.type === "circle") {
            const radius = size.radius ?? size.width / 2;
            const diameter = radius * 2;
            return {
              ...seat,
              radius,
              width: diameter,
              height: diameter,
            };
          }
          return {
            ...seat,
            width: size.width,
            height: size.height,
          };
        })
      );
    },
    []
  );

  const openAddTableModal = (shape: "rect" | "circle") => {
    setPendingTableShape(shape);
    setAddTableModalVisible(true);
  };

  const handleAddTable = (name: string) => {
    if (!pendingTableShape) return;
    const id = generateSeatId();
    const tableSize = { width: 60, height: 60 };
    const viewportCenter = canvasPointFromViewportCenter(
      containerLayout.width,
      containerLayout.height,
      savedTranslateX.value,
      savedTranslateY.value,
      savedScale.value || scale.value || 1,
      canvasSize.width,
      canvasSize.height
    );
    const { x, y } = findNonOverlappingPlacement(
      editingSeats,
      tableSize,
      canvasSize.width,
      canvasSize.height,
      selectedSeatId,
      viewportCenter
    );
    const nextSeat: FsSeat =
      pendingTableShape === "circle"
        ? {
            id,
            name,
            type: "circle",
            radius: 30,
            x,
            y,
            width: 60,
            height: 60,
          }
        : {
            id,
            name,
            type: "rect",
            x,
            y,
            width: 60,
            height: 60,
          };

    pendingFocusSeatIdRef.current = id;
    setEditingSeats((prev) => [...prev, nextSeat]);
    setSelectedSeatId(id);
    setAddTableModalVisible(false);
    setPendingTableShape(null);
  };

  useEffect(() => {
    const focusId = pendingFocusSeatIdRef.current;
    if (!focusId) return;
    const nextSeat = editingSeats.find((seat) => seat.id === focusId);
    if (!nextSeat) return;
    pendingFocusSeatIdRef.current = null;
    focusOnSeat(nextSeat, { keepScale: true, onlyIfNeeded: true });
  }, [editingSeats, focusOnSeat]);

  const panGesture = useMemo(() => {
    const applyPan = (event: { translationX: number; translationY: number }) => {
      "worklet";
      if (isSeatDragging.value) return;
      if (viewportWidth.value <= 0 || viewportHeight.value <= 0) return;
      const clamped = clampCanvasTransformWorklet(
        savedTranslateX.value + event.translationX,
        savedTranslateY.value + event.translationY,
        scale.value,
        viewportWidth.value,
        viewportHeight.value
      );
      translateX.value = clamped.translateX;
      translateY.value = clamped.translateY;
    };

    const commitPan = () => {
      "worklet";
      if (isSeatDragging.value) return;
      if (viewportWidth.value <= 0 || viewportHeight.value <= 0) return;
      const clamped = clampCanvasTransformWorklet(
        translateX.value,
        translateY.value,
        scale.value,
        viewportWidth.value,
        viewportHeight.value
      );
      translateX.value = clamped.translateX;
      translateY.value = clamped.translateY;
      savedTranslateX.value = clamped.translateX;
      savedTranslateY.value = clamped.translateY;
    };

    const oneFingerPan = Gesture.Pan()
      .maxPointers(1)
      .minDistance(isAdminMode ? 10 : 0)
      .onStart(() => {
        if (isSeatDragging.value) return;
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
      })
      .onUpdate(applyPan)
      .onEnd(commitPan);

    const twoFingerPan = Gesture.Pan()
      .minPointers(2)
      .maxPointers(2)
      .onStart(() => {
        if (isSeatDragging.value) return;
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
      })
      .onUpdate(applyPan)
      .onEnd(commitPan);

    if (isAdminMode) {
      return Gesture.Simultaneous(twoFingerPan, oneFingerPan);
    }

    return oneFingerPan;
  }, [isAdminMode]);

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onStart((event) => {
          savedScale.value = scale.value;
          focalX.value = event.focalX;
          focalY.value = event.focalY;
        })
        .onUpdate((event) => {
          if (viewportWidth.value <= 0 || viewportHeight.value <= 0) return;

          const newScale = Math.min(
            Math.max(savedScale.value * event.scale, MIN_SCALE),
            MAX_SCALE
          );

          const scaleDiff = newScale / savedScale.value;
          const focalOffsetX = focalX.value - viewportWidth.value / 2;
          const focalOffsetY = focalY.value - viewportHeight.value / 2;

          const clamped = clampCanvasTransformWorklet(
            savedTranslateX.value - focalOffsetX * (scaleDiff - 1),
            savedTranslateY.value - focalOffsetY * (scaleDiff - 1),
            newScale,
            viewportWidth.value,
            viewportHeight.value
          );

          scale.value = newScale;
          translateX.value = clamped.translateX;
          translateY.value = clamped.translateY;
        })
        .onEnd(() => {
          savedScale.value = scale.value;
          savedTranslateX.value = translateX.value;
          savedTranslateY.value = translateY.value;
        }),
    []
  );

  const canvasGestures = useMemo(
    () => Gesture.Simultaneous(pinchGesture, panGesture),
    [panGesture, pinchGesture]
  );

  const animatedCanvasStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ],
    };
  });

  const buttonContainerGap = responsive.isTablet ? responsive.baseSpacing : 8;

  const renderToolbar = () => {
    if (isAdminMode) {
      const adminButtonProps = {
        className: "flex-1",
        size: "sm" as const,
        stacked: true,
      };

      return (
        <View
          className="flex-row items-stretch"
          style={{ gap: buttonContainerGap }}
        >
          <Button
            {...adminButtonProps}
            variant="outline"
            label={t("seats.admin.toolbarReset")}
            icon="refresh"
            onPress={handleResetView}
          />
          <Button
            {...adminButtonProps}
            variant="primary"
            label={t("seats.admin.toolbarAdd")}
            icon="square-outline"
            onPress={() => openAddTableModal("rect")}
          />
          <Button
            {...adminButtonProps}
            variant="primary"
            label={t("seats.admin.toolbarAdd")}
            icon="ellipse-outline"
            onPress={() => openAddTableModal("circle")}
          />
          <Button
            {...adminButtonProps}
            variant="danger"
            label={t("seats.admin.toolbarDelete")}
            icon="trash-outline"
            onPress={handleDeleteSelected}
          />
          <Button
            {...adminButtonProps}
            variant="outline"
            label={t("seats.admin.toolbarCancel")}
            icon="close-circle-outline"
            onPress={handleDiscardChanges}
          />
          <Button
            {...adminButtonProps}
            variant="primary"
            label={t("seats.admin.toolbarSave")}
            icon="cloud-upload-outline"
            loading={saving}
            onPress={handleSaveLayout}
          />
        </View>
      );
    }

    return (
      <View
        className="flex-row items-stretch"
        style={{ gap: buttonContainerGap }}
      >
        <Button
          className="flex-1"
          size="sm"
          stacked
          variant="outline"
          label={t("seats.resetView")}
          icon="refresh"
          onPress={handleResetView}
        />
        <Button
          className="flex-1"
          size="sm"
          stacked
          variant="primary"
          label={t("seats.pickup")}
          icon="bag-add"
          onPress={handleNewPickupOrder}
        />
        <Button
          className="flex-1"
          size="sm"
          stacked
          variant="danger"
          label={t("seats.adminMode")}
          icon="person-circle-outline"
          onPress={handleEnterAdminMode}
        />
      </View>
    );
  };

  return (
    <GestureHandlerRootView className="flex-1 bg-slate-50 dark:bg-slate-950">
      <ScreenHeader
        title={t("seats.headerTitle")}
        subtitle={
          isAdminMode ? t("seats.admin.subtitle") : t("seats.headerSubtitle")
        }
        compact={isAdminMode}
        rightElement={<CurrentStoreBadge expanded />}
      >
        {renderToolbar()}
      </ScreenHeader>

      <View
        className="relative m-4 flex-1 overflow-hidden rounded-2xl shadow-sm dark:border-slate-800"
        style={{ backgroundColor: SEAT_CANVAS_BACKGROUND }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          handleViewportLayout(width, height);
        }}
      >
        {layoutLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-4 text-slate-500">{t("seats.loadingSeats")}</Text>
          </View>
        ) : (
          <GestureDetector gesture={canvasGestures}>
            <View style={{ flex: 1 }}>
              <Animated.View
                style={[
                  {
                    width: SEAT_MAP_WIDTH,
                    height: SEAT_MAP_HEIGHT,
                  },
                  animatedCanvasStyle,
                ]}
                renderToHardwareTextureAndroid={false}
              >
                <View
                  collapsable={false}
                  style={{
                    width: SEAT_MAP_WIDTH,
                    height: SEAT_MAP_HEIGHT,
                  }}
                >
                  <SeatStaticWorldGrid />
                  {displaySeats.map((seat) =>
                    isAdminMode ? (
                      <EditableSeat
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedSeatId === seat.id}
                        onUpdatePosition={handleUpdatePosition}
                        onUpdateSize={handleUpdateSize}
                        onSelect={handleSeatPress}
                        canvasScale={scale}
                        isSeatDragging={isSeatDragging}
                      />
                    ) : (
                      <ViewOnlySeat
                        key={seat.id}
                        seat={{ ...seat, status: seat.status ?? "vacant" }}
                        onPress={handleSeatPress}
                      />
                    )
                  )}
                </View>
              </Animated.View>
            </View>
          </GestureDetector>
        )}
        {!layoutLoading && (
          <View
            pointerEvents="box-none"
            className="absolute bottom-3 right-3 items-center gap-2"
          >
            <TouchableOpacity
              onPress={() => applyZoomStep("in")}
              accessibilityRole="button"
              accessibilityLabel={t("seats.zoomIn")}
              className="items-center justify-center rounded-full border border-slate-200 bg-white shadow-md dark:border-slate-700 dark:bg-slate-900"
              style={{
                width: responsive.minTouchTargetSize,
                height: responsive.minTouchTargetSize,
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={24} color="#F97316" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => applyZoomStep("out")}
              accessibilityRole="button"
              accessibilityLabel={t("seats.zoomOut")}
              className="items-center justify-center rounded-full border border-slate-200 bg-white shadow-md dark:border-slate-700 dark:bg-slate-900"
              style={{
                width: responsive.minTouchTargetSize - 8,
                height: responsive.minTouchTargetSize - 8,
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="remove" size={20} color="#F97316" />
            </TouchableOpacity>
          </View>
        )}
      </View>
      <SeatsLegend />
      <AddTableModal
        visible={addTableModalVisible}
        existingNames={editingSeats.map((seat) => seat.name)}
        onClose={() => {
          setAddTableModalVisible(false);
          setPendingTableShape(null);
        }}
        onAdd={handleAddTable}
      />
    </GestureHandlerRootView>
  );
}
