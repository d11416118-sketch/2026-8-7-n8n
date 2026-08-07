export type Product = {
  id: string;
  storeId: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  accent: string;
  eyebrow: string;
  description: string;
  features: string[];
};

export const products: Product[] = [
  {
    id: "prod_101",
    storeId: "store_001",
    name: "StudyPad Air 11",
    category: "平板",
    price: 8990,
    stock: 18,
    accent: "mint",
    eyebrow: "學生首選",
    description: "輕巧 11 吋學習平板，兼顧筆記、閱讀與整天續航。",
    features: ["8GB 記憶體", "12 小時續航", "僅 460g"],
  },
  {
    id: "prod_102",
    storeId: "store_001",
    name: "FocusLamp Mini",
    category: "生活",
    price: 1490,
    stock: 7,
    accent: "sun",
    eyebrow: "低庫存",
    description: "三段色溫與無段亮度，為書桌留下一束舒服的光。",
    features: ["高演色 Ra95", "USB-C", "定時休息提醒"],
  },
  {
    id: "prod_103",
    storeId: "store_001",
    name: "KeyFlow 75",
    category: "鍵盤",
    price: 2390,
    stock: 12,
    accent: "lilac",
    eyebrow: "本週人氣",
    description: "安靜俐落的 75% 配列，適合宿舍、辦公室與行動工作。",
    features: ["三模連線", "熱插拔", "Mac / Windows"],
  },
  {
    id: "prod_201",
    storeId: "store_002",
    name: "LiteBuds Mini",
    category: "音訊",
    price: 1790,
    stock: 26,
    accent: "sky",
    eyebrow: "通勤推薦",
    description: "小巧半入耳設計，讓通勤與線上課程聽得清楚又舒適。",
    features: ["24 小時總續航", "雙麥克風", "低延遲模式"],
  },
  {
    id: "prod_202",
    storeId: "store_002",
    name: "CarryHub 7-in-1",
    category: "配件",
    price: 1190,
    stock: 5,
    accent: "coral",
    eyebrow: "剩餘 5 件",
    description: "一個接口接回螢幕、記憶卡、網路與工作效率。",
    features: ["4K HDMI", "100W PD", "鋁合金機身"],
  },
  {
    id: "prod_203",
    storeId: "store_002",
    name: "PowerNest 65W",
    category: "配件",
    price: 990,
    stock: 32,
    accent: "ink",
    eyebrow: "輕裝出門",
    description: "筆電與手機共用一顆氮化鎵快充，旅行不再帶滿充電器。",
    features: ["雙 USB-C", "GaN 快充", "折疊插腳"],
  },
];

export const demoOrders = [
  { id: "FM-0821", customer: "林小姐", total: 10380, status: "待出貨", time: "09:42", items: 2 },
  { id: "FM-0820", customer: "陳先生", total: 1790, status: "已付款", time: "09:18", items: 1 },
  { id: "FM-0819", customer: "楊同學", total: 3880, status: "已完成", time: "昨天", items: 2 },
];

export const demoTickets = [
  { id: "ticket_001", customer: "王小美", topic: "保固範圍確認", status: "等待賣家", time: "4 分鐘前", message: "平板摔到造成的螢幕破裂也在保固內嗎？" },
  { id: "ticket_002", customer: "張先生", topic: "配送時間", status: "AI 已解決", time: "18 分鐘前", message: "今天下單，週五以前會到嗎？" },
  { id: "ticket_003", customer: "Lina", topic: "鍵盤相容性", status: "已解決", time: "昨天", message: "KeyFlow 75 可以連 iPad 嗎？" },
];
