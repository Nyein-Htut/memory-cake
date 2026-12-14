"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import { cldThumb, cldFull } from "@/lib/cloudinary-url";
import OrderModal from "@/components/OrderModal";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { pickLang } from "@/lib/i18n/pick";

function ShareIcon(props) {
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
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.5 15.4 6.5" />
      <path d="M8.6 13.5 15.4 17.5" />
    </svg>
  );
}

async function sharePhoto(photo, folderName, t) {
  const shareUrl = cldFull(photo.url, 1600);
  const shareText = photo.caption || t("gallery.shareText");
  const shareTitle = folderName
    ? `${folderName} · Memory Cake`
    : "Memory Cake";

  try {
    if (navigator.canShare) {
      const response = await fetch(shareUrl);
      const blob = await response.blob();

      const file = new File(
        [blob],
        "memory-cake-photo.jpg",
        { type: blob.type || "image/jpeg" }
      );

      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText,
        });
        return;
      }
    }

    if (navigator.share) {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      });
      return;
    }

    await navigator.clipboard?.writeText(shareUrl);
    alert(t("gallery.linkCopied"));
  } catch (error) {
    if (error?.name !== "AbortError") {
      try {
        await navigator.clipboard?.writeText(shareUrl);
        alert(t("gallery.linkCopied"));
      } catch {
        // Ignore clipboard errors.
      }
    }
  }
}

function sendPhotoToChat(photo) {
  if (typeof window === "undefined" || !photo?.url) return;

  let url;
  try {
    url = cldFull(photo.url, 1600);
  } catch (error) {
    console.error("[Memory Cake] Could not prepare gallery photo URL:", error);
    window.alert("Sorry, this photo could not be sent. Please try another photo.");
    return;
  }

  const detail = {
    url,
    requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  };

  // Prefer the direct bridge registered by ChatWidget. The event remains as
  // a fallback for pages/components using the original integration.
  if (typeof window.memoryCakeOpenChatWithPhoto === "function") {
    const opened = window.memoryCakeOpenChatWithPhoto(detail);
    if (opened) return;
  }

  window.dispatchEvent(
    new CustomEvent("memory-cake:send-photo", { detail })
  );
}

