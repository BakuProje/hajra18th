import React, { useCallback, useEffect, useRef, useState } from "react";
import { soundFx } from "../utils/soundFx";

interface ScrapbookModalProps {
  onClose: () => void;
}

const BOOK_COVER_SRC = "/photos/book_cover.jpg";
const BOOK_BACK_SRC = "/photos/book_back.jpg";
const BOOK_PAGES = [
  "/photos/book_p1.jpg",
  "/photos/book_p2.jpg",
  "/photos/book_p3.jpg",
  "/photos/book_p4.jpg",
  "/photos/book_p5.jpg",
  "/photos/book_p6.jpg",
];

const ALL_BOOK_ASSETS = [BOOK_COVER_SRC, BOOK_BACK_SRC, ...BOOK_PAGES];
const MAX_STEP = BOOK_PAGES.length + 1;

let assetsPreloaded = false;
const preloadedImages: HTMLImageElement[] = [];

/** Pre-fetch and decode every scrapbook image into bitmap memory for stutter-free page turns */
export function preloadScrapbookAssets(): void {
  if (assetsPreloaded || typeof window === "undefined") return;
  assetsPreloaded = true;
  for (const src of ALL_BOOK_ASSETS) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    if (typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
    preloadedImages.push(img);
  }
}

interface PageFlipState {
  id: number;
  fromStep: number;
  toStep: number;
  dir: "next" | "prev";
}

// Fast GPU-promoted half-spread page (zero heavy dynamic box-shadows mid-animation)
const SpreadHalfPage: React.FC<{
  src: string;
  side: "left" | "right";
  alt?: string;
}> = React.memo(({ src, side, alt = "" }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      background: "#fffaf2",
      borderRadius: side === "left" ? "10px 2px 2px 10px" : "2px 10px 10px 2px",
      overflow: "hidden",
      position: "relative",
      contain: "layout paint",
    }}
  >
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="sync"
      loading="eager"
      style={{
        position: "absolute",
        top: 0,
        left: side === "left" ? "0%" : "-100%",
        width: "200%",
        height: "100%",
        maxWidth: "none",
        objectFit: "fill",
        display: "block",
        pointerEvents: "none",
      }}
    />
    {/* Lightweight spine crease vignette */}
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [side === "left" ? "right" : "left"]: 0,
        width: "22px",
        background:
          side === "left"
            ? "linear-gradient(270deg, rgba(55, 20, 36, 0.24), transparent)"
            : "linear-gradient(90deg, rgba(55, 20, 36, 0.24), transparent)",
        pointerEvents: "none",
      }}
    />
  </div>
));

