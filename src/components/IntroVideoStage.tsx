import React, { useEffect, useRef, useState } from "react";

interface IntroVideoStageProps {
  onFinish: () => void;
}

export const IntroVideoStage: React.FC<IntroVideoStageProps> = ({ onFinish }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [endingFade, setEndingFade] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    let cancelled = false;
    const startPlayback = async () => {
      try {
        vid.muted = false;
        await vid.play();
        if (!cancelled) {
          setIsMuted(false);
          setNeedsTapToPlay(false);
        }
      } catch {
        try {
          vid.muted = true;
          await vid.play();
          if (!cancelled) {
            setIsMuted(true);
            setNeedsTapToPlay(false);
          }
        } catch {
          if (!cancelled) {
            setNeedsTapToPlay(true);
          }
        }
      }
    };

    startPlayback();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleScreenTap = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (needsTapToPlay) {
      vid.muted = false;
      vid
        .play()
        .then(() => {
          setNeedsTapToPlay(false);
          setIsMuted(false);
        })
        .catch(() => {});
      return;
    }
    if (isMuted) {
      vid.muted = false;
      setIsMuted(false);
    }
  };

  const triggerComplete = () => {
    if (endingFade) return;
    setEndingFade(true);
    setTimeout(() => {
      onFinish();
    }, 450);
  };

  return (
    <div
      onClick={handleScreenTap}
      style={{
        position: "relative",
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        background: "#050408",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: endingFade ? 0 : 1,
        transition: "opacity 0.45s ease",
      }}
    >
      <video
        ref={videoRef}
        src="/videos/happy_birthday_08dec2026_remotion.mp4"
        playsInline
        preload="auto"
        onEnded={triggerComplete}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          backgroundColor: "#050408",
        }}
      />

      {(isMuted || needsTapToPlay) && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            padding: "9px 18px",
            borderRadius: 999,
            background: "rgba(15, 13, 24, 0.78)",
            border: "1px solid rgba(255,255,255,0.22)",
            color: "#fff",
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: "nowrap",
            cursor: "pointer",
            backdropFilter: "blur(8px)",
          }}
        >
          {needsTapToPlay
            ? "Ketuk layar untuk memutar video"
            : "Ketuk layar untuk menyalakan suara"}
        </div>
      )}
    </div>
  );
};
