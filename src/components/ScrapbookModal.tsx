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

// Step 0 = Closed Front Cover, 1..6 = Open Spread Pages 1..6, 7 = Closed Back Cover
const MAX_STEP = BOOK_PAGES.length + 1;

interface PageFlipState {
  fromStep: number;
  toStep: number;
  dir: "next" | "prev";
}

// Renders either the left 50% or right 50% of a 2-page 16:9 panoramic spread photo seamlessly
const SpreadHalfPage: React.FC<{
  src: string;
  side: "left" | "right";
  alt?: string;
}> = ({ src, side, alt = "" }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      background: "#fffaf2",
      borderRadius: side === "left" ? "10px 3px 3px 10px" : "3px 10px 10px 3px",
      overflow: "hidden",
      position: "relative",
      boxShadow:
        side === "left"
          ? "inset -18px 0 26px rgba(70, 30, 48, 0.22), inset 3px 0 10px rgba(255,255,255,0.6)"
          : "inset 18px 0 26px rgba(70, 30, 48, 0.22), inset -3px 0 10px rgba(255,255,255,0.6)",
    }}
  >
    <img
      src={src}
      alt={alt}
      draggable={false}
      style={{
        position: "absolute",
        top: 0,
        left: side === "left" ? "0%" : "-100%",
        width: "200%",
        height: "100%",
        maxWidth: "none",
        objectFit: "fill",
        display: "block",
      }}
    />
  </div>
);

