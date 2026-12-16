
const BURMESE_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

export function toAsciiDigits(value) {
  return String(value || "").replace(/[၀-၉]/g, (digit) =>
    String(BURMESE_DIGITS.indexOf(digit))
  );
}

function zhNumbers(value) {
  let text = String(value || "");

  const direct = {
    零: "0",
    〇: "0",
    一: "1",
    二: "2",
    两: "2",
    三: "3",
    四: "4",
    五: "5",
    六: "6",
    七: "7",
    八: "8",
    九: "9",
  };

  // Convert Chinese numbers from 0 to 99.
  text = text.replace(
    /[零〇一二两三四五六七八九十]{1,3}/g,
    (match) => {
      if (!match.includes("十")) {
        return [...match]
          .map((char) => direct[char] ?? char)
          .join("");
      }

      const [left, right] = match.split("十");

      const tens = left ? Number(direct[left]) : 1;
      const units = right ? Number(direct[right]) : 0;

      return String(tens * 10 + units);
    }
  );

  return text;
}

export function numberIn(value) {
  const text = zhNumbers(toAsciiDigits(String(value || "")));
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

export function norm(value) {
  return toAsciiDigits(String(value || ""))
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/[!！?？,，。．…~～]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(value) {
  return norm(value).replace(/\s/g, "");
}

function hasAny(text, phrases) {
  return phrases.some((phrase) => {
    const p = norm(phrase);
    if (!p) return false;

    if (/^[a-z0-9 ]+$/i.test(p)) {
      return new RegExp(
        `(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`,
        "i"
      ).test(text);
    }

    return text.includes(p);
  });
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function todayYangon() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Yangon",
  });
}

