
import { MIN_LEAD_HOURS as H } from "./config";

export const fmtMMK = (n) =>
  `MMK ${Number(n || 0).toLocaleString("en-US")}`;

const en = {
  hint: "Say hello 👋 or tap an option below",
  chips: {
    browse: "🎂 Browse cakes",
    price: "💰 Sizes & prices",
    address: "📍 Address",
    team: "💬 Our team",
  },
  greeting:
    "Welcome to Memory Cake ✨\nLuxurious, fully customised cakes crafted with healthy ingredients — made for you at any time you wish, anywhere in Yangon.\n\nHow may I assist you today?",
  browseBtn: "Browse our cakes",
  browse: (url) =>
    `Please browse our cake gallery here 🎂\n${url}\n\nPick the design you love, then send the picture to me here (tap 📎) and I'll take care of your order.`,
  address: (a) => `📍 Our address:\n${a}`,
  howToOrder: (url) =>
    `It's easy to order ✨\n1. Browse our cakes: ${url}\n2. Choose the one you love and send me the picture here (tap 📎)\n3. I'll note your size, flavour, fillings and delivery details\n4. Confirm, pay by KPay or Wave, and send me your receipt — then we start baking 🎂`,

  listIntro: {
    price: "Of course! Here are our current cake sizes and prices:",
    flavors: "Of course! These are the flavours you can choose from:",
    fillings: "Here are the fillings currently available:",
    delivery: "Certainly! Here are the delivery fees by township:",
  },
  listOutro:
    "If you have a favourite, just tell me. I’ll be happy to help you choose 💛",
  ack: "Of course! I’m here to help. Let’s continue with the details below.",
  ackReply: "Of course! What else can I help you with?",
  negativeReply: "No problem. We can leave that for now.",
  confirmDeclined:
    "No problem. Your order hasn't been submitted. You can review the details or cancel the order.",
  priceHeader: "Our cake sizes & prices ✨",
  priceNote: "Delivery fee depends on your township.",
  noneListed: "Please ask our team for the latest details 💬",
  flavorHeader: "Available flavours 🍰",
  fillingHeader: "Available fillings 🍓",
  deliveryHeader: "Delivery fees by township 🚚",
  free: "Free",

  availabilityAskTime:
    "I'd be happy to check that for you. Could you provide both the delivery date and time? For example: tomorrow at 6 PM.",
  availabilityAskDate:
    "What delivery date would you prefer?",
  availabilityAskOnlyTime:
    "What time would you like on that date?",
  availabilityYes: (d, t) =>
    `Yes, that time meets our ${H}-hour advance-order requirement 💛 Please note that this is only a timing check, not a confirmed delivery reservation. You can proceed with your order.`,
  availabilityNo: (e) =>
    `I'm sorry, that time is too soon. We need at least ${H} hours' advance notice because each cake is freshly made. The earliest time you can choose is ${e}.`,

  paymentInfo:
    "You can pay with KPay or Wave — please scan a QR code below 👇\nYour cake is made only after we receive your payment receipt.",
  human:
    "Of course 💛 Our team is happy to help you personally.",
  teamBtn: "💬 Chat with our team",
  fallback:
    "I'm sorry, I couldn't quite understand that. I can help with our cakes, sizes & prices, delivery and orders — or connect you with our team ✨",
  didNotCatch: "I'm sorry, I didn't quite catch that.",
  cancelled:
    "Of course — I've cancelled this order. Send me a cake picture any time to start again ✨",
  nothingToCancel:
    "There's no order in progress right now. Send me a cake picture whenever you're ready ✨",
  cancelPlaced:
    "Your order has already been placed. To change or cancel it, please contact our team 💬 (orders can't be cancelled within 24 hours of delivery).",
  picFirst:
    "What a lovely choice! ✨ Let me take a few details for your order.",
  picReplaced: "Picture updated ✨",
  askSize: "Which size would you like? 🎂",
  askFlavor: "Which flavour would you like? 🍰",
  askFilling1: "Please choose your first filling 🍓",
  askFilling2: "And your second filling (it can be the same) 🫐",
  askDate: (e) =>
    `When would you like it delivered? 🕒 (Myanmar time)\nWe need at least ${H} hours' notice — the earliest available is ${e}.`,
  pickDateTime: "Please choose both a date and a time.",
  useDatePicker: "Please use the date and time pickers above 🕒",
  tooSoon: (e) =>
    `I'm sorry — each cake is made fresh, so we need at least ${H} hours' notice. Please choose a time after ${e}.`,
  askPhone: "May I have your phone number? 📱",
  badPhone:
    "That phone number doesn't look right — could you type it again? (e.g. 09xxxxxxxxx)",
  askAddress:
    "Please type your delivery address in one line (street, building, house no.) 🏠",
  askTownship:
    "Please select your township 📍 — I'll calculate the delivery fee for you.",
  townshipPicked: (n, fee) => `Delivery to ${n}: ${fee} ✅`,
  askWechat: "And your WeChat ID, please 💬",
  confirmAsk:
    "Here is your order summary ✨ Please check and confirm 👇",
  confirmBtn: "Confirm order",
  confirmedBtn: "✓ Confirmed",
  continueBtn: "Continue",
  cancelLink: "✕ Cancel order",
  labels: {
    size: "Size",
    flavor: "Flavour",
    fillings: "Fillings",
    delivery: "Delivery",
    phone: "Phone",
    address: "Address",
    township: "Township",
    wechat: "WeChat ID",
    cakePrice: "Cake",
    deliveryFee: "Delivery fee",
    total: "Total",
  },
  orderPlaced: (id) =>
    `Your order #${id} has been placed 🎉 Our team has been notified.`,
  payIntro: (item, fee, total) =>
    `Cake: ${item}\nDelivery: ${fee}\n💰 Total to pay: ${total}\n\nPlease pay by KPay or Wave — scan a QR code below 👇`,
  receiptRule:
    "Once you've paid, please send your receipt screenshot here (tap 📎) 🧾\nYour cake will be made only after we receive the receipt.",
  receiptThanks:
    "Receipt received 🧾 Our team has been notified and will verify it, then start making your cake.",
  receiptFail:
    "I couldn't send your receipt just now. Please try again, or message our team 💬",
  finalThanks:
    "Thank you so much for choosing Memory Cake 💛 It's our pleasure to create something beautiful for you.",
  orderFailed: (e) =>
    `I'm sorry, I couldn't place the order${e ? `: ${e}` : ""}. Please try again or message our team 💬`,
  optionsFail:
    "I couldn't load our menu just now. Please try again in a moment.",
  imageOnly: "Please send a picture (image file) 📷",
  uploadFail: "The picture couldn't be uploaded. Please try again.",
  placeholders: {
    phone: "09xxxxxxxxx",
    address: "Street, building, house no.",
    wechat: "WeChat ID",
  },
};