export const ScrapbookModal: React.FC<ScrapbookModalProps> = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [coverFlipped, setCoverFlipped] = useState(false);
  const [coverAnimating, setCoverAnimating] = useState(false);
  const [backFlipped, setBackFlipped] = useState(false);
  const [backAnimating, setBackAnimating] = useState(false);
  const [pageFlip, setPageFlip] = useState<PageFlipState | null>(null);

  const lockRef = useRef(false);
  const flipSeqRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    preloadScrapbookAssets();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const isBusy = coverAnimating || backAnimating || pageFlip !== null || lockRef.current;

  const finishPageFlip = useCallback((toStep: number) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCurrentStep(toStep);
    setPageFlip(null);
    lockRef.current = false;
  }, []);

  const goToNext = useCallback(() => {
    if (isBusy || currentStep >= MAX_STEP) return;

    if (currentStep === 0) {
      lockRef.current = true;
      setCoverAnimating(true);
      soundFx.playBookOpen();
      requestAnimationFrame(() => {
        setCoverFlipped(true);
        setCurrentStep(1);
      });
      timerRef.current = window.setTimeout(() => {
        setCoverAnimating(false);
        lockRef.current = false;
      }, 420);
      return;
    }

    if (currentStep === BOOK_PAGES.length) {
      lockRef.current = true;
      setBackAnimating(true);
      soundFx.playBookOpen();
      requestAnimationFrame(() => {
        setBackFlipped(true);
        setCurrentStep(MAX_STEP);
      });
      timerRef.current = window.setTimeout(() => {
        setBackAnimating(false);
        lockRef.current = false;
      }, 420);
      return;
    }

    lockRef.current = true;
    soundFx.playPageFlip();
    const nextStep = currentStep + 1;
    const id = ++flipSeqRef.current;
    setPageFlip({ id, fromStep: currentStep, toStep: nextStep, dir: "next" });
    timerRef.current = window.setTimeout(() => finishPageFlip(nextStep), 340);
  }, [currentStep, finishPageFlip, isBusy]);

  const goToPrev = useCallback(() => {
    if (isBusy || currentStep <= 0) return;

    if (currentStep === MAX_STEP) {
      lockRef.current = true;
      setBackAnimating(true);
      soundFx.playBookOpen();
      requestAnimationFrame(() => {
        setBackFlipped(false);
        setCurrentStep(BOOK_PAGES.length);
      });
      timerRef.current = window.setTimeout(() => {
        setBackAnimating(false);
        lockRef.current = false;
      }, 420);
      return;
    }

    if (currentStep === 1) {
      lockRef.current = true;
      setCoverAnimating(true);
      soundFx.playBookOpen();
      requestAnimationFrame(() => {
        setCoverFlipped(false);
        setCurrentStep(0);
      });
      timerRef.current = window.setTimeout(() => {
        setCoverAnimating(false);
        lockRef.current = false;
      }, 420);
      return;
    }

    lockRef.current = true;
    soundFx.playPageFlip();
    const prevStep = currentStep - 1;
    const id = ++flipSeqRef.current;
    setPageFlip({ id, fromStep: currentStep, toStep: prevStep, dir: "prev" });
    timerRef.current = window.setTimeout(() => finishPageFlip(prevStep), 340);
  }, [currentStep, finishPageFlip, isBusy]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goToNext();
      else if (e.key === "ArrowLeft") goToPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToNext, goToPrev]);

  const activeSpreadIndex = Math.max(
    0,
    Math.min(
      BOOK_PAGES.length - 1,
      currentStep === 0
        ? 0
        : currentStep >= BOOK_PAGES.length
          ? BOOK_PAGES.length - 1
          : currentStep - 1
    )
  );
  const leftBaseIdx =
    pageFlip && pageFlip.dir === "prev" ? pageFlip.toStep - 1 : activeSpreadIndex;
  const rightBaseIdx =
    pageFlip && pageFlip.dir === "next" ? pageFlip.toStep - 1 : activeSpreadIndex;

  const leftPhoto = BOOK_PAGES[leftBaseIdx] ?? BOOK_PAGES[0];
  const rightPhoto = BOOK_PAGES[rightBaseIdx] ?? BOOK_PAGES[BOOK_PAGES.length - 1];

  const turningFrontPhoto =
    pageFlip?.dir === "next"
      ? BOOK_PAGES[pageFlip.fromStep - 1]
      : pageFlip
        ? BOOK_PAGES[pageFlip.toStep - 1]
        : rightPhoto;
  const turningBackPhoto =
    pageFlip?.dir === "next"
      ? BOOK_PAGES[pageFlip.toStep - 1]
      : pageFlip
        ? BOOK_PAGES[pageFlip.fromStep - 1]
        : leftPhoto;

  // Standing upright vertically (rotateX(0deg)), matching Ref Image 1 & Video
  const containerShift =
    currentStep === 0 && !coverFlipped
      ? "translateX(-25%) rotateY(-2deg)"
      : currentStep === MAX_STEP && backFlipped
        ? "translateX(25%) rotateY(2deg)"
        : "translateX(0%) rotateY(-2deg)";

  const showOpenBase = currentStep >= 1 || coverAnimating;
  const showOpenWings =
    (currentStep >= 1 && currentStep <= BOOK_PAGES.length) ||
    coverAnimating ||
    backAnimating;
  const hideRightForBackClose = currentStep === MAX_STEP || backAnimating;
  const backCoverOnTop = backFlipped || backAnimating;
  const rightFanCount = Math.max(
    0,
    Math.min(3, BOOK_PAGES.length - (pageFlip?.dir === "next" ? pageFlip.toStep : currentStep))
  );
  const leftFanCount = Math.max(
    0,
    Math.min(2, (pageFlip?.dir === "prev" ? pageFlip.toStep : currentStep) - 1)
  );

  return (
    <div
      data-testid="scrapbook-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background:
          "radial-gradient(circle at 50% 45%, rgba(28, 16, 26, 0.86) 0%, rgba(10, 6, 12, 0.93) 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 26px",
        userSelect: "none",
        touchAction: "pan-y",
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        dragStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        if (!dragStartRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        dragStartRef.current = null;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          if (dx < 0) goToNext();
          else goToPrev();
        }
      }}
    >
      {/* Pure GPU keyframe page-turn animations aligning flush with ±9deg V-open standing pages */}
      <style>{`
        @keyframes sbFlipNext {
          0%   { transform: translate3d(0, 0, 12px) rotateY(-9deg); }
          50%  { transform: translate3d(0, 0, 20px) rotateY(-90deg); }
          100% { transform: translate3d(0, 0, 12px) rotateY(-171deg); }
        }
        @keyframes sbFlipPrev {
          0%   { transform: translate3d(0, 0, 12px) rotateY(-171deg); }
          50%  { transform: translate3d(0, 0, 20px) rotateY(-90deg); }
          100% { transform: translate3d(0, 0, 12px) rotateY(-9deg); }
        }
      `}</style>

      {/* Hidden pre-decoded image deck so swapping spread srcs has 0ms decode stutter */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          width: "1px",
          height: "1px",
          opacity: 0.001,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        {ALL_BOOK_ASSETS.map((src) => (
          <img key={src} src={src} alt="" decoding="sync" loading="eager" />
        ))}
      </div>

      {/* Top-Right Close X Button (ONLY way to close Book Modal) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Tutup Buku"
        data-testid="scrapbook-close"
        style={{
          position: "fixed",
          top: "14px",
          right: "16px",
          width: "44px",
          height: "44px",
          borderRadius: "50%",
          border: "1.5px solid rgba(255,255,255,0.4)",
          background: "rgba(35, 22, 32, 0.85)",
          color: "#fff",
          fontSize: "21px",
          lineHeight: "40px",
          textAlign: "center",
          cursor: "pointer",
          boxShadow: "0 6px 20px rgba(0,0,0,0.45)",
          zIndex: 70,
        }}
      >
        ×
      </button>

      {/* Upright Standing 3D Book Stage (Ref Image 1 & HeyTML Video) */}
      <div
        style={{
          width: "min(84vw, calc(74dvh * 1.58), 760px)",
          aspectRatio: "16 / 10.1",
          perspective: "1750px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div
          data-testid="scrapbook-stage"
          data-step={currentStep}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
            transform: containerShift,
            transition: "transform 420ms cubic-bezier(0.22, 0.88, 0.32, 1)",
            willChange: "transform",
          }}
        >
          {/* ================= PROTRUDING PINK HARDCOVER WINGS (Persists smoothly across flips) ================= */}
          {showOpenWings && (
            <>
              {/* Left Pink Hardcover Board Wing extending left */}
              <div
                style={{
                  position: "absolute",
                  top: "-6px",
                  bottom: "-6px",
                  left: "-36px",
                  width: "calc(50% + 36px)",
                  transformOrigin: "100% 50%",
                  transform: "translate3d(0, 0, -10px) rotateY(8deg)",
                  borderRadius: "18px 0 0 18px",
                  background:
                    "linear-gradient(90deg, #f39ebc 0%, #f9c4d7 22%, #ec84a9 92%, #cc5480 100%)",
                  borderTop: "2px solid #e67aa0",
                  borderBottom: "2px solid #e67aa0",
                  borderLeft: "2px solid #e67aa0",
                  boxShadow: "0 20px 44px rgba(0,0,0,0.52)",
                  zIndex: 0,
                  pointerEvents: "none",
                }}
              />
              {/* Right Pink Hardcover Board Wing extending right */}
              <div
                style={{
                  position: "absolute",
                  top: "-6px",
                  bottom: "-6px",
                  left: "50%",
                  width: "calc(50% + 36px)",
                  transformOrigin: "0% 50%",
                  transform: "translate3d(0, 0, -10px) rotateY(-8deg)",
                  borderRadius: "0 18px 18px 0",
                  background:
                    "linear-gradient(270deg, #f39ebc 0%, #f9c4d7 22%, #ec84a9 92%, #cc5480 100%)",
                  borderTop: "2px solid #e67aa0",
                  borderBottom: "2px solid #e67aa0",
                  borderRight: "2px solid #e67aa0",
                  boxShadow: "0 20px 44px rgba(0,0,0,0.52)",
                  zIndex: 0,
                  pointerEvents: "none",
                }}
              />

              {/* Fanned Cream Pages on LEFT edge */}
              {leftFanCount >= 2 && (
                <div
                  style={{
                    position: "absolute",
                    top: "4px",
                    bottom: "4px",
                    left: "-19px",
                    width: "calc(50% + 19px)",
                    transformOrigin: "100% 50%",
                    transform: "translate3d(0, 0, -7px) rotateY(8.3deg)",
                    background: "#efe6d6",
                    borderRadius: "10px 0 0 10px",
                    border: "1px solid rgba(160,120,100,0.28)",
                    zIndex: 1,
                    pointerEvents: "none",
                  }}
                />
              )}
              {leftFanCount >= 1 && (
                <div
                  style={{
                    position: "absolute",
                    top: "2px",
                    bottom: "2px",
                    left: "-10px",
                    width: "calc(50% + 10px)",
                    transformOrigin: "100% 50%",
                    transform: "translate3d(0, 0, -4px) rotateY(8.6deg)",
                    background: "#faf4e8",
                    borderRadius: "10px 0 0 10px",
                    border: "1px solid rgba(160,120,100,0.24)",
                    zIndex: 2,
                    pointerEvents: "none",
                  }}
                />
              )}

              {/* Fanned Stepped Cream Pages on RIGHT edge */}
              {rightFanCount >= 3 && (
                <div
                  style={{
                    position: "absolute",
                    top: "6px",
                    bottom: "6px",
                    left: "50%",
                    width: "calc(50% + 26px)",
                    transformOrigin: "0% 50%",
                    transform: "translate3d(0, 0, -8px) rotateY(-8.2deg)",
                    background: "#e9decb",
                    borderRadius: "0 10px 10px 0",
                    border: "1px solid rgba(160,120,100,0.28)",
                    zIndex: 1,
                    pointerEvents: "none",
                  }}
                />
              )}
              {rightFanCount >= 2 && (
                <div
                  style={{
                    position: "absolute",
                    top: "4px",
                    bottom: "4px",
                    left: "50%",
                    width: "calc(50% + 17px)",
                    transformOrigin: "0% 50%",
                    transform: "translate3d(0, 0, -5px) rotateY(-8.5deg)",
                    background: "#f5edde",
                    borderRadius: "0 10px 10px 0",
                    border: "1px solid rgba(160,120,100,0.24)",
                    zIndex: 2,
                    pointerEvents: "none",
                  }}
                />
              )}
              {rightFanCount >= 1 && (
                <div
                  style={{
                    position: "absolute",
                    top: "2px",
                    bottom: "2px",
                    left: "50%",
                    width: "calc(50% + 8px)",
                    transformOrigin: "0% 50%",
                    transform: "translate3d(0, 0, -2px) rotateY(-8.8deg)",
                    background: "#fffaf0",
                    borderRadius: "0 10px 10px 0",
                    border: "1px solid rgba(160,120,100,0.22)",
                    zIndex: 3,
                    pointerEvents: "none",
                  }}
                />
              )}
            </>
          )}

          {/* ================= STATIC LEFT SPREAD HALF (angled +9deg upright V-open) ================= */}
          {showOpenBase && !(currentStep === MAX_STEP && !backAnimating) && (
            <div
              onClick={goToPrev}
              title="Halaman sebelumnya"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "50%",
                height: "100%",
                transformOrigin: "100% 50%",
                transform: "translate3d(0, 0, 0px) rotateY(9deg)",
                background: "#fffaf2",
                borderRadius: "10px 0 0 10px",
                boxSizing: "border-box",
                zIndex: 4,
                cursor: currentStep > 0 ? "pointer" : "default",
              }}
            >
              <SpreadHalfPage
                src={leftPhoto}
                side="left"
                alt={`Halaman ${leftBaseIdx + 1} kiri`}
              />
            </div>
          )}

          {/* ================= STATIC RIGHT SPREAD HALF (angled -9deg upright V-open) ================= */}
          {showOpenBase && !hideRightForBackClose && (
            <div
              onClick={goToNext}
              title="Halaman berikutnya"
              style={{
                position: "absolute",
                top: 0,
                left: "50%",
                width: "50%",
                height: "100%",
                transformOrigin: "0% 50%",
                transform: "translate3d(0, 0, 0px) rotateY(-9deg)",
                background: "#fffaf2",
                borderRadius: "0 10px 10px 0",
                boxSizing: "border-box",
                zIndex: 4,
                cursor: "pointer",
              }}
            >
              <SpreadHalfPage
                src={rightPhoto}
                side="right"
                alt={`Halaman ${rightBaseIdx + 1} kanan`}
              />
            </div>
          )}

          {/* Center 3D Spine Crease Shadow */}
          {showOpenWings && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: "calc(50% - 16px)",
                width: "32px",
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(70,25,45,0.14) 38%, rgba(36,10,22,0.36) 50%, rgba(70,25,45,0.14) 62%, transparent 100%)",
                transform: "translate3d(0, 0, 3px)",
                zIndex: 18,
                pointerEvents: "none",
              }}
            />
          )}

          {/* ================= GPU-ANIMATED 3D PAGE-TURN LEAF (Steps 1..6) ================= */}
          {pageFlip && (
            <div
              key={pageFlip.id}
              onAnimationEnd={() => finishPageFlip(pageFlip.toStep)}
              style={{
                position: "absolute",
                top: 0,
                left: "50%",
                width: "50%",
                height: "100%",
                transformOrigin: "0% 50%",
                transformStyle: "preserve-3d",
                animation: `${
                  pageFlip.dir === "next" ? "sbFlipNext" : "sbFlipPrev"
                } 320ms cubic-bezier(0.22, 0.88, 0.32, 1) forwards`,
                willChange: "transform",
                zIndex: 28,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  borderRadius: "0 10px 10px 0",
                }}
              >
                <SpreadHalfPage src={turningFrontPhoto} side="right" />
              </div>

              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  borderRadius: "10px 0 0 10px",
                }}
              >
                <SpreadHalfPage src={turningBackPhoto} side="left" />
              </div>
            </div>
          )}

          {/* ================= BACK COVER HINGED LEAF (Step 6 <-> 7) ================= */}
          {(currentStep >= BOOK_PAGES.length || backAnimating) && (
            <div
              data-testid="scrapbook-back-leaf"
              onClick={() => {
                if (currentStep === MAX_STEP) goToPrev();
                else if (currentStep === BOOK_PAGES.length) goToNext();
              }}
              style={{
                position: "absolute",
                top: 0,
                left: "50%",
                width: "50%",
                height: "100%",
                transformOrigin: "0% 50%",
                transformStyle: "preserve-3d",
                transform: backFlipped
                  ? "translate3d(0, 0, 8px) rotateY(-180deg)"
                  : "translate3d(0, 0, 1px) rotateY(-9deg)",
                transition: "transform 400ms cubic-bezier(0.22, 0.88, 0.32, 1)",
                willChange: "transform",
                zIndex: backCoverOnTop ? 45 : 10,
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  borderRadius: "0 10px 10px 0",
                }}
              >
                <SpreadHalfPage
                  src={BOOK_PAGES[BOOK_PAGES.length - 1]}
                  side="right"
                  alt="Halaman 6 kanan"
                />
              </div>

              {/* Outer Back Cover (book_back.jpg) */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  background:
                    "linear-gradient(270deg, #e7739a 0%, #f594b4 4%, #fdeaf0 10%, #fdeaf0 100%)",
                  borderRadius: "14px 4px 4px 14px",
                  border: "2.5px solid #e7739a",
                  boxShadow: "0 18px 38px rgba(0,0,0,0.44)",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "5px",
                  boxSizing: "border-box",
                }}
              >
                <img
                  src={BOOK_BACK_SRC}
                  alt="Sampul Belakang Buku"
                  data-testid="scrapbook-back-img"
                  draggable={false}
                  decoding="sync"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    borderRadius: "8px",
                    display: "block",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    right: 0,
                    width: "12px",
                    background:
                      "linear-gradient(270deg, rgba(165,45,88,0.34), transparent)",
                    pointerEvents: "none",
                  }}
                />
              </div>
            </div>
          )}

          {/* ================= FRONT COVER HINGED LEAF (Step 0 <-> 1) ================= */}
          {(currentStep === 0 || coverAnimating) && (
            <div
              data-testid="scrapbook-front-leaf"
              onClick={() => {
                if (currentStep === 0) goToNext();
              }}
              style={{
                position: "absolute",
                top: 0,
                left: "50%",
                width: "50%",
                height: "100%",
                transformOrigin: "0% 50%",
                transformStyle: "preserve-3d",
                transform: coverFlipped
                  ? "translate3d(0, 0, 8px) rotateY(-171deg)"
                  : "translate3d(0, 0, 6px) rotateY(0deg)",
                transition: "transform 400ms cubic-bezier(0.22, 0.88, 0.32, 1)",
                willChange: "transform",
                zIndex: 40,
                cursor: currentStep === 0 ? "pointer" : "default",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  background:
                    "linear-gradient(90deg, #e7739a 0%, #f594b4 4%, #fdeaf0 10%, #fdeaf0 100%)",
                  borderRadius: "4px 14px 14px 4px",
                  border: "2.5px solid #e7739a",
                  boxShadow: "0 18px 38px rgba(0,0,0,0.44)",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "5px",
                  boxSizing: "border-box",
                }}
              >
                <img
                  src={BOOK_COVER_SRC}
                  alt="Sampul Depan Buku"
                  data-testid="scrapbook-cover-img"
                  draggable={false}
                  decoding="sync"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    borderRadius: "8px",
                    display: "block",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: 0,
                    width: "12px",
                    background:
                      "linear-gradient(90deg, rgba(165,45,88,0.34), transparent)",
                    pointerEvents: "none",
                  }}
                />
              </div>

              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  borderRadius: "10px 0 0 10px",
                }}
              >
                <SpreadHalfPage src={BOOK_PAGES[0]} side="left" />
              </div>
            </div>
          )}

          {/* Stacked page-edge illusion ONLY when closed on Front Cover */}
          {currentStep === 0 && !coverAnimating && (
            <div
              style={{
                position: "absolute",
                top: "5px",
                bottom: "5px",
                left: "calc(100% - 2px)",
                width: "9px",
                background:
                  "repeating-linear-gradient(to right, #f7efe2 0px, #f7efe2 2px, #e3d3c0 2px, #e3d3c0 3px)",
                borderRadius: "0 5px 5px 0",
                borderTop: "1.5px solid #e7739a",
                borderBottom: "1.5px solid #e7739a",
                borderRight: "1.5px solid #e7739a",
                pointerEvents: "none",
                zIndex: 35,
              }}
            />
          )}

          {/* Stacked page-edge illusion ONLY when closed on Back Cover */}
          {currentStep === MAX_STEP && !backAnimating && (
            <div
              style={{
                position: "absolute",
                top: "5px",
                bottom: "5px",
                left: "-7px",
                width: "9px",
                background:
                  "repeating-linear-gradient(to left, #f7efe2 0px, #f7efe2 2px, #e3d3c0 2px, #e3d3c0 3px)",
                borderRadius: "5px 0 0 5px",
                borderTop: "1.5px solid #e7739a",
                borderBottom: "1.5px solid #e7739a",
                borderLeft: "1.5px solid #e7739a",
                pointerEvents: "none",
                zIndex: 42,
              }}
            />
          )}
        </div>
      </div>

      {/* Minimal Bottom Navigation Capsule (< dots >) matching Video & Image 1 */}
      <div
        style={{
          marginTop: "14px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "5px 12px",
          borderRadius: "999px",
          background: "rgba(35, 22, 32, 0.78)",
          border: "1px solid rgba(255,255,255,0.2)",
          boxShadow: "0 8px 22px rgba(0,0,0,0.35)",
          zIndex: 65,
        }}
      >
        <button
          type="button"
          onClick={goToPrev}
          disabled={currentStep <= 0 || isBusy}
          aria-label="Halaman Sebelumnya"
          data-testid="scrapbook-prev"
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            border: "none",
            background: currentStep > 0 ? "rgba(255,255,255,0.16)" : "transparent",
            color: currentStep > 0 ? "#fff" : "rgba(255,255,255,0.28)",
            fontSize: "15px",
            cursor: currentStep > 0 ? "pointer" : "default",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ‹
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {Array.from({ length: MAX_STEP + 1 }, (_, i) => (
            <span
              key={i}
              style={{
                width: currentStep === i ? "14px" : "6px",
                height: "6px",
                borderRadius: "999px",
                background:
                  currentStep === i
                    ? "#f88fb3"
                    : "rgba(255,255,255,0.34)",
                transition: "all 180ms ease",
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goToNext}
          disabled={currentStep >= MAX_STEP || isBusy}
          aria-label="Halaman Berikutnya"
          data-testid="scrapbook-next"
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            border: "none",
            background: currentStep < MAX_STEP ? "rgba(255,255,255,0.16)" : "transparent",
            color: currentStep < MAX_STEP ? "#fff" : "rgba(255,255,255,0.28)",
            fontSize: "15px",
            cursor: currentStep < MAX_STEP ? "pointer" : "default",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ›
        </button>
      </div>
    </div>
  );
};