function parseChineseHour(text) {
  const match = text.match(
    /(凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜晚)?\s*(\d{1,2})(?::(\d{2}))?\s*(点|时)(半|一刻|三刻)?/
  );

  if (!match) return null;

  let hour = Number(match[2]);
  let minute = Number(match[3] || 0);

  if (match[5] === "半") minute = 30;
  if (match[5] === "一刻") minute = 15;
  if (match[5] === "三刻") minute = 45;

  const period = match[1] || "";

  if (["下午", "傍晚", "晚上", "夜里", "夜晚"].includes(period)) {
    if (hour < 12) hour += 12;
  } else if (period === "中午" && hour < 11) {
    hour += 12;
  } else if (["凌晨", "早上", "上午"].includes(period) && hour === 12) {
    hour = 0;
  }

  if (hour > 23 || minute > 59) return null;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function parseBurmeseHour(text) {
  const match = text.match(
    /(မနက်အစောပိုင်း|မနက်|နေ့လယ်|ညနေ|ည|မွန်းတည့်)?\s*(\d{1,2})(?::(\d{2}))?\s*(နာရီ|နာရီခွဲ)?/
  );

  if (!match) return null;

  let hour = Number(match[2]);
  let minute = Number(match[3] || 0);

  if (match[4] === "နာရီခွဲ") minute = 30;

  const period = match[1] || "";

  if (["ညနေ", "ည"].includes(period) && hour < 12) {
    hour += 12;
  } else if (period === "နေ့လယ်" && hour < 11) {
    hour += 12;
  } else if (
    ["မနက်", "မနက်အစောပိုင်း"].includes(period) &&
    hour === 12
  ) {
    hour = 0;
  }

  if (hour > 23 || minute > 59) return null;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function parseEnglishHour(text) {
  const match = text.match(
    /(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\b/i
  );

  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const period = (match[3] || "").replace(/\./g, "").toLowerCase();

  const morning = /\b(morning|early morning)\b/i.test(text);
  const afternoon = /\b(afternoon|evening|tonight|night)\b/i.test(text);

  if (period === "pm" || (!period && afternoon && hour < 12)) {
    if (hour < 12) hour += 12;
  } else if (
    period === "am" ||
    (!period && morning && hour === 12)
  ) {
    if (hour === 12) hour = 0;
  }

  if (hour > 23 || minute > 59) return null;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function parseDeliveryRequest(raw, previous = null) {
  const text = norm(raw);
  const ascii = zhNumbers(text);

  let date = null;
  let time = null;

  const tomorrow = [
    "tomorrow", "tmr", "tmrw", "明天", "明日", "မနက်ဖြန်",
  ];

  const today = [
    "today", "tonight", "this evening", "this afternoon",
    "今天", "今日", "今晚", "ဒီနေ့", "ဒီည",
  ];

  const dayAfter = [
    "day after tomorrow", "明天后天", "后天", "နောက်တစ်နေ့",
  ];

  if (hasAny(ascii, dayAfter)) {
    date = addDays(todayYangon(), 2);
  } else if (hasAny(ascii, tomorrow)) {
    date = addDays(todayYangon(), 1);
  } else if (hasAny(ascii, today)) {
    date = todayYangon();
  }

  const chineseTime = parseChineseHour(ascii);
  const burmeseTime = parseBurmeseHour(ascii);
  const englishTime = parseEnglishHour(ascii);

  time = chineseTime || burmeseTime || englishTime;

  // Handle common relative expressions such as "tomorrow morning".
  if (!date && previous?.date && (
    /^(and|what about|how about|then|or)\b/i.test(text) ||
    /那|那么|那明天|ဒါဆို|ရော/.test(text)
  )) {
    date = previous.date;
  }

  // A time-only follow-up inherits the previous date.
  if (!date && time && previous?.date) {
    date = previous.date;
  }

  // A date-only follow-up can inherit the previous time.
  if (date && !time && previous?.time && (
    /呢|ရော|ဆိုရင်|what about|how about|then/.test(text)
  )) {
    time = previous.time;
  }

  return { date, time };
}

const ACKNOWLEDGEMENTS = [
  "ok", "okay", "okey", "oki", "okie", "okayy", "okayyy",
  "okayy", "alright", "all right", "alrighty", "sure",
  "yes", "yeah", "yep", "yup", "yess", "yesss",
  "got it", "understood", "sounds good", "that works",
  "fine", "perfect", "great", "cool", "done",
  "好的", "好", "好呀", "好哒", "可以", "没问题",
  "知道了", "明白了", "行", "嗯", "嗯嗯", "是的",
  "当然", "收到", "好哦", "好的呀",
  "ဟုတ်", "ဟုတ်ကဲ့", "ဟုတ်ပါတယ်", "ရပါတယ်",
  "အိုကေ", "အိုကေပါ", "ကောင်းပြီ", "သိပါပြီ",
  "အင်း", "အင်းပါ", "ရတယ်",
];

const EMOJI_ACK = /^(?:[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s])+$/u;

function isNewOrderRequest(text) {
  const value = compact(text);

  const phrases = [
    // English
    "another cake",
    "one more cake",
    "another order",
    "new order",
    "new cake",
    "place another order",
    "start another order",
    "start a new order",
    "order another cake",
    "i want another cake",
    "i want one more cake",
    "i'd like another cake",
    "i would like another cake",
    "i want to order again",
    "can i order another cake",

    // Chinese
    "再订一个蛋糕",
    "再订一个",
    "再下一个订单",
    "再下单",
    "我还想订",
    "我想再订",
    "再买一个蛋糕",
    "重新订一个蛋糕",
    "另一个蛋糕",
    "再来一个蛋糕",
    "再要一个蛋糕",

    // Burmese
    "နောက်ထပ်ကိတ်",
    "ကိတ်တစ်လုံးထပ်",
    "နောက်တစ်လုံးမှာ",
    "အော်ဒါအသစ်",
    "နောက်ထပ်အော်ဒါ",
    "ထပ်မှာချင်",
    "ကိတ်ထပ်မှာ",
  ];

  return phrases.some((phrase) => value.includes(compact(phrase)));
}

const RULES = [
  {
    id: "cancel",
    kw: {
      en: ["cancel", "cancel order", "stop order", "start over", "never mind", "nevermind", "forget it"],
      zh: ["取消", "取消订单", "不订了", "算了", "重新开始"],
      my: ["ပယ်ဖျက်", "မလုပ်တော့", "မမှာတော့", "ဖျက်မယ်"],
    },
  },
  {
    id: "human",
    kw: {
      en: ["human", "staff", "agent", "real person", "talk to someone", "talk to a person", "customer service", "customer support", "contact your team", "representative"],
      zh: ["人工", "客服", "真人", "联系工作人员", "找客服"],
      my: ["ဝန်ထမ်း", "လူနဲ့ပြော", "ဆက်သွယ်", "လူတစ်ယောက်နဲ့"],
    },
  },
  {
    id: "address",
    kw: {
      en: ["address", "where are you", "location", "located", "where is the shop", "pickup", "pick up", "where is your store", "where can i find you", "shop location", "your location"],
      zh: ["地址", "在哪", "哪里", "位置", "怎么去", "店在哪里"],
      my: ["လိပ်စာ", "ဘယ်မှာလဲ", "ဘယ်မှာရှိ", "ဆိုင်ဘယ်မှာ"],
    },
  },
  {
    id: "payment",
    kw: {
      en: ["payment", "pay", "kpay", "wave", "transfer", "qr", "how can i pay", "payment methods", "how do i make payment", "bank transfer"],
      zh: ["付款", "支付", "转账", "怎么付", "二维码", "怎么付款"],
      my: ["ငွေပေး", "ငွေလွှဲ", "ပေးချေ", "ဘယ်လိုငွေချေ"],
    },
  },
  {
    id: "availability",
    kw: {
      en: ["available", "availability", "can you deliver", "can it be delivered", "is it possible", "is that possible", "can i get it", "can i order for", "is it okay", "is it ok", "will that work", "what about tomorrow", "how about tomorrow"],
      zh: ["可以送", "能送", "可以配送", "能配送", "来得及吗", "可以吗", "能不能", "有时间吗", "有空吗", "明天呢", "几点可以"],
      my: ["ပို့လို့ရ", "ပို့ပေးလို့ရ", "ရနိုင်မလား", "အဆင်ပြေမလား", "မှာလို့ရ", "ရမလား", "ဖြစ်နိုင်မလား", "မနက်ဖြန်ရော"],
    },
  },
  {
    id: "delivery",
    kw: {
      en: ["delivery", "deliver", "shipping", "township", "delivery fee", "delivery options", "deliver to my area", "how much is delivery", "which townships"],
      zh: ["配送", "送货", "运费", "外送", "配送费", "送到"],
      my: ["ပို့ခ", "ပို့ဆောင်", "မြို့နယ်", "ပို့ခဘယ်လောက်"],
    },
  },
  {
    id: "price",
    kw: {
      en: ["price", "prices", "how much", "cost", "size", "sizes", "inch", "inches", "cake price", "price list", "what are your prices"],
      zh: ["价格", "价钱", "多少钱", "尺寸", "大小", "几寸", "寸"],
      my: ["ဈေး", "စျေး", "ဘယ်လောက်", "အရွယ်အစား", "လက်မ"],
    },
  },
  {
    id: "flavors",
    kw: {
      en: ["flavor", "flavour", "flavors", "flavours", "taste", "what flavours do you have", "available flavours", "cake flavours"],
      zh: ["口味", "味道", "什么味道"],
      my: ["အရသာ", "ဘာအရသာ"],
    },
  },
  {
    id: "fillings",
    kw: {
      en: ["filling", "fillings", "fruit", "jam", "what fillings do you have", "available fillings", "filling options"],
      zh: ["夹心", "馅", "水果夹心"],
      my: ["ကြားညှပ်", "ယို", "သစ်သီး"],
    },
  },
  {
    id: "browse",
    kw: {
      en: ["what kind", "what cake", "what cakes", "types of cake", "cake available", "available cake", "menu", "catalog", "catalogue", "design", "designs", "photos", "pictures", "browse", "cake list", "show me", "can i see", "what do you have", "cake collection", "cake gallery"],
      zh: ["什么蛋糕", "哪些蛋糕", "有什么", "款式", "样式", "图片", "照片", "看看", "菜单", "作品", "种类", "有哪些"],
      my: ["ကိတ်အမျိုးအစား", "ဘာကိတ်", "ဘယ်လိုကိတ်", "ဒီဇိုင်း", "ကြည့်ချင်", "ပုံတွေ"],
    },
  },
  {
    id: "order",
    kw: {
      en: ["order", "ordering", "want to order", "place an order", "buy", "book", "i want this", "this one please"],
      zh: ["订", "下单", "预定", "预订", "购买", "怎么买", "想要", "我要这个"],
      my: ["မှာချင်", "မှာမယ်", "မှာ", "ဝယ်", "ဒီဟာယူမယ်"],
    },
  },
  {
    id: "thanks",
    kw: {
      en: ["thanks", "thank you", "thx", "thank you so much", "many thanks", "thank u"],
      zh: ["谢谢", "多谢", "感谢", "谢谢你"],
      my: ["ကျေးဇူး", "ကျေးဇူးပါ", "ကျေးဇူးတင်"],
    },
  },
  {
    id: "bye",
    kw: {
      en: ["bye", "goodbye", "see you", "talk later"],
      zh: ["再见", "拜拜", "回头见"],
      my: ["တာ့တာ", "သွားတော့မယ်"],
    },
  },
  {
    id: "greeting",
    kw: {
      en: ["hi", "hello", "hey", "hiya", "good morning", "good afternoon", "good evening", "how are you"],
      zh: ["你好", "您好", "哈喽", "嗨", "早上好", "下午好", "晚上好", "在吗", "在不在"],
      my: ["မင်္ဂလာပါ", "မင်ဂလာပါ", "ဟယ်လို", "ဟိုင်း", "နေကောင်းလား"],
    },
  },
];

function isAcknowledgement(text) {
  const value = compact(text);

  if (!value) return false;

  if (ACKNOWLEDGEMENTS.some((phrase) => compact(phrase) === value)) {
    return true;
  }

  if (/^(ok|okay|oki|okie|yes|yeah|yep|yup|sure|alright|thanks|thankyou)+$/i.test(value)) {
    return true;
  }

  return EMOJI_ACK.test(String(text || "").trim());
}

function isAvailabilityQuestion(text, parsed, previous) {
  const value = norm(text);

  const dateWords =
    /today|tomorrow|tmr|tmrw|tonight|明天|明日|今天|今日|今晚|后天|မနက်ဖြန်|ဒီနေ့|ဒီည/.test(value);

  const timeWords =
    /\d|点|时|နာရီ|早上|上午|下午|晚上|傍晚|မနက်|နေ့လယ်|ညနေ|ည/.test(value);

  const availabilityWords =
    /can|could|possible|available|availability|okay|ok|deliver|delivery|work|free|slot|send|bring|order for|送到|配送|送货|可以|能|来得及|有时间|有空|ပို့|ရလား|ရနိုင်|အဆင်ပြေ|မှာလို့ရ/.test(value);

  const followUp =
    /^(and|what about|how about|then|or)\b/.test(value) ||
    /^(那|那明天|那么|早上|下午|晚上|几点|ဒါဆို|မနက်ဖြန်|မနက်|ညနေ)/.test(value) ||
    /呢[？?。！!]*$/.test(value) ||
    /ရော[။?？!]*$/.test(value);

  return (
    (dateWords && (availabilityWords || timeWords)) ||
    (timeWords && availabilityWords) ||
    (followUp && (parsed.date || parsed.time || previous?.date || previous?.time))
  );
}

export function detectIntent(raw, options = {}) {
  const text = norm(raw);
  const previous = options.previousAvailability || null;

  if (!text) return { id: null, size: null };

  // Explicit requests for another order must be detected before
  // acknowledgement, availability, and generic order matching.
  if (isNewOrderRequest(raw)) {
    return {
      id: "new_order",
      size: numberIn(raw),
    };
  }

  if (isAcknowledgement(raw)) {
    return { id: "ack", size: numberIn(raw) };
  }

  const parsed = parseDeliveryRequest(raw, previous);

  if (isAvailabilityQuestion(text, parsed, previous)) {
    return {
      id: "availability",
      date: parsed.date,
      time: parsed.time,
      size: numberIn(raw),
    };
  }

  let best = { id: null, score: 0 };

  for (const rule of RULES) {
    let score = 0;

    for (const list of Object.values(rule.kw)) {
      for (const phrase of list) {
        const keyword = norm(phrase);
        if (!keyword) continue;

        if (hasAny(text, [keyword])) {
          score += keyword.length >= 5 ? 3 : 1;
        }
      }
    }

    if (score > best.score) {
      best = { id: rule.id, score };
    }
  }

  return {
    id: best.id,
    size: numberIn(raw),
  };
}

export function matchOption(raw, options, { numeric = false } = {}) {
  const text = norm(raw);

  if (!text || !options?.length) return null;

  const labels = (option) =>
    [option.label, option.labelEn, option.labelMy]
      .filter(Boolean)
      .map(norm);

  const exact = options.find((option) =>
    labels(option).includes(text)
  );

  if (exact) return exact;

  if (numeric) {
    const number = numberIn(raw);

    if (number !== null) {
      const matches = options.filter((option) =>
        [option.label, option.labelEn, option.labelMy]
          .filter(Boolean)
          .some((label) => numberIn(label) === number)
      );

      if (matches.length === 1) return matches[0];
    }
  }

  const contains = options.filter((option) =>
    labels(option).some(
      (label) =>
        label.length >= 2 &&
        (text.includes(label) ||
          (text.length >= 2 && label.includes(text)))
    )
  );

  return contains.length === 1 ? contains[0] : null;
}
