
const BURMESE_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

export function toAsciiDigits(s) {
  return String(s || "").replace(/[၀-၉]/g, (d) =>
    String(BURMESE_DIGITS.indexOf(d))
  );
}

function zhNumbers(s) {
  return s
    .replace(/十二/g, "12")
    .replace(/十/g, "10")
    .replace(/一/g, "1").replace(/二/g, "2").replace(/三/g, "3")
    .replace(/四/g, "4").replace(/五/g, "5").replace(/六/g, "6")
    .replace(/七/g, "7").replace(/八/g, "8").replace(/九/g, "9");
}

export function numberIn(s) {
  const t = zhNumbers(toAsciiDigits(String(s || "")));
  const m = t.match(/\d+/);
  return m ? Number(m[0]) : null;
}

const norm = (s) =>
  toAsciiDigits(s)
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function addDays(dateString, days) {
  const d = new Date(`${dateString}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function todayYangon() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Yangon",
  });
}

// Understand common English, Chinese and Burmese delivery-date/time wording.
export function parseDeliveryRequest(raw) {
  const text = norm(raw);
  const ascii = zhNumbers(toAsciiDigits(text));

  let date = null;

  if (
    /tomorrow|tmr|明天|明日|မနက်ဖြန်/.test(ascii)
  ) {
    date = addDays(todayYangon(), 1);
  } else if (
    /today|tonight|this evening|今天|今日|今晚|今天晚上|ဒီနေ့|ဒီည/.test(ascii)
  ) {
    date = todayYangon();
  }

  const timeMatch = ascii.match(
    /(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?=点|時|နာရီ|am\b|pm\b|$)/
  );

  let time = null;

  if (timeMatch) {
    let hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2] || 0);
    const period = timeMatch[3];

    const morning = /morning|上午|早上|မနက်/.test(ascii);
    const evening = /evening|tonight|晚上|下午|傍晚|ညနေ|ည/.test(ascii);

    if (period === "pm" || (!period && evening && hour < 12)) {
      if (hour < 12) hour += 12;
    } else if (period === "am" || (!period && morning && hour === 12)) {
      if (hour === 12) hour = 0;
    }

    if (
      hour >= 0 && hour <= 23 &&
      minute >= 0 && minute <= 59
    ) {
      time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    }
  }

  return { date, time };
}

const ACKNOWLEDGEMENTS = {
  en: ["ok", "okay", "okay then", "alright", "all right", "sounds good", "got it", "understood", "sure", "that works", "fine", "yes", "yep", "yeah"],
  zh: ["好的", "好呀", "可以", "没问题", "知道了", "明白了", "行", "嗯嗯"],
  my: ["ဟုတ်ကဲ့", "ဟုတ်ပါတယ်", "ရပါတယ်", "အိုကေ", "ကောင်းပြီ", "သိပါပြီ", "အင်း"],
};

const RULES = [
  { id: "cancel", kw: { en: ["cancel", "start over", "never mind"], zh: ["取消", "重新开始", "算了"], my: ["ပယ်ဖျက်", "မလုပ်တော့"] } },
  {
    id: "address",
    kw: {
      en: ["address", "where are you", "location", "located", "where is the shop", "pickup", "pick up", "where is your store", "where can i find you", "shop location", "your location"],
      zh: ["地址", "在哪", "哪里", "位置", "怎么去"],
      my: ["လိပ်စာ", "ဘယ်မှာလဲ", "ဘယ်မှာ"],
    },
  },
  {
    id: "payment",
    kw: {
      en: ["payment", "pay", "kpay", "wave", "transfer", "qr", "how can i pay", "payment methods", "how do i make payment"],
      zh: ["付款", "支付", "转账", "怎么付", "二维码"],
      my: ["ငွေပေး", "ငွေလွှဲ", "ပေးချေ"],
    },
  },
  {
    id: "delivery",
    kw: {
      en: ["delivery", "deliver", "shipping", "township", "delivery fee", "do you deliver", "delivery options", "deliver to my area", "how much is delivery", "which townships"],
      zh: ["配送", "送货", "运费", "外送", "送到"],
      my: ["ပို့ခ", "ပို့ဆောင်", "မြို့နယ်"],
    },
  },
  {
    id: "price",
    kw: {
      en: ["price", "prices", "how much", "cost", "size", "sizes", "inch", "inches", "how much does it cost", "cake price", "price list", "what are your prices"],
      zh: ["价格", "价钱", "多少钱", "尺寸", "大小", "几寸", "寸"],
      my: ["ဈေး", "ဘယ်လောက်", "အရွယ်အစား", "လက်မ"],
    },
  },
  {
    id: "flavors",
    kw: {
      en: ["flavor", "flavour", "flavors", "flavours", "taste", "what flavours do you have", "available flavours", "cake flavours"],
      zh: ["口味", "味道"],
      my: ["အရသာ"],
    },
  },
  {
    id: "fillings",
    kw: {
      en: ["filling", "fillings", "fruit", "jam", "what fillings do you have", "available fillings", "filling options"],
      zh: ["夹心", "馅", "水果"],
      my: ["ကြားညှပ်", "ယို", "သစ်သီး"],
    },
  },
  {
    id: "browse",
    kw: {
      en: ["what kind", "what cake", "what cakes", "types of cake", "cake available", "available cake", "menu", "catalog", "catalogue", "design", "designs", "photos", "pictures", "browse", "cake list", "show me", "can i see", "show me the cakes", "what do you have", "cake collection", "cake gallery"],
      zh: ["什么蛋糕", "哪些蛋糕", "有什么", "款式", "样式", "图片", "照片", "看看", "菜单", "作品", "种类", "有哪些"],
      my: ["ကိတ်အမျိုးအစား", "ဘာကိတ်", "ဘယ်လိုကိတ်", "ဒီဇိုင်း", "ကြည့်ချင်", "ပုံတွေ"],
    },
  },
  {
    id: "order",
    kw: {
      en: ["order", "ordering", "want to order", "place an order", "buy", "book"],
      zh: ["订", "下单", "预定", "预订", "购买", "怎么买", "想要"],
      my: ["မှာချင်", "မှာမယ်", "မှာ", "ဝယ်"],
    },
  },
  {
    id: "human",
    kw: {
      en: ["human", "staff", "agent", "real person", "talk to", "contact", "customer service", "team"],
      zh: ["人工", "客服", "真人", "联系"],
      my: ["ဝန်ထမ်း", "ဆက်သွယ်"],
    },
  },
  { id: "thanks", kw: { en: ["thanks", "thank you", "thx", "thank you so much", "many thanks"], zh: ["谢谢", "多谢", "感谢"], my: ["ကျေးဇူး"] } },
  { id: "bye", kw: { en: ["bye", "goodbye"], zh: ["再见", "拜拜"], my: ["တာ့တာ"] } },
  {
    id: "greeting",
    kw: {
      en: ["hi", "hello", "hey", "hiya", "good morning", "good afternoon", "good evening"],
      zh: ["你好", "您好", "哈喽", "嗨", "早上好", "下午好", "晚上好", "在吗", "在不在"],
      my: ["မင်္ဂလာပါ", "မင်ဂလာပါ", "ဟယ်လို", "ဟိုင်း"],
    },
  },
];

function hit(text, kw) {
  if (/^[a-z0-9' ]+$/.test(kw)) {
    const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(text);
  }
  return text.includes(kw);
}

export function detectIntent(raw) {
  const text = norm(raw);

  if (Object.values(ACKNOWLEDGEMENTS).flat().some((phrase) => norm(phrase) === text)) {
    return { id: "ack", size: numberIn(raw) };
  }

  // Delivery-time questions must win over the general delivery-fee intent.
  const hasTime = /(?:\d{1,2})(?::\d{2})?\s*(?:am|pm)?\s*(?:点|時|နာရီ|am\b|pm\b|$)/i.test(text);
  const hasDate = /today|tomorrow|tonight|明天|明日|今天|今日|今晚|ဒီနေ့|ဒီည|မနက်ဖြန်/.test(text);
  const asksDelivery =
    /can|could|possible|available|ok|okay|deliver|delivery|送到|配送|送货|可以|能|ပို့|ရလား|ရနိုင်|ပို့ပေး/.test(text);

  if ((hasTime || hasDate) && asksDelivery) {
    const parsed = parseDeliveryRequest(raw);
    return {
      id: "availability",
      date: parsed.date,
      time: parsed.time,
    };
  }

  let best = { id: null, score: 0 };

  for (const rule of RULES) {
    let score = 0;

    for (const list of Object.values(rule.kw)) {
      for (const kw of list) {
        const k = norm(kw);
        if (hit(text, k)) score += k.length >= 4 ? 2 : 1;
      }
    }

    if (score > best.score) best = { id: rule.id, score };
  }

  return { id: best.id, size: numberIn(raw) };
}

export function matchOption(raw, options, { numeric = false } = {}) {
  const text = norm(raw);
  if (!text || !options?.length) return null;

  const labels = (o) => [o.label, o.labelEn, o.labelMy].filter(Boolean).map(norm);

  const exact = options.find((o) => labels(o).includes(text));
  if (exact) return exact;

  if (numeric) {
    const n = numberIn(raw);
    if (n !== null) {
      const hits = options.filter((o) =>
        [o.label, o.labelEn, o.labelMy].some((l) => numberIn(l) === n)
      );
      if (hits.length === 1) return hits[0];
    }
  }

  const contains = options.filter((o) =>
    labels(o).some((l) => l.length >= 2 && (text.includes(l) || (text.length >= 2 && l.includes(text))))
  );

  return contains.length === 1 ? contains[0] : null;
}
