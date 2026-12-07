import React, { useEffect, useState } from "react";
import { IntroVideoStage } from "./components/IntroVideoStage";
import { GameRoom } from "./components/GameRoom";

function isMobilePortraitNow(): boolean {
  if (typeof window === "undefined") return false;
  const isMobileDevice =
    window.matchMedia("(pointer: coarse)").matches ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return isMobileDevice && window.innerHeight > window.innerWidth;
}

export const App: React.FC = () => {
  const [stage, setStage] = useState<"intro" | "start" | "game">("intro");
  const [mustRotate, setMustRotate] = useState<boolean>(isMobilePortraitNow);

  useEffect(() => {
    const checkOrientation = () => {
      setMustRotate(isMobilePortraitNow());
    };
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  const enterFullscreenLandscape = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
    try {
      const ori = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (ori && typeof ori.lock === "function") {
        await ori.lock("landscape");
      }
    } catch {
      // Ignore unsupported orientation lock
    }
  };

  // After intro video finishes, attempt fullscreen + landscape lock on mobile interaction
  useEffect(() => {
    if (stage === "intro") return;
    const isMobileDevice =
      window.matchMedia("(pointer: coarse)").matches ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (!isMobileDevice) return;

    const onFirstAfterIntro = () => {
      enterFullscreenLandscape();
    };
    window.addEventListener("pointerdown", onFirstAfterIntro, { once: true });
    return () => window.removeEventListener("pointerdown", onFirstAfterIntro);
  }, [stage]);

  // Allow intro video in mobile portrait; enforce landscape + fullscreen ONLY after video finishes
  if (stage !== "intro" && mustRotate) {
    return (
      <div
        style={{
          width: "100%",
          height: "100dvh",
          background: "#07050c",
          color: "#f6f4fa",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 28,
          textAlign: "center",
        }}
      >
        <div
          className="rotate-phone-anim"
          style={{
            width: 46,
            height: 78,
            borderRadius: 10,
            border: "2.5px solid rgba(255, 255, 255, 0.85)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 6,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 14,
              height: 3,
              borderRadius: 99,
              background: "rgba(255, 255, 255, 0.7)",
            }}
          />
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
          Putar Layar ke Mode Landscape
        </div>
        <div
          style={{
            fontSize: 13,
            color: "rgba(255, 255, 255, 0.62)",
            maxWidth: 270,
            lineHeight: 1.5,
            marginBottom: 20,
          }}
        >
          Untuk masuk ke dalam game 3D, silakan miringkan HP Anda ke posisi horizontal (landscape) dalam mode layar penuh.
        </div>
        <button
          type="button"
          onClick={() => enterFullscreenLandscape()}
          style={{
            padding: "11px 22px",
            borderRadius: 999,
            border: "1px solid rgba(255, 255, 255, 0.85)",
            background: "#ffffff",
            color: "#090710",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 8px 24px rgba(255, 255, 255, 0.18)",
          }}
        >
          Layar Penuh &amp; Landscape
        </button>
      </div>
    );
  }

  return stage === "intro" ? (
    <IntroVideoStage
      onFinish={() => {
        enterFullscreenLandscape();
        setStage("start");
      }}
    />
  ) : (
    <GameRoom
      started={stage === "game"}
      onStartGame={() => {
        enterFullscreenLandscape();
        setStage("game");
      }}
      onReplayIntro={() => {
        setStage("intro");
      }}
    />
  );
};

export default App;