export default function PhotoGallery({
  folderId,
  folderName: folderNameZh,
  folderNameEn = "",
  folderNameMy = "",
  orderable = true,
  orderFormType = "cake",
  dessertOptions = [],
  dessertMinQuantity = 6,
  initialPhotos,
  total,
  pageSize = 24,
}) {
  const { lang, t } = useLang();

  const folderName = pickLang(
    lang,
    folderNameZh,
    folderNameEn,
    folderNameMy
  );

  const sendToChatLabel =
    lang === "zh"
      ? "发送到聊天"
      : lang === "my"
      ? "Chat ထဲပို့မယ်"
      : "Send to chat";

  const [rawPhotos, setPhotos] = useState(initialPhotos);

  // Swap in the English / Burmese caption when the visitor uses that language.
  const photos = useMemo(
    () =>
      rawPhotos.map((photo) => ({
        ...photo,
        caption: pickLang(
          lang,
          photo.caption,
          photo.caption_en,
          photo.caption_my
        ),
      })),
    [rawPhotos, lang]
  );

  // Only reserve the caption area on cards when at least one photo needs it.
  const showCaptionArea = useMemo(
    () =>
      !orderable ||
      photos.some((photo) => photo.caption && photo.caption.trim()),
    [photos, orderable]
  );

  const [activeIndex, setActiveIndex] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [orderingPhoto, setOrderingPhoto] = useState(null);

  const touchStartX = useRef(null);
  const sentinelRef = useRef(null);

  const hasMore = photos.length < total;

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    try {
      const response = await fetch(
        `/api/folders/${folderId}/photos?limit=${pageSize}&offset=${photos.length}`
      );

      if (response.ok) {
        const data = await response.json();
        setPhotos((previous) => [...previous, ...data.photos]);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [
    folderId,
    photos.length,
    pageSize,
    loadingMore,
    hasMore,
  ]);

  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "600px" }
    );

    observer.observe(sentinelRef.current);

    return () => observer.disconnect();
  }, [loadMore, hasMore]);

  const close = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showPrev = useCallback(
    () =>
      setActiveIndex((index) =>
        index === null
          ? null
          : (index - 1 + photos.length) % photos.length
      ),
    [photos.length]
  );

  const showNext = useCallback(
    () =>
      setActiveIndex((index) =>
        index === null
          ? null
          : (index + 1) % photos.length
      ),
    [photos.length]
  );

  useEffect(() => {
    if (activeIndex === null) return;

    function onKey(event) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") showPrev();
      if (event.key === "ArrowRight") showNext();
    }

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, close, showPrev, showNext]);

  function handleTouchStart(event) {
    touchStartX.current = event.touches[0].clientX;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null) return;

    const delta =
      event.changedTouches[0].clientX - touchStartX.current;

    if (Math.abs(delta) > 50) {
      if (delta > 0) showPrev();
      else showNext();
    }

    touchStartX.current = null;
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
        {photos.map((photo, index) => {
          const captionText =
            (photo.caption && photo.caption.trim()) ||
            (!orderable ? t("gallery.askPrice") : "");

          const hasCaption = Boolean(
            photo.caption && photo.caption.trim()
          );

          return (
            <div
              key={photo.id}
              className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-cocoa-200 shadow-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <button
                onClick={() => setActiveIndex(index)}
                className="relative aspect-square w-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-cocoa-500"
              >
                <Image
                  src={cldThumb(photo.url, 400)}
                  alt={photo.caption || "Memory Cake photo"}
                  fill
                  sizes="(max-width:640px) 50vw, 25vw"
                  className="object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                />
              </button>

              {showCaptionArea && (
                <div className="flex-1 px-2.5 sm:px-3 pt-2.5 sm:pt-3">
                  {captionText && (
                    <p
                      className={`text-xs sm:text-sm leading-snug whitespace-pre-line break-words ${
                        hasCaption
                          ? "font-semibold text-cocoa-900"
                          : "text-cocoa-500"
                      }`}
                    >
                      {captionText}
                    </p>
                  )}
                </div>
              )}

              {/* Card actions */}
              <div className="p-2 sm:p-3 flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => sharePhoto(photo, folderName, t)}
                  className="flex-1 min-w-0 flex items-center justify-center gap-1 rounded-lg border border-cocoa-300 bg-white text-cocoa-700 text-xs px-2 py-2 font-medium hover:bg-cocoa-50 hover:border-cocoa-400 transition-colors whitespace-nowrap"
                >
                  <ShareIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {t("gallery.share")}
                  </span>
                </button>

                {orderable && (
                  <button
                    onClick={() => setOrderingPhoto(photo)}
                    className="shrink-0 rounded-lg bg-cocoa-800 text-cream text-xs sm:text-sm px-3 py-2 font-medium hover:bg-cocoa-900 transition-colors whitespace-nowrap"
                  >
                    {t("gallery.order")}
                  </button>
                )}
              </div>

              {/* Send this exact gallery photo to the assistant */}
              <div className="px-2 sm:px-3 pb-2 sm:pb-3">
                <button
                  type="button"
                  onClick={() => sendPhotoToChat(photo)}
                  className="w-full rounded-lg border border-cocoa-300 bg-cocoa-50 text-cocoa-800 text-xs px-3 py-2 font-medium hover:bg-cocoa-100 hover:border-cocoa-400 transition-colors"
                >
                  ✨ {sendToChatLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <div
          ref={sentinelRef}
          className="py-10 text-center text-cocoa-400 text-sm"
        >
          {loadingMore ? t("gallery.loadingMore") : ""}
        </div>
      )}

      {/* FULLSCREEN PHOTO VIEWER */}
      {activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center px-3"
          onClick={close}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            onClick={(event) => {
              event.stopPropagation();
              close();
            }}
            className="absolute top-5 right-5 w-12 h-12 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center text-3xl transition z-10"
            aria-label={t("common.close")}
          >
            &times;
          </button>

          <button
            onClick={(event) => {
              event.stopPropagation();
              showPrev();
            }}
            className="absolute left-4 sm:left-8 w-12 h-12 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center text-4xl transition z-10"
            aria-label={t("common.prev")}
          >
            &#8249;
          </button>

          <div
            className="relative w-full max-w-5xl h-[65vh] sm:h-[75vh]"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={cldFull(photos[activeIndex].url, 1600)}
              alt={
                photos[activeIndex].caption || "Memory Cake photo"
              }
              fill
              sizes="100vw"
              priority
              className="object-contain rounded-xl"
            />
          </div>

          <button
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            className="absolute right-4 sm:right-8 w-12 h-12 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center text-4xl transition z-10"
            aria-label={t("common.next")}
          >
            &#8250;
          </button>

          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 w-full max-w-md px-4"
            onClick={(event) => event.stopPropagation()}
          >
            {orderable ? (
              <>
                {photos[activeIndex].caption && (
                  <div className="max-w-3xl px-6 py-3 rounded-full bg-black/40 backdrop-blur text-white text-sm text-center">
                    {photos[activeIndex].caption}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 w-full justify-center">
                  <button
                    onClick={() =>
                      sharePhoto(photos[activeIndex], folderName, t)
                    }
                    className="flex items-center gap-1.5 rounded-full border border-white/40 bg-white/10 backdrop-blur text-white px-4 py-2.5 text-sm font-medium hover:bg-white/20 transition-colors"
                  >
                    <ShareIcon className="w-4 h-4" />
                    {t("gallery.share")}
                  </button>

                  <button
                    onClick={() =>
                      sendPhotoToChat(photos[activeIndex])
                    }
                    className="rounded-full border border-white/40 bg-white/10 backdrop-blur text-white px-4 py-2.5 text-sm font-medium hover:bg-white/20 transition-colors"
                  >
                    ✨ {sendToChatLabel}
                  </button>

                  <button
                    onClick={() =>
                      setOrderingPhoto(photos[activeIndex])
                    }
                    className="rounded-full bg-cocoa-800 text-cream px-4 py-2.5 text-sm font-medium hover:bg-cocoa-900 transition-colors"
                  >
                    {t("gallery.order")}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3 w-full justify-center">
                <button
                  onClick={() =>
                    sharePhoto(photos[activeIndex], folderName, t)
                  }
                  className="flex items-center gap-1.5 rounded-full border border-white/40 bg-white/10 backdrop-blur text-white px-4 py-2.5 text-sm font-medium hover:bg-white/20 transition-colors"
                >
                  <ShareIcon className="w-4 h-4" />
                  {t("gallery.share")}
                </button>

                <button
                  onClick={() =>
                    sendPhotoToChat(photos[activeIndex])
                  }
                  className="rounded-full border border-white/40 bg-white/10 backdrop-blur text-white px-4 py-2.5 text-sm font-medium hover:bg-white/20 transition-colors"
                >
                  ✨ {sendToChatLabel}
                </button>

                <div className="px-6 py-2.5 rounded-full bg-black/40 backdrop-blur text-white text-sm text-center font-medium">
                  {photos[activeIndex].caption ||
                    t("gallery.askPrice")}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ORDER MODAL */}
      {orderable && orderingPhoto && (
        <OrderModal
          photo={orderingPhoto}
          folderId={folderId}
          folderName={folderNameZh}
          folderNameEn={folderNameEn}
          folderNameMy={folderNameMy}
          orderFormType={orderFormType}
          dessertOptions={dessertOptions}
          minQuantity={dessertMinQuantity}
          onClose={() => setOrderingPhoto(null)}
        />
      )}
    </>
  );
}