const zh = {
  hint: "打个招呼 👋 或点击下方选项",
  chips: {
    browse: "🎂 浏览蛋糕",
    price: "💰 尺寸与价格",
    address: "📍 店铺地址",
    team: "💬 人工客服",
  },
  greeting:
    "欢迎来到 Memory Cake ✨\n我们专注于奢华定制蛋糕，选用健康食材，仰光市区内可按您指定的时间配送。\n\n请问有什么可以帮您？",
  browseBtn: "浏览蛋糕图片",
  browse: (url) =>
    `欢迎在这里浏览我们的蛋糕图片 🎂\n${url}\n\n挑选您喜欢的款式后，把图片发给我（点击 📎），我来为您下单。`,
  address: (a) => `📍 我们的地址：\n${a}`,
  howToOrder: (url) =>
    `下单很简单 ✨\n1. 浏览蛋糕图片：${url}\n2. 选好喜欢的款式，把图片发给我（点击 📎）\n3. 我会记录尺寸、口味、夹心和配送信息\n4. 确认订单，用 KPay 或 Wave 付款，并发送付款截图 — 我们就开始制作 🎂`,

  listIntro: {
    price: "当然可以！以下是目前的蛋糕尺寸与价格：",
    flavors: "当然可以！目前可选择的口味如下：",
    fillings: "以下是目前可以选择的夹心：",
    delivery: "当然可以！以下是各区域的配送费用：",
  },
  listOutro:
    "如果您有喜欢的款式或口味，告诉我就好，我很乐意继续为您服务 💛",
  ack: "好的！我们继续吧，下面是您需要填写的信息。",
  ackReply: "好的！还有什么我可以帮您的吗？",
  negativeReply: "没关系，我们可以先不处理这个。",
  confirmDeclined:
    "没关系，订单尚未提交。您可以重新检查订单信息，或者取消订单。",
  priceHeader: "蛋糕尺寸与价格 ✨",
  priceNote: "配送费按您所在的区域计算。",
  noneListed: "请向我们的客服咨询最新信息 💬",
  flavorHeader: "可选口味 🍰",
  fillingHeader: "可选夹心 🍓",
  deliveryHeader: "各区域配送费 🚚",
  free: "免费",

  availabilityAskTime:
    "当然可以帮您查询！请告诉我配送日期和具体时间，例如：明天下午6点。",
  availabilityAskDate:
    "请问您希望哪一天配送呢？",
  availabilityAskOnlyTime:
    "您希望当天几点配送呢？",
  availabilityYes: (d, t) =>
    `可以的！这个时间符合至少提前 ${H} 小时预订的要求 💛 请注意，这只是时间要求检查，并不代表已经为您预留配送时段。您可以继续下单。`,
  availabilityNo: (e) =>
    `抱歉，这个时间太近了。蛋糕需要新鲜制作，至少需要提前 ${H} 小时预订。最早可以选择的时间是 ${e}。`,

  paymentInfo:
    "您可以使用 KPay 或 Wave 付款，请扫描下方二维码 👇\n收到付款截图后，我们才会开始制作蛋糕。",
  human:
    "当然可以 💛 我们的客服很乐意亲自为您服务。",
  teamBtn: "💬 联系人工客服",
  fallback:
    "抱歉，我没太明白您的意思。我可以介绍蛋糕、尺寸价格、配送和下单，也可以为您转接客服 ✨",
  didNotCatch: "抱歉，我没太明白。",
  cancelled:
    "好的，已为您取消本次下单。随时发蛋糕图片给我即可重新开始 ✨",
  nothingToCancel:
    "目前没有进行中的订单。准备好了就发蛋糕图片给我吧 ✨",
  cancelPlaced:
    "您的订单已提交。如需修改或取消，请联系客服 💬（距配送不足 24 小时无法取消）。",
  picFirst: "好眼光！✨ 我来记录一下订单信息。",
  picReplaced: "图片已更新 ✨",
  askSize: "请选择蛋糕尺寸 🎂",
  askFlavor: "请选择口味 🍰",
  askFilling1: "请选择第一种夹心 🍓",
  askFilling2: "再选第二种夹心（可以相同）🫐",
  askDate: (e) =>
    `请选择配送日期和时间 🕒（缅甸时间）\n蛋糕需至少提前 ${H} 小时预订，最早可选 ${e}。`,
  pickDateTime: "请同时选择日期和时间。",
  useDatePicker: "请使用上方的日期和时间选择器 🕒",
  tooSoon: (e) =>
    `抱歉，蛋糕需要现做，至少需提前 ${H} 小时下单。请选择 ${e} 之后的时间。`,
  askPhone: "请问您的联系电话是？📱",
  badPhone: "电话号码格式不太对，请重新输入（例如 09xxxxxxxxx）。",
  askAddress: "请用一行文字输入配送地址（街道、楼栋、门牌号）🏠",
  askTownship: "请选择您所在的区域 📍 我会为您计算配送费。",
  townshipPicked: (n, fee) => `配送至 ${n}：${fee} ✅`,
  askWechat: "请告诉我您的微信号 💬",
  confirmAsk: "这是您的订单信息 ✨ 请核对并确认 👇",
  confirmBtn: "确认订单",
  confirmedBtn: "✓ 已确认",
  continueBtn: "继续",
  cancelLink: "✕ 取消下单",
  labels: {
    size: "尺寸",
    flavor: "口味",
    fillings: "夹心",
    delivery: "配送时间",
    phone: "电话",
    address: "地址",
    township: "区域",
    wechat: "微信号",
    cakePrice: "蛋糕",
    deliveryFee: "配送费",
    total: "合计",
  },
  orderPlaced: (id) => `订单 #${id} 已提交 🎉 我们的团队已收到通知。`,
  payIntro: (item, fee, total) =>
    `蛋糕：${item}\n配送费：${fee}\n💰 应付总额：${total}\n\n请使用 KPay 或 Wave 付款，扫描下方二维码 👇`,
  receiptRule:
    "付款后，请把付款截图发到这里（点击 📎）🧾\n收到付款截图后，我们才会开始制作蛋糕。",
  receiptThanks:
    "已收到付款截图 🧾 我们的团队已收到通知，核对后就会开始制作您的蛋糕。",
  receiptFail: "付款截图暂时发送失败，请重试，或联系客服 💬",
  finalThanks: "非常感谢您选择 Memory Cake 💛 很荣幸为您制作这份美好。",
  orderFailed: (e) =>
    `抱歉，订单提交失败${e ? `：${e}` : ""}。请重试或联系客服 💬`,
  optionsFail: "暂时无法加载菜单，请稍后再试。",
  imageOnly: "请发送图片文件 📷",
  uploadFail: "图片上传失败，请重试。",
  placeholders: {
    phone: "09xxxxxxxxx",
    address: "街道、楼栋、门牌号",
    wechat: "微信号",
  },
};

