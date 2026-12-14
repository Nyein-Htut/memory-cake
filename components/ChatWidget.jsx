"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import SupportChatPanel from "./SupportChatPanel";
import AssistantChat from "./AssistantChat";
import { useLang } from "@/lib/i18n/LanguageProvider";

const TAB_LABEL = {
  ai: { zh: "✨ 导购助手", en: "✨ Assistant", my: "✨ အကူ" },
  team: { zh: "💬 人工客服", en: "💬 Our team", my: "💬 ဝန်ထမ်း" },
};

function ChatBubbleIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 20l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  );
}

function CloseIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...props}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export default function ChatWidget() {
  const { lang, t } = useLang();
  const [mounted, setMounted] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [open, setOpen] = useState(false);
  const [everOpened, setEverOpened] = useState(false);
  const [tab, setTab] = useState("ai");
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const photoQueueRef = useRef([]);
  const photoSequenceRef = useRef(0);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("memory_cake_phone");
    if (saved) setPhone(saved);

    function openChatWithPhoto(detail) {
      const url = detail?.url;
      if (!url) return false;

      const id = detail?.requestId || `${Date.now()}-${++photoSequenceRef.current}`;
      photoQueueRef.current.push({ id, url });
      setEverOpened(true);
      setOpen(true);
      setTab("ai");
      setPendingPhoto((current) => current || photoQueueRef.current.shift());
      return true;
    }

    function onSendPhoto(event) {
      openChatWithPhoto(event.detail);
    }

    // Direct same-window bridge avoids relying on custom-event delivery across
    // separately rendered gallery/chat components. Keep the event as fallback.
    window.memoryCakeOpenChatWithPhoto = openChatWithPhoto;
    window.addEventListener("memory-cake:send-photo", onSendPhoto);
    return () => {
      window.removeEventListener("memory-cake:send-photo", onSendPhoto);
      if (window.memoryCakeOpenChatWithPhoto === openChatWithPhoto) {
        delete window.memoryCakeOpenChatWithPhoto;
      }
    };
  }, []);

  function handlePhotoConsumed(consumedId) {
    setPendingPhoto((current) => {
      if (!current) return photoQueueRef.current.shift() || null;
      if (consumedId && current.id !== consumedId) return current;
      return photoQueueRef.current.shift() || null;
    });
  }

  function toggle() {
    if (!open) setEverOpened(true);
    setOpen(!open);
  }

  function handleStartChat(event) {
    event.preventDefault();
    if (!phoneInput.trim()) return;
    localStorage.setItem("memory_cake_phone", phoneInput.trim());
    setPhone(phoneInput.trim());
  }

  if (!mounted) return null;

  return createPortal(
    <>
      <div className="fixed bottom-5 right-5 z-[100]">
        {!open && <span className="absolute inset-0 rounded-full bg-cocoa-700 opacity-30 animate-ping pointer-events-none" />}
        <button
          onClick={toggle}
          aria-label={open ? t("chat.closeAria") : t("chat.open")}
          className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-cocoa-700 to-cocoa-900 text-cream shadow-2xl hover:scale-110 active:scale-95 transition-transform duration-300"
        >
          {open ? <CloseIcon className="w-5 h-5" /> : <ChatBubbleIcon className="w-6 h-6" />}
        </button>
      </div>

      {everOpened && (
        <div
          className={`fixed inset-0 z-[110] bg-black/40 ${open ? "flex" : "hidden"} items-end justify-center sm:items-end sm:justify-end`}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full h-[94vh] sm:h-[680px] sm:w-[400px] sm:mb-24 sm:mr-6 bg-cream sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-1.5 px-3 py-2 bg-cocoa-950 shrink-0">
              {["ai", "team"].map((key) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${tab === key ? "bg-cream text-cocoa-900" : "text-cream/70 hover:text-cream"}`}
                >
                  {TAB_LABEL[key][lang] || TAB_LABEL[key].zh}
                </button>
              ))}
              <button
                onClick={() => setOpen(false)}
                aria-label={t("common.close")}
                className="shrink-0 w-8 h-8 flex items-center justify-center text-cream/70 hover:text-cream text-xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              <div className={tab === "ai" ? "h-full" : "hidden"}>
                <AssistantChat
                  pendingPhoto={pendingPhoto}
                  onPhotoConsumed={handlePhotoConsumed}
                  onOpenTeam={() => setTab("team")}
                />
              </div>

              {tab === "team" && open && (
                <div className="h-full">
                  {phone ? (
                    <SupportChatPanel phone={phone} role="customer" embedded onClose={() => setOpen(false)} />
                  ) : (
                    <div className="flex flex-col h-full">
                      <div className="px-5 py-4 bg-cocoa-900 text-cream shrink-0">
                        <h2 className="font-serif text-lg leading-none">{t("chat.title")}</h2>
                        <p className="text-xs text-cream/60 mt-1">{t("chat.reply")}</p>
                      </div>
                      <div className="flex-1 flex flex-col justify-center px-6 py-6 bg-[#faf6f0]">
                        <p className="text-sm text-cocoa-500 mb-4">{t("chat.enterPhone")}</p>
                        <form onSubmit={handleStartChat} className="space-y-3">
                          <input
                            type="tel"
                            autoFocus
                            value={phoneInput}
                            onChange={(event) => setPhoneInput(event.target.value)}
                            placeholder={t("common.yourPhone")}
                            className="w-full rounded-full border border-cocoa-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cocoa-500"
                          />
                          <button type="submit" className="w-full rounded-full bg-cocoa-800 text-cream py-2.5 text-sm font-medium hover:bg-cocoa-900 transition-colors">
                            {t("chat.start")}
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
