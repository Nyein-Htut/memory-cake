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
import { yangonToday, earliestInstant, formatYangon, isLongEnough } from "@/lib/chatbot/time";

const STEPS = ["size", "flavor", "filling1", "filling2", "date", "phone", "address", "township", "wechat", "confirm"];
const IN_FLOW = new Set([...STEPS, "placing"]);
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,17}$/;
const YES_RE = /^(yes|y|ok|okay|confirm|confirmed|sure|确认|确定|是|好|好的|ဟုတ်|ဟုတ်ကဲ့|အတည်ပြု)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function PaperclipIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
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

// ---------- small widgets ----------
function ChoiceWidget({ widget, active, onPick }) {
  const withImages = widget.items.some((i) => i.image);
  if (withImages) {
    return (
      <div className="grid grid-cols-3 gap-2 mt-2">
        {widget.items.map((it) => (
          <button
            key={it.value}
            disabled={!active}
            onClick={() => onPick(widget.field, it.value, it.label)}
            className="rounded-xl border border-cocoa-200 bg-white overflow-hidden text-center hover:border-cocoa-500 disabled:opacity-60 transition-colors"
          >
            <div className="aspect-square bg-cocoa-100">
              {it.image ? (
                <img src={cldThumb(it.image, 200)} alt={it.label} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl text-cocoa-300">🍰</div>
              )}
            </div>
            <div className="py-1 text-[11px] font-medium text-cocoa-700 px-1 leading-tight">{it.label}</div>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {widget.items.map((it) => (
        <button key={it.value} disabled={!active} onClick={() => onPick(widget.field, it.value, it.label)} className={btn}>
          <span className="font-medium">{it.label}</span>
          {it.sub && <span className="block text-[10px] text-cocoa-400">{it.sub}</span>}
        </button>
      ))}
    </div>
  );
}

function DateTimeWidget({ active, onSubmit, label }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  if (!active) return null;
  const field = "flex-1 min-w-0 rounded-lg border border-cocoa-200 bg-white px-2.5 py-2 text-sm text-cocoa-900 focus:outline-none focus:ring-2 focus:ring-cocoa-500";
  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-2">
        <input type="date" min={yangonToday()} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
      </div>
      <button onClick={() => onSubmit(date, time)} className="w-full rounded-full bg-cocoa-800 text-cream py-2 text-sm font-medium hover:bg-cocoa-900 transition-colors">
        {label}
      </button>
    </div>
  );
}

function ConfirmWidget({ widget, status, enabled, t, onConfirm }) {
  const done = status === "done";
  return (
    <div className="mt-2 rounded-2xl border border-cocoa-200 bg-white overflow-hidden">
      {widget.photo && <img src={cldFull(widget.photo, 600)} alt="" className="w-full max-h-40 object-cover" />}
      <div className="px-3 py-2.5 text-xs space-y-1">
        {widget.lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <span className="text-cocoa-400 shrink-0">{k}</span>
            <span className="text-right text-cocoa-900 break-words min-w-0">{v}</span>
          </div>
        ))}
      </div>
      <div className="px-3 py-2.5 border-t border-cocoa-100 text-xs space-y-1">
        {widget.totals.map(([k, v], i) => (
          <div key={k} className={`flex justify-between ${i === widget.totals.length - 1 ? "font-semibold text-sm text-cocoa-900" : "text-cocoa-600"}`}>
            <span>{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>
      <button
        onClick={onConfirm}
        disabled={status !== "idle" || !enabled}
        className={`w-full py-2.5 text-sm font-medium transition-colors ${
          done ? "bg-green-600 text-white" : "bg-cocoa-800 text-cream hover:bg-cocoa-900 disabled:opacity-60"
        }`}
      >
        {done ? t.confirmedBtn : status === "loading" ? "..." : t.confirmBtn}
      </button>
    </div>
  );
}

function PaymentWidget() {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {PAYMENT_METHODS.map((m) => (
        <a key={m.id} href={m.image} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-cocoa-200 bg-white overflow-hidden text-center">
          <div className="py-1.5 text-xs font-semibold text-cocoa-800 bg-cocoa-50">{m.name}</div>
          <img src={m.image} alt={`${m.name} QR`} className="w-full aspect-square object-contain bg-white" onError={(e) => (e.currentTarget.style.display = "none")} />
          {m.account && <div className="px-2 py-1.5 text-[11px] text-cocoa-600 break-words">{m.account}</div>}
        </a>
      ))}
    </div>
  );
}

export default function AssistantChat({ pendingPhoto, onPhotoConsumed, onOpenTeam }) {
  const { lang, t: ui } = useLang();
  const langRef = useRef(lang);
  langRef.current = lang;

  const [msgs, setMsgs] = useState([]);
  const [typing, setTyping] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [step, setStepState] = useState("idle");
  const [draftText, setDraftText] = useState("");
  const [uploading, setUploading] = useState(false);

  const flow = useRef({ step: "idle", draft: {}, order: null, options: null, lastWidgetId: {} });
  const nextId = useRef(1);
  const busy = useRef(false);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);

  const T = () => TEXTS[langRef.current] || TEXTS.zh;
  const nameOf = (x) => pickLang(langRef.current, x.label, x.labelEn, x.labelMy);
  const findOpt = (list, label) => (list || []).find((x) => x.label === label);

  function setStep(s) {
    flow.current.step = s;
    setStepState(s);
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, typing]);

  // ---------- message helpers ----------
  const addMsg = (m) => {
    const id = nextId.current++;
    setMsgs((p) => [...p, { id, ...m }]);
    return id;
  };
  const patchMsg = (id, patch) => setMsgs((p) => p.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  async function say(items) {
    for (const it of items) {
      setTyping(true);
      await sleep(it.fast ? 120 : 420);
      setTyping(false);
      const id = addMsg({ from: "bot", ...it, status: "idle" });
      if (it.widget?.type) {
        flow.current.lastWidgetId[it.widget.type] = id;
        if (["choices", "datetime", "township", "confirm"].includes(it.widget.type)) setActiveId(id);
      }
    }
  }

  // Always fetch fresh settings, so admin changes show up immediately.
  async function getOptions() {
    const res = await fetch("/api/order-options", { cache: "no-store" });
    if (!res.ok) throw new Error("options");
    const { options } = await res.json();
    flow.current.options = options;
    return options;
  }

  // ---------- order flow ----------
  async function goNext(current) {
    await askStep(STEPS[STEPS.indexOf(current) + 1]);
  }

  async function askStep(s) {
    const t = T();
    const f = flow.current;
    let o;
    try {
      o = await getOptions();
    } catch {
      await say([{ text: t.optionsFail }]);
      return;
    }

    // Skip questions the admin hasn't set up options for.
    if (s === "flavor" && !(o.flavors || []).length) return goNext("flavor");
    if (s === "filling1" && !(o.fillings || []).length) {
      f.draft.filling1 = "";
      f.draft.filling2 = "";
      return goNext("filling2");
    }
    if (s === "filling2" && (o.fillings || []).length < 2) {
      f.draft.filling2 = f.draft.filling1 || "";
      return goNext("filling2");
    }

    setStep(s);
    const withImg = (list) => (list || []).map((x) => ({ value: x.label, label: nameOf(x), image: x.imageUrl || null }));

    switch (s) {
      case "size":
        return say([{ text: t.askSize, widget: { type: "choices", field: "size", items: (o.sizes || []).map((x) => ({ value: x.label, label: nameOf(x), sub: fmtMMK(x.price) })) } }]);
      case "flavor":
        return say([{ text: t.askFlavor, widget: { type: "choices", field: "flavor", items: withImg(o.flavors) } }]);
      case "filling1":
        return say([{ text: t.askFilling1, widget: { type: "choices", field: "filling1", items: withImg(o.fillings) } }]);
      case "filling2":
        return say([{ text: t.askFilling2, widget: { type: "choices", field: "filling2", items: withImg(o.fillings) } }]);
      case "date":
        return say([{ text: t.askDate(formatYangon(earliestInstant())), widget: { type: "datetime" } }]);
      case "phone": {
        const saved = localStorage.getItem("memory_cake_phone");
        return say([{ text: t.askPhone, widget: saved ? { type: "choices", field: "phone", items: [{ value: saved, label: saved }] } : undefined }]);
      }
      case "address":
        return say([{ text: t.askAddress }]);
      case "township":
        return say([{ text: t.askTownship, widget: { type: "township", townships: o.townships || [] } }]);
      case "wechat": {
        const saved = localStorage.getItem("memory_cake_wechat_name");
        return say([{ text: t.askWechat, widget: saved ? { type: "choices", field: "wechat", items: [{ value: saved, label: saved }] } : undefined }]);
      }
      case "confirm": {
        const d = f.draft;
        const size = findOpt(o.sizes, d.size);
        const flavor = findOpt(o.flavors, d.flavor);
        const f1 = findOpt(o.fillings, d.filling1);
        const f2 = findOpt(o.fillings, d.filling2);
        const tw = findOpt(o.townships, d.township);
        const item = Number(size?.price) || 0;
        const fee = Number(tw?.fee) || 0;
        const fillings = [f1, f2].filter(Boolean).map(nameOf).join(" + ");
        const lines = [
          [t.labels.size, size ? nameOf(size) : d.size],
          flavor && [t.labels.flavor, nameOf(flavor)],
          fillings && [t.labels.fillings, fillings],
          [t.labels.delivery, `${d.date} ${d.time}`],
          [t.labels.phone, d.phone],
          [t.labels.address, d.address],
          [t.labels.township, tw ? nameOf(tw) : d.township],
          [t.labels.wechat, d.wechat],
        ].filter(Boolean);
        const totals = [
          [t.labels.cakePrice, fmtMMK(item)],
          [t.labels.deliveryFee, fee > 0 ? fmtMMK(fee) : t.free],
          [t.labels.total, fmtMMK(item + fee)],
        ];
        return say([{ text: t.confirmAsk, widget: { type: "confirm", photo: d.photoUrl, lines, totals } }]);
      }
    }
  }

  async function applyAnswer(field, value) {
    const f = flow.current;
    const t = T();
    f.draft[field] = value;
    if (field === "township") {
      const tw = findOpt(f.options?.townships, value);
      const fee = Number(tw?.fee) || 0;
      await say([{ text: t.townshipPicked(tw ? nameOf(tw) : value, fee > 0 ? fmtMMK(fee) : t.free), fast: true }]);
    }
    await goNext(field);
  }

  // Button / list picks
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
    const msgId = f.lastWidgetId.confirm;
    try {
      setStep("placing");
      if (msgId) patchMsg(msgId, { status: "loading" });
      const d = f.draft;
      const res = await fetch("/api/chatbot/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoUrl: d.photoUrl,
          sizeLabel: d.size,
          flavor: d.flavor || "",
          filling1: d.filling1 || "",
          filling2: d.filling2 || "",
          deliveryDate: d.date,
          deliveryTime: d.time,
          township: d.township,
          deliveryPlace: d.address,
          phone: d.phone,
          wechatName: d.wechat,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (msgId) patchMsg(msgId, { status: "idle" });
        if (data.code === "too_soon") {
          await say([{ text: t.tooSoon(data.earliest || "") }]);
          await askStep("date");
        } else {
          setStep("confirm");
          await say([{ text: t.orderFailed(data.error || "") }]);
        }
        return;
      }

      const o = data.order;
      if (msgId) patchMsg(msgId, { status: "done" });
      setActiveId(null);
      f.order = o;
      setStep("awaiting_receipt");

      // Same keys the order form and notification bell use.
      localStorage.setItem("memory_cake_phone", d.phone);
      localStorage.setItem("memory_cake_wechat_name", d.wechat);
      localStorage.setItem("memory_cake_township", d.township);
      notifyNotificationsChanged();

      await say([
        { text: t.orderPlaced(o.id) },
        { text: t.payIntro(fmtMMK(o.itemPrice), o.deliveryFee > 0 ? fmtMMK(o.deliveryFee) : t.free, fmtMMK(o.total)), widget: { type: "payment" } },
        { text: t.receiptRule },
      ]);
    } catch {
      if (msgId) patchMsg(msgId, { status: "idle" });
      setStep("confirm");
      await say([{ text: t.orderFailed("") }]);
    } finally {
      busy.current = false;
    }
  }

  async function sendReceipt(url) {
    const f = flow.current;
    const t = T();
    try {
      const res = await fetch("/api/chatbot/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: f.order?.id, phone: f.draft.phone, imageUrl: url }),
      });
      if (!res.ok) throw new Error("receipt");
      notifyNotificationsChanged();
      setStep("done");
      await say([{ text: t.receiptThanks }, { text: t.finalThanks }]);
    } catch {
      await say([{ text: t.receiptFail }]);
    }
  }

  async function onPicture(url) {
    const f = flow.current;
    const t = T();
    if (f.step === "placing") return;
    if (f.step === "awaiting_receipt") return sendReceipt(url);
    if (IN_FLOW.has(f.step)) {
      f.draft.photoUrl = url;
      await say([{ text: t.picReplaced, fast: true }]);
      return askStep(f.step);
    }
    // idle or done → a new order starts with this cake picture
    f.order = null;
    f.draft = { photoUrl: url };
    await say([{ text: t.picFirst }]);
    return askStep("size");
  }

  async function cancelFlow() {
    flow.current.draft = {};
    setStep("idle");
    setActiveId(null);
    await say([{ text: T().cancelled }]);
  }

  // ---------- questions & keywords ----------
  async function answerIntent(intent) {
    const t = T();
    const f = flow.current;
    switch (intent.id) {
      case "greeting":
        return say([{ text: t.greeting, widget: { type: "chips" } }]);
      case "browse":
        return say([{ text: t.browse(SITE_URL), widget: { type: "link", url: SITE_URL, label: t.browseBtn } }]);
      case "order":
        return say([{ text: t.howToOrder(SITE_URL), widget: { type: "link", url: SITE_URL, label: t.browseBtn } }]);
      case "address":
        return say([{ text: t.address(SHOP_ADDRESS) }]);
      case "payment":
        return say([{ text: t.paymentInfo, widget: { type: "payment" } }]);
      case "human":
        return say([{ text: t.human, widget: { type: "team" } }]);
      case "thanks":
      case "bye":
        return say([{ text: t.finalThanks }]);
      case "cancel":
        return f.step === "awaiting_receipt"
          ? say([{ text: t.cancelPlaced, widget: { type: "team" } }])
          : say([{ text: t.nothingToCancel }]);
      case "price":
      case "flavors":
      case "fillings":
      case "delivery": {
        let o;
        try {
          o = await getOptions();
        } catch {
          return say([{ text: t.optionsFail }]);
        }
        const bullet = (x, extra) => `• ${nameOf(x)}${extra ? ` — ${extra}` : ""}`;
        let head, list;
        if (intent.id === "price") {
          let sizes = o.sizes || [];
          if (intent.size) {
            const m = sizes.filter((s) => numberIn(s.label) === intent.size);
            if (m.length) sizes = m;
          }
          head = t.priceHeader;
          list = sizes.map((s) => bullet(s, fmtMMK(s.price)));
          if (list.length) list.push("", t.priceNote);
        } else if (intent.id === "flavors") {
          head = t.flavorHeader;
          list = (o.flavors || []).map((x) => bullet(x));
        } else if (intent.id === "fillings") {
          head = t.fillingHeader;
          list = (o.fillings || []).map((x) => bullet(x));
        } else {
          head = t.deliveryHeader;
          list = (o.townships || []).slice(0, 40).map((x) => bullet(x, Number(x.fee) > 0 ? fmtMMK(x.fee) : t.free));
        }
        return say([{ text: list.length ? `${head}\n${list.join("\n")}` : t.noneListed }]);
      }
      default:
        return say([{ text: t.fallback, widget: { type: "chips" } }]);
    }
  }

  // Typed text while a question is open. Returns true if it was used as the answer.
  async function handleStepText(text, intent) {
    const f = flow.current;
    const t = T();
    const o = f.options || (await getOptions().catch(() => null)) || {};
    const pick = async (field, opt) => {
      setActiveId(null);
      await applyAnswer(field, opt.label);
      return true;
    };

    switch (f.step) {
      case "size": {
        const m = matchOption(text, o.sizes, { numeric: true });
        return m ? pick("size", m) : false;
      }
      case "flavor": {
        const m = matchOption(text, o.flavors);
        return m ? pick("flavor", m) : false;
      }
      case "filling1":
      case "filling2": {
        const m = matchOption(text, o.fillings);
        return m ? pick(f.step, m) : false;
      }
      case "township": {
        const m = matchOption(text, o.townships);
        return m ? pick("township", m) : false;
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
        if (/[?？]\s*$/.test(text) && intent.id) return false; // looks like a question
        setActiveId(null);
        await applyAnswer(f.step, text.slice(0, f.step === "address" ? 300 : 80));
        return true;
      case "confirm":
        if (YES_RE.test(text)) {
          busy.current = false; // confirmOrder takes the lock itself
          await confirmOrder();
          busy.current = true;
          return true;
        }
        return false;
      default:
        return false;
    }
  }

  async function handleText(raw) {
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text || busy.current) return;
    busy.current = true;
    try {
      addMsg({ from: "user", text });
      const f = flow.current;
      const intent = detectIntent(text);
      const inFlow = IN_FLOW.has(f.step) && f.step !== "placing";

      if (inFlow && intent.id === "cancel") {
        await cancelFlow();
        return;
      }
      if (inFlow && (await handleStepText(text, intent))) return;

      if (intent.id) await answerIntent(intent);
      else await say([{ text: inFlow ? T().didNotCatch : T().fallback, widget: inFlow ? undefined : { type: "chips" } }]);

      // Answered a side question in the middle of an order → ask the open question again.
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
      addMsg({ from: "user", text: t.chips[action] });
      await answerIntent({ id: action === "team" ? "human" : action });
    } finally {
      busy.current = false;
    }
  }

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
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
      addMsg({ from: "user", image: url });
      await onPicture(url);
    } catch {
      await say([{ text: T().uploadFail }]);
    } finally {
      setUploading(false);
      busy.current = false;
    }
  }

  // A photo sent from the gallery ("send to chat" button) arrives here.
  useEffect(() => {
    if (!pendingPhoto || busy.current) return;
    busy.current = true;
    (async () => {
      try {
        addMsg({ from: "user", image: pendingPhoto });
        await onPicture(pendingPhoto);
      } finally {
        busy.current = false;
        onPhotoConsumed?.();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPhoto]);

  // ---------- render ----------
  const t = T();
  const inFlowUI = IN_FLOW.has(step) && step !== "placing";
  const placeholder = t.placeholders[step === "phone" ? "phone" : step === "address" ? "address" : step === "wechat" ? "wechat" : ""] || ui("chat.typeMessage");

  function renderWidget(m) {
    const w = m.widget;
    if (!w) return null;
    const active = m.id === activeId;
    switch (w.type) {
      case "choices":
        return <ChoiceWidget widget={w} active={active} onPick={chooseOption} />;
      case "datetime":
        return <DateTimeWidget active={active} onSubmit={submitDate} label={t.continueBtn} />;
      case "township":
        return active ? (
          <div className="mt-2">
            <TownshipSelect townships={w.townships} value={flow.current.draft.township || ""} onChange={(label) => chooseOption("township", label, nameOf(findOpt(w.townships, label) || { label }))} />
          </div>
        ) : null;
      case "confirm":
        return <ConfirmWidget widget={w} status={m.status} enabled={m.id === flow.current.lastWidgetId.confirm && step === "confirm"} t={t} onConfirm={confirmOrder} />;
      case "payment":
        return <PaymentWidget />;
      case "chips":
        return (
          <div className="flex flex-wrap gap-2 mt-2">
            {["browse", "price", "address", "team"].map((a) => (
              <button key={a} onClick={() => runChip(a)} className={btn}>
                {t.chips[a]}
              </button>
            ))}
          </div>
        );
      case "link":
        return (
          <a href={w.url} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 rounded-full bg-cocoa-800 text-cream px-4 py-2 text-xs font-medium hover:bg-cocoa-900 transition-colors">
            {w.label} ↗
          </a>
        );
      case "team":
        return (
          <button onClick={() => onOpenTeam?.()} className="mt-2 rounded-full bg-cocoa-800 text-cream px-4 py-2 text-xs font-medium hover:bg-cocoa-900 transition-colors">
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
            <p className="font-serif text-xl text-cocoa-900">Memory Cake ✨</p>
            <p className="text-xs text-cocoa-500 mt-1 mb-4">{t.hint}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {["browse", "price", "address", "team"].map((a) => (
                <button key={a} onClick={() => runChip(a)} className={btn}>
                  {t.chips[a]}
                </button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m) =>
          m.from === "user" ? (
            <div key={m.id} className="flex justify-end">
              {m.image ? (
                <img src={cldFull(m.image, 500)} alt="" className="max-w-[70%] max-h-52 rounded-2xl rounded-br-md object-cover shadow-sm" />
              ) : (
                <div className="max-w-[80%] rounded-3xl rounded-br-md bg-cocoa-800 text-cream px-4 py-2.5 text-sm shadow-sm break-words">{m.text}</div>
              )}
            </div>
          ) : (
            <div key={m.id} className="flex justify-start">
              <div className="max-w-[90%] min-w-0">
                {m.text && (
                  <div className="inline-block rounded-3xl rounded-bl-md bg-white border border-cocoa-200 text-cocoa-900 px-4 py-2.5 text-sm shadow-sm whitespace-pre-line break-words">
                    {m.text}
                  </div>
                )}
                {renderWidget(m)}
              </div>
            </div>
          )
        )}

        {typing && (
          <div className="flex justify-start">
            <div className="rounded-3xl rounded-bl-md bg-white border border-cocoa-200 px-4 py-3 shadow-sm flex gap-1.5">
              {[0, 1, 2].map((d) => (
                <span key={d} className="w-1.5 h-1.5 rounded-full bg-cocoa-400 animate-bounce" style={{ animationDelay: `${d * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {inFlowUI && (
        <div className="px-4 pt-1 bg-cream shrink-0">
          <button onClick={() => handleText(langRef.current === "zh" ? "取消" : "cancel")} className="text-[11px] text-cocoa-400 hover:text-cocoa-700">
            {t.cancelLink}
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = draftText;
          setDraftText("");
          handleText(v);
        }}
        className="p-3 border-t border-cocoa-200/60 bg-cream flex gap-2 items-center shrink-0"
      >
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileSelected} className="hidden" id="assistant-attach" />
        <label
          htmlFor="assistant-attach"
          className={`shrink-0 w-9 h-9 rounded-full border border-cocoa-200 flex items-center justify-center text-cocoa-600 hover:text-cocoa-900 hover:border-cocoa-400 cursor-pointer ${uploading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <PaperclipIcon className="w-4 h-4" />
        </label>
        <input
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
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