const my = {
  hint: "မင်္ဂလာပါလို့ ပြောပါ 👋 သို့မဟုတ် အောက်က ခလုတ်ကို နှိပ်ပါ",
  chips: {
    browse: "🎂 ကိတ်ကြည့်မယ်",
    price: "💰 အရွယ်အစားနှင့်ဈေး",
    address: "📍 လိပ်စာ",
    team: "💬 ဝန်ထမ်းနှင့်ပြောမယ်",
  },
  greeting:
    "Memory Cake မှ ကြိုဆိုပါတယ် ✨\nကျန်းမာရေးနဲ့ညီတဲ့ ပါဝင်ပစ္စည်းတွေနဲ့ အဆင့်မြင့် ကိုယ်ပိုင်ဒီဇိုင်း ကိတ်မုန့်တွေကို ရန်ကုန်မြို့တွင်းမှာ လူကြီးမင်းလိုချင်တဲ့ အချိန်တိုင်း ပြုလုပ်ပေးပါတယ်။\n\nဘာများ ကူညီပေးရမလဲ?",
  browseBtn: "ကိတ်ပုံတွေ ကြည့်မယ်",
  browse: (url) =>
    `ကိတ်ပုံတွေကို ဒီမှာ ကြည့်ရှုနိုင်ပါတယ် 🎂\n${url}\n\nကြိုက်တဲ့ပုံကို ရွေးပြီး ဒီမှာ ပို့ပေးပါ (📎 ကို နှိပ်ပါ)။ အော်ဒါကို ကျွန်ုပ်က ဆက်လက် ဆောင်ရွက်ပေးပါမယ်။`,
  address: (a) => `📍 ကျွန်ုပ်တို့ လိပ်စာ -\n${a}`,
  howToOrder: (url) =>
    `မှာယူရတာ လွယ်ပါတယ် ✨\n၁။ ကိတ်ပုံတွေ ကြည့်ပါ - ${url}\n၂။ ကြိုက်တဲ့ပုံကို ရွေးပြီး ဒီမှာ ပို့ပေးပါ (📎)\n၃။ အရွယ်အစား၊ အရသာ၊ ကြားညှပ်နဲ့ ပို့ဆောင်ရမယ့် အချက်အလက်တွေ မှတ်ယူပါမယ်\n၄။ အတည်ပြုပြီး KPay သို့မဟုတ် Wave နဲ့ ငွေလွှဲကာ ပြေစာပို့ပေးပါ - ပြီးရင် ကိတ်ကို စတင်ပြုလုပ်ပါမယ် 🎂`,

  listIntro: {
    price: "ရပါတယ်။ လက်ရှိ ကိတ်အရွယ်အစားနဲ့ ဈေးနှုန်းတွေကတော့ -",
    flavors: "ရွေးချယ်နိုင်တဲ့ အရသာတွေကတော့ -",
    fillings: "လက်ရှိ ရွေးချယ်နိုင်တဲ့ ကြားညှပ်တွေကတော့ -",
    delivery: "မြို့နယ်အလိုက် ပို့ခတွေကို ဖော်ပြပေးထားပါတယ် -",
  },
  listOutro:
    "ကြိုက်နှစ်သက်တာရှိရင် ပြောပေးပါ။ ရွေးချယ်ဖို့ ဆက်ကူညီပေးပါမယ် 💛",
  ack: "ဟုတ်ကဲ့၊ ဆက်လုပ်ကြရအောင်။ အောက်မှာ လိုအပ်တဲ့ အချက်အလက်ကို ဖြည့်ပေးပါ။",
  ackReply: "ဟုတ်ကဲ့၊ ရပါတယ်။ ဘာကို ဆက်ကူညီပေးရမလဲ?",
  negativeReply: "ရပါတယ်။ အဲဒါကို အခုမလုပ်သေးလည်း ရပါတယ်။",
  confirmDeclined:
    "ရပါတယ်။ အော်ဒါကို မတင်ရသေးပါဘူး။ အချက်အလက်တွေကို ပြန်စစ်နိုင်သလို အော်ဒါကိုလည်း ပယ်ဖျက်နိုင်ပါတယ်။",
  priceHeader: "ကိတ်အရွယ်အစားနှင့် ဈေးနှုန်း ✨",
  priceNote: "ပို့ခက မြို့နယ်ပေါ်မူတည်ပါတယ်။",
  noneListed: "နောက်ဆုံးအချက်အလက်ကို ဝန်ထမ်းထံ မေးမြန်းပါ 💬",
  flavorHeader: "ရွေးနိုင်တဲ့ အရသာများ 🍰",
  fillingHeader: "ရွေးနိုင်တဲ့ ကြားညှပ်များ 🍓",
  deliveryHeader: "မြို့နယ်အလိုက် ပို့ခ 🚚",
  free: "အခမဲ့",

  availabilityAskTime:
    "စစ်ဆေးပေးပါမယ်။ ပို့ဆောင်မယ့် ရက်နဲ့ အချိန် နှစ်ခုလုံး ပြောပေးပါ။ ဥပမာ - မနက်ဖြန် ညနေ ၆ နာရီ။",
  availabilityAskDate:
    "ဘယ်နေ့ ပို့ပေးစေချင်ပါသလဲ?",
  availabilityAskOnlyTime:
    "အဲဒီနေ့မှာ ဘယ်အချိန် ပို့ပေးစေချင်ပါသလဲ?",
  availabilityYes: (d, t) =>
    `ရပါတယ်။ ဒီအချိန်က အနည်းဆုံး ${H} နာရီ ကြိုတင်မှာယူရမယ့် စည်းကမ်းနဲ့ ကိုက်ညီပါတယ် 💛 ဒါက အချိန်စည်းကမ်းကို စစ်ဆေးပေးတာသာဖြစ်ပြီး ပို့ဆောင်ချိန်ကို ကြိုတင်အတည်ပြုထားတာ မဟုတ်သေးပါဘူး။ အော်ဒါကို ဆက်လက်မှာယူနိုင်ပါတယ်။`,
  availabilityNo: (e) =>
    `တောင်းပန်ပါတယ်၊ ဒီအချိန်က စောလွန်းပါတယ်။ ကိတ်ကို လတ်လတ်ဆတ်ဆတ် ပြုလုပ်ပေးရတာကြောင့် အနည်းဆုံး ${H} နာရီ ကြိုတင်မှာယူရပါမယ်။ အစောဆုံး ရွေးချယ်နိုင်တဲ့အချိန်က ${e} ဖြစ်ပါတယ်။`,

  paymentInfo:
    "KPay သို့မဟုတ် Wave ဖြင့် ငွေပေးချေနိုင်ပါတယ် - အောက်က QR ကို scan ဖတ်ပါ 👇\nပြေစာ ရရှိမှသာ ကိတ်ကို စတင်ပြုလုပ်ပါမယ်။",
  human: "ရပါတယ် 💛 ဝန်ထမ်းတွေက ကိုယ်တိုင် ကူညီပေးပါမယ်။",
  teamBtn: "💬 ဝန်ထမ်းနှင့်ပြောမယ်",
  fallback:
    "တောင်းပန်ပါတယ်၊ မရှင်းလင်းသေးပါ။ ကိတ်များ၊ အရွယ်အစားနှင့်ဈေး၊ ပို့ဆောင်ရေးနဲ့ အော်ဒါတွေကို ကူညီပေးနိုင်ပါတယ် - ဒါမှမဟုတ် ဝန်ထမ်းနဲ့ ချိတ်ပေးနိုင်ပါတယ် ✨",
  didNotCatch: "တောင်းပန်ပါတယ်၊ မရှင်းလင်းသေးပါ။",
  cancelled:
    "ရပါတယ်၊ ဒီအော်ဒါကို ပယ်ဖျက်လိုက်ပါပြီ။ ပြန်စချင်ရင် ကိတ်ပုံ ပို့ပေးလိုက်ပါ ✨",
  nothingToCancel:
    "လက်ရှိ ဆောင်ရွက်နေတဲ့ အော်ဒါ မရှိပါဘူး။ အဆင်သင့်ဖြစ်ရင် ကိတ်ပုံ ပို့ပေးပါ ✨",
  cancelPlaced:
    "အော်ဒါ တင်ပြီးသားပါ။ ပြင်ချင်ရင် ဒါမှမဟုတ် ပယ်ဖျက်ချင်ရင် ဝန်ထမ်းကို ဆက်သွယ်ပါ 💬 (ပို့ချိန် ၂၄ နာရီအတွင်းဆိုရင် ဖျက်၍မရပါ)။",
  picFirst:
    "ရွေးချယ်မှု အရမ်းလှပါတယ် ✨ အော်ဒါအတွက် အချက်အလက် အနည်းငယ် မေးပါရစေ။",
  picReplaced: "ပုံကို ပြောင်းလိုက်ပါပြီ ✨",
  askSize: "ကိတ်အရွယ်အစား ရွေးပေးပါ 🎂",
  askFlavor: "အရသာ ရွေးပေးပါ 🍰",
  askFilling1: "ကြားညှပ် (၁) ရွေးပေးပါ 🍓",
  askFilling2: "ကြားညှပ် (၂) ရွေးပေးပါ (အတူတူလည်း ရပါတယ်) 🫐",
  askDate: (e) =>
    `ပို့ဆောင်ရမယ့် ရက်နဲ့ အချိန်ကို ရွေးပေးပါ 🕒 (မြန်မာစံတော်ချိန်)\nအနည်းဆုံး ${H} နာရီ ကြိုတင်မှာရပါမယ် - အစောဆုံး ${e} ပါ။`,
  pickDateTime: "ရက်နဲ့ အချိန် နှစ်ခုလုံး ရွေးပေးပါ။",
  useDatePicker: "အပေါ်က ရက်နဲ့ အချိန် ရွေးချယ်ခလုတ်ကို သုံးပေးပါ 🕒",
  tooSoon: (e) =>
    `တောင်းပန်ပါတယ်၊ ကိတ်ကို လတ်လတ်ဆတ်ဆတ် လုပ်ရတာမို့ အနည်းဆုံး ${H} နာရီ ကြိုတင်မှာပေးရပါမယ်။ ${e} နောက်ပိုင်းကို ရွေးပေးပါ။`,
  askPhone: "ဆက်သွယ်ရမယ့် ဖုန်းနံပါတ် ပေးပါ 📱",
  badPhone:
    "ဖုန်းနံပါတ် မှန်ကန်ပုံ မရပါ၊ ပြန်ရိုက်ပေးပါ (ဥပမာ 09xxxxxxxxx)။",
  askAddress:
    "ပို့ဆောင်ရမယ့် လိပ်စာကို တစ်ကြောင်းတည်း ရေးပေးပါ (လမ်း၊ အဆောက်အအုံ၊ အိမ်အမှတ်) 🏠",
  askTownship: "မြို့နယ် ရွေးပေးပါ 📍 ပို့ခကို တွက်ပေးပါမယ်။",
  townshipPicked: (n, fee) => `${n} သို့ ပို့ခ - ${fee} ✅`,
  askWechat: "WeChat ID ပေးပါ 💬",
  confirmAsk: "အော်ဒါ အချုပ်ပါ ✨ စစ်ဆေးပြီး အတည်ပြုပေးပါ 👇",
  confirmBtn: "အော်ဒါ အတည်ပြုမယ်",
  confirmedBtn: "✓ အတည်ပြုပြီးပါပြီ",
  continueBtn: "ဆက်လုပ်မည်",
  cancelLink: "✕ အော်ဒါ ပယ်ဖျက်မယ်",
  labels: {
    size: "အရွယ်အစား",
    flavor: "အရသာ",
    fillings: "ကြားညှပ်",
    delivery: "ပို့ရမည့်အချိန်",
    phone: "ဖုန်း",
    address: "လိပ်စာ",
    township: "မြို့နယ်",
    wechat: "WeChat ID",
    cakePrice: "ကိတ်ဈေး",
    deliveryFee: "ပို့ခ",
    total: "စုစုပေါင်း",
  },
  orderPlaced: (id) =>
    `အော်ဒါ #${id} ကို လက်ခံရရှိပါပြီ 🎉 ဝန်ထမ်းတွေကို အသိပေးပြီးပါပြီ။`,
  payIntro: (item, fee, total) =>
    `ကိတ်ဈေး - ${item}\nပို့ခ - ${fee}\n💰 ပေးချေရမည့် စုစုပေါင်း - ${total}\n\nKPay သို့မဟုတ် Wave ဖြင့် ငွေလွှဲပါ - အောက်က QR ကို scan ဖတ်ပါ 👇`,
  receiptRule:
    "ငွေလွှဲပြီးရင် ပြေစာ screenshot ကို ဒီမှာ ပို့ပေးပါ (📎) 🧾\nပြေစာ ရရှိမှသာ ကိတ်ကို စတင်ပြုလုပ်ပါမယ်။",
  receiptThanks:
    "ပြေစာ လက်ခံရရှိပါပြီ 🧾 ဝန်ထမ်းတွေကို အသိပေးပြီးပါပြီ၊ စစ်ဆေးပြီးရင် ကိတ်ကို စတင်ပြုလုပ်ပါမယ်။",
  receiptFail:
    "ပြေစာ ပို့လို့မရသေးပါ။ ပြန်စမ်းကြည့်ပါ၊ ဒါမှမဟုတ် ဝန်ထမ်းကို ဆက်သွယ်ပါ 💬",
  finalThanks:
    "Memory Cake ကို ရွေးချယ်ပေးတဲ့အတွက် အထူးကျေးဇူးတင်ပါတယ် 💛 လှပတဲ့ကိတ်လေး ပြုလုပ်ပေးရတာ ဂုဏ်ယူပါတယ်။",
  orderFailed: (e) =>
    `တောင်းပန်ပါတယ်၊ အော်ဒါ တင်လို့မရသေးပါ${e ? ` - ${e}` : ""}။ ပြန်စမ်းပါ သို့မဟုတ် ဝန်ထမ်းကို ဆက်သွယ်ပါ 💬`,
  optionsFail: "မီနူး ယူလို့မရသေးပါ၊ ခဏနောက်မှ ပြန်စမ်းပါ။",
  imageOnly: "ပုံ (image file) ပို့ပေးပါ 📷",
  uploadFail: "ပုံ တင်လို့မရပါ၊ ပြန်စမ်းပါ။",
  placeholders: {
    phone: "09xxxxxxxxx",
    address: "လမ်း၊ အဆောက်အအုံ၊ အိမ်အမှတ်",
    wechat: "WeChat ID",
  },
};

export const TEXTS = { en, zh, my };
