import { STORE_IMAGES, imageForItem } from "./images.mjs";
import {
  KFC_SEATS,
  MCD_SEATS,
  TASTIEN_SEATS,
  buildSeatLayoutFromEntries,
  tableNamesFromEntries,
} from "./seatLayouts.mjs";

const FALLBACK_IMAGE =
  "https://imagedelivery.net/D2Yu9GcuKDLfOUNdrm2hHQ/b686ebae-7ab0-40ec-9383-4c483dace800/public";

const AVAIL = ["Morning", "Afternoon", "Evening"];

function item({
  id,
  name,
  chi,
  categoryId,
  category,
  categoryChi,
  price,
  attributesArr = {},
}) {
  const image = imageForItem(id, FALLBACK_IMAGE);
  return {
    id,
    name,
    CHI: chi,
    category,
    categoryId,
    categoryCHI: categoryChi,
    subtotal: price,
    price,
    image,
    imageUrl: image,
    attributes: [],
    attributes2: [],
    attributesArr,
    availability: AVAIL,
  };
}

function buildMenu(categories, menuItems) {
  return JSON.stringify({ categories, menu: menuItems });
}

const OPEN_TIME = JSON.stringify({
  "0": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "1": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "2": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "3": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "4": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "5": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "6": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
  "7": { timeRanges: [{ openTime: "0000", closeTime: "2359" }], timezone: "ET" },
});

const GLOBAL_MODS = JSON.stringify([
  { type: "堂食", price: 0, typeCategory: "要求减少" },
  { type: "打包带走", price: 0, typeCategory: "要求添加" },
  { type: "不要辣", price: 0, typeCategory: "要求减少" },
  { type: "多加酱", price: 0, typeCategory: "要求添加" },
  { type: "少冰", price: 0, typeCategory: "要求减少" },
  { type: "加辣", price: 0, typeCategory: "要求添加" },
]);

