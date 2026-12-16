"use client";

import { useState, useRef, useEffect } from "react";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { pickLang } from "@/lib/i18n/pick";
import { cldThumb, cldFull } from "@/lib/cloudinary-url";
import { uploadChatAttachment } from "@/lib/uploadChatAttachment";
import { notifyNotificationsChanged } from "@/lib/notifyBus";
import TownshipSelect from "@/components/TownshipSelect";
import { TEXTS, fmtMMK } from "@/lib/chatbot/texts";
import { SITE_URL, SHOP_ADDRESS, PAYMENT_METHODS } from "@/lib/chatbot/config";
import { detectIntent, matchOption, numberIn } from "@/lib/chatbot/intents";
import {
  earliestInstant,
  formatYangon,
  isLongEnough,
  yangonToday,
} from "@/lib/chatbot/time";

const STEPS = [
  "size",
  "flavor",
  "filling1",
  "filling2",
  "date",
  "phone",
  "address",
  "township",
  "wechat",
  "confirm",
];

const IN_FLOW = new Set([...STEPS, "placing"]);

const PHONE_RE = /^\+?[0-9][0-9\s-]{6,17}$/;

const YES_RE =
  /^(yes|y|yeah|yep|yup|ok|okay|okey|oki|okie|confirm|confirmed|sure|all right|alright|好的|确定|是|好|可以|ဟုတ်|ဟုတ်ကဲ့|အတည်ပြု)/i;

const NO_RE =
  /^(no|nope|nah|not now|don't|do not|cancel|不要|不|不用|不需要|不是|မဟုတ်|မလုပ်တော့|မလိုပါ|မလုပ်ပါ)/i;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CHAT_STORAGE_KEY = "memory_cake_chat_v1";

function PaperclipIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21.44 11.05 12.25 20.24a5 5 0 0 1-7.07-7.07l9.19-9.19a3.5 3.5 0 0 1 4.95 4.95l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function SendIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M3.4 20.6 21 12 3.4 3.4l-.01 6.36L15 12l-11.6 2.24L3.4 20.6Z" />
    </svg>
  );
}

const btn =
  "rounded-full border border-cocoa-300 bg-white px-3.5 py-1.5 text-xs text-cocoa-700 hover:border-cocoa-500 hover:bg-cocoa-50 transition-colors disabled:opacity-50";

