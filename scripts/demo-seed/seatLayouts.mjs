/** Per-brand seat floor plans — rect + circle tables at distinct positions. */

function seatEntry({ name, type = "rect", left, top, width = 60, height = 60, radius = 30 }) {
  const id = `seat-${name.toLowerCase().replace(/\s+/g, "-")}`;
  if (type === "circle") {
    return {
      type: "circle",
      left,
      top,
      width: radius * 2,
      height: radius * 2,
      radius,
      scaleX: 1,
      scaleY: 1,
      tableName: name,
      id,
      snapAngle: 45,
      angle: 0,
    };
  }
  return {
    type: "rect",
    left,
    top,
    width,
    height,
    scaleX: 1,
    scaleY: 1,
    tableName: name,
    id,
    snapAngle: 45,
    angle: 0,
  };
}

/** 塔斯汀：L 型大厅 + 圆桌包间 */
export const TASTIEN_SEATS = [
  seatEntry({ name: "T1", left: 24, top: 48, width: 64, height: 58 }),
  seatEntry({ name: "T2", left: 108, top: 48, width: 64, height: 58 }),
  seatEntry({ name: "T3", left: 192, top: 48, width: 64, height: 58 }),
  seatEntry({ name: "T4", left: 24, top: 138, width: 64, height: 58 }),
  seatEntry({ name: "T5", left: 108, top: 138, width: 64, height: 58 }),
  seatEntry({ name: "T6", type: "circle", left: 210, top: 132, radius: 34 }),
  seatEntry({ name: "T7", type: "circle", left: 300, top: 52, radius: 30 }),
  seatEntry({ name: "T8", left: 300, top: 148, width: 72, height: 52 }),
];

/** KFC：双排卡座 + 长桌 */
export const KFC_SEATS = [
  seatEntry({ name: "K1", left: 20, top: 40, width: 70, height: 50 }),
  seatEntry({ name: "K2", left: 110, top: 40, width: 70, height: 50 }),
  seatEntry({ name: "K3", left: 200, top: 40, width: 70, height: 50 }),
  seatEntry({ name: "K4", left: 290, top: 40, width: 70, height: 50 }),
  seatEntry({ name: "K5", left: 20, top: 120, width: 70, height: 50 }),
  seatEntry({ name: "K6", left: 110, top: 120, width: 70, height: 50 }),
  seatEntry({ name: "K7", left: 200, top: 120, width: 70, height: 50 }),
  seatEntry({ name: "K8", left: 290, top: 120, width: 70, height: 50 }),
  seatEntry({ name: "K9", left: 80, top: 210, width: 120, height: 46 }),
  seatEntry({ name: "K10", type: "circle", left: 260, top: 200, radius: 32 }),
];

/** 麦当劳：散台 + 高脚小圆台 */
export const MCD_SEATS = [
  seatEntry({ name: "M1", type: "circle", left: 30, top: 45, radius: 28 }),
  seatEntry({ name: "M2", type: "circle", left: 110, top: 45, radius: 28 }),
  seatEntry({ name: "M3", type: "circle", left: 190, top: 45, radius: 28 }),
  seatEntry({ name: "M4", left: 270, top: 38, width: 56, height: 56 }),
  seatEntry({ name: "M5", left: 30, top: 130, width: 56, height: 56 }),
  seatEntry({ name: "M6", left: 110, top: 130, width: 56, height: 56 }),
  seatEntry({ name: "M7", left: 190, top: 130, width: 56, height: 56 }),
  seatEntry({ name: "M8", left: 270, top: 130, width: 56, height: 56 }),
  seatEntry({ name: "M9", left: 60, top: 220, width: 100, height: 44 }),
  seatEntry({ name: "M10", type: "circle", left: 290, top: 210, radius: 30 }),
];

export function buildSeatLayoutFromEntries(entries) {
  return JSON.stringify({
    table: entries,
    chair: [],
    wall: [],
  });
}

export function tableNamesFromEntries(entries) {
  return entries.map((entry) => entry.tableName);
}