const TASTIEN_ITEMS = [
  item({ id: "tst-table-vip", name: "VIP Room (Hourly)", chi: "包间开台", categoryId: "tst-cat-service", category: "Table Service", categoryChi: "开台服务", price: 88 }),
  item({ id: "tst-table-hall", name: "Hall Table (Hourly)", chi: "大厅开台", categoryId: "tst-cat-service", category: "Table Service", categoryChi: "开台服务", price: 58 }),
  item({ id: "tst-burger-peking-duck", name: "Peking Duck Burger", chi: "北京烤鸭中国汉堡", categoryId: "tst-cat-burger", category: "Chinese Burgers", categoryChi: "中国汉堡", price: 22 }),
  item({ id: "tst-burger-pineapple", name: "Grilled Pineapple Burger", chi: "板烧凤梨中国汉堡", categoryId: "tst-cat-burger", category: "Chinese Burgers", categoryChi: "中国汉堡", price: 19 }),
  item({ id: "tst-burger-pepper-chicken", name: "Sichuan Pepper Chicken Burger", chi: "藤椒鸡腿中国汉堡", categoryId: "tst-cat-burger", category: "Chinese Burgers", categoryChi: "中国汉堡", price: 18 }),
  item({ id: "tst-burger-spicy-chicken", name: "Spicy Chicken Burger", chi: "香辣鸡腿中国汉堡", categoryId: "tst-cat-burger", category: "Chinese Burgers", categoryChi: "中国汉堡", price: 17 }),
  item({ id: "tst-burger-bacon-egg", name: "Bacon Egg Burger", chi: "培根煎蛋中国汉堡", categoryId: "tst-cat-burger", category: "Chinese Burgers", categoryChi: "中国汉堡", price: 16 }),
  item({ id: "tst-combo-duo", name: "Burger Duo Combo", chi: "双人分享套餐", categoryId: "tst-cat-combo", category: "Combos", categoryChi: "套餐", price: 39 }),
  item({ id: "tst-breakfast-set", name: "Breakfast Set", chi: "元气早餐套餐", categoryId: "tst-cat-combo", category: "Combos", categoryChi: "套餐", price: 24 }),
  item({ id: "tst-side-fries", name: "Thick Cut Fries", chi: "粗薯", categoryId: "tst-cat-sides", category: "Sides", categoryChi: "小食", price: 9 }),
  item({ id: "tst-side-wings", name: "Crispy Wings", chi: "塔塔翅根", categoryId: "tst-cat-sides", category: "Sides", categoryChi: "小食", price: 12 }),
  item({ id: "tst-side-nuggets", name: "Chicken Bites", chi: "塔塔鸡块", categoryId: "tst-cat-sides", category: "Sides", categoryChi: "小食", price: 11 }),
  item({ id: "tst-dessert-cone", name: "Ice Cream Cone", chi: "甜筒冰淇淋", categoryId: "tst-cat-sides", category: "Sides", categoryChi: "小食", price: 6 }),
  item({ id: "tst-drink-cola", name: "Iced Lemon Cola", chi: "冰柠可乐", categoryId: "tst-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 8 }),
  item({ id: "tst-drink-rice-milk", name: "Red Date Rice Milk", chi: "暖暖红枣黑米浆", categoryId: "tst-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 10 }),
];

const KFC_ITEMS = [
  item({ id: "kfc-table-booth", name: "Booth Table (Hourly)", chi: "卡座开台", categoryId: "kfc-cat-service", category: "Table Service", categoryChi: "开台服务", price: 68 }),
  item({ id: "kfc-table-family", name: "Family Table (Hourly)", chi: "家庭桌开台", categoryId: "kfc-cat-service", category: "Table Service", categoryChi: "开台服务", price: 98 }),
  item({ id: "kfc-burger-crispy", name: "Extra Crispy Chicken Burger", chi: "劲脆鸡腿堡", categoryId: "kfc-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 22 }),
  item({ id: "kfc-burger-orleans", name: "New Orleans Roasted Burger", chi: "新奥尔良烤鸡腿堡", categoryId: "kfc-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 23 }),
  item({ id: "kfc-chicken-original", name: "Original Recipe Chicken (2pc)", chi: "吮指原味鸡(2块)", categoryId: "kfc-cat-chicken", category: "Chicken", categoryChi: "炸鸡", price: 26, attributesArr: { 部位: { isSingleSelected: true, variations: [{ type: "鸡腿", price: 0 }, { type: "鸡翅", price: 0 }] } } }),
  item({ id: "kfc-chicken-strips", name: "Hot & Spicy Strips (3pc)", chi: "热辣香骨鸡", categoryId: "kfc-cat-chicken", category: "Chicken", categoryChi: "炸鸡", price: 18 }),
  item({ id: "kfc-combo-bucket", name: "Family Bucket", chi: "全家桶套餐", categoryId: "kfc-cat-combo", category: "Combos", categoryChi: "套餐", price: 89 }),
  item({ id: "kfc-combo-lunch", name: "Lunch Combo", chi: "工作日午餐套餐", categoryId: "kfc-cat-combo", category: "Combos", categoryChi: "套餐", price: 32 }),
  item({ id: "kfc-side-fries", name: "French Fries (Large)", chi: "薯条(大)", categoryId: "kfc-cat-sides", category: "Sides", categoryChi: "小食", price: 14 }),
  item({ id: "kfc-side-egg-tart", name: "Portuguese Egg Tart", chi: "葡式蛋挞", categoryId: "kfc-cat-sides", category: "Sides", categoryChi: "小食", price: 8 }),
  item({ id: "kfc-drink-pepsi", name: "Pepsi (Medium)", chi: "百事可乐(中)", categoryId: "kfc-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 10 }),
  item({ id: "kfc-drink-juice", name: "Nine-Treasure Juice", chi: "九珍果汁", categoryId: "kfc-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 12 }),
];

const MCD_ITEMS = [
  item({ id: "mcd-table-counter", name: "Counter Bar (Hourly)", chi: "高脚台开台", categoryId: "mcd-cat-service", category: "Table Service", categoryChi: "开台服务", price: 48 }),
  item({ id: "mcd-table-party", name: "Party Table (Hourly)", chi: "聚会桌开台", categoryId: "mcd-cat-service", category: "Table Service", categoryChi: "开台服务", price: 128 }),
  item({ id: "mcd-burger-big-mac", name: "Big Mac", chi: "巨无霸", categoryId: "mcd-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 25 }),
  item({ id: "mcd-burger-spicy", name: "McSpicy Chicken Burger", chi: "麦辣鸡腿堡", categoryId: "mcd-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 22 }),
  item({ id: "mcd-burger-grilled", name: "Grilled Chicken Burger", chi: "板烧鸡腿堡", categoryId: "mcd-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 23 }),
  item({ id: "mcd-burger-filet", name: "Filet-O-Fish", chi: "麦香鱼", categoryId: "mcd-cat-burger", category: "Burgers", categoryChi: "汉堡", price: 20 }),
  item({ id: "mcd-combo-happy", name: "Happy Meal", chi: "开心乐园餐", categoryId: "mcd-cat-combo", category: "Combos", categoryChi: "套餐", price: 28 }),
  item({ id: "mcd-combo-mega", name: "Mega Meal", chi: "巨无霸套餐", categoryId: "mcd-cat-combo", category: "Combos", categoryChi: "套餐", price: 42 }),
  item({ id: "mcd-nuggets", name: "Chicken McNuggets (6pc)", chi: "麦乐鸡(6块)", categoryId: "mcd-cat-chicken", category: "Chicken", categoryChi: "炸鸡小食", price: 15, attributesArr: { 蘸酱: { isSingleSelected: true, variations: [{ type: "甜酸酱", price: 0 }, { type: "烧烤酱", price: 0 }] } } }),
  item({ id: "mcd-fries", name: "World Famous Fries (Large)", chi: "薯条(大)", categoryId: "mcd-cat-sides", category: "Sides", categoryChi: "小食", price: 14 }),
  item({ id: "mcd-pie", name: "Baked Apple Pie", chi: "苹果派", categoryId: "mcd-cat-sides", category: "Sides", categoryChi: "小食", price: 8 }),
  item({ id: "mcd-mcflurry", name: "McFlurry Oreo", chi: "奥利奥麦旋风", categoryId: "mcd-cat-sides", category: "Sides", categoryChi: "小食", price: 16 }),
  item({ id: "mcd-coke", name: "Coca-Cola (Medium)", chi: "可口可乐(中)", categoryId: "mcd-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 10 }),
  item({ id: "mcd-tea", name: "Milk Tea", chi: "奶茶", categoryId: "mcd-cat-drinks", category: "Drinks", categoryChi: "饮品", price: 12 }),
];

const EXTRA_ORDERS_TST = [
  { key: "013", tableName: "T2", channel: "POS Machine", lines: [{ itemId: "tst-combo-duo", qty: 1 }, { itemId: "tst-drink-cola", qty: 2 }], daysAgo: 2, hour: 17 },
  { key: "014", tableName: "TakeOut-PU8821", channel: "Paid by Cash", isTakeOut: true, customerName: "李女士", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 2 }, { itemId: "tst-side-fries", qty: 1 }], daysAgo: 0, hour: 14 },
  { key: "015", tableName: "T6", channel: "Paid by Cash", lines: [{ itemId: "tst-table-vip", qty: 1 }, { itemId: "tst-burger-peking-duck", qty: 2 }], daysAgo: 1, hour: 20 },
  { key: "016", tableName: "TakeOut-PU9012", channel: "POS Machine", isTakeOut: true, customerName: "美团#9012", lines: [{ itemId: "tst-combo-duo", qty: 1 }, { itemId: "tst-drink-rice-milk", qty: 2 }], daysAgo: 0, hour: 19 },
  { key: "017", tableName: "T8", channel: "Split Payment", lines: [{ itemId: "tst-breakfast-set", qty: 3 }, { itemId: "tst-drink-cola", qty: 3 }], daysAgo: 3, hour: 8 },
  { key: "018", tableName: "T4", channel: "Paid by Cash", serviceFee: 5, lines: [{ itemId: "tst-burger-pepper-chicken", qty: 4 }, { itemId: "tst-dessert-cone", qty: 2 }], daysAgo: 5, hour: 21 },
];

const EXTRA_ORDERS_KFC = [
  { key: "013", tableName: "K4", channel: "Paid by Cash", lines: [{ itemId: "kfc-combo-bucket", qty: 1 }], daysAgo: 1, hour: 18 },
  { key: "014", tableName: "TakeOut-PU7720", channel: "POS Machine", isTakeOut: true, customerName: "陈先生", lines: [{ itemId: "kfc-burger-crispy", qty: 2 }, { itemId: "kfc-drink-pepsi", qty: 2 }], daysAgo: 0, hour: 12 },
  { key: "015", tableName: "K10", channel: "Paid by Cash", lines: [{ itemId: "kfc-table-family", qty: 1 }, { itemId: "kfc-chicken-original", qty: 2 }], daysAgo: 2, hour: 19 },
  { key: "016", tableName: "TakeOut-PU7733", channel: "Paid by Cash", isTakeOut: true, customerName: "饿了么#7733", lines: [{ itemId: "kfc-combo-lunch", qty: 2 }], daysAgo: 0, hour: 11 },
  { key: "017", tableName: "K7", channel: "POS Machine", lines: [{ itemId: "kfc-chicken-strips", qty: 3 }, { itemId: "kfc-side-egg-tart", qty: 4 }], daysAgo: 4, hour: 15 },
  { key: "018", tableName: "K5", channel: "Paid by Cash", lines: [{ itemId: "kfc-table-booth", qty: 1 }, { itemId: "kfc-burger-orleans", qty: 2 }], daysAgo: 6, hour: 20 },
];

const EXTRA_ORDERS_MCD = [
  { key: "013", tableName: "M5", channel: "Paid by Cash", lines: [{ itemId: "mcd-combo-mega", qty: 2 }, { itemId: "mcd-coke", qty: 2 }], daysAgo: 1, hour: 12 },
  { key: "014", tableName: "TakeOut-PU6601", channel: "POS Machine", isTakeOut: true, customerName: "王女士", lines: [{ itemId: "mcd-burger-big-mac", qty: 1 }, { itemId: "mcd-fries", qty: 1 }], daysAgo: 0, hour: 13 },
  { key: "015", tableName: "M9", channel: "Paid by Cash", lines: [{ itemId: "mcd-table-party", qty: 1 }, { itemId: "mcd-nuggets", qty: 2 }], daysAgo: 2, hour: 18 },
  { key: "016", tableName: "TakeOut-PU6618", channel: "Paid by Cash", isTakeOut: true, customerName: "麦乐送#6618", lines: [{ itemId: "mcd-combo-happy", qty: 2 }, { itemId: "mcd-mcflurry", qty: 1 }], daysAgo: 0, hour: 20 },
  { key: "017", tableName: "M8", channel: "Split Payment", lines: [{ itemId: "mcd-burger-grilled", qty: 3 }, { itemId: "mcd-tea", qty: 3 }], daysAgo: 3, hour: 11 },
  { key: "018", tableName: "M1", channel: "Paid by Cash", lines: [{ itemId: "mcd-table-counter", qty: 1 }, { itemId: "mcd-burger-spicy", qty: 1 }], daysAgo: 4, hour: 17 },
];

export const DEMO_STORES = [
  {
    storeId: "demo-tastien-sh-200120-101",
    storeImage: STORE_IMAGES.tastien,
    seatEntries: TASTIEN_SEATS,
    input: {
      storeName: "Tastien Burger",
      storeNameCHI: "塔斯汀汉堡店",
      taxRate: "6",
      city: "Shanghai",
      physicalAddress: "浦东新区张杨路 588 号",
      state: "SH",
      zipCode: "200120",
      phone: "021-58881234",
      description: "手擀现烤中国汉堡 · 演示门店",
    },
    menuItems: TASTIEN_ITEMS,
    categories: [
      { id: "tst-cat-service", name: "Table Service", nameCN: "开台服务", categoryCHI: "开台服务" },
      { id: "tst-cat-burger", name: "Chinese Burgers", nameCN: "中国汉堡", categoryCHI: "中国汉堡" },
      { id: "tst-cat-combo", name: "Combos", nameCN: "套餐", categoryCHI: "套餐" },
      { id: "tst-cat-sides", name: "Sides", nameCN: "小食", categoryCHI: "小食" },
      { id: "tst-cat-drinks", name: "Drinks", nameCN: "饮品", categoryCHI: "饮品" },
    ],
    liveTables: [
      { tableName: "T2", lines: [{ itemId: "tst-burger-peking-duck", qty: 2 }, { itemId: "tst-drink-cola", qty: 2 }] },
      { tableName: "T5", lines: [{ itemId: "tst-burger-pepper-chicken", qty: 1 }, { itemId: "tst-side-fries", qty: 1 }] },
      { tableName: "T7", timingItemId: "tst-table-vip", startedMinutesAgo: 52, lines: [{ itemId: "tst-burger-pineapple", qty: 2 }, { itemId: "tst-drink-rice-milk", qty: 2 }] },
      { tableName: "T8", lines: [{ itemId: "tst-burger-bacon-egg", qty: 3 }, { itemId: "tst-side-nuggets", qty: 1 }] },
    ],
    livePickups: [
      { key: "PU-LIVE-01", customerName: "取餐·赵先生", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 1 }, { itemId: "tst-drink-cola", qty: 1 }] },
      { key: "PU-LIVE-02", customerName: "外卖#8833", lines: [{ itemId: "tst-combo-duo", qty: 1 }] },
    ],
    orders: [
      { key: "001", tableName: "T1", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 2 }, { itemId: "tst-drink-cola", qty: 2 }], daysAgo: 0, hour: 11 },
      { key: "002", tableName: "T3", channel: "POS Machine", lines: [{ itemId: "tst-burger-pineapple", qty: 1 }, { itemId: "tst-side-wings", qty: 1 }], daysAgo: 0, hour: 13 },
      { key: "003", tableName: "T4", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-peking-duck", qty: 3 }, { itemId: "tst-drink-rice-milk", qty: 3 }], daysAgo: 1, hour: 12 },
      { key: "004", tableName: "T7", channel: "Split Payment", lines: [{ itemId: "tst-burger-pepper-chicken", qty: 2 }, { itemId: "tst-side-fries", qty: 2 }], daysAgo: 1, hour: 18 },
      { key: "005", tableName: "T1", channel: "POS Machine", lines: [{ itemId: "tst-burger-bacon-egg", qty: 2 }, { itemId: "tst-side-nuggets", qty: 1 }], daysAgo: 2, hour: 12 },
      { key: "006", tableName: "T2", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 1 }, { itemId: "tst-burger-peking-duck", qty: 1 }, { itemId: "tst-drink-cola", qty: 2 }], daysAgo: 3, hour: 19 },
      { key: "007", tableName: "T5", channel: "Paid by Cash", lines: [{ itemId: "tst-side-wings", qty: 2 }, { itemId: "tst-drink-cola", qty: 2 }], daysAgo: 4, hour: 11 },
      { key: "008", tableName: "T3", channel: "Unpaid", lines: [{ itemId: "tst-burger-pineapple", qty: 2 }, { itemId: "tst-drink-rice-milk", qty: 1 }], daysAgo: 5, hour: 14 },
      { key: "009", tableName: "T6", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-peking-duck", qty: 4 }, { itemId: "tst-side-fries", qty: 2 }], daysAgo: 6, hour: 12 },
      { key: "010", tableName: "T8", channel: "POS Machine", lines: [{ itemId: "tst-burger-pepper-chicken", qty: 2 }, { itemId: "tst-drink-cola", qty: 2 }], daysAgo: 7, hour: 20 },
      { key: "011", tableName: "T4", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-bacon-egg", qty: 1 }, { itemId: "tst-side-nuggets", qty: 2 }], daysAgo: 9, hour: 13 },
      { key: "012", tableName: "T7", channel: "Paid by Cash", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 3 }, { itemId: "tst-drink-rice-milk", qty: 3 }], daysAgo: 11, hour: 18 },
      ...EXTRA_ORDERS_TST,
    ],
    pendingOrders: [
      { key: "p1", tableName: "T1", status: "Pending", username: "扫码顾客·小王", lines: [{ itemId: "tst-burger-spicy-chicken", qty: 1 }, { itemId: "tst-drink-cola", qty: 1 }], minutesAgo: 8 },
      { key: "p2", tableName: "T3", status: "Pending", username: "李女士", lines: [{ itemId: "tst-burger-peking-duck", qty: 2 }, { itemId: "tst-side-fries", qty: 1 }], minutesAgo: 22 },
      { key: "p3", tableName: "T7", status: "Paid", username: "外卖·美团#8821", lines: [{ itemId: "tst-burger-pineapple", qty: 2 }, { itemId: "tst-drink-cola", qty: 2 }], minutesAgo: 35 },
      { key: "p4", tableName: "T4", status: "Delivery", username: "饿了么·骑手", lines: [{ itemId: "tst-burger-pepper-chicken", qty: 1 }, { itemId: "tst-side-wings", qty: 2 }], minutesAgo: 5 },
      { key: "p5", tableName: "T8", status: "Pending", username: "张先生", lines: [{ itemId: "tst-burger-bacon-egg", qty: 2 }], minutesAgo: 45 },
      { key: "p6", tableName: "T6", status: "Pending", username: "小程序·开台预约", lines: [{ itemId: "tst-table-hall", qty: 1 }], minutesAgo: 12 },
    ],
  },
  {
    storeId: "demo-kfc-sh-200120-102",
    storeImage: STORE_IMAGES.kfc,
    seatEntries: KFC_SEATS,
    input: {
      storeName: "KFC",
      storeNameCHI: "肯德基",
      taxRate: "6",
      city: "Shanghai",
      physicalAddress: "静安区南京西路 1266 号",
      state: "SH",
      zipCode: "200120",
      phone: "021-62881234",
      description: "肯德基 · 演示门店",
    },
    menuItems: KFC_ITEMS,
    categories: [
      { id: "kfc-cat-service", name: "Table Service", nameCN: "开台服务", categoryCHI: "开台服务" },
      { id: "kfc-cat-burger", name: "Burgers", nameCN: "汉堡", categoryCHI: "汉堡" },
      { id: "kfc-cat-chicken", name: "Chicken", nameCN: "炸鸡", categoryCHI: "炸鸡" },
      { id: "kfc-cat-combo", name: "Combos", nameCN: "套餐", categoryCHI: "套餐" },
      { id: "kfc-cat-sides", name: "Sides", nameCN: "小食", categoryCHI: "小食" },
      { id: "kfc-cat-drinks", name: "Drinks", nameCN: "饮品", categoryCHI: "饮品" },
    ],
    liveTables: [
      { tableName: "K3", lines: [{ itemId: "kfc-chicken-original", qty: 1 }, { itemId: "kfc-side-fries", qty: 1 }, { itemId: "kfc-drink-pepsi", qty: 1 }] },
      { tableName: "K6", lines: [{ itemId: "kfc-burger-crispy", qty: 2 }, { itemId: "kfc-side-egg-tart", qty: 2 }] },
      { tableName: "K10", timingItemId: "kfc-table-family", startedMinutesAgo: 38, lines: [{ itemId: "kfc-chicken-strips", qty: 2 }, { itemId: "kfc-drink-juice", qty: 2 }] },
      { tableName: "K9", lines: [{ itemId: "kfc-burger-orleans", qty: 1 }, { itemId: "kfc-combo-lunch", qty: 2 }] },
    ],
    livePickups: [
      { key: "PU-LIVE-01", customerName: "肯德基取餐·刘", lines: [{ itemId: "kfc-burger-crispy", qty: 1 }, { itemId: "kfc-drink-pepsi", qty: 1 }] },
    ],
    orders: [
      { key: "001", tableName: "K1", channel: "Paid by Cash", lines: [{ itemId: "kfc-burger-crispy", qty: 2 }, { itemId: "kfc-side-egg-tart", qty: 2 }], daysAgo: 0, hour: 10 },
      { key: "002", tableName: "K2", channel: "POS Machine", lines: [{ itemId: "kfc-burger-orleans", qty: 1 }, { itemId: "kfc-drink-juice", qty: 2 }], daysAgo: 0, hour: 12 },
      { key: "003", tableName: "K5", channel: "Paid by Cash", lines: [{ itemId: "kfc-chicken-original", qty: 2 }, { itemId: "kfc-side-fries", qty: 1 }], daysAgo: 1, hour: 11 },
      { key: "004", tableName: "K7", channel: "POS Machine", lines: [{ itemId: "kfc-chicken-strips", qty: 2 }, { itemId: "kfc-drink-pepsi", qty: 2 }], daysAgo: 1, hour: 19 },
      { key: "005", tableName: "K4", channel: "Paid by Cash", lines: [{ itemId: "kfc-burger-crispy", qty: 1 }, { itemId: "kfc-chicken-original", qty: 1 }], daysAgo: 2, hour: 13 },
      { key: "006", tableName: "K8", channel: "Split Payment", lines: [{ itemId: "kfc-side-fries", qty: 3 }, { itemId: "kfc-side-egg-tart", qty: 4 }], daysAgo: 3, hour: 12 },
      { key: "007", tableName: "K1", channel: "Paid by Cash", lines: [{ itemId: "kfc-burger-orleans", qty: 2 }, { itemId: "kfc-drink-pepsi", qty: 2 }], daysAgo: 4, hour: 18 },
      { key: "008", tableName: "K10", channel: "POS Machine", lines: [{ itemId: "kfc-chicken-original", qty: 3 }, { itemId: "kfc-drink-juice", qty: 3 }], daysAgo: 5, hour: 11 },
      { key: "009", tableName: "K3", channel: "Paid by Cash", lines: [{ itemId: "kfc-chicken-strips", qty: 1 }, { itemId: "kfc-burger-crispy", qty: 1 }], daysAgo: 6, hour: 14 },
      { key: "010", tableName: "K9", channel: "Unpaid", lines: [{ itemId: "kfc-burger-orleans", qty: 2 }, { itemId: "kfc-side-fries", qty: 2 }], daysAgo: 7, hour: 20 },
      { key: "011", tableName: "K2", channel: "Paid by Cash", lines: [{ itemId: "kfc-side-egg-tart", qty: 6 }, { itemId: "kfc-drink-pepsi", qty: 2 }], daysAgo: 9, hour: 15 },
      { key: "012", tableName: "K6", channel: "POS Machine", lines: [{ itemId: "kfc-chicken-original", qty: 2 }, { itemId: "kfc-chicken-strips", qty: 1 }], daysAgo: 11, hour: 12 },
      ...EXTRA_ORDERS_KFC,
    ],
    pendingOrders: [
      { key: "p1", tableName: "K2", status: "Pending", username: "堂食·小陈", lines: [{ itemId: "kfc-burger-crispy", qty: 1 }, { itemId: "kfc-drink-pepsi", qty: 1 }], minutesAgo: 6 },
      { key: "p2", tableName: "K5", status: "Pending", username: "扫码·游客872", lines: [{ itemId: "kfc-chicken-original", qty: 1 }, { itemId: "kfc-side-fries", qty: 1 }], minutesAgo: 18 },
      { key: "p3", tableName: "K8", status: "Paid", username: "前台结账", lines: [{ itemId: "kfc-burger-orleans", qty: 2 }, { itemId: "kfc-side-egg-tart", qty: 2 }], minutesAgo: 40 },
      { key: "p4", tableName: "K1", status: "Delivery", username: "美团外卖", lines: [{ itemId: "kfc-chicken-strips", qty: 2 }, { itemId: "kfc-drink-juice", qty: 1 }], minutesAgo: 12 },
      { key: "p5", tableName: "K10", status: "Pending", username: "家庭聚会·6人", lines: [{ itemId: "kfc-combo-bucket", qty: 1 }], minutesAgo: 25 },
    ],
  },
  {
    storeId: "demo-mcd-sh-200120-103",
    storeImage: STORE_IMAGES.mcd,
    seatEntries: MCD_SEATS,
    input: {
      storeName: "McDonald's",
      storeNameCHI: "麦当劳",
      taxRate: "6",
      city: "Shanghai",
      physicalAddress: "黄浦区淮海中路 300 号",
      state: "SH",
      zipCode: "200120",
      phone: "021-63881234",
      description: "麦当劳 · 演示门店",
    },
    menuItems: MCD_ITEMS,
    categories: [
      { id: "mcd-cat-service", name: "Table Service", nameCN: "开台服务", categoryCHI: "开台服务" },
      { id: "mcd-cat-burger", name: "Burgers", nameCN: "汉堡", categoryCHI: "汉堡" },
      { id: "mcd-cat-combo", name: "Combos", nameCN: "套餐", categoryCHI: "套餐" },
      { id: "mcd-cat-chicken", name: "Chicken", nameCN: "炸鸡小食", categoryCHI: "炸鸡小食" },
      { id: "mcd-cat-sides", name: "Sides", nameCN: "小食", categoryCHI: "小食" },
      { id: "mcd-cat-drinks", name: "Drinks", nameCN: "饮品", categoryCHI: "饮品" },
    ],
    liveTables: [
      { tableName: "M1", lines: [{ itemId: "mcd-burger-big-mac", qty: 1 }, { itemId: "mcd-fries", qty: 1 }, { itemId: "mcd-coke", qty: 1 }] },
      { tableName: "M6", lines: [{ itemId: "mcd-nuggets", qty: 2 }, { itemId: "mcd-tea", qty: 1 }] },
      { tableName: "M4", timingItemId: "mcd-table-counter", startedMinutesAgo: 28, lines: [{ itemId: "mcd-burger-spicy", qty: 2 }, { itemId: "mcd-pie", qty: 1 }] },
      { tableName: "M9", lines: [{ itemId: "mcd-burger-grilled", qty: 3 }, { itemId: "mcd-fries", qty: 2 }, { itemId: "mcd-coke", qty: 3 }] },
    ],
    livePickups: [
      { key: "PU-LIVE-01", customerName: "麦乐送·周", lines: [{ itemId: "mcd-combo-mega", qty: 1 }] },
      { key: "PU-LIVE-02", customerName: "到店取·孙", lines: [{ itemId: "mcd-burger-filet", qty: 1 }, { itemId: "mcd-coke", qty: 1 }] },
    ],
    orders: [
      { key: "001", tableName: "M2", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-spicy", qty: 2 }, { itemId: "mcd-coke", qty: 2 }], daysAgo: 0, hour: 9 },
      { key: "002", tableName: "M3", channel: "POS Machine", lines: [{ itemId: "mcd-burger-grilled", qty: 1 }, { itemId: "mcd-pie", qty: 2 }], daysAgo: 0, hour: 11 },
      { key: "003", tableName: "M4", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-big-mac", qty: 2 }, { itemId: "mcd-fries", qty: 2 }], daysAgo: 1, hour: 12 },
      { key: "004", tableName: "M5", channel: "POS Machine", lines: [{ itemId: "mcd-nuggets", qty: 2 }, { itemId: "mcd-tea", qty: 2 }], daysAgo: 1, hour: 18 },
      { key: "005", tableName: "M7", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-filet", qty: 2 }, { itemId: "mcd-coke", qty: 2 }], daysAgo: 2, hour: 13 },
      { key: "006", tableName: "M8", channel: "Split Payment", lines: [{ itemId: "mcd-burger-big-mac", qty: 1 }, { itemId: "mcd-burger-spicy", qty: 1 }, { itemId: "mcd-fries", qty: 2 }], daysAgo: 3, hour: 19 },
      { key: "007", tableName: "M1", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-grilled", qty: 2 }, { itemId: "mcd-pie", qty: 2 }], daysAgo: 4, hour: 11 },
      { key: "008", tableName: "M10", channel: "POS Machine", lines: [{ itemId: "mcd-nuggets", qty: 3 }, { itemId: "mcd-coke", qty: 3 }], daysAgo: 5, hour: 14 },
      { key: "009", tableName: "M2", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-big-mac", qty: 3 }, { itemId: "mcd-fries", qty: 3 }], daysAgo: 6, hour: 12 },
      { key: "010", tableName: "M9", channel: "Unpaid", lines: [{ itemId: "mcd-burger-spicy", qty: 2 }, { itemId: "mcd-tea", qty: 1 }], daysAgo: 7, hour: 20 },
      { key: "011", tableName: "M6", channel: "Paid by Cash", lines: [{ itemId: "mcd-burger-filet", qty: 1 }, { itemId: "mcd-nuggets", qty: 2 }], daysAgo: 9, hour: 16 },
      { key: "012", tableName: "M3", channel: "POS Machine", lines: [{ itemId: "mcd-burger-big-mac", qty: 2 }, { itemId: "mcd-coke", qty: 2 }], daysAgo: 13, hour: 10 },
      ...EXTRA_ORDERS_MCD,
    ],
    pendingOrders: [
      { key: "p1", tableName: "M2", status: "Pending", username: "小程序·Alice", lines: [{ itemId: "mcd-burger-big-mac", qty: 1 }, { itemId: "mcd-fries", qty: 1 }], minutesAgo: 4 },
      { key: "p2", tableName: "M5", status: "Pending", username: "王先生", lines: [{ itemId: "mcd-burger-spicy", qty: 2 }, { itemId: "mcd-coke", qty: 2 }], minutesAgo: 15 },
      { key: "p3", tableName: "M7", status: "Paid", username: "自助点餐机", lines: [{ itemId: "mcd-nuggets", qty: 2 }, { itemId: "mcd-tea", qty: 1 }], minutesAgo: 28 },
      { key: "p4", tableName: "M3", status: "Delivery", username: "麦乐送", lines: [{ itemId: "mcd-burger-grilled", qty: 2 }, { itemId: "mcd-pie", qty: 2 }], minutesAgo: 7 },
      { key: "p5", tableName: "M10", status: "Pending", username: "家庭客·4人", lines: [{ itemId: "mcd-burger-big-mac", qty: 4 }, { itemId: "mcd-fries", qty: 2 }], minutesAgo: 52 },
      { key: "p6", tableName: "M9", status: "Pending", username: "预约·聚会桌开台", lines: [{ itemId: "mcd-table-party", qty: 1 }], minutesAgo: 9 },
    ],
  },
];

export function buildStoreDocument(uid, definition) {
  const { storeId, input, menuItems, categories, seatEntries, storeImage } = definition;
  return {
    Name: input.storeName,
    storeNameCHI: input.storeNameCHI,
    Address: input.city,
    physical_address: input.physicalAddress ?? input.city,
    State: input.state,
    ZipCode: input.zipCode,
    Phone: input.phone,
    Description: input.description ?? "",
    TaxRate: input.taxRate,
    Image: storeImage ?? STORE_IMAGES.tastien,
    Open_time: OPEN_TIME,
    key: buildMenu(categories, menuItems),
    globalModification: GLOBAL_MODS,
    restaurant_seat_arrangement: buildSeatLayoutFromEntries(seatEntries),
    stripe_store_acct: "",
    storeOwnerId: uid,
    dailyPayout: false,
  };
}

export function getMenuItemMap(definition) {
  return new Map(definition.menuItems.map((entry) => [entry.id, entry]));
}

export function getTables(definition) {
  return tableNamesFromEntries(definition.seatEntries);
}