function ChoiceWidget({ widget, active, onPick }) {
  const withImages = widget.items.some((item) => item.image);

  if (withImages) {
    return (
      <div className="grid grid-cols-3 gap-2 mt-2">
        {widget.items.map((item) => (
          <button
            key={item.value}
            disabled={!active}
            onClick={() => onPick(widget.field, item.value, item.label)}
            className="rounded-xl border border-cocoa-200 bg-white overflow-hidden text-center hover:border-cocoa-500 disabled:opacity-60 transition-colors"
          >
            <div className="aspect-square bg-cocoa-100">
              {item.image ? (
                <img
                  src={cldThumb(item.image, 200)}
                  alt={item.label}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl text-cocoa-300">
                  🍰
                </div>
              )}
            </div>

            <div className="py-1 text-[11px] font-medium text-cocoa-700 px-1 leading-tight">
              {item.label}
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {widget.items.map((item) => (
        <button
          key={item.value}
          disabled={!active}
          onClick={() => onPick(widget.field, item.value, item.label)}
          className={btn}
        >
          <span className="font-medium">{item.label}</span>
          {item.sub && (
            <span className="block text-[10px] text-cocoa-400">
              {item.sub}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function DateTimeWidget({ active, onSubmit, label }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  if (!active) return null;

  const field =
    "flex-1 min-w-0 rounded-lg border border-cocoa-200 bg-white px-2.5 py-2 text-sm text-cocoa-900 focus:outline-none focus:ring-2 focus:ring-cocoa-500";

  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-2">
        <input
          type="date"
          min={yangonToday()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={field}
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className={field}
        />
      </div>

      <button
        onClick={() => onSubmit(date, time)}
        className="w-full rounded-full bg-cocoa-800 text-cream py-2 text-sm font-medium hover:bg-cocoa-900 transition-colors"
      >
        {label}
      </button>
    </div>
  );
}

function ConfirmWidget({ widget, status, enabled, t, onConfirm }) {
  const done = status === "done";

  return (
    <div className="mt-2 rounded-2xl border border-cocoa-200 bg-white overflow-hidden">
      {widget.photo && (
        <img
          src={cldFull(widget.photo, 600)}
          alt=""
          className="w-full max-h-40 object-cover"
        />
      )}

      <div className="px-3 py-2.5 text-xs space-y-1">
        {widget.lines.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-3">
            <span className="text-cocoa-400 shrink-0">{key}</span>
            <span className="text-right text-cocoa-900 break-words min-w-0">
              {value}
            </span>
          </div>
        ))}
      </div>

      <div className="px-3 py-2.5 border-t border-cocoa-100 text-xs space-y-1">
        {widget.totals.map(([key, value], index) => (
          <div
            key={key}
            className={`flex justify-between ${
              index === widget.totals.length - 1
                ? "font-semibold text-sm text-cocoa-900"
                : "text-cocoa-600"
            }`}
          >
            <span>{key}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>

      <button
        onClick={onConfirm}
        disabled={status !== "idle" || !enabled}
        className={`w-full py-2.5 text-sm font-medium transition-colors ${
          done
            ? "bg-green-600 text-white"
            : "bg-cocoa-800 text-cream hover:bg-cocoa-900 disabled:opacity-60"
        }`}
      >
        {done
          ? t.confirmedBtn
          : status === "loading"
          ? "..."
          : t.confirmBtn}
      </button>
    </div>
  );
}

function PaymentWidget() {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {PAYMENT_METHODS.map((method) => (
        <a
          key={method.id}
          href={method.image}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-cocoa-200 bg-white overflow-hidden text-center"
        >
          <div className="py-1.5 text-xs font-semibold text-cocoa-800 bg-cocoa-50">
            {method.name}
          </div>

          <img
            src={method.image}
            alt={`${method.name} QR`}
            className="w-full aspect-square object-contain bg-white"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />

          {method.account && (
            <div className="px-2 py-1.5 text-[11px] text-cocoa-600 break-words">
              {method.account}
            </div>
          )}
        </a>
      ))}
    </div>
  );
}

export default function AssistantChat({
  pendingPhoto,
  onPhotoConsumed,
  onOpenTeam,
}) {
  const { lang, t: ui } = useLang();

  const langRef = useRef(lang);
  langRef.current = lang;

  const [msgs, setMsgs] = useState([]);
  const [typing, setTyping] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [step, setStepState] = useState("idle");
  const [draftText, setDraftText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [chatRestored, setChatRestored] = useState(false);

  const flow = useRef({
    step: "idle",
    draft: {},
    order: null,
    options: null,
    lastWidgetId: {},
    lastAvailability: null,
    pendingOrders: [],
    pendingReceiptImageUrl: null,
  });

  const nextId = useRef(1);
  const busy = useRef(false);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);

  const T = () => TEXTS[langRef.current] || TEXTS.zh;

  const nameOf = (item) =>
    pickLang(langRef.current, item.label, item.labelEn, item.labelMy);

  const findOpt = (list, label) =>
    (list || []).find((item) => item.label === label);

  function setStep(nextStep) {
    flow.current.step = nextStep;
    setStepState(nextStep);
  }

  function pendingOrders() {
    const f = flow.current;
    if (!Array.isArray(f.pendingOrders)) f.pendingOrders = [];
    return f.pendingOrders;
  }

  function pendingReceiptOrders() {
    return pendingOrders().filter(
      (item) => item.status === "awaiting_receipt"
    );
  }

  // ---------- restore chat ----------

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed.msgs)) {
          setMsgs(
            parsed.msgs.map((message) => ({
              ...message,
              streaming: false,
            }))
          );
        }

        if (parsed.flow && typeof parsed.flow === "object") {
          flow.current = {
            step: "idle",
            draft: {},
            order: null,
            options: null,
            lastWidgetId: {},
            lastAvailability: null,
            pendingOrders: [],
            pendingReceiptImageUrl: null,
            ...parsed.flow,
          };

          if (!Array.isArray(flow.current.pendingOrders)) {
            flow.current.pendingOrders = [];
          }

          setStepState(parsed.flow.step || "idle");
        }

        if (parsed.activeId != null) {
          setActiveId(parsed.activeId);
        }

        const highestId = Math.max(
          0,
          ...(parsed.msgs || []).map(
            (message) => Number(message.id) || 0
          )
        );

        nextId.current = highestId + 1;
      }
    } catch (error) {
      console.error("Could not restore chat history:", error);
    } finally {
      setChatRestored(true);
    }
  }, []);

  useEffect(() => {
    if (!chatRestored) return;
    if (msgs.some((message) => message.streaming)) return;

    try {
      localStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify({
          msgs,
          flow: flow.current,
          activeId,
        })
      );
    } catch (error) {
      console.error("Could not save chat history:", error);
    }
  }, [msgs, step, activeId, chatRestored]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, typing]);

  // ---------- message helpers ----------

  const addMsg = (message) => {
    const id = nextId.current++;
    setMsgs((previous) => [...previous, { id, ...message }]);
    return id;
  };

  const patchMsg = (id, patch) => {
    setMsgs((previous) =>
      previous.map((message) =>
        message.id === id ? { ...message, ...patch } : message
      )
    );
  };

  async function say(items) {
    for (const item of items) {
      setTyping(true);
      await sleep(item.fast ? 120 : 420);
      setTyping(false);

      const fullText = item.text || "";

      const id = addMsg({
        from: "bot",
        ...item,
        text: "",
        streaming: Boolean(fullText),
        status: "idle",
      });

      if (item.widget?.type) {
        flow.current.lastWidgetId[item.widget.type] = id;

        if (
          ["choices", "datetime", "township", "confirm", "receiptOrders"].includes(
            item.widget.type
          )
        ) {
          setActiveId(id);
        }
      }

      const characters = Array.from(fullText);

      for (let index = 0; index < characters.length; index += 3) {
        patchMsg(id, {
          text: characters.slice(0, index + 3).join(""),
          streaming: true,
        });

        await sleep(12);
      }

      patchMsg(id, {
        text: fullText,
        streaming: false,
      });
    }
  }

  async function getOptions() {
    const response = await fetch("/api/order-options", {
      cache: "no-store",
    });

    if (!response.ok) throw new Error("options");

    const { options } = await response.json();
    flow.current.options = options;
    return options;
  }

  // ---------- availability context ----------

  function saveAvailabilityContext(date, time) {
    const previous = flow.current.lastAvailability || {};

    flow.current.lastAvailability = {
      date: date || previous.date || null,
      time: time || previous.time || null,
    };

    return flow.current.lastAvailability;
  }

  function clearAvailabilityContext() {
    flow.current.lastAvailability = null;
  }

  // ---------- order flow ----------

  async function goNext(current) {
    await askStep(STEPS[STEPS.indexOf(current) + 1]);
  }

  async function askStep(currentStep) {
    const t = T();
    const f = flow.current;

    let options;

    try {
      options = await getOptions();
    } catch {
      await say([{ text: t.optionsFail }]);
      return;
    }

    if (currentStep === "flavor" && !(options.flavors || []).length) {
      return goNext("flavor");
    }

    if (currentStep === "filling1" && !(options.fillings || []).length) {
      f.draft.filling1 = "";
      f.draft.filling2 = "";
      return goNext("filling1");
    }

    if (
      currentStep === "filling2" &&
      (options.fillings || []).length < 2
    ) {
      f.draft.filling2 = f.draft.filling1 || "";
      return goNext("filling2");
    }

    setStep(currentStep);

    const withImages = (list) =>
      (list || []).map((item) => ({
        value: item.label,
        label: nameOf(item),
        image: item.imageUrl || null,
      }));

    switch (currentStep) {
      case "size":
        return say([
          {
            text: t.askSize,
            widget: {
              type: "choices",
              field: "size",
              items: (options.sizes || []).map((item) => ({
                value: item.label,
                label: nameOf(item),
                sub: fmtMMK(item.price),
              })),
            },
          },
        ]);

      case "flavor":
        return say([
          {
            text: t.askFlavor,
            widget: {
              type: "choices",
              field: "flavor",
              items: withImages(options.flavors),
            },
          },
        ]);

      case "filling1":
        return say([
          {
            text: t.askFilling1,
            widget: {
              type: "choices",
              field: "filling1",
              items: withImages(options.fillings),
            },
          },
        ]);

      case "filling2":
        return say([
          {
            text: t.askFilling2,
            widget: {
              type: "choices",
              field: "filling2",
              items: withImages(options.fillings),
            },
          },
        ]);

      case "date":
        return say([
          {
            text: t.askDate(formatYangon(earliestInstant())),
            widget: { type: "datetime" },
          },
        ]);

      case "phone": {
        const saved = localStorage.getItem("memory_cake_phone");

        return say([
          {
            text: t.askPhone,
            widget: saved
              ? {
                  type: "choices",
                  field: "phone",
                  items: [{ value: saved, label: saved }],
                }
              : undefined,
          },
        ]);
      }

      case "address":
        return say([{ text: t.askAddress }]);

      case "township":
        return say([
          {
            text: t.askTownship,
            widget: {
              type: "township",
              townships: options.townships || [],
            },
          },
        ]);

      case "wechat": {
        const saved = localStorage.getItem("memory_cake_wechat_name");

        return say([
          {
            text: t.askWechat,
            widget: saved
              ? {
                  type: "choices",
                  field: "wechat",
                  items: [{ value: saved, label: saved }],
                }
              : undefined,
          },
        ]);
      }

      case "confirm": {
        const draft = f.draft;

        const size = findOpt(options.sizes, draft.size);
        const flavor = findOpt(options.flavors, draft.flavor);
        const filling1 = findOpt(options.fillings, draft.filling1);
        const filling2 = findOpt(options.fillings, draft.filling2);
        const township = findOpt(options.townships, draft.township);

        const itemPrice = Number(size?.price) || 0;
        const deliveryFee = Number(township?.fee) || 0;

        const fillings = [filling1, filling2]
          .filter(Boolean)
          .map(nameOf)
          .join(" + ");

        const lines = [
          [t.labels.size, size ? nameOf(size) : draft.size],
          flavor && [t.labels.flavor, nameOf(flavor)],
          fillings && [t.labels.fillings, fillings],
          [t.labels.delivery, `${draft.date} ${draft.time}`],
          [t.labels.phone, draft.phone],
          [t.labels.address, draft.address],
          [
            t.labels.township,
            township ? nameOf(township) : draft.township,
          ],
          [t.labels.wechat, draft.wechat],
        ].filter(Boolean);

        const totals = [
          [t.labels.cakePrice, fmtMMK(itemPrice)],
          [
            t.labels.deliveryFee,
            deliveryFee > 0 ? fmtMMK(deliveryFee) : t.free,
          ],
          [t.labels.total, fmtMMK(itemPrice + deliveryFee)],
        ];

        return say([
          {
            text: t.confirmAsk,
            widget: {
              type: "confirm",
              photo: draft.photoUrl,
              lines,
              totals,
            },
          },
        ]);
      }

      default:
        return;
    }
  }

  async function applyAnswer(field, value) {
    const f = flow.current;
    const t = T();

    f.draft[field] = value;

    if (field === "township") {
      const township = findOpt(f.options?.townships, value);
      const fee = Number(township?.fee) || 0;

      await say([
        {
          text: t.townshipPicked(
            township ? nameOf(township) : value,
            fee > 0 ? fmtMMK(fee) : t.free
          ),
          fast: true,
        },
      ]);
    }

    await goNext(field);
  }

  async function chooseOption(field, value, label) {
    if (busy.current) return;

    busy.current = true;

    try {
      addMsg({ from: "user", text: label });
      setActiveId(null);
      await applyAnswer(field, value);
    } finally {
      busy.current = false;
    }
  }

  async function submitDate(date, time) {
    if (busy.current) return;

    busy.current = true;

    try {
      const t = T();

      if (!date || !time) {
        await say([{ text: t.pickDateTime, fast: true }]);
        return;
      }

      if (!isLongEnough(date, time)) {
        await say([{ text: t.tooSoon(formatYangon(earliestInstant())) }]);
        return;
      }

      addMsg({ from: "user", text: `${date} ${time}` });
      setActiveId(null);

      flow.current.draft.date = date;
      flow.current.draft.time = time;

      clearAvailabilityContext();

      await goNext("date");
    } finally {
      busy.current = false;
    }
  }

  async function confirmOrder() {
    const f = flow.current;
    const t = T();

    if (f.step !== "confirm" || busy.current) return;

    busy.current = true;

    const messageId = f.lastWidgetId.confirm;

    try {
      setStep("placing");

      if (messageId) patchMsg(messageId, { status: "loading" });

      const draft = { ...f.draft };

      const response = await fetch("/api/chatbot/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoUrl: draft.photoUrl,
          sizeLabel: draft.size,
          flavor: draft.flavor || "",
          filling1: draft.filling1 || "",
          filling2: draft.filling2 || "",
          deliveryDate: draft.date,
          deliveryTime: draft.time,
          township: draft.township,
          deliveryPlace: draft.address,
          phone: draft.phone,
          wechatName: draft.wechat,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (messageId) patchMsg(messageId, { status: "idle" });

        if (data.code === "too_soon") {
          await say([{ text: t.tooSoon(data.earliest || "") }]);
          await askStep("date");
        } else {
          setStep("confirm");
          await say([{ text: t.orderFailed(data.error || "") }]);
        }

        return;
      }

      const order = data.order;

      if (!order?.id) throw new Error("Missing order ID");

      if (messageId) patchMsg(messageId, { status: "done" });

      setActiveId(null);

      // Keep every order separately, including its own phone number.
      f.pendingOrders = [
        ...pendingOrders(),
        {
          order,
          phone: draft.phone,
          status: "awaiting_receipt",
          createdAt: Date.now(),
        },
      ];

      f.order = order;

      // Clear only the current draft. Existing pending receipts remain.
      f.draft = {};

      setStep("awaiting_receipt");

      localStorage.setItem("memory_cake_phone", draft.phone);
      localStorage.setItem("memory_cake_wechat_name", draft.wechat);
      localStorage.setItem("memory_cake_township", draft.township);

      notifyNotificationsChanged();

      await say([
        { text: t.orderPlaced(order.id) },
        {
          text: t.payIntro(
            fmtMMK(order.itemPrice),
            order.deliveryFee > 0 ? fmtMMK(order.deliveryFee) : t.free,
            fmtMMK(order.total)
          ),
          widget: { type: "payment" },
        },
        { text: t.receiptRule },
        {
          text:
            langRef.current === "zh"
              ? "您也可以继续订购另一款蛋糕。"
              : langRef.current === "my"
              ? "အခြားကိတ်တစ်လုံးကိုလည်း ဆက်လက်မှာယူနိုင်ပါတယ်။"
              : "You can also start another cake order now.",
        },
      ]);
    } catch (error) {
      console.error("Order submission failed:", error);

      if (messageId) patchMsg(messageId, { status: "idle" });

      setStep("confirm");
      await say([{ text: t.orderFailed("") }]);
    } finally {
      busy.current = false;
    }
  }

  async function sendReceipt(url, selectedOrder) {
    const t = T();

    if (!selectedOrder?.order?.id || !selectedOrder?.phone) {
      await say([{ text: t.receiptFail }]);
      return;
    }

    try {
      const response = await fetch("/api/chatbot/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.order.id,
          phone: selectedOrder.phone,
          imageUrl: url,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Receipt upload failed");
      }

      flow.current.pendingOrders = pendingOrders().map((item) =>
        item.order.id === selectedOrder.order.id
          ? { ...item, status: "done" }
          : item
      );

      flow.current.pendingReceiptImageUrl = null;

      if (flow.current.order?.id === selectedOrder.order.id) {
        flow.current.order = null;
      }

      if (
        flow.current.step === "awaiting_receipt" &&
        !pendingReceiptOrders().length
      ) {
        setStep("done");
      }

      notifyNotificationsChanged();

      await say([
        { text: t.receiptThanks },
        { text: t.finalThanks },
      ]);
    } catch (error) {
      console.error("Receipt upload failed:", error);
      await say([{ text: t.receiptFail }]);
    }
  }

  async function selectReceiptOrder(orderId) {
    const f = flow.current;
    const order = pendingReceiptOrders().find(
      (item) => String(item.order.id) === String(orderId)
    );

    if (!order || !f.pendingReceiptImageUrl) return;

    setActiveId(null);

    addMsg({
      from: "user",
      text:
        langRef.current === "zh"
          ? `订单 #${order.order.id}`
          : langRef.current === "my"
          ? `အော်ဒါ #${order.order.id}`
          : `Order #${order.order.id}`,
    });

    await sendReceipt(f.pendingReceiptImageUrl, order);
  }

  async function onPicture(url, source = "upload") {
    const f = flow.current;
    const t = T();

    if (f.step === "placing") return;

    if (
      source === "upload" &&
      (f.step === "awaiting_receipt" || f.step === "done")
    ) {
      const waiting = pendingReceiptOrders();

      if (!waiting.length) {
        await say([{ text: t.receiptFail }]);
        return;
      }

      if (waiting.length === 1) {
        return sendReceipt(url, waiting[0]);
      }

      f.pendingReceiptImageUrl = url;

      const isZh = langRef.current === "zh";
      const isMy = langRef.current === "my";

      await say([
        {
          text: isZh
            ? "这张付款截图属于哪一个订单？请选择订单编号。"
            : isMy
            ? "ဒီငွေလွှဲ screenshot က ဘယ်အော်ဒါအတွက်လဲ။ အော်ဒါနံပါတ်ကို ရွေးပေးပါ။"
            : "Which order does this payment receipt belong to? Please select the order number.",
          widget: {
            type: "receiptOrders",
            items: waiting.map((item) => ({
              id: item.order.id,
              total: fmtMMK(item.order.total),
            })),
          },
        },
      ]);

      return;
    }

    if (source === "gallery" && f.step === "awaiting_receipt") {
      await say([
        {
          text: t.cancelPlaced,
          widget: { type: "team" },
        },
      ]);
      return;
    }

    if (IN_FLOW.has(f.step)) {
      f.draft.photoUrl = url;

      await say([{ text: t.picReplaced, fast: true }]);

      return askStep(f.step);
    }

    f.order = null;
    f.draft = { photoUrl: url };

    clearAvailabilityContext();

    await say([{ text: t.picFirst }]);

    return askStep("size");
  }

  async function startNewOrder() {
    const f = flow.current;

    if (IN_FLOW.has(f.step) && f.step !== "placing") {
      await say([
        {
          text:
            langRef.current === "zh"
              ? "请先完成当前蛋糕订单，或先取消当前订单，再开始新的订单。"
              : langRef.current === "my"
              ? "လက်ရှိကိတ်အော်ဒါကို အရင်ပြီးအောင်လုပ်ပါ၊ သို့မဟုတ် လက်ရှိအော်ဒါကို ပယ်ဖျက်ပြီးမှ အသစ်စတင်ပါ။"
              : "Please finish or cancel your current cake order before starting another one.",
        },
      ]);
      return;
    }

    f.draft = {};
    f.order = null;

    clearAvailabilityContext();

    setActiveId(null);

    await say([
      {
        text:
          langRef.current === "zh"
            ? "当然可以！请先选择新蛋糕的照片。"
            : langRef.current === "my"
            ? "ရပါတယ်။ ကိတ်အသစ်ရဲ့ဓာတ်ပုံကို အရင်ရွေးပေးပါ။"
            : "Of course! Please choose the photo for your new cake first.",
      },
    ]);

    setStep("idle");
  }

  async function cancelFlow() {
    flow.current.draft = {};
    flow.current.order = null;

    clearAvailabilityContext();

    setActiveId(null);
    setStep("idle");

    await say([{ text: T().cancelled }]);
  }

  // ---------- questions and keywords ----------

  async function answerIntent(intent) {
    const t = T();
    const f = flow.current;

    switch (intent.id) {
      case "greeting":
        return say([
          {
            text: t.greeting,
            widget: { type: "chips" },
          },
        ]);

      case "browse":
        return say([
          {
            text: t.browse(SITE_URL),
            widget: {
              type: "link",
              url: SITE_URL,
              label: t.browseBtn,
            },
          },
        ]);

      case "order":
        return say([
          {
            text: t.howToOrder(SITE_URL),
            widget: {
              type: "link",
              url: SITE_URL,
              label: t.browseBtn,
            },
          },
        ]);

      case "address":
        return say([{ text: t.address(SHOP_ADDRESS) }]);

      case "payment":
        return say([
          {
            text: t.paymentInfo,
            widget: { type: "payment" },
          },
        ]);

      case "human":
        return say([
          {
            text: t.human,
            widget: { type: "team" },
          },
        ]);

      case "thanks":
      case "bye":
        return say([{ text: t.finalThanks }]);

      case "ack":
        return say([
          {
            text: t.ackReply || t.ack,
            fast: true,
          },
        ]);

      case "negative":
        return say([
          {
            text: t.negativeReply || t.fallback,
            fast: true,
          },
        ]);

      case "cancel":
        return f.step === "awaiting_receipt"
          ? say([
              {
                text: t.cancelPlaced,
                widget: { type: "team" },
              },
            ])
          : say([{ text: t.nothingToCancel }]);

      case "availability": {
        const previous = f.lastAvailability || {};

        const date = intent.date || previous.date || null;
        const time = intent.time || previous.time || null;

        saveAvailabilityContext(date, time);

        if (!date && !time) {
          return say([{ text: t.availabilityAskTime }]);
        }

        if (!date) {
          return say([
            { text: t.availabilityAskDate || t.availabilityAskTime },
          ]);
        }

        if (!time) {
          return say([
            {
              text: t.availabilityAskOnlyTime || t.availabilityAskTime,
            },
          ]);
        }

        if (isLongEnough(date, time)) {
          return say([{ text: t.availabilityYes(date, time) }]);
        }

        return say([
          {
            text: t.availabilityNo(formatYangon(earliestInstant())),
          },
        ]);
      }

      case "price":
      case "flavors":
      case "fillings":
      case "delivery": {
        let options;

        try {
          options = await getOptions();
        } catch {
          return say([{ text: t.optionsFail }]);
        }

        const bullet = (item, extra) =>
          `• ${nameOf(item)}${extra ? ` — ${extra}` : ""}`;

        let heading;
        let list;

        if (intent.id === "price") {
          let sizes = options.sizes || [];

          if (intent.size) {
            const matchingSizes = sizes.filter(
              (size) => numberIn(size.label) === intent.size
            );

            if (matchingSizes.length) sizes = matchingSizes;
          }

          heading = t.priceHeader;
          list = sizes.map((size) => bullet(size, fmtMMK(size.price)));

          if (list.length) list.push("", t.priceNote);
        } else if (intent.id === "flavors") {
          heading = t.flavorHeader;
          list = (options.flavors || []).map((item) => bullet(item));
        } else if (intent.id === "fillings") {
          heading = t.fillingHeader;
          list = (options.fillings || []).map((item) => bullet(item));
        } else {
          heading = t.deliveryHeader;
          list = (options.townships || [])
            .slice(0, 40)
            .map((item) =>
              bullet(
                item,
                Number(item.fee) > 0 ? fmtMMK(item.fee) : t.free
              )
            );
        }

        const intro = t.listIntro?.[intent.id] || "";

        const body = list.length
          ? `${heading}\n\n${intro}\n\n${list.join("\n")}\n\n${t.listOutro || ""}`
          : t.noneListed;

        return say([{ text: body }]);
      }

      default:
        return say([
          {
            text: t.fallback,
            widget: { type: "chips" },
          },
        ]);
    }
  }

  async function handleStepText(text, intent) {
    const f = flow.current;
    const t = T();

    const options =
      f.options ||
      (await getOptions().catch(() => null)) ||
      {};

    const pick = async (field, option) => {
      setActiveId(null);
      await applyAnswer(field, option.label);
      return true;
    };

    if (intent.id === "ack" && f.step !== "confirm") {
      await say([{ text: t.ack, fast: true }]);
      await askStep(f.step);
      return true;
    }

    switch (f.step) {
      case "size": {
        const match = matchOption(text, options.sizes, {
          numeric: true,
        });
        return match ? pick("size", match) : false;
      }

      case "flavor": {
        const match = matchOption(text, options.flavors);
        return match ? pick("flavor", match) : false;
      }

      case "filling1":
      case "filling2": {
        const match = matchOption(text, options.fillings);
        return match ? pick(f.step, match) : false;
      }

      case "township": {
        const match = matchOption(text, options.townships);
        return match ? pick("township", match) : false;
      }

      case "date":
        if (intent.id) return false;
        await say([{ text: t.useDatePicker, fast: true }]);
        return true;

      case "phone":
        if (PHONE_RE.test(text)) {
          setActiveId(null);
          await applyAnswer("phone", text);
          return true;
        }
        if (intent.id) return false;
        await say([{ text: t.badPhone }]);
        return true;

      case "address":
      case "wechat":
        if (intent.id === "ack") return false;
        if (/[?？]\s*$/.test(text) && intent.id) return false;

        setActiveId(null);

        await applyAnswer(
          f.step,
          text.slice(0, f.step === "address" ? 300 : 80)
        );

        return true;

      case "confirm":
        if (NO_RE.test(text) || intent.id === "negative") {
          await say([
            {
              text: t.confirmDeclined || t.negativeReply,
              fast: true,
            },
          ]);
          await askStep("confirm");
          return true;
        }

        if (YES_RE.test(text) || intent.id === "ack") {
          await confirmOrder();
          return true;
        }

        return false;

      default:
        return false;
    }
  }

  async function handleText(raw) {
    const text = String(raw || "")
      .replace(/\s+/g, " ")
      .trim();

    if (!text || busy.current) return;

    busy.current = true;

    try {
      addMsg({ from: "user", text });

      const f = flow.current;

      // Use the existing deterministic rule-based intent detector.
      // No smartIntent module or AI classifier is imported.
      const intent = detectIntent(text, {
        previousAvailability: f.lastAvailability,
      });

      // Explicitly identified request for another cake.
      if (intent.id === "new_order") {
        await startNewOrder();
        return;
      }

      const inFlow =
        IN_FLOW.has(f.step) && f.step !== "placing";

      if (inFlow && intent.id === "cancel") {
        await cancelFlow();
        return;
      }

      if (intent.id === "availability") {
        await answerIntent(intent);

        if (inFlow) await askStep(f.step);

        return;
      }

      if (inFlow && (await handleStepText(text, intent))) {
        return;
      }

      if (intent.id) {
        await answerIntent(intent);
      } else {
        await say([
          {
            text: inFlow ? T().didNotCatch : T().fallback,
            widget: inFlow ? undefined : { type: "chips" },
          },
        ]);
      }

      if (inFlow) await askStep(f.step);
    } finally {
      busy.current = false;
    }
  }

  async function runChip(action) {
    if (busy.current) return;

    busy.current = true;

    try {
      const t = T();

      addMsg({
        from: "user",
        text: t.chips[action],
      });

      await answerIntent({
        id: action === "team" ? "human" : action,
      });
    } finally {
      busy.current = false;
    }
  }

  async function handleFileSelected(event) {
    const file = event.target.files?.[0];

    if (fileRef.current) fileRef.current.value = "";

    if (!file || busy.current) return;

    if (!file.type.startsWith("image/")) {
      await say([{ text: T().imageOnly, fast: true }]);
      return;
    }

    busy.current = true;
    setUploading(true);

    try {
      const { url } = await uploadChatAttachment(file);

      addMsg({
        from: "user",
        image: url,
      });

      await onPicture(url, "upload");
    } catch {
      await say([{ text: T().uploadFail }]);
    } finally {
      setUploading(false);
      busy.current = false;
    }
  }

  // ---------- gallery photo queue ----------

  const galleryQueueRef = useRef([]);
  const galleryProcessingRef = useRef(false);

  useEffect(() => {
    if (!pendingPhoto) return;

    const request =
      typeof pendingPhoto === "string"
        ? { id: pendingPhoto, url: pendingPhoto }
        : pendingPhoto;

    if (!request?.url) {
      onPhotoConsumed?.(request?.id);
      return;
    }

    galleryQueueRef.current.push(request);

    let timer;
    let cancelled = false;

    const processQueue = async () => {
      if (
        cancelled ||
        galleryProcessingRef.current ||
        busy.current
      ) {
        if (!cancelled) timer = setTimeout(processQueue, 120);
        return;
      }

      const next = galleryQueueRef.current.shift();

      if (!next) return;

      galleryProcessingRef.current = true;
      busy.current = true;

      try {
        addMsg({
          from: "user",
          image: next.url,
        });

        await onPicture(next.url, "gallery");
      } catch (error) {
        console.error("Could not send gallery photo to chat:", error);
        await say([{ text: T().uploadFail }]);
      } finally {
        busy.current = false;
        galleryProcessingRef.current = false;

        onPhotoConsumed?.(next.id);

        if (galleryQueueRef.current.length && !cancelled) {
          timer = setTimeout(processQueue, 0);
        }
      }
    };

    processQueue();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPhoto?.id ?? pendingPhoto]);

  // ---------- render ----------

  const t = T();

  const inFlowUI =
    IN_FLOW.has(step) && step !== "placing";

  const placeholder =
    t.placeholders[
      step === "phone"
        ? "phone"
        : step === "address"
        ? "address"
        : step === "wechat"
        ? "wechat"
        : ""
    ] || ui("chat.typeMessage");

  function renderWidget(message) {
    const widget = message.widget;

    if (!widget) return null;

    const active = message.id === activeId;

    switch (widget.type) {
      case "choices":
        return (
          <ChoiceWidget
            widget={widget}
            active={active}
            onPick={chooseOption}
          />
        );

      case "datetime":
        return (
          <DateTimeWidget
            active={active}
            onSubmit={submitDate}
            label={t.continueBtn}
          />
        );

      case "township":
        return active ? (
          <div className="mt-2">
            <TownshipSelect
              townships={widget.townships}
              value={flow.current.draft.township || ""}
              onChange={(label) =>
                chooseOption(
                  "township",
                  label,
                  nameOf(
                    findOpt(widget.townships, label) || { label }
                  )
                )
              }
            />
          </div>
        ) : null;

      case "confirm":
        return (
          <ConfirmWidget
            widget={widget}
            status={message.status}
            enabled={
              message.id === flow.current.lastWidgetId.confirm &&
              step === "confirm"
            }
            t={t}
            onConfirm={confirmOrder}
          />
        );

      case "receiptOrders":
        return (
          <div className="mt-2 flex flex-wrap gap-2">
            {widget.items.map((item) => (
              <button
                key={item.id}
                disabled={!active}
                onClick={() => selectReceiptOrder(item.id)}
                className={btn}
              >
                <span className="font-semibold">#{item.id}</span>
                <span className="block text-[10px] text-cocoa-400">
                  {item.total}
                </span>
              </button>
            ))}
          </div>
        );

      case "payment":
        return <PaymentWidget />;

      case "chips":
        return (
          <div className="flex flex-wrap gap-2 mt-2">
            {["browse", "price", "address", "team"].map((action) => (
              <button
                key={action}
                onClick={() => runChip(action)}
                className={btn}
              >
                {t.chips[action]}
              </button>
            ))}
          </div>
        );

      case "link":
        return (
          <a
            href={widget.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 rounded-full bg-cocoa-800 text-cream px-4 py-2 text-xs font-medium hover:bg-cocoa-900 transition-colors"
          >
            {widget.label} ↗
          </a>
        );

      case "team":
        return (
          <button
            onClick={() => onOpenTeam?.()}
            className="mt-2 rounded-full bg-cocoa-800 text-cream px-4 py-2 text-xs font-medium hover:bg-cocoa-900 transition-colors"
          >
            {t.teamBtn}
          </button>
        );

      default:
        return null;
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#faf6f0]">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {msgs.length === 0 && (
          <div className="text-center pt-6">
            <p className="font-serif text-xl text-cocoa-900">
              Memory Cake ✨
            </p>

            <p className="text-xs text-cocoa-500 mt-1 mb-4">
              {t.hint}
            </p>

            <div className="flex flex-wrap justify-center gap-2">
              {["browse", "price", "address", "team"].map((action) => (
                <button
                  key={action}
                  onClick={() => runChip(action)}
                  className={btn}
                >
                  {t.chips[action]}
                </button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((message) =>
          message.from === "user" ? (
            <div key={message.id} className="flex justify-end">
              {message.image ? (
                <img
                  src={cldFull(message.image, 500)}
                  alt=""
                  className="max-w-[70%] max-h-52 rounded-2xl rounded-br-md object-cover shadow-sm"
                />
              ) : (
                <div className="max-w-[80%] rounded-3xl rounded-br-md bg-cocoa-800 text-cream px-4 py-2.5 text-sm shadow-sm break-words">
                  {message.text}
                </div>
              )}
            </div>
          ) : (
            <div key={message.id} className="flex justify-start">
              <div className="max-w-[90%] min-w-0">
                {(message.text || message.streaming) && (
                  <div className="inline-block rounded-3xl rounded-bl-md bg-white border border-cocoa-200 text-cocoa-900 px-4 py-2.5 text-sm shadow-sm whitespace-pre-line break-words">
                    {message.text}
                    {message.streaming && (
                      <span className="inline-block ml-1 w-[2px] h-4 bg-cocoa-700 align-middle animate-pulse" />
                    )}
                  </div>
                )}

                {!message.streaming && renderWidget(message)}
              </div>
            </div>
          )
        )}

        {typing && (
          <div className="flex justify-start">
            <div className="rounded-3xl rounded-bl-md bg-white border border-cocoa-200 px-4 py-3 shadow-sm flex gap-1.5">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="w-1.5 h-1.5 rounded-full bg-cocoa-400 animate-bounce"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {inFlowUI && (
        <div className="px-4 pt-1 bg-cream shrink-0">
          <button
            onClick={() =>
              handleText(
                langRef.current === "zh"
                  ? "取消"
                  : langRef.current === "my"
                  ? "မလုပ်တော့ဘူး"
                  : "cancel"
              )
            }
            className="text-[11px] text-cocoa-400 hover:text-cocoa-700"
          >
            {t.cancelLink}
          </button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = draftText;
          setDraftText("");
          handleText(value);
        }}
        className="p-3 border-t border-cocoa-200/60 bg-cream flex gap-2 items-center shrink-0"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
          id="assistant-attach"
        />

        <label
          htmlFor="assistant-attach"
          className={`shrink-0 w-9 h-9 rounded-full border border-cocoa-200 flex items-center justify-center text-cocoa-600 hover:text-cocoa-900 hover:border-cocoa-400 cursor-pointer ${
            uploading ? "opacity-50 pointer-events-none" : ""
          }`}
        >
          <PaperclipIcon className="w-4 h-4" />
        </label>

        <input
          value={draftText}
          onChange={(event) => setDraftText(event.target.value)}
          placeholder={placeholder}
          maxLength={400}
          className="flex-1 min-w-0 rounded-full border border-cocoa-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cocoa-500"
        />

        <button
          type="submit"
          disabled={typing || uploading || !draftText.trim()}
          aria-label={ui("chat.sendAria")}
          className="shrink-0 w-10 h-10 rounded-full bg-cocoa-800 text-cream flex items-center justify-center hover:bg-cocoa-900 disabled:opacity-40 transition-colors"
        >
          <SendIcon className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
