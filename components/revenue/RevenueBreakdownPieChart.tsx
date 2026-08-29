import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import type { RevenueBreakdownSummary } from "@/lib/pos/revenueTransforms";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";

type RevenueBreakdownPieChartProps = {
  revenueBreakdown: RevenueBreakdownSummary;
  loading?: boolean;
};

type Point = {
  x: number;
  y: number;
};

const styles = StyleSheet.create({
  container: {
    borderBottomColor: "#e2e8f0",
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 20,
    paddingBottom: 20,
  },
  content: {
    gap: 16,
  },
  tabletContent: {
    alignItems: "center",
    flexDirection: "row",
    gap: 20,
  },
  chartWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  mutedText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  legend: {
    flex: 1,
  },
  revenueBlock: {
    marginBottom: 12,
  },
  eyebrow: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  revenueValue: {
    color: "#0f172a",
    fontSize: 24,
    fontWeight: "700",
    marginTop: 4,
  },
  legendRows: {
    gap: 8,
  },
  legendRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  legendDot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  legendLabel: {
    color: "#334155",
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },
  legendValue: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
    width: 80,
  },
  legendPercent: {
    color: "#64748b",
    fontSize: 12,
    textAlign: "right",
    width: 48,
  },
});

const LINE_LENGTH = 18;
const TEXT_CLEARANCE = 10;
const CLUSTER_DEGREES = 50;
const MIN_LABEL_GAP = 26;
const MAX_ANGLE_SHIFT = 20;

