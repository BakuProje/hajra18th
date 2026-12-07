import React from "react";
import { PhotoExhibit } from "../data/galleryData";

interface PhotoModalProps {
  photo: Pick<PhotoExhibit, "src" | "title">;
  badge?: string;
  onClose: () => void;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({ photo, badge, onClose }) => {
  return (
    <div
      data-testid="photo-modal-overlay"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(5, 4, 12, 0.86)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 18,
      }}
    >
      <div
        className="modal-pop"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          maxWidth: "min(90vw, 520px)",
          maxHeight: "88dvh",
          background: "#090710",
          border: "1.5px solid rgba(255, 224, 236, 0.24)",
          borderRadius: 20,
          overflow: "hidden",
          boxShadow: "0 28px 80px rgba(0, 0, 0, 0.86)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {badge && (
          <div
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              zIndex: 4,
              padding: "6px 13px",
              borderRadius: 999,
              background: "rgba(24, 14, 28, 0.82)",
              border: "1px solid rgba(244, 114, 182, 0.52)",
              color: "#ffe4ef",
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: "0.03em",
              boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
              pointerEvents: "none",
            }}
          >
            {badge}
          </div>
        )}

        <button
          type="button"
          data-testid="photo-modal-close"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Tutup foto"
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            zIndex: 5,
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "1.5px solid rgba(255, 255, 255, 0.45)",
            background: "rgba(18, 14, 28, 0.84)",
            boxShadow: "0 6px 20px rgba(0, 0, 0, 0.55)",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "transform 0.15s ease, background 0.15s ease",
          }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <img
          src={photo.src}
          alt={photo.title || "Kenangan"}
          style={{
            maxWidth: "min(90vw, 520px)",
            maxHeight: "88dvh",
            objectFit: "contain",
            display: "block",
          }}
        />
      </div>
    </div>
  );
};
