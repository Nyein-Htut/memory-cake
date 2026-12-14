const BURMESE_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

export function toAsciiDigits(s) {
  return String(s || "").replace(/[၀-၉]/g, (d) =>
    String(BURMESE_DIGITS.indexOf(d))
  );
}

const ZH_DIGITS = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4,
  五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

function parseChineseNumber(value) {
  if (!value) return value;

  if (value.includes("十")) {
    const [left, right] = value.split("十");
    const tens = left ? (ZH_DIGITS[left] ?? 0) : 1;
    const units = right ? (ZH_DIGITS[right] ?? 0) : 0;
    return String(tens * 10 + units);
  }

  return [...value].map((c) => ZH_DIGITS[c] ?? "").join("");
}

function zhNumbers(s) {
  return s.replace(/[零〇一二两三四五六七八九十]+/g, parseChineseNumber);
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
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const ACKNOWLEDGEMENTS = [
  "ok", "okay", "okay then", "alright", "all right",
  "sounds good", "got it", "understood", "that's fine",
  "that is fine", "perfect", "great", "cool",
  "好的", "好", "行", "可以", "知道了", "明白了",
  "好呀", "没问题", "โอเค",
  "ဟုတ်", "ဟုတ်ကဲ့", "အိုကေ", "ကောင်းပြီ",
  "ရပါတယ်", "အဆင်ပြေပါတယ်",
];

const RULES = [
  {
    id: "cancel",
    kw: {
      en: ["cancel", "cancel order", "start over", "never mind", "nevermind", "forget it"],
      zh: ["取消", "取消订单", "重新开始", "算了"],
      my: ["ပယ်ဖျက်", "မလုပ်တော့", "အစကပြန်စ"],
    },
  },
  {
    id: "address",
    kw: {
      en: [
        "address", "your address", "where are you", "where is the shop",
        "where is your shop", "shop location", "store location",
        "location", "located", "directions", "how to get there",
        "pickup", "pick up", "visit your shop",
      ],
      zh: ["地址", "在哪", "哪里", "位置", "怎么去", "店在哪里", "店铺地址"],
      my: ["လိပ်စာ", "ဘယ်မှာလဲ", "ဘယ်မှာရှိ", "ဆိုင်ဘယ်မှာ", "ဆိုင်လိပ်စာ"],
    },
  },
  {
    id: "payment",
    kw: {
      en: [
        "payment", "pay", "how to pay", "payment method", "payment methods",
        "kpay", "wave", "wave pay", "transfer", "bank transfer",
        "qr", "qr code", "pay by", "how can i pay",
      ],
      zh: ["付款", "支付", "转账", "怎么付", "如何付款", "二维码", "付款方式"],
      my: ["ငွေပေး", "ငွေလွှဲ", "ပေးချေ", "ဘယ်လိုငွေပေး", "ငွေပေးချေမှု"],
    },
  },
  {
    id: "delivery",
    kw: {
      en: [
        "delivery", "deliver", "delivered", "shipping", "ship to",
        "township", "townships", "which township", "what township",
        "which townships", "what townships", "which areas",
        "what areas", "delivery area", "delivery areas",
        "areas do you deliver", "where do you deliver",
        "do you deliver to", "can you deliver to",
        "delivery fee", "delivery fees", "delivery charge",
        "delivery charges", "shipping fee", "shipping cost",
        "available townships", "townships available",
      ],
      zh: [
        "配送", "送货", "运费", "外送", "送到", "配送范围",
        "哪些区域", "哪些地区", "送到哪里", "可以送到",
        "配送费", "送货费",
      ],
      my: [
        "ပို့ခ", "ပို့ဆောင်", "မြို့နယ်", "ဘယ်မြို့နယ်",
        "ဘယ်မြို့နယ်တွေ", "ဘယ်နေရာတွေ", "ဘယ်အရပ်တွေ",
        "ပို့ပေးလား", "ပို့ပေးနိုင်လား", "ဘယ်နေရာကိုပို့",
        "ပို့တဲ့နေရာ", "ပို့ဆောင်ခ",
      ],
    },
  },
  {
    id: "price",
    kw: {
      en: [
        "price", "prices", "price list", "how much", "how much is",
        "how much are", "cost", "costs", "cake cost", "size",
        "sizes", "cake size", "cake sizes", "inch", "inches",
        "pricing", "price range",
      ],
      zh: [
        "价格", "价钱", "多少钱", "尺寸", "大小", "几寸",
        "寸", "价格表", "蛋糕价格", "蛋糕多少钱",
      ],
      my: [
        "ဈေး", "စျေး", "ဈေးနှုန်း", "ဘယ်လောက်",
        "ဘယ်လောက်ကျ", "အရွယ်အစား", "လက်မ",
        "ကိတ်ဈေး", "ကိတ်စျေး",
      ],
    },
  },
  {
    id: "flavors",
    kw: {
      en: [
        "flavor", "flavour", "flavors", "flavours",
        "taste", "tastes", "available flavors", "available flavours",
        "what flavors", "what flavours",
      ],
      zh: ["口味", "味道", "有哪些口味", "什么口味"],
      my: ["အရသာ", "ဘာအရသာ", "ဘယ်အရသာ"],
    },
  },
  {
    id: "fillings",
    kw: {
      en: [
        "filling", "fillings", "cake filling", "fruit",
        "jam", "inside the cake", "inside filling",
      ],
      zh: ["夹心", "馅", "水果", "夹馅", "有什么夹心"],
      my: ["ကြားညှပ်", "ယို", "သစ်သီး", "ကိတ်အတွင်း"],
    },
  },
  {
    id: "browse",
    kw: {
      en: [
        "what kind", "what kinds", "what cake", "what cakes",
        "types of cake", "type of cake", "cake available",
        "available cake", "available cakes", "menu", "catalog",
        "catalogue", "design", "designs", "cake design",
        "cake designs", "photos", "pictures", "browse",
        "cake list", "show me", "show me some", "let me see",
        "can i see", "see the cakes", "see your cakes",
        "what do you have", "what's available", "what is available",
      ],
      zh: [
        "什么蛋糕", "哪些蛋糕", "有什么", "款式", "样式",
        "图片", "照片", "看看", "菜单", "作品", "种类",
        "有哪些", "蛋糕图片", "看蛋糕",
      ],
      my: [
        "ကိတ်အမျိုးအစား", "ဘာကိတ်", "ဘယ်လိုကိတ်",
        "ဒီဇိုင်း", "ကြည့်ချင်", "ပုံတွေ", "ကိတ်ပုံ",
        "ကိတ်တွေပြပါ", "ကိတ်ကြည့်မယ်",
      ],
    },
  },
  {
    id: "order",
    kw: {
      en: [
        "order", "ordering", "want to order", "place an order",
        "make an order", "buy", "book", "I'd like to order",
        "i want to buy", "how to order", "how can i order",
        "start an order",
      ],
      zh: ["订", "下单", "预定", "预订", "购买", "怎么买", "想要", "我要订"],
      my: ["မှာချင်", "မှာမယ်", "မှာယူ", "အော်ဒါတင်", "ဝယ်ချင်", "ဝယ်မယ်"],
    },
  },
  {
    id: "human",
    kw: {
      en: [
        "human", "staff", "agent", "real person", "talk to",
        "contact", "customer service", "team", "speak to someone",
        "talk to someone", "customer support",
      ],
      zh: ["人工", "客服", "真人", "联系", "人工客服"],
      my: ["ဝန်ထမ်း", "ဆက်သွယ်", "လူနဲ့ပြော", "ဝန်ထမ်းနဲ့ပြော"],
    },
  },
  {
    id: "thanks",
    kw: {
      en: ["thanks", "thank you", "thank you so much", "thx", "many thanks"],
      zh: ["谢谢", "多谢", "感谢", "非常感谢"],
      my: ["ကျေးဇူး", "ကျေးဇူးတင်ပါတယ်", "အများကြီးကျေးဇူးတင်"],
    },
  },
  {
    id: "bye",
    kw: {
      en: ["bye", "goodbye", "see you", "talk later"],
      zh: ["再见", "拜拜", "回头见"],
      my: ["တာ့တာ", "နောက်မှတွေ့မယ်"],
    },
  },
  {
    id: "greeting",
    kw: {
      en: [
        "hi", "hello", "hey", "hiya", "good morning",
        "good afternoon", "good evening", "are you there",
        "anyone there", "hello there",
      ],
      zh: ["你好", "您好", "哈喽", "嗨", "早上好", "下午好", "晚上好", "在吗", "在不在"],
      my: ["မင်္ဂလာပါ", "မင်ဂလာပါ", "ဟယ်လို", "ဟိုင်း", "ရှိလား"],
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
  const clean = text.replace(/[.!?,;:。！？、，]+$/g, "");

  // Treat short acknowledgements as acknowledgements, not as order details.
  if (ACKNOWLEDGEMENTS.includes(clean)) {
    return { id: "ack", size: numberIn(raw) };
  }

  let best = { id: null, score: 0 };

  for (const rule of RULES) {
    let score = 0;

    for (const list of Object.values(rule.kw)) {
      for (const kw of list) {
        const k = norm(kw);
        if (hit(text, k)) {
          score += k.length >= 4 ? 2 : 1;
        }
      }
    }

    if (score > best.score) {
      best = { id: rule.id, score };
    }
  }

  return { id: best.id, size: numberIn(raw) };
}

// Match typed text to one of the admin's options (Chinese / English / Burmese labels).
export function matchOption(raw, options, { numeric = false } = {}) {
  const text = norm(raw);
  if (!text || !options?.length) return null;

  const labels = (o) =>
    [o.label, o.labelEn, o.labelMy].filter(Boolean).map(norm);

  const exact = options.find((o) => labels(o).includes(text));
  if (exact) return exact;

  if (numeric) {
    const n = numberIn(raw);

    if (n !== null) {
      const hits = options.filter((o) =>
        [o.label, o.labelEn, o.labelMy].some(
          (l) => l && numberIn(l) === n
        )
      );

      if (hits.length === 1) return hits[0];
    }
  }

  const contains = options.filter((o) =>
    labels(o).some(
      (l) =>
        l.length >= 2 &&
        (text.includes(l) || (text.length >= 2 && l.includes(text)))
    )
  );

  return contains.length === 1 ? contains[0] : null;
}