export const ScrapbookModal: React.FC<ScrapbookModalProps> = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [coverFlipped, setCoverFlipped] = useState(false);
  const [coverAnimating, setCoverAnimating] = useState(false);
  const [backFlipped, setBackFlipped] = useState(false);
  const [backAnimating, setBackAnimating] = useState(false);
  const [pageFlip, setPageFlip] = useState<PageFlipState | null>(null);
  const [pageFlipActive, setPageFlipActive] = useState(false);

  const lockRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const isBusy = coverAnimating || backAnimating || pageFlip !== null || lockRef.current;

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
      }, 640);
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
      }, 640);
      return;
    }

    lockRef.current = true;
    soundFx.playPageFlip();
    const nextStep = currentStep + 1;
    setPageFlip({ fromStep: currentStep, toStep: nextStep, dir: "next" });
    setPageFlipActive(false);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPageFlipActive(true);
      });
    });

    timerRef.current = window.setTimeout(() => {
      setCurrentStep(nextStep);
      setPageFlip(null);
      setPageFlipActive(false);
      lockRef.current = false;
    }, 520);
  }, [currentStep, isBusy]);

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
      }, 640);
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
      }, 640);
      return;
    }

    lockRef.current = true;
    soundFx.playPageFlip();
    const prevStep = currentStep - 1;
    setPageFlip({ fromStep: currentStep, toStep: prevStep, dir: "prev" });
    setPageFlipActive(false);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPageFlipActive(true);
      });
    });

    timerRef.current = window.setTimeout(() => {
      setCurrentStep(prevStep);
      setPageFlip(null);
      setPageFlipActive(false);
      lockRef.current = false;
    }, 520);
  }, [currentStep, isBusy]);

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

  const containerShift =
    currentStep === 0 && !coverFlipped
      ? "translateX(-25%) rotateX(5deg)"
      : currentStep === MAX_STEP && backFlipped
        ? "translateX(25%) rotateX(5deg)"
        : "translateX(0%) rotateX(8deg)";

  const showOpenBase = currentStep >= 1 || coverAnimating;
  const isSpreadFullyOpen =
    currentStep >= 1 &&
    currentStep <= BOOK_PAGES.length &&
    !coverAnimating &&
    !backAnimating;
  const hideRightForBackClose = currentStep === MAX_STEP || backAnimating;
  const backCoverOnTop = backFlipped || backAnimating;

  return (
    <div
      data-testid="scrapbook-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background:
          "radial-gradient(circle at 50% 45%, rgba(28, 16, 26, 0.88) 0%, rgba(10, 6, 12, 0.94) 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 24px",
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

      {/* 3D Book Stage angled slightly like Ref Image 3 */}
      <div
        style={{
          width: "min(80vw, calc(69dvh * 1.74), 780px)",
          aspectRatio: "16 / 9.2",
          perspective: "1900px",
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
            transition: "transform 620ms cubic-bezier(0.28, 0.84, 0.32, 1)",
            willChange: "transform",
          }}
        >
          {/* ================= PROTRUDING PINK HARDCOVER WINGS & STACKED PAGES (Ref Image 3) ================= */}
          {isSpreadFullyOpen && (
            <>
              {/* Outer Pink Hardcover Backing extending left & right like Ref Image 3 */}
              <div
                style={{
                  position: "absolute",
                  top: "-6px",
                  bottom: "-6px",
                  left: "-32px",
                  right: "-32px",
                  borderRadius: "18px",
                  background:
                    "linear-gradient(90deg, #f39ebc 0%, #f9c2d6 6%, #e77aa1 48%, #c94e7c 50%, #e77aa1 52%, #f9c2d6 94%, #f39ebc 100%)",
                  border: "2px solid #e67aa0",
                  boxShadow: "0 28px 64px rgba(0, 0, 0, 0.65)",
                  transform: "translateZ(-6px)",
                  zIndex: 0,
                  pointerEvents: "none",
                }}
              />

              {/* Staggered Cream Page Layers fanning out on the LEFT edge */}
              {currentStep > 1 && (
                <>
                  <div
                    style={{
                      position: "absolute",
                      top: "3px",
                      bottom: "3px",
                      left: "-18px",
                      width: "28px",
                      background: "#efe6d6",
                      borderRadius: "10px 0 0 10px",
                      border: "1px solid rgba(160,120,100,0.25)",
                      transform: "translateZ(-4px)",
                      zIndex: 1,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "2px",
                      bottom: "2px",
                      left: "-9px",
                      width: "26px",
                      background: "#faf4e8",
                      borderRadius: "10px 0 0 10px",
                      border: "1px solid rgba(160,120,100,0.25)",
                      transform: "translateZ(-2px)",
                      zIndex: 2,
                      pointerEvents: "none",
                    }}
                  />
                </>
              )}

              {/* Staggered Cream Page Layers fanning out on the RIGHT edge */}
              {currentStep < BOOK_PAGES.length && (
                <>
                  <div
                    style={{
                      position: "absolute",
                      top: "5px",
                      bottom: "5px",
                      right: "-22px",
                      width: "30px",
                      background: "#e9decb",
                      borderRadius: "0 10px 10px 0",
                      border: "1px solid rgba(160,120,100,0.28)",
                      transform: "translateZ(-4px)",
                      zIndex: 1,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "3px",
                      bottom: "3px",
                      right: "-14px",
                      width: "30px",
                      background: "#f5edde",
                      borderRadius: "0 10px 10px 0",
                      border: "1px solid rgba(160,120,100,0.25)",
                      transform: "translateZ(-2px)",
                      zIndex: 2,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "1px",
                      bottom: "1px",
                      right: "-7px",
                      width: "28px",
                      background: "#fffaf0",
                      borderRadius: "0 10px 10px 0",
                      border: "1px solid rgba(160,120,100,0.22)",
                      transform: "translateZ(-1px)",
                      zIndex: 3,
                      pointerEvents: "none",
                    }}
                  />
                </>
              )}
            </>
          )}

          {/* ================= STATIC LEFT SPREAD HALF ================= */}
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
                background: "#fffaf2",
                borderRadius: "10px 0 0 10px",
                boxSizing: "border-box",
                boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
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

          {/* ================= STATIC RIGHT SPREAD HALF ================= */}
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
                background: "#fffaf2",
                borderRadius: "0 10px 10px 0",
                boxSizing: "border-box",
                boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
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

          {/* Center 3D Spine Crease Shadow across Open Book */}
          {isSpreadFullyOpen && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: "calc(50% - 20px)",
                width: "40px",
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(70,25,45,0.12) 38%, rgba(40,12,24,0.34) 50%, rgba(70,25,45,0.12) 62%, transparent 100%)",
                transform: "translateZ(2px)",
                zIndex: 18,
                pointerEvents: "none",
              }}
            />
          )}

          {/* ================= ANIMATED 3D PAGE-TURN LEAF (Steps 1..6) ================= */}
          {pageFlip && (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: "50%",
                width: "50%",
                height: "100%",
                transformOrigin: "0% 50%",
                transformStyle: "preserve-3d",
                transform:
                  pageFlip.dir === "next"
                    ? pageFlipActive
                      ? "translateZ(8px) rotateY(-180deg)"
                      : "translateZ(8px) rotateY(0deg)"
                    : pageFlipActive
                      ? "translateZ(8px) rotateY(0deg)"
                      : "translateZ(8px) rotateY(-180deg)",
                transition: "transform 500ms cubic-bezier(0.32, 0.78, 0.25, 1)",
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
                  ? "translateZ(10px) rotateY(-180deg)"
                  : "translateZ(2px) rotateY(0deg)",
                transition: "transform 620ms cubic-bezier(0.28, 0.84, 0.32, 1)",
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
                  boxShadow: "0 20px 44px rgba(0,0,0,0.48)",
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
                  ? "translateZ(10px) rotateY(-180deg)"
                  : "translateZ(6px) rotateY(0deg)",
                transition: "transform 620ms cubic-bezier(0.28, 0.84, 0.32, 1)",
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
                  boxShadow: "0 20px 44px rgba(0,0,0,0.48)",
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

      {/* Minimal Bottom Navigation Capsule (<  dots  >) matching Ref Image 3 */}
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
                transition: "all 220ms ease",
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