function polarToCartesian(cx: number, cy: number, radius: number, angle: number): Point {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function describePieSlice(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

function formatPercent(value: number): string {
  if (value > 0 && value < 1) return `${value.toFixed(1)}%`;
  return `${value.toFixed(0)}%`;
}

function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/**
 * Keep label order around the pie, but fan clustered slices into different
 * directions so leader lines stay monotonic and do not cross.
 */
function assignLabelAngles(midAngles: number[]): number[] {
  const count = midAngles.length;
  if (count === 0) return [];
  if (count === 1) return [midAngles[0]];

  const ordered = midAngles
    .map((angle, index) => ({ angle, index }))
    .sort((left, right) => left.angle - right.angle);

  const wrapGap = ordered[0].angle + 360 - ordered[count - 1].angle;
  const wraps = wrapGap < CLUSTER_DEGREES;
  const bySorted = new Array<number>(count);
  const consumed = new Array(count).fill(false);

  const placeCluster = (sortedIndexes: number[]) => {
    const size = sortedIndexes.length;
    if (size === 1) {
      bySorted[sortedIndexes[0]] = ordered[sortedIndexes[0]].angle;
      return;
    }

    const first = sortedIndexes[0];
    const last = sortedIndexes[size - 1];
    let firstAngle = ordered[first].angle;
    let lastAngle = ordered[last].angle;
    if (lastAngle < firstAngle) lastAngle += 360;

    let prevAngle = ordered[(first - 1 + count) % count].angle;
    let nextAngle = ordered[(last + 1) % count].angle;
    if (prevAngle > firstAngle) prevAngle -= 360;
    if (nextAngle < lastAngle) nextAngle += 360;

    const expandBefore = Math.min(22, (firstAngle - prevAngle) * 0.32);
    const expandAfter = Math.min(22, (nextAngle - lastAngle) * 0.32);
    const windowStart = firstAngle - expandBefore;
    const windowEnd = lastAngle + expandAfter;
    const span = Math.max(windowEnd - windowStart, (size - 1) * MIN_LABEL_GAP);
    const origin = (windowStart + windowEnd) / 2 - span / 2;

    sortedIndexes.forEach((sortedIndex, offset) => {
      const target = origin + (span * offset) / (size - 1);
      const midAngle = ordered[sortedIndex].angle;
      const signed = ((target - midAngle + 540) % 360) - 180;
      const limited = Math.max(-MAX_ANGLE_SHIFT, Math.min(MAX_ANGLE_SHIFT, signed));
      bySorted[sortedIndex] = midAngle + limited;
    });
  };

  if (wraps) {
    let start = count - 1;
    while (start > 0 && ordered[start].angle - ordered[start - 1].angle < CLUSTER_DEGREES) {
      start -= 1;
    }
    let end = 0;
    while (end < start - 1 && ordered[end + 1].angle - ordered[end].angle < CLUSTER_DEGREES) {
      end += 1;
    }
    const wrapIndexes = [
      ...Array.from({ length: count - start }, (_, offset) => start + offset),
      ...Array.from({ length: end + 1 }, (_, offset) => offset),
    ];
    placeCluster(wrapIndexes);
    wrapIndexes.forEach((sortedIndex) => {
      consumed[sortedIndex] = true;
    });
  }

  let cursor = 0;
  while (cursor < count) {
    if (consumed[cursor]) {
      cursor += 1;
      continue;
    }
    let next = cursor + 1;
    while (
      next < count &&
      !consumed[next] &&
      ordered[next].angle - ordered[next - 1].angle < CLUSTER_DEGREES
    ) {
      next += 1;
    }
    placeCluster(Array.from({ length: next - cursor }, (_, offset) => cursor + offset));
    cursor = next;
  }

  return ordered.reduce((angles, item, sortedIndex) => {
    angles[item.index] = normalizeAngle(bySorted[sortedIndex]);
    return angles;
  }, new Array<number>(count));
}

function textAnchorForAngle(angle: number): "start" | "middle" | "end" {
  const normalized = normalizeAngle(angle);
  if (normalized > 335 || normalized < 25 || (normalized > 155 && normalized < 205)) {
    return "middle";
  }
  return normalized < 180 ? "start" : "end";
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function RevenueBreakdownPieChart({
  revenueBreakdown,
  loading = false,
}: RevenueBreakdownPieChartProps) {
  const responsive = useResponsiveLayout();
  const isTablet = responsive.isTablet;
  const radius = isTablet ? 78 : 62;
  const visibleItems = revenueBreakdown.items.filter((item) => item.value > 0);
  const hasData = revenueBreakdown.totalParts > 0 && visibleItems.length > 0;
  const outerPad = LINE_LENGTH + TEXT_CLEARANCE + 24;
  const svgWidth = (radius + outerPad) * 2;
  const svgHeight = (radius + outerPad) * 2;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2;

  const slices = useMemo(() => {
    let cursor = 0;
    const drafted = visibleItems.map((item) => {
      const angle = (item.percentage / 100) * 360;
      const startAngle = cursor;
      const endAngle = cursor + angle;
      cursor = endAngle;
      const midAngle = startAngle + angle / 2;

      return {
        ...item,
        startAngle,
        endAngle,
        midAngle,
        rim: polarToCartesian(centerX, centerY, radius, midAngle),
        elbow: polarToCartesian(
          centerX,
          centerY,
          radius + LINE_LENGTH * 0.45,
          midAngle
        ),
      };
    });

    const labelAngles = assignLabelAngles(drafted.map((item) => item.midAngle));

    return drafted.map((item, index) => {
      const labelAngle = labelAngles[index];
      return {
        ...item,
        labelAngle,
        labelPoint: polarToCartesian(
          centerX,
          centerY,
          radius + LINE_LENGTH,
          labelAngle
        ),
        textPoint: polarToCartesian(
          centerX,
          centerY,
          radius + LINE_LENGTH + TEXT_CLEARANCE,
          labelAngle
        ),
        textAnchor: textAnchorForAngle(labelAngle),
      };
    });
  }, [centerX, centerY, radius, visibleItems]);

  return (
    <View style={styles.container}>
      <View style={isTablet ? styles.tabletContent : styles.content}>
        <View style={[styles.chartWrap, { width: svgWidth, height: svgHeight, alignSelf: isTablet ? "auto" : "center" }]}>
          {loading ? (
            <Text style={styles.mutedText}>Loading...</Text>
          ) : !hasData ? (
            <Text style={styles.mutedText}>
              No Business Data
            </Text>
          ) : (
            <Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
              <G>
                {slices.length === 1 ? (
                  <Circle cx={centerX} cy={centerY} r={radius} fill={slices[0].color} />
                ) : (
                  slices.map((slice) => (
                    <Path
                      key={slice.key}
                      d={describePieSlice(centerX, centerY, radius, slice.startAngle, slice.endAngle)}
                      fill={slice.color}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  ))
                )}
                {slices.map((slice) => (
                  <G key={`${slice.key}-label`}>
                    <Circle cx={slice.rim.x} cy={slice.rim.y} r={2.5} fill={slice.color} />
                    <Path
                      d={`M ${slice.rim.x} ${slice.rim.y} L ${slice.elbow.x} ${slice.elbow.y} L ${slice.labelPoint.x} ${slice.labelPoint.y}`}
                      stroke={slice.color}
                      strokeWidth={1.25}
                      fill="none"
                    />
                    <SvgText
                      x={slice.textPoint.x}
                      y={slice.textPoint.y}
                      dy={4}
                      fill="#334155"
                      fontSize={isTablet ? 13 : 12}
                      fontWeight="700"
                      textAnchor={slice.textAnchor}
                      alignmentBaseline="middle"
                    >
                      {formatPercent(slice.percentage)}
                    </SvgText>
                  </G>
                ))}
              </G>
            </Svg>
          )}
        </View>

        <View style={styles.legend}>
          <View style={styles.revenueBlock}>
            <Text style={styles.eyebrow}>
              Revenue
            </Text>
            <Text style={styles.revenueValue}>
              {loading ? "..." : formatMoney(revenueBreakdown.totalRevenue)}
            </Text>
          </View>

          <View style={styles.legendRows}>
            {revenueBreakdown.items.map((item) => (
              <View key={item.key} style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                <Text numberOfLines={1} style={styles.legendLabel}>
                  {item.label}
                </Text>
                <Text style={styles.legendValue}>
                  {formatMoney(item.value)}
                </Text>
                <Text style={styles.legendPercent}>
                  {`${item.percentage.toFixed(0)}%`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
