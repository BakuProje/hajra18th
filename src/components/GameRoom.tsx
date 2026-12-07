import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  BED_3D_POS,
  BOOK_3D_POS,
  DOOR_CONFIG,
  FRONT_DOOR_CONFIG,
  GALLERY_PHOTOS,
  GIFT_SURPRISE_PHOTOS,
  PC_3D_POS,
  PLAYER_START,
  STATIC_COLLIDERS,
  TV_3D_POS,
  TV_CHANNELS,
} from "../data/galleryData";
import { PhotoModal } from "./PhotoModal";
import { ScrapbookModal } from "./ScrapbookModal";
import { soundFx } from "../utils/soundFx";

type InteractTarget =
  | { kind: "front-door" }
  | { kind: "door" }
  | { kind: "photo"; photoIndex: number }
  | { kind: "tv" }
  | { kind: "pc" }
  | { kind: "book" }
  | { kind: "bed" }
  | { kind: "chair"; seatPos: [number, number, number]; seatYaw: number; seatPitch: number }
  | { kind: "gift-box" }
  | { kind: "wardrobe" }
  | { kind: "wardrobe-item"; item: "gift" | "bag" | "dress" }
  | { kind: "lamp" }
  | { kind: "cake" };

const BIRTHDAY_LETTER_TEXT = `Happy 18th Birthday, Hajratul Aswat! ❤️

Selamat ulang tahun yang ke-18 tahun, sayaaaangkuuuuuuu! Tidak terasa, sekarang usiata sudah bertambah lagi. Semoga di usia yang baru ini, semakin banyak kebahagiaan yang datang dalam hidupta, semakin banyak hal baik yang kita temui, dan semakin dekat pula dirita dengan semua impian yang selama ini kita harapkan.

Semoga selalu diberikan umur yang panjang, kesehatan, rezeki yang berlimpah, serta kemudahan dalam setiap urusan. Semoga segala doa yang selama ini kita panjatkan, baik yang pernah kita ceritakan maupun yang hanya kamu simpan dalam hati, bisa Allah kabulkan satu per satu.

Di usia yang semakin dewasa ini, semoga kita bisa menjadi pribadi yang lebih kuat, lebih bijak, dan lebih sabar dalam menghadapi segala keadaan. Kalau nantinya ada hal yang tidak sesuai dengan harapanta, janganmi terlalu menyalahkan diri sendiri. Tidak semua hal harus berjalan sesuai rencana, dan tidak semua kebahagiaan datang secepat yang kita inginkan.

Aku berharap bisa terus menemani setiap proses yang kita lalui, mulai dari hari-hari bahagia sampai hari-hari yang mungkin terasa berat. Kalau suatu saat dunia terasa tidak berpihak sama kita, semoga tidak lupa kalau ada paiss yang selalu ingin melihat kita baik-baik saja. pais mungkin tidak bisa menjanjikan semuanya akan selalu mudah, tapi pais akan berusaha untuk tetap ada, mendukung, dan mendampingi kita di mana pun itu pais akan selalu sama kita selamanyaaaaaa.

Tetapki jadi diri sendiri, jangan pernah kehilangan senyumta, dan jangan lupa bahagia. Semoga kita bisa terus belajar memahami satu sama lain, saling menguatkan, dan tumbuh menjadi lebih baik bersama.

Pokoknya, bahagia teruski, sayaaaangkuuuuuuu. Sehatki selalu, janganmi terlalu banyak pikiran, dan semoga semua yang sedang di perjuangkan mendapatkan hasil terbaik. Terima kasih sudah hadir dalam hidupku dan menjadi salah satu alasan yang membuat hari-hariku lebih berwarna.

Once again, Happy 18th Birthday, Hajratul Aswat! Semoga Allah selalu menjaga, melindungi, dan menyertai setiap langkahmu. Semoga semua hal baik selalu menghampirimu. iiiiiiii loveeeeeeeeeeee youuuuu sooooooo muchhhhhhh sayangkuuuuuuuuuu ❤️`;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveCircleBox(
  cx: number,
  cz: number,
  r: number,
  box: { minX: number; maxX: number; minZ: number; maxZ: number }
): { x: number; z: number } {
  const closestX = clamp(cx, box.minX, box.maxX);
  const closestZ = clamp(cz, box.minZ, box.maxZ);
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= r * r) return { x: cx, z: cz };
  const dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    return { x: cx, z: box.maxZ + r };
  }
  const push = r - dist;
  return { x: cx + (dx / dist) * push, z: cz + (dz / dist) * push };
}

function makeWoodFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#cda070";
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  const tones = ["#d8ae80", "#cfa272", "#dfb88d", "#c79868"];
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, row * plankH, 512, plankH - 2);
    // Warm subtle plank seam
    ctx.fillStyle = "rgba(110, 72, 42, 0.24)";
    ctx.fillRect(0, (row + 1) * plankH - 2, 512, 2);
    const offset = (row % 2) * 128;
    for (let x = offset; x < 512; x += 256) {
      ctx.fillStyle = "rgba(110, 72, 42, 0.2)";
      ctx.fillRect(x, row * plankH, 2, plankH);
    }
    // Delicate natural oak grain lines
    ctx.strokeStyle = "rgba(135, 88, 50, 0.14)";
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(0, row * plankH + 14 + g * 16);
      ctx.bezierCurveTo(
        170,
        row * plankH + 11 + g * 16,
        340,
        row * plankH + 20 + g * 16,
        512,
        row * plankH + 15 + g * 16
      );
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#f5ece2");
  grad.addColorStop(0.67, "#fbf6ef");
  grad.addColorStop(0.685, "#d4b596");
  grad.addColorStop(0.71, "#efe3d6");
  grad.addColorStop(1, "#dfcebd");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle plaster grain
  ctx.fillStyle = "rgba(120, 90, 70, 0.025)";
  for (let i = 0; i < 400; i++) {
    ctx.fillRect((i * 73) % 256, (i * 41) % 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#4d9139";
  ctx.fillRect(0, 0, 256, 256);
  const rand = (n: number) => {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i < 2400; i++) {
    const x = rand(i + 1) * 256;
    const y = rand(i + 3001) * 256;
    ctx.fillStyle = i % 3 === 0 ? "#60a644" : i % 3 === 1 ? "#3e7b2d" : "#6db44c";
    ctx.fillRect(x, y, 2, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeExteriorFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  // Warm sunlit cream clapboard siding
  ctx.fillStyle = "#f4ede1";
  ctx.fillRect(0, 0, 512, 512);
  // Terracotta brick wainscot base
  ctx.fillStyle = "#8c4a38";
  ctx.fillRect(0, 355, 512, 157);
  ctx.strokeStyle = "rgba(240, 224, 210, 0.34)";
  ctx.lineWidth = 2;
  for (let r = 0; r < 6; r++) {
    const y = 355 + r * 26;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const ox = (r % 2) * 32;
    for (let x = ox; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 26);
      ctx.stroke();
    }
  }
  // Upper horizontal siding lines with subtle sunlight shadow
  ctx.strokeStyle = "rgba(120, 96, 70, 0.14)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 355; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoofTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#5b3b34";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(25, 12, 10, 0.42)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const ox = ((y / 24) % 2) * 16;
    for (let x = ox; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOffScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#060609";
  ctx.fillRect(0, 0, 256, 160);
  const grad = ctx.createLinearGradient(0, 0, 256, 160);
  grad.addColorStop(0, "rgba(255,255,255,0.035)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(240, 148, 2.5, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePcHbdStartTexture(track: <T extends { dispose: () => void }>(d: T) => T): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1600;
  c.height = 900;
  const ctx = c.getContext("2d")!;
  const tex = track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;

  const paintScreen = (bgImg?: HTMLImageElement) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(1600 / 1280, 900 / 720);
    if (bgImg && bgImg.naturalWidth > 0) {
      const cw = 1280;
      const ch = 720;
      const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
      const canvasAspect = cw / ch;
      let dw = cw;
      let dh = ch;
      let dx = 0;
      let dy = 0;
      if (imgAspect > canvasAspect) {
        dh = ch;
        dw = ch * imgAspect;
        dx = (cw - dw) / 2;
      } else {
        dw = cw;
        dh = cw / imgAspect;
        dy = (ch - dh) / 2;
      }
      ctx.drawImage(bgImg, dx, dy, dw, dh);
      // Soft romantic dusk overlay so HBD headline & Mulai pill pop cleanly
      const dim = ctx.createLinearGradient(0, 0, 0, 720);
      dim.addColorStop(0, "rgba(18, 8, 22, 0.36)");
      dim.addColorStop(0.55, "rgba(18, 8, 22, 0.28)");
      dim.addColorStop(1, "rgba(18, 8, 22, 0.56)");
      ctx.fillStyle = dim;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 1280, 720);
      bg.addColorStop(0, "#3b102c");
      bg.addColorStop(0.5, "#6b1f48");
      bg.addColorStop(1, "#2a1230");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Borderless Happy Birthday greeting directly over wallpaper (NO OS box, NO Windows icons!)
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText("HAPPY 18TH BIRTHDAY", 640, 228);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px Georgia, serif";
    ctx.fillText("Hajratul Aswat", 640, 294);
    ctx.shadowBlur = 0;

    // Pure white Mulai pill button in center with crisp dark typography
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(485, 358, 310, 88, 44);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(485, 358, 310, 88, 44);
    ctx.stroke();

    ctx.fillStyle = "#1c0e18";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("Mulai", 640, 414);

    // Subtle Berdiri pill below
    ctx.fillStyle = "rgba(18, 10, 24, 0.62)";
    ctx.beginPath();
    ctx.roundRect(555, 480, 170, 46, 23);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fce7f3";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("Berdiri", 640, 510);

    ctx.restore();
    tex.needsUpdate = true;
  };

  paintScreen();
  const img = new Image();
  img.onload = () => paintScreen(img);
  img.src = "/photos/pc_wallpaper.jpg";

  return tex;
}

function wrapHandwrittenLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    const words = para.split(" ");
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawPcLetterCanvas(canvas: HTMLCanvasElement, scrollOffset: number): number {
  const ctx = canvas.getContext("2d")!;
  const scaleX = canvas.width / 1280;
  const scaleY = canvas.height / 720;
  const W = 1280;
  const H = 720;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(scaleX, scaleY);

  // Vintage warm cream parchment stationery paper
  const paperGrad = ctx.createLinearGradient(0, 0, W, H);
  paperGrad.addColorStop(0, "#fdf6e9");
  paperGrad.addColorStop(0.5, "#fbf1dd");
  paperGrad.addColorStop(1, "#f6e7cb");
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle notebook ruled lines
  ctx.strokeStyle = "rgba(180, 130, 110, 0.14)";
  ctx.lineWidth = 1.5;
  for (let y = 115; y < H - 30; y += 40) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(W - 64, y);
    ctx.stroke();
  }

  // Ornate rose-gold border around stationery
  ctx.strokeStyle = "rgba(190, 60, 100, 0.38)";
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = "rgba(212, 162, 89, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, W - 60, H - 60);

  // Wax Heart Seal Top-Left
  ctx.fillStyle = "#b8254d";
  ctx.beginPath();
  ctx.arc(82, 68, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff1f2";
  ctx.font = 'bold 20px "Times New Roman", Times, serif';
  ctx.textAlign = "center";
  ctx.fillText("18", 82, 75);

  // Letter Header Title in Times New Roman
  ctx.textAlign = "left";
  ctx.fillStyle = "#881337";
  ctx.font = 'italic bold 32px "Times New Roman", Times, serif';
  ctx.fillText("Untuk Hajratul Aswat Tercinta...", 124, 78);

  // Times New Roman body lines inside clipped parchment body (high contrast ink!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(58, 102, W - 120, H - 140);
  ctx.clip();

  ctx.font = '25px "Times New Roman", Times, serif';
  ctx.fillStyle = "#260914";
  const wrapped = wrapHandwrittenLines(ctx, BIRTHDAY_LETTER_TEXT, W - 150);
  const lineH = 38;
  const maxScroll = Math.max(0, wrapped.length * lineH - (H - 170));
  const clampedScroll = Math.max(0, Math.min(maxScroll, scrollOffset));

  wrapped.forEach((line, idx) => {
    const py = 138 + idx * lineH - clampedScroll;
    if (py >= 95 && py <= H - 20 && line) {
      ctx.fillText(line, 68, py);
    }
  });
  ctx.restore();

  // Close button only inside top-right monitor frame
  ctx.fillStyle = "#9d174d";
  ctx.beginPath();
  ctx.roundRect(W - 110, 42, 64, 42, 21);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("×", W - 78, 70);

  ctx.restore();
  return maxScroll;
}

function makeBookCoverTexture(track: <T extends { dispose: () => void }>(d: T) => T): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const ctx = c.getContext("2d")!;
  const tex = track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;

  ctx.fillStyle = "#f29ab4";
  ctx.fillRect(0, 0, 256, 360);
  tex.needsUpdate = true;

  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 0, 0, 256, 360);
    tex.needsUpdate = true;
  };
  img.src = "/photos/book_cover.jpg";
  return tex;
}

function makeFoilBalloonGlyphTexture(ch: string, variant: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 160, 200);

  // Palettes: Champagne Gold, Rose Gold, Pearl Pink Foil
  const palettes = [
    { c1: "#fff2be", c2: "#f5c55a", c3: "#b87a1e", rim: "#7a4d09" },
    { c1: "#ffe1ec", c2: "#f598b8", c3: "#c94978", rim: "#7d1f43" },
    { c1: "#fff4d9", c2: "#f6b297", c3: "#c96f4a", rim: "#7d381d" },
  ];
  const pal = palettes[variant % palettes.length];

  // Subtle translucent inflated foil halo cushion behind the glyph
  const halo = ctx.createRadialGradient(74, 88, 12, 80, 96, 74);
  halo.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  halo.addColorStop(0.65, "rgba(255, 224, 236, 0.10)");
  halo.addColorStop(1, "rgba(255, 224, 236, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(80, 96, 68, 78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bottom small Mylar inflation valve tab
  ctx.fillStyle = pal.c3;
  ctx.beginPath();
  ctx.moveTo(73, 166);
  ctx.lineTo(87, 166);
  ctx.lineTo(83, 180);
  ctx.lineTo(77, 180);
  ctx.closePath();
  ctx.fill();

  // Embossed Thick Metallic Foil Glyph
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 132px 'Arial Black', Impact, sans-serif";

  // Dark metallic depth rim
  ctx.lineJoin = "round";
  ctx.lineWidth = 18;
  ctx.strokeStyle = pal.rim;
  ctx.strokeText(ch, 80, 98);

  // Mid foil body bevel
  ctx.lineWidth = 9;
  ctx.strokeStyle = pal.c3;
  ctx.strokeText(ch, 80, 96);

  // Shiny metallic gradient fill
  const fillGrad = ctx.createLinearGradient(35, 30, 125, 160);
  fillGrad.addColorStop(0, pal.c1);
  fillGrad.addColorStop(0.38, pal.c2);
  fillGrad.addColorStop(0.75, pal.c3);
  fillGrad.addColorStop(1, pal.c1);
  ctx.fillStyle = fillGrad;
  ctx.fillText(ch, 80, 95);

  // Crisp glossy Mylar light reflection streak inside letter
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const shine = ctx.createLinearGradient(25, 25, 95, 130);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  shine.addColorStop(0.32, "rgba(255, 255, 255, 0.25)");
  shine.addColorStop(0.6, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, 160, 200);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface GameRoomProps {
  started?: boolean;
  onStartGame?: () => void;
  onReplayIntro?: () => void;
}

export const GameRoom: React.FC<GameRoomProps> = ({
  started = true,
  onStartGame,
  onReplayIntro,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [frontDoorOpen, setFrontDoorOpen] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeGlow, setWardrobeGlow] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [cakeLit, setCakeLit] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [activeGiftPhoto, setActiveGiftPhoto] = useState<{ src: string; title: string } | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [showSurpriseBanner, setShowSurpriseBanner] = useState(false);
  const [showMenuHelp, setShowMenuHelp] = useState(false);
  const [pcMode, setPcMode] = useState<"none" | "os-select" | "boot-anim" | "letter">("none");

  // All bedroom devices start OFF
  const [tvOn, setTvOn] = useState(false);
  const [tvChannelIndex, setTvChannelIndex] = useState(0);
  const [pcOn, setPcOn] = useState(false);

  // Mutable simulation refs
  const startedRef = useRef(started);
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const playerRef = useRef({
    x: PLAYER_START.x,
    y: 1.66,
    vy: 0,
    isGrounded: true,
    z: PLAYER_START.z,
    yaw: PLAYER_START.yaw,
    pitch: 0,
    stepTimer: 0,
    preSleepX: -5.4,
    preSleepZ: -17.6,
    preSleepYaw: Math.PI / 2,
    prePcX: 5.1,
    prePcZ: -22.8,
    prePcYaw: -Math.PI / 2,
  });

  const frontDoorOpenRef = useRef(false);
  const doorOpenRef = useRef(false);
  const wardrobeOpenRef = useRef(false);
  const wardrobeGlowRef = useRef(false);
  const wardrobeBurstRef = useRef(0);
  const lampOnRef = useRef(true);
  const cakeLitRef = useRef(true);
  const blowTriggerRef = useRef(0);
  const triggerCenterInteractRef = useRef<(() => void) | null>(null);
  const modalOpenRef = useRef(false);
  const isSleepingRef = useRef(false);
  const isSittingRef = useRef(false);
  const activeSeatRef = useRef<{
    seatPos: [number, number, number];
    seatYaw: number;
    seatPitch: number;
    preX: number;
    preZ: number;
    preYaw: number;
  } | null>(null);
  const bedroomSurpriseTriggeredRef = useRef(false);
  const surpriseTriggerRef = useRef(0);
  const lastGiftIdxRef = useRef(-1);
  const pcModeRef = useRef<"none" | "os-select" | "boot-anim" | "letter">("none");
  const tvOnRef = useRef(false);
  const tvChannelRef = useRef(0);
  const pcOnRef = useRef(false);

  const syncPcVisualsRef = useRef<(() => void) | null>(null);
  const syncTvVisualsRef = useRef<(() => void) | null>(null);
  const canvasDomRef = useRef<HTMLCanvasElement | null>(null);

  const requestDesktopPointerLock = useCallback(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }
    const el = canvasDomRef.current;
    if (!el || document.pointerLockElement === el) return;
    try {
      Promise.resolve(el.requestPointerLock?.()).catch(() => {});
    } catch {
      // Ignore browser pointer lock restriction
    }
  }, []);

  useEffect(() => {
    startedRef.current = started;
    if (!started && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [started]);

  useEffect(() => {
    frontDoorOpenRef.current = frontDoorOpen;
  }, [frontDoorOpen]);

  useEffect(() => {
    doorOpenRef.current = doorOpen;
  }, [doorOpen]);

  useEffect(() => {
    wardrobeOpenRef.current = wardrobeOpen;
  }, [wardrobeOpen]);

  useEffect(() => {
    wardrobeGlowRef.current = wardrobeGlow;
  }, [wardrobeGlow]);

  useEffect(() => {
    lampOnRef.current = lampOn;
  }, [lampOn]);

  useEffect(() => {
    cakeLitRef.current = cakeLit;
  }, [cakeLit]);

  useEffect(() => {
    pcModeRef.current = pcMode;
    const isModalNow =
      activePhotoIndex !== null || activeGiftPhoto !== null || bookOpen || pcMode !== "none";
    modalOpenRef.current = isModalNow;
    if (isModalNow && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    syncPcVisualsRef.current?.();
  }, [activePhotoIndex, activeGiftPhoto, bookOpen, pcMode]);

  useEffect(() => {
    isSleepingRef.current = isSleeping;
  }, [isSleeping]);

  useEffect(() => {
    isSittingRef.current = isSitting;
  }, [isSitting]);

  useEffect(() => {
    tvOnRef.current = tvOn;
    tvChannelRef.current = tvChannelIndex;
    pcOnRef.current = pcOn;
    syncTvVisualsRef.current?.();
    syncPcVisualsRef.current?.();
  }, [tvOn, tvChannelIndex, pcOn]);

  const toggleBedSleep = useCallback(() => {
    if (!isSleepingRef.current) {
      if (isSittingRef.current && activeSeatRef.current) {
        setIsSitting(false);
        activeSeatRef.current = null;
      }
      playerRef.current.preSleepX = playerRef.current.x;
      playerRef.current.preSleepZ = playerRef.current.z;
      playerRef.current.preSleepYaw = playerRef.current.yaw;
      playerRef.current.yaw = -Math.PI * 0.42;
      playerRef.current.pitch = 0.24;
      setIsSleeping(true);
    } else {
      playerRef.current.x = playerRef.current.preSleepX;
      playerRef.current.z = playerRef.current.preSleepZ;
      playerRef.current.yaw = playerRef.current.preSleepYaw;
      playerRef.current.pitch = 0;
      setIsSleeping(false);
    }
  }, []);

  const standUpFromChair = useCallback(() => {
    const s = activeSeatRef.current;
    if (s) {
      playerRef.current.x = s.preX;
      playerRef.current.z = s.preZ;
      playerRef.current.yaw = s.preYaw;
      playerRef.current.pitch = 0;
      activeSeatRef.current = null;
    }
    setIsSitting(false);
  }, []);

  const sitInChair = useCallback((seatPos: [number, number, number], seatYaw: number, seatPitch: number) => {
    if (isSleepingRef.current) setIsSleeping(false);
    const p = playerRef.current;
    const preX = isSittingRef.current && activeSeatRef.current ? activeSeatRef.current.preX : p.x;
    const preZ = isSittingRef.current && activeSeatRef.current ? activeSeatRef.current.preZ : p.z;
    const preYaw = isSittingRef.current && activeSeatRef.current ? activeSeatRef.current.preYaw : p.yaw;
    activeSeatRef.current = { seatPos, seatYaw, seatPitch, preX, preZ, preYaw };
    p.yaw = seatYaw;
    p.pitch = seatPitch;
    setIsSitting(true);
  }, []);

  const exitPcView = useCallback(() => {
    if (pcModeRef.current === "none") return;
    playerRef.current.x = playerRef.current.prePcX;
    playerRef.current.z = playerRef.current.prePcZ;
    playerRef.current.yaw = playerRef.current.prePcYaw;
    playerRef.current.pitch = 0;
    setPcMode("none");
  }, []);

  const executeInteract = useCallback(
    (target: InteractTarget | null) => {
      if (!target) return;
      if (target.kind === "front-door") {
        // No sound when opening doors
        setFrontDoorOpen((p) => !p);
      } else if (target.kind === "door") {
        // No sound when opening doors
        setDoorOpen((p) => !p);
      } else if (target.kind === "wardrobe") {
        setWardrobeOpen((p) => !p);
      } else if (target.kind === "wardrobe-item") {
        if (target.item === "gift") {
          soundFx.playCelebrate();
          wardrobeBurstRef.current = performance.now();
        } else if (target.item === "bag") {
          soundFx.playChime(780, 0.16);
          wardrobeBurstRef.current = performance.now();
        } else {
          soundFx.playChime(660, 0.16);
          setWardrobeGlow((p) => !p);
          wardrobeBurstRef.current = performance.now();
        }
      } else if (target.kind === "lamp") {
        soundFx.playTvClick();
        setLampOn((p) => !p);
      } else if (target.kind === "cake") {
        setCakeLit((prev) => {
          const next = !prev;
          if (!next) {
            soundFx.playBlow();
            blowTriggerRef.current = performance.now();
            // Auto turn ON the TV right when the birthday cake candles are blown out
            setTvOn(true);
          }
          return next;
        });
      } else if (target.kind === "photo") {
        setActivePhotoIndex(target.photoIndex);
      } else if (target.kind === "gift-box") {
        soundFx.playCelebrate();
        if (GIFT_SURPRISE_PHOTOS.length > 0) {
          let nextIdx = Math.floor(Math.random() * GIFT_SURPRISE_PHOTOS.length);
          if (GIFT_SURPRISE_PHOTOS.length > 1 && nextIdx === lastGiftIdxRef.current) {
            nextIdx = (nextIdx + 1) % GIFT_SURPRISE_PHOTOS.length;
          }
          lastGiftIdxRef.current = nextIdx;
          setActiveGiftPhoto(GIFT_SURPRISE_PHOTOS[nextIdx]);
        }
      } else if (target.kind === "chair") {
        if (isSittingRef.current) {
          standUpFromChair();
        } else {
          sitInChair(target.seatPos, target.seatYaw, target.seatPitch);
        }
      } else if (target.kind === "bed") {
        toggleBedSleep();
      } else if (target.kind === "tv") {
        soundFx.playTvClick();
        if (!tvOnRef.current) {
          setTvOn(true);
        } else {
          setTvChannelIndex((prev) => (prev + 1) % TV_CHANNELS.length);
        }
      } else if (target.kind === "book") {
        setBookOpen(true);
      } else if (target.kind === "pc") {
        if (pcModeRef.current === "none") {
          if (isSittingRef.current) {
            setIsSitting(false);
            activeSeatRef.current = null;
          }
          playerRef.current.prePcX = Math.min(playerRef.current.x, 5.2);
          playerRef.current.prePcZ = playerRef.current.z;
          playerRef.current.prePcYaw = playerRef.current.yaw;
          setPcOn(true);
          setPcMode("os-select");
        }
      }
    },
    [toggleBedSleep, sitInChair, standUpFromChair]
  );

  const triggerJump = useCallback(() => {
    if (!startedRef.current || modalOpenRef.current) return;
    if (isSleepingRef.current) {
      toggleBedSleep();
      return;
    }
    if (isSittingRef.current) {
      standUpFromChair();
      return;
    }
    const p = playerRef.current;
    if (p.isGrounded) {
      // No sound when jumping
      p.vy = 6.35;
      p.isGrounded = false;
    }
  }, [toggleBedSleep]);

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!startedRef.current) {
        if (k === "enter") {
          e.preventDefault();
          onStartGame?.();
          requestDesktopPointerLock();
        }
        return;
      }
      if (e.code === "Space" || k === " ") {
        e.preventDefault();
        triggerJump();
        return;
      }
      if (
        ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(
          k
        )
      ) {
        if (pcModeRef.current !== "none") return;
        if (isSleepingRef.current) {
          toggleBedSleep();
        }
        if (isSittingRef.current) {
          standUpFromChair();
        }
        keysRef.current.add(k);
      }
      if (k === "escape") {
        if (isSittingRef.current) {
          standUpFromChair();
        }
        if (pcModeRef.current === "letter" || pcModeRef.current === "boot-anim") {
          setPcMode("os-select");
        } else if (pcModeRef.current === "os-select") {
          exitPcView();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [toggleBedSleep, standUpFromChair, triggerJump, exitPcView, onStartGame, requestDesktopPointerLock]);

  // =========================================================================
  // REALISTIC 3D HOUSE -> FRONT DOOR -> CORRIDOR -> BEDROOM SCENE
  // =========================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#8fd0fb");
    scene.fog = new THREE.Fog("#cbe8ff", 36, 118);

    const camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      140
    );
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    const getOptimalPixelRatio = () => {
      const dpr = window.devicePixelRatio || 1;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const maxCap = isCoarse ? 1.75 : window.innerWidth > 1100 ? 1.5 : 2.0;
      return Math.min(dpr, maxCap);
    };
    renderer.setPixelRatio(getOptimalPixelRatio());
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    canvasDomRef.current = renderer.domElement;

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // Seamless Atmospheric Daytime Sky Shader + Sun + Drifting Fluffy 3D Clouds
    const sunDir = new THREE.Vector3(24, 34, -8).normalize();
    const skyGeo = track(new THREE.SphereGeometry(98, 32, 20));
    const skyMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uSunDir: { value: sunDir },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uSunDir;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 horizon = vec3(0.79, 0.91, 0.99);
            vec3 midSky = vec3(0.32, 0.63, 0.92);
            vec3 zenith = vec3(0.11, 0.38, 0.76);
            vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.32, h));
            col = mix(col, zenith, smoothstep(0.28, 0.92, h));
            float sunDot = max(dot(d, uSunDir), 0.0);
            col += vec3(1.0, 0.95, 0.82) * pow(sunDot, 22.0) * 0.42;
            col += vec3(1.0, 0.98, 0.92) * pow(sunDot, 180.0) * 0.85;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Soft Glowing Sun Disc in Sky
    const sunDisc = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.6, 20, 20)),
      track(new THREE.MeshBasicMaterial({ color: 0xfffbe8, fog: false }))
    );
    sunDisc.position.copy(sunDir).multiplyScalar(82);
    scene.add(sunDisc);

    const sunHalo = new THREE.Mesh(
      track(new THREE.SphereGeometry(4.8, 20, 20)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffefc2,
          transparent: true,
          opacity: 0.24,
          fog: false,
        })
      )
    );
    sunHalo.position.copy(sunDisc.position);
    scene.add(sunHalo);

    const cloudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xdff0ff,
        emissiveIntensity: 0.55,
        roughness: 0.95,
        fog: false,
      })
    );
    const clouds: Array<{ group: THREE.Group; speed: number }> = [];
    const cloudConfigs: Array<[number, number, number, number, number]> = [
      [-28, 25, -18, 1.35, 0.55],
      [-6, 28, -26, 1.6, 0.42],
      [22, 24, -14, 1.2, 0.6],
      [-42, 27, 4, 1.45, 0.48],
      [14, 30, 12, 1.5, 0.38],
      [42, 23, -6, 1.15, 0.65],
      [-18, 29, 32, 1.3, 0.5],
      [28, 26, 36, 1.25, 0.46],
    ];
    cloudConfigs.forEach(([cx, cy, cz, scale, speed]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      [
        [0, 0, 0, 2.8, 1.4, 2.1],
        [-2.2, -0.35, 0.3, 2.0, 1.1, 1.7],
        [2.3, -0.25, -0.2, 2.2, 1.15, 1.8],
        [0.6, 0.65, 0.2, 2.1, 1.25, 1.7],
        [-1.1, 0.45, -0.3, 1.7, 1.05, 1.5],
      ].forEach(([px, py, pz, sx, sy, sz]) => {
        const puff = new THREE.Mesh(track(new THREE.SphereGeometry(1, 14, 10)), cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(sx * scale, sy * scale, sz * scale);
        cg.add(puff);
      });
      scene.add(cg);
      clouds.push({ group: cg, speed });
    });

    // Bright Daytime Sunlight + Warm Well-Lit Interior Lighting (lightweight for 60fps mobile)
    scene.add(new THREE.HemisphereLight(0xebf6ff, 0x9b8e7b, 1.85));

    const sunKey = new THREE.DirectionalLight(0xfff4db, 2.15);
    sunKey.position.set(22, 32, 30);
    sunKey.castShadow = true;
    const isCoarseInit = window.matchMedia("(pointer: coarse)").matches;
    sunKey.shadow.mapSize.set(isCoarseInit ? 768 : 1024, isCoarseInit ? 768 : 1024);
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 85;
    sunKey.shadow.camera.left = -24;
    sunKey.shadow.camera.right = 24;
    sunKey.shadow.camera.top = 24;
    sunKey.shadow.camera.bottom = -24;
    sunKey.shadow.bias = -0.0005;
    scene.add(sunKey);

    // Gentle sky bounce fill from opposite front-left so facade textures pop clearly
    const dayFill = new THREE.DirectionalLight(0xd7ecff, 0.72);
    dayFill.position.set(-18, 16, 26);
    scene.add(dayFill);

    [
      [0, 3.45, 7.5, 0xffe4c4, 3.1, 26], // Front Porch + Front Corridor
      [0, 3.45, -4.5, 0xffe4c4, 2.9, 24], // Rear Corridor
      [0, 3.7, -20.5, 0xfff0e4, 3.8, 32], // Bedroom Wide Fill (Vanity + Bed + PC)
    ].forEach(([lx, ly, lz, color, intensity, dist]) => {
      const pl = new THREE.PointLight(color, intensity, dist, 1.35);
      pl.position.set(lx, ly, lz);
      scene.add(pl);
    });

    // Textures & Realistic Materials
    const woodTex = track(makeWoodFloorTexture());
    woodTex.anisotropy = maxAniso;
    const wallTex = track(makeWallTexture());
    wallTex.anisotropy = maxAniso;
    const facadeTex = track(makeExteriorFacadeTexture());
    const grassTex = track(makeGrassTexture());
    const roofTex = track(makeRoofTexture());

    const wallMat = track(
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.84 })
    );
    const facadeMat = track(
      new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.85 })
    );
    const roofMat = track(
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.88 })
    );
    const floorMat = track(
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.54, metalness: 0.06 })
    );
    const ceilingMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf4ede4, roughness: 0.86 })
    );
    const ceilingBeamMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe3d5c3, roughness: 0.72 })
    );
    const trimGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4a259,
        roughness: 0.35,
        metalness: 0.45,
      })
    );
    const darkWoodMat = track(
      new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.68 })
    );
    const oakMat = track(
      new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.62 })
    );
    const stoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0xc9c2b6, roughness: 0.86 })
    );
    const cobbleMat = track(
      new THREE.MeshStandardMaterial({ color: 0x9b6453, roughness: 0.88 })
    );
    const whiteTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.72 })
    );
    const dayGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8ec9f0,
        roughness: 0.16,
        metalness: 0.32,
      })
    );
    const bushMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3b7d31, roughness: 0.88 })
    );
    const leafMidMat = track(
      new THREE.MeshStandardMaterial({ color: 0x4b943c, roughness: 0.86 })
    );
    const leafLightMat = track(
      new THREE.MeshStandardMaterial({ color: 0x67b34c, roughness: 0.84 })
    );
    const trunkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.9 })
    );
    const warmWindowMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffd59e })
    );
    const terracottaMat = track(
      new THREE.MeshStandardMaterial({ color: 0xc45e41, roughness: 0.82 })
    );
    const mailboxMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3169a8, roughness: 0.45, metalness: 0.25 })
    );
    const flowerMats = [
      track(new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.6 })),
      track(new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.6 })),
      track(new THREE.MeshStandardMaterial({ color: 0xff7b54, roughness: 0.6 })),
      track(new THREE.MeshStandardMaterial({ color: 0xb983ff, roughness: 0.6 })),
      track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })),
    ];
    const flowerCenterMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.5 })
    );

    const offScreenTex = track(makeOffScreenTexture());
    const pcOsSelectTex = makePcHbdStartTexture(track);
    pcOsSelectTex.anisotropy = maxAniso;
    const pcLetterCanvas = document.createElement("canvas");
    pcLetterCanvas.width = 1600;
    pcLetterCanvas.height = 900;
    const pcLetterTex = track(new THREE.CanvasTexture(pcLetterCanvas));
    pcLetterTex.colorSpace = THREE.SRGBColorSpace;
    pcLetterTex.anisotropy = maxAniso;

    const addBox = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      parent: THREE.Object3D = scene
    ) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // Shared 3D Sculpted Metallic Foil Letter & Number Balloon Builder ("HAPPY 18 TH" & "HAJRATUL ASWAT")
    const foilBalloons: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
    const buildPuffedBalloonGeo = (w: number, h: number) => {
      const geo = track(new THREE.PlaneGeometry(w, h, 8, 8));
      const posAttr = geo.attributes.position;
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vx = posAttr.getX(vi) / (w * 0.5);
        const vy = posAttr.getY(vi) / (h * 0.5);
        const dome = Math.max(0, 1 - (vx * vx * 0.65 + vy * vy * 0.65));
        posAttr.setZ(vi, Math.sqrt(dome) * 0.085);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const foilStringMat = track(
      new THREE.LineBasicMaterial({ color: 0xeddcd2, transparent: true, opacity: 0.55 })
    );
    const foilMatCache = new Map<string, THREE.MeshStandardMaterial>();
    const buildFoilRow = (
      text: string,
      cx: number,
      yBase: number,
      cz: number,
      rotY: number,
      charSize: number,
      spacing: number,
      rowOffset: number,
      withStrings = true
    ) => {
      const rowGroup = new THREE.Group();
      rowGroup.position.set(cx, 0, cz);
      rowGroup.rotation.y = rotY;
      scene.add(rowGroup);

      const totalW = (text.length - 1) * spacing;
      const geo = buildPuffedBalloonGeo(charSize * 0.92, charSize * 1.15);
      const strGeo = withStrings
        ? track(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, -charSize * 0.45, 0),
              new THREE.Vector3(0, -charSize * 0.92, 0),
            ])
          )
        : null;

      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " ") continue;
        const cacheKey = `${ch}_${(i + rowOffset) % 3}`;
        let mat = foilMatCache.get(cacheKey);
        if (!mat) {
          const tex = track(makeFoilBalloonGlyphTexture(ch, i + rowOffset));
          tex.anisotropy = maxAniso;
          mat = track(
            new THREE.MeshStandardMaterial({
              map: tex,
              transparent: true,
              alphaTest: 0.08,
              roughness: 0.22,
              metalness: 0.35,
              side: THREE.DoubleSide,
            })
          );
          foilMatCache.set(cacheKey, mat);
        }
        const bg = new THREE.Group();
        const x = -totalW / 2 + i * spacing;
        const archY = yBase + Math.cos((i / Math.max(1, text.length - 1) - 0.5) * Math.PI) * 0.09;
        bg.position.set(x, archY, i % 2 === 0 ? 0.02 : -0.02);
        bg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.035;
        const m = new THREE.Mesh(geo, mat);
        bg.add(m);
        const mBack = new THREE.Mesh(geo, mat);
        mBack.rotation.y = Math.PI;
        bg.add(mBack);
        if (strGeo) {
          bg.add(new THREE.Line(strGeo, foilStringMat));
        }
        rowGroup.add(bg);
        foilBalloons.push({ group: bg, baseY: archY, phase: i * 0.45 + rowOffset });
      }
    };

    const clickableMeshes: THREE.Object3D[] = [];
    const invisibleHitMat = track(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );

    // =========================================================================
    // 1. BRIGHT DAYTIME HOUSE EXTERIOR, LUSH GARDEN, TREES & WALKWAY (Z: +16..+45)
    // =========================================================================
    const grassFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(98, 82)),
      track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }))
    );
    grassFloor.rotation.x = -Math.PI / 2;
    grassFloor.position.set(0, -0.04, 24);
    grassFloor.receiveShadow = true;
    scene.add(grassFloor);

    // Distant lush hills beyond the yard so horizon feels natural
    [
      [-32, -3.5, 48, 22, 6.5],
      [34, -3.5, 50, 24, 7.0],
      [0, -4.0, 62, 32, 8.2],
      [-48, -3.0, 12, 20, 6.0],
      [48, -3.0, 14, 22, 6.2],
    ].forEach(([hx, hy, hz, rx, ry]) => {
      const hill = new THREE.Mesh(
        track(new THREE.SphereGeometry(rx, 18, 12)),
        bushMat
      );
      hill.position.set(hx, hy, hz);
      hill.scale.set(1.2, ry / rx, 0.8);
      scene.add(hill);
    });

    // Paved Stone Walkway + Terracotta Brick Borders leading to Front Porch
    for (let pz = 25.8; pz >= 18.8; pz -= 1.0) {
      addBox(2.3, 0.06, 0.88, 0, -0.01, pz, stoneMat);
      addBox(0.24, 0.08, 0.96, -1.27, 0.0, pz, cobbleMat);
      addBox(0.24, 0.08, 0.96, 1.27, 0.0, pz, cobbleMat);
    }

    // Raised Front Porch, Porch Railings & Colonial Columns
    addBox(7.0, 0.14, 2.8, 0, 0.03, 17.4, stoneMat);
    addBox(1.45, 0.03, 0.72, 0, 0.11, 16.6, terracottaMat); // Welcome doormat
    addBox(0.24, 3.4, 0.24, -2.9, 1.8, 18.45, whiteTrimMat);
    addBox(0.24, 3.4, 0.24, 2.9, 1.8, 18.45, whiteTrimMat);
    addBox(0.24, 3.4, 0.24, -1.25, 1.8, 18.45, whiteTrimMat);
    addBox(0.24, 3.4, 0.24, 1.25, 1.8, 18.45, whiteTrimMat);
    [-2.08, 2.08].forEach((rx) => {
      addBox(1.65, 0.08, 0.1, rx, 0.92, 18.45, whiteTrimMat);
      addBox(1.65, 0.06, 0.08, rx, 0.24, 18.45, whiteTrimMat);
      for (let bx = rx - 0.65; bx <= rx + 0.66; bx += 0.26) {
        addBox(0.06, 0.68, 0.06, bx, 0.58, 18.45, whiteTrimMat);
      }
    });
    // Porch Roof Overhang
    addBox(7.6, 0.24, 3.3, 0, 3.56, 17.5, roofMat);
    addBox(7.68, 0.1, 3.36, 0, 3.42, 17.5, whiteTrimMat);

    // Main House Front Facade & Crisp Gable Roof + Gable Pediment Triangle
    addBox(7.8, 4.1, 0.34, -4.95, 2.05, 16.0, facadeMat);
    addBox(7.8, 4.1, 0.34, 4.95, 2.05, 16.0, facadeMat);
    addBox(2.3, 1.45, 0.34, 0, 3.38, 16.0, facadeMat);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-8.9, 4.05);
    gableShape.lineTo(8.9, 4.05);
    gableShape.lineTo(0, 7.35);
    gableShape.closePath();
    const gableGeo = track(
      new THREE.ExtrudeGeometry(gableShape, { depth: 0.32, bevelEnabled: false })
    );
    const gableMesh = new THREE.Mesh(
      gableGeo,
      track(new THREE.MeshStandardMaterial({ color: 0xf4ede1, roughness: 0.84 }))
    );
    gableMesh.position.set(0, 0, 15.84);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    scene.add(gableMesh);

    const roofLeft = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.32, 46)), roofMat);
    roofLeft.position.set(-4.45, 5.84, -5.5);
    roofLeft.rotation.z = 0.355;
    roofLeft.castShadow = true;
    scene.add(roofLeft);

    const roofRight = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.32, 46)), roofMat);
    roofRight.position.set(4.45, 5.84, -5.5);
    roofRight.rotation.z = -0.355;
    roofRight.castShadow = true;
    scene.add(roofRight);

    // Sunlit Sky-Reflecting Windows + White Trim + Flower Window Boxes
    [-4.3, 4.3].forEach((wx, wIdx) => {
      addBox(2.08, 1.72, 0.14, wx, 2.12, 16.18, whiteTrimMat);
      addBox(1.8, 1.44, 0.16, wx, 2.12, 16.2, dayGlassMat);
      addBox(0.08, 1.46, 0.18, wx, 2.12, 16.22, whiteTrimMat);
      addBox(1.82, 0.08, 0.18, wx, 2.12, 16.22, whiteTrimMat);
      // Window flower planter box
      addBox(2.02, 0.28, 0.36, wx, 1.15, 16.34, oakMat);
      for (let f = -0.7; f <= 0.71; f += 0.35) {
        const bush = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.18, 8, 8)),
          leafMidMat
        );
        bush.position.set(wx + f, 1.36, 16.36);
        scene.add(bush);
        const bloom = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.09, 8, 8)),
          flowerMats[(wIdx + Math.round(f * 3) + 5) % flowerMats.length]
        );
        bloom.position.set(wx + f, 1.5, 16.4);
        scene.add(bloom);
      }
    });

    // Porch Wall Lanterns flanking Front Door
    [-1.65, 1.65].forEach((lx) => {
      addBox(0.22, 0.34, 0.22, lx, 2.25, 16.25, warmWindowMat);
      addBox(0.28, 0.08, 0.28, lx, 2.44, 16.25, darkWoodMat);
    });

    // White Picket Fence Perimeter + Entrance Rose Pergola Arch
    const addFenceSegment = (x: number, z: number, vertical: boolean) => {
      if (vertical) {
        addBox(0.1, 0.95, 0.1, x, 0.45, z, whiteTrimMat);
      } else {
        addBox(0.08, 0.82, 0.04, x, 0.4, z, whiteTrimMat);
      }
    };
    // South picket fence (with gap X = -1.6..+1.6 for pathway gate)
    addBox(6.7, 0.07, 0.06, -5.0, 0.28, 26.2, whiteTrimMat);
    addBox(6.7, 0.07, 0.06, -5.0, 0.68, 26.2, whiteTrimMat);
    addBox(6.7, 0.07, 0.06, 5.0, 0.28, 26.2, whiteTrimMat);
    addBox(6.7, 0.07, 0.06, 5.0, 0.68, 26.2, whiteTrimMat);
    for (let fx = -8.2; fx <= -1.8; fx += 0.4) addFenceSegment(fx, 26.2, false);
    for (let fx = 1.8; fx <= 8.2; fx += 0.4) addFenceSegment(fx, 26.2, false);
    // West & East picket fences
    addBox(0.06, 0.07, 10.2, -8.35, 0.28, 21.1, whiteTrimMat);
    addBox(0.06, 0.07, 10.2, -8.35, 0.68, 21.1, whiteTrimMat);
    addBox(0.06, 0.07, 10.2, 8.35, 0.28, 21.1, whiteTrimMat);
    addBox(0.06, 0.07, 10.2, 8.35, 0.68, 21.1, whiteTrimMat);
    for (let fz = 16.4; fz <= 26.2; fz += 0.42) {
      addBox(0.04, 0.82, 0.08, -8.35, 0.4, fz, whiteTrimMat);
      addBox(0.04, 0.82, 0.08, 8.35, 0.4, fz, whiteTrimMat);
    }

    // Wooden Garden Pergola Arch over Entrance Gate (Z = 26.0)
    addBox(0.18, 2.85, 0.18, -1.72, 1.42, 26.0, oakMat);
    addBox(0.18, 2.85, 0.18, 1.72, 1.42, 26.0, oakMat);
    addBox(3.85, 0.18, 0.28, 0, 2.88, 26.0, oakMat);
    addBox(4.1, 0.12, 0.62, 0, 3.04, 26.0, oakMat);
    for (let ax = -1.6; ax <= 1.61; ax += 0.64) {
      const vine = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.32, 10, 8)),
        leafMidMat
      );
      vine.position.set(ax, 3.12, 26.0);
      vine.castShadow = true;
      scene.add(vine);
      const rose = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.1, 8, 8)),
        flowerMats[0]
      );
      rose.position.set(ax + 0.12, 3.22, 26.22);
      scene.add(rose);
    }

    // Realistic 3D Shade Trees around the Front & Side Yard
    const addTree = (tx: number, tz: number, scale: number) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.8 * scale, 10)),
        trunkMat
      );
      trunk.position.y = 1.4 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tg.add(trunk);

      const foliageDefs: Array<[number, number, number, number, THREE.Material]> = [
        [0, 3.6, 0, 1.75, bushMat],
        [-0.95, 3.05, 0.6, 1.35, leafMidMat],
        [0.95, 3.1, -0.5, 1.4, leafMidMat],
        [0.2, 4.35, 0.35, 1.3, leafLightMat],
        [-0.3, 3.2, -0.85, 1.25, leafLightMat],
      ];
      foliageDefs.forEach(([fx, fy, fz, rad, mat]) => {
        const crown = new THREE.Mesh(
          track(new THREE.SphereGeometry(rad * scale, 14, 12)),
          mat
        );
        crown.position.set(fx * scale, fy * scale, fz * scale);
        crown.castShadow = true;
        crown.receiveShadow = true;
        tg.add(crown);
      });
      scene.add(tg);
    };
    addTree(-6.7, 23.6, 1.0);
    addTree(6.7, 23.4, 1.05);
    addTree(-11.4, 19.2, 1.35);
    addTree(11.6, 19.6, 1.3);
    addTree(-12.2, 29.6, 1.25);
    addTree(12.0, 29.2, 1.28);

    // Colorful Blooming Flower Beds Flanking Porch & Walkway
    const addFlowerPatch = (fx: number, fz: number, colorIdx: number) => {
      const stem = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.025, 0.03, 0.32, 6)),
        bushMat
      );
      stem.position.set(fx, 0.16, fz);
      scene.add(stem);
      const leaf = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.13, 8, 6)),
        leafLightMat
      );
      leaf.position.set(fx, 0.12, fz);
      leaf.scale.y = 0.55;
      scene.add(leaf);
      const petals = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.11, 8, 8)),
        flowerMats[colorIdx % flowerMats.length]
      );
      petals.position.set(fx, 0.35, fz);
      petals.scale.y = 0.72;
      scene.add(petals);
      const center = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.045, 6, 6)),
        flowerCenterMat
      );
      center.position.set(fx, 0.4, fz);
      scene.add(center);
    };

    // Raised facade shrubs + flowers
    [-4.3, -5.8, 4.3, 5.8].forEach((bx, idx) => {
      const shrub = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.54 + (idx % 2) * 0.12, 12, 10)),
        idx % 2 === 0 ? bushMat : leafMidMat
      );
      shrub.position.set(bx, 0.38, 16.95);
      shrub.scale.y = 0.78;
      shrub.castShadow = true;
      scene.add(shrub);
      addFlowerPatch(bx - 0.35, 17.55, idx);
      addFlowerPatch(bx + 0.35, 17.6, idx + 2);
    });

    // Walkway side flower border & solar bollard pathway lamps
    for (let i = 0; i < 6; i++) {
      const pz = 20.0 + i * 1.05;
      addFlowerPatch(-1.85, pz, i);
      addFlowerPatch(1.85, pz, i + 2);
      if (i % 2 === 0) {
        [-1.58, 1.58].forEach((lx) => {
          addBox(0.07, 0.45, 0.07, lx, 0.22, pz, darkWoodMat);
          addBox(0.13, 0.14, 0.13, lx, 0.48, pz, warmWindowMat);
        });
      }
    }

    // Wooden Garden Bench on Left Lawn (X = -4.6, Z = 21.8)
    addBox(2.4, 0.05, 1.5, -4.6, -0.01, 21.8, stoneMat);
    addBox(1.85, 0.08, 0.58, -4.6, 0.46, 21.8, oakMat); // seat
    addBox(1.85, 0.46, 0.08, -4.6, 0.82, 22.06, oakMat); // backrest
    [-5.42, -3.78].forEach((lx) => {
      addBox(0.09, 0.46, 0.56, lx, 0.23, 21.8, darkWoodMat);
      addBox(0.09, 0.28, 0.58, lx, 0.62, 21.8, darkWoodMat);
    });

    // Cute Roadside Mailbox (X = 2.3, Z = 24.5)
    addBox(0.11, 1.05, 0.11, 2.3, 0.52, 24.5, whiteTrimMat);
    addBox(0.32, 0.3, 0.52, 2.3, 1.12, 24.5, mailboxMat);
    addBox(0.04, 0.22, 0.06, 2.48, 1.24, 24.38, flowerMats[0]); // red mail flag

    // Front House Door Molding + Hinged Front Door (Z = 16.0)
    addBox(0.14, 2.72, 0.42, -1.08, 1.36, 16.0, oakMat);
    addBox(0.14, 2.72, 0.42, 1.08, 1.36, 16.0, oakMat);
    addBox(2.3, 0.14, 0.42, 0, 2.72, 16.0, oakMat);

    const frontDoorPivot = new THREE.Group();
    frontDoorPivot.position.set(FRONT_DOOR_CONFIG.hingeX, 0, FRONT_DOOR_CONFIG.z);
    scene.add(frontDoorPivot);

    const frontDoorData = { interact: { kind: "front-door" as const } };
    const frontDoorPanel = addBox(
      FRONT_DOOR_CONFIG.width,
      FRONT_DOOR_CONFIG.height,
      0.11,
      FRONT_DOOR_CONFIG.width / 2,
      FRONT_DOOR_CONFIG.height / 2,
      0,
      darkWoodMat,
      frontDoorPivot
    );
    frontDoorPanel.userData = frontDoorData;
    clickableMeshes.push(frontDoorPanel);

    addBox(1.5, 2.05, 0.14, FRONT_DOOR_CONFIG.width / 2, 1.35, 0, trimGoldMat, frontDoorPivot);
    addBox(1.36, 1.9, 0.16, FRONT_DOOR_CONFIG.width / 2, 1.35, 0, darkWoodMat, frontDoorPivot);
    const frontHandle = addBox(
      0.24,
      0.06,
      0.22,
      FRONT_DOOR_CONFIG.width - 0.25,
      1.08,
      0,
      trimGoldMat,
      frontDoorPivot
    );
    frontHandle.userData = frontDoorData;
    clickableMeshes.push(frontHandle);

    // =========================================================================
    // 2. CORRIDOR ("LORONG GALERI") (X: -3.6..+3.6, Z: +16..-12)
    // =========================================================================
    const corrFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 28)), floorMat);
    corrFloor.rotation.x = -Math.PI / 2;
    corrFloor.position.set(0, 0, 2);
    corrFloor.receiveShadow = true;
    scene.add(corrFloor);

    const corrCeil = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 28)), ceilingMat);
    corrCeil.rotation.x = Math.PI / 2;
    corrCeil.position.set(0, 3.8, 2);
    scene.add(corrCeil);

    addBox(
      2.2,
      0.02,
      26.2,
      0,
      0.01,
      2.2,
      track(new THREE.MeshStandardMaterial({ color: 0x7c1836, roughness: 0.92 }))
    );

    addBox(0.25, 3.8, 28.4, -3.62, 1.9, 2, wallMat);
    addBox(0.25, 3.8, 28.4, 3.62, 1.9, 2, wallMat);
    // Crown molding trim
    addBox(0.1, 0.12, 28.0, -3.48, 3.74, 2, oakMat);
    addBox(0.1, 0.12, 28.0, 3.48, 3.74, 2, oakMat);

    const stripMat = track(new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
    // Architectural coffered ceiling beams + warm ceiling pendant lights in corridor
    [13.8, 9.2, 4.6, 0.0, -4.6, -9.2].forEach((cz) => {
      addBox(7.0, 0.14, 0.24, 0, 3.73, cz, ceilingBeamMat);
    });
    for (let z = 11.5; z >= -7.5; z -= 9.5) {
      addBox(1.75, 0.06, 0.92, 0, 3.76, z, ceilingBeamMat);
      addBox(1.52, 0.03, 0.72, 0, 3.73, z, stripMat);
      addBox(0.05, 0.28, 0.05, 0, 3.59, z, trimGoldMat);
      const pendantOrb = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.14, 14, 12)),
        stripMat
      );
      pendantOrb.position.set(0, 3.43, z);
      scene.add(pendantOrb);
    }

    // Happy Birthday Decor inside Corridor: 3D Metallic Foil Balloon Letters (overhead arches + corridor side walls)
    [9.8, 1.0, -7.8].forEach((bz, idx) => {
      buildFoilRow("HAPPY 18 TH", 0, 3.22, bz, 0, 0.34, 0.27, idx);
      buildFoilRow("HAJRATUL ASWAT", 0, 2.86, bz, 0, 0.3, 0.23, idx + 1, false);
    });
    [-3.32, 3.32].forEach((wx, wIdx) => {
      const rotY = wIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
      [6.8, -4.0].forEach((bz, zIdx) => {
        buildFoilRow("HAPPY 18 TH", wx, 3.38, bz, rotY, 0.32, 0.25, wIdx + zIdx, false);
        buildFoilRow("HAJRATUL ASWAT", wx, 3.04, bz, rotY, 0.28, 0.22, wIdx + zIdx + 1, false);
      });
    });

    const corrBalloonColors = [0xff6b9d, 0xffd166, 0x72efdd, 0xc084fc];
    const corrBalloonMats = corrBalloonColors.map((col) =>
      track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.15 }))
    );
    [
      [-2.85, 2.35, 14.5, 0],
      [-2.55, 2.68, 14.2, 1],
      [2.85, 2.35, 14.5, 2],
      [2.55, 2.68, 14.2, 3],
      [-2.85, 2.35, -10.8, 1],
      [-2.55, 2.68, -10.5, 0],
      [2.85, 2.35, -10.8, 3],
      [2.55, 2.68, -10.5, 2],
    ].forEach(([bx, by, bz, cIdx]) => {
      const bs = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.24, 12, 10)),
        corrBalloonMats[cIdx % corrBalloonMats.length]
      );
      bs.position.set(bx, by, bz);
      bs.scale.set(0.92, 1.15, 0.92);
      scene.add(bs);
      const bStr = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.008, 0.008, 1.4, 6)),
        track(new THREE.MeshBasicMaterial({ color: 0xf4ece6 }))
      );
      bStr.position.set(bx, by - 0.85, bz);
      scene.add(bStr);
    });
    // Interactive Corridor Corner Birthday Gift Boxes (click -> random photo surprise)
    const giftInteractData = { interact: { kind: "gift-box" as const } };
    const makeInteractiveGift = (gx: number, gz: number, size: number, boxColor: number, ribColor: number) => {
      const bm = track(new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.48 }));
      const rm = track(new THREE.MeshStandardMaterial({ color: ribColor, roughness: 0.3 }));
      const body = addBox(size, size * 0.82, size, gx, (size * 0.82) / 2, gz, bm);
      const lid = addBox(size * 1.06, size * 0.16, size * 1.06, gx, size * 0.78, gz, bm);
      const r1 = addBox(size * 1.08, size * 0.86, size * 0.14, gx, (size * 0.82) / 2 + 0.01, gz, rm);
      const r2 = addBox(size * 0.14, size * 0.86, size * 1.08, gx, (size * 0.82) / 2 + 0.01, gz, rm);
      // Satin bow loops on lid
      const bow1 = new THREE.Mesh(track(new THREE.TorusGeometry(size * 0.13, size * 0.038, 6, 12)), rm);
      bow1.position.set(gx - size * 0.1, size * 0.91, gz);
      bow1.rotation.y = Math.PI / 4;
      scene.add(bow1);
      const bow2 = new THREE.Mesh(track(new THREE.TorusGeometry(size * 0.13, size * 0.038, 6, 12)), rm);
      bow2.position.set(gx + size * 0.1, size * 0.91, gz);
      bow2.rotation.y = -Math.PI / 4;
      scene.add(bow2);
      [body, lid, r1, r2, bow1, bow2].forEach((m) => {
        m.userData = giftInteractData;
        clickableMeshes.push(m);
      });
    };
    [
      [-2.8, 14.55, 0.45, 0xff6b9d, 0xffd166],
      [2.8, 14.55, 0.45, 0x38bdf8, 0xffd166],
      [-2.8, -10.9, 0.45, 0xc084fc, 0xffffff],
      [2.8, -10.9, 0.45, 0xffd166, 0xff5c8a],
    ].forEach(([gx, gz, sz, bc, rc]) => makeInteractiveGift(gx, gz, sz, bc, rc));

    // Partition & Bedroom Door (Z = -12)
    addBox(2.55, 3.8, 0.26, -2.32, 1.9, -12, wallMat);
    addBox(2.55, 3.8, 0.26, 2.32, 1.9, -12, wallMat);
    addBox(2.2, 1.15, 0.26, 0, 3.22, -12, wallMat);
    addBox(0.12, 2.7, 0.34, -1.08, 1.35, -12, trimGoldMat);
    addBox(0.12, 2.7, 0.34, 1.08, 1.35, -12, trimGoldMat);
    addBox(2.28, 0.12, 0.34, 0, 2.7, -12, trimGoldMat);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(DOOR_CONFIG.hingeX, 0, DOOR_CONFIG.z);
    scene.add(doorPivot);

    const bedDoorData = { interact: { kind: "door" as const } };
    const doorPanelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x5c3726, roughness: 0.58 })
    );
    const doorPanel = addBox(
      DOOR_CONFIG.width,
      DOOR_CONFIG.height,
      0.1,
      DOOR_CONFIG.width / 2,
      DOOR_CONFIG.height / 2,
      0,
      doorPanelMat,
      doorPivot
    );
    doorPanel.userData = bedDoorData;
    clickableMeshes.push(doorPanel);
    addBox(1.55, 2.1, 0.13, DOOR_CONFIG.width / 2, 1.35, 0, trimGoldMat, doorPivot);
    addBox(1.42, 1.96, 0.15, DOOR_CONFIG.width / 2, 1.35, 0, doorPanelMat, doorPivot);
    const handle = addBox(
      0.24,
      0.06,
      0.22,
      DOOR_CONFIG.width - 0.25,
      1.08,
      0,
      trimGoldMat,
      doorPivot
    );
    handle.userData = bedDoorData;
    clickableMeshes.push(handle);

    // =========================================================================
    // 3. REALISTIC BEDROOM ("KAMAR") (X: -8.5..+8.5, Z: -12..-28)
    // =========================================================================
    const bedFloorTex = track(makeWoodFloorTexture());
    bedFloorTex.anisotropy = maxAniso;
    bedFloorTex.repeat.set(10, 10);
    const roomFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(17.2, 16.2)),
      track(new THREE.MeshStandardMaterial({ map: bedFloorTex, roughness: 0.54, metalness: 0.06 }))
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(0, 0, -20);
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);

    const roomCeil = new THREE.Mesh(
      track(new THREE.PlaneGeometry(17.2, 16.2)),
      ceilingMat
    );
    roomCeil.rotation.x = Math.PI / 2;
    roomCeil.position.set(0, 4.0, -20);
    scene.add(roomCeil);

    // Ornate Coffered Bedroom Ceiling + Recessed Warm Glow Tray + Center Chandelier
    addBox(16.6, 0.12, 0.28, 0, 3.94, -15.6, ceilingBeamMat);
    addBox(16.6, 0.12, 0.28, 0, 3.94, -20.5, ceilingBeamMat);
    addBox(16.6, 0.12, 0.28, 0, 3.94, -25.4, ceilingBeamMat);
    addBox(0.28, 0.12, 15.8, -4.4, 3.94, -20, ceilingBeamMat);
    addBox(0.28, 0.12, 15.8, 4.4, 3.94, -20, ceilingBeamMat);
    // Illuminated Tray Ring above Cake & Sofa
    addBox(5.2, 0.08, 0.14, 0, 3.92, -18.2, stripMat);
    addBox(5.2, 0.08, 0.14, 0, 3.92, -23.0, stripMat);
    addBox(0.14, 0.08, 4.8, -2.55, 3.92, -20.6, stripMat);
    addBox(0.14, 0.08, 4.8, 2.55, 3.92, -20.6, stripMat);
    // Brass & Warm Globe Chandelier
    addBox(0.06, 0.42, 0.06, 0, 3.76, -20.6, trimGoldMat);
    addBox(0.95, 0.05, 0.95, 0, 3.55, -20.6, trimGoldMat);
    [
      [-0.45, -20.15],
      [0.45, -20.15],
      [-0.45, -21.05],
      [0.45, -21.05],
    ].forEach(([cx, cz]) => {
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 12, 10)), stripMat);
      bulb.position.set(cx, 3.45, cz);
      scene.add(bulb);
    });

    // Bedroom Walls & Crown Trim
    addBox(0.26, 4.0, 16.4, -8.5, 2.0, -20, wallMat);
    addBox(0.26, 4.0, 16.4, 8.5, 2.0, -20, wallMat);
    addBox(17.2, 4.0, 0.26, 0, 2.0, -28.05, wallMat);
    addBox(5.0, 4.0, 0.26, -6.0, 2.0, -12.0, wallMat);
    addBox(5.0, 4.0, 0.26, 6.0, 2.0, -12.0, wallMat);

    // Sunlit Daytime Bedroom Window + Mullions + Sheer Curtains (East-North corner at X = +8.36, Z = -26.0)
    addBox(0.1, 1.8, 2.2, 8.38, 2.1, -26.0, whiteTrimMat);
    addBox(0.12, 1.56, 1.96, 8.36, 2.1, -26.0, dayGlassMat);
    addBox(0.14, 1.58, 0.06, 8.35, 2.1, -26.0, whiteTrimMat);
    addBox(0.14, 0.06, 1.98, 8.35, 2.1, -26.0, whiteTrimMat);
    const curtainMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dbd4, roughness: 0.9 }));
    addBox(0.14, 2.2, 0.42, 8.32, 2.0, -24.85, curtainMat);
    addBox(0.14, 2.2, 0.42, 8.32, 2.0, -27.15, curtainMat);

    // Cozy Cream & Dusty-Rose Bordered Bedroom Rug (harmonizes with honey-oak floor)
    addBox(
      6.6,
      0.018,
      7.8,
      0,
      0.009,
      -22.2,
      track(new THREE.MeshStandardMaterial({ color: 0xc96987, roughness: 0.92 }))
    );
    addBox(
      6.15,
      0.022,
      7.35,
      0,
      0.011,
      -22.2,
      track(new THREE.MeshStandardMaterial({ color: 0xf4e6ea, roughness: 0.94 }))
    );

    // --- BIRTHDAY THEME ROOM DECOR (3D FOIL BALLOON LETTERS ON NORTH, WEST, AND EAST WALLS) ---
    buildFoilRow("HAPPY 18 TH", 0, 3.48, -27.76, 0, 0.5, 0.4, 0);
    buildFoilRow("HAJRATUL ASWAT", 0, 2.98, -27.76, 0, 0.44, 0.36, 1);

    // West Wall (above fb_img1 and fb_img3, clear of fb_img2 at z=-20.2)
    [-15.4, -24.8].forEach((wz, idx) => {
      buildFoilRow("HAPPY 18 TH", -8.25, 3.55, wz, Math.PI / 2, 0.36, 0.29, idx, false);
      buildFoilRow("HAJRATUL ASWAT", -8.25, 3.19, wz, Math.PI / 2, 0.32, 0.25, idx + 1, false);
    });

    // East Wall (above PC & Wardrobe)
    buildFoilRow("HAPPY 18 TH", 8.25, 3.55, -20.2, -Math.PI / 2, 0.42, 0.34, 0, false);
    buildFoilRow("HAJRATUL ASWAT", 8.25, 3.16, -20.2, -Math.PI / 2, 0.37, 0.3, 1, false);

    // Floating Helium Birthday Balloons (bob gently in animate loop)
    const balloonColors = [0xff6b9d, 0xffd166, 0xf7a8b8, 0xd8b4fe, 0xffe8d6];
    const balloonMats = balloonColors.map((col) =>
      track(
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.22,
          metalness: 0.18,
        })
      )
    );
    const stringMat = track(
      new THREE.LineBasicMaterial({ color: 0xeadfd8, transparent: true, opacity: 0.65 })
    );
    const balloons: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
    [
      [-7.6, 2.55, -26.8, 0],
      [-7.1, 2.85, -26.5, 1],
      [-7.8, 2.45, -16.8, 2],
      [7.4, 2.65, -26.8, 3],
      [6.9, 2.9, -26.5, 0],
      [-2.25, 2.08, -27.0, 1],
      [-2.05, 2.38, -26.7, 2],
      [2.25, 2.08, -27.0, 4],
      [2.05, 2.38, -26.7, 0],
      [-3.9, 2.45, -13.2, 1],
    ].forEach(([bx, by, bz, cIdx], idx) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      const sphere = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.26, 14, 12)),
        balloonMats[cIdx % balloonMats.length]
      );
      sphere.scale.set(0.92, 1.16, 0.92);
      sphere.castShadow = true;
      bg.add(sphere);
      const knot = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.04, 0.06, 8)),
        balloonMats[cIdx % balloonMats.length]
      );
      knot.position.y = -0.31;
      bg.add(knot);
      const strGeo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, -0.32, 0),
          new THREE.Vector3(0.04, -1.35, 0.02),
        ])
      );
      bg.add(new THREE.Line(strGeo, stringMat));
      scene.add(bg);
      balloons.push({ group: bg, baseY: by, phase: idx * 0.85 });
    });

    // Interactive Wrapped Birthday Gift Boxes with Satin Bows beside Sofa & TV Stand
    [
      [-2.45, -26.8, 0.52, 0xff758f, 0xffd166],
      [-2.95, -26.4, 0.38, 0xc084fc, 0xffffff],
      [2.45, -26.8, 0.5, 0x38bdf8, 0xffd166],
      [2.92, -26.35, 0.36, 0xffd166, 0xff5c8a],
    ].forEach(([gx, gz, sz, bc, rc]) => makeInteractiveGift(gx, gz, sz, bc, rc));

    // --- INTERACTIVE REALISTIC BED (CLIMBABLE MATTRESS + CLICK TO SLEEP) ---
    const bedInteractData = { interact: { kind: "bed" as const } };
    const velvetBedMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe6dad4, roughness: 0.88 })
    );
    const duvetMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd96886, roughness: 0.86 })
    );
    const duvetAccentMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf4a5b8, roughness: 0.82 })
    );
    const linenWhiteMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfdfaf7, roughness: 0.82 })
    );

    // Bed Wooden Legs + Platform Frame
    [
      [-8.2, -22.0],
      [-5.1, -22.0],
      [-8.2, -18.4],
      [-5.1, -18.4],
    ].forEach(([lx, lz]) => addBox(0.14, 0.22, 0.14, lx, 0.11, lz, oakMat));
    const bedFrame = addBox(3.42, 0.26, 3.84, -6.65, 0.33, -20.2, darkWoodMat);
    bedFrame.userData = bedInteractData;
    clickableMeshes.push(bedFrame);

    // Tall Upholstered Tufted Headboard (height max 1.44m -> clear under fb_img2 at y=2.58m)
    addBox(0.18, 1.24, 3.74, -8.32, 0.82, -20.2, darkWoodMat);
    for (let hi = 0; hi < 5; hi++) {
      const pz = -21.68 + hi * 0.74;
      addBox(0.12, 1.05, 0.68, -8.18, 0.86, pz, velvetBedMat);
    }

    // Thick Plush Mattress (top surface at y = 0.74m)
    const mattress = addBox(3.18, 0.3, 3.58, -6.62, 0.59, -20.2, linenWhiteMat);
    mattress.userData = bedInteractData;
    clickableMeshes.push(mattress);

    // Crisp Folded White Top Sheet + Layered Quilted Pink Duvet with Side Drapes
    const topSheet = addBox(2.96, 0.06, 3.52, -6.48, 0.75, -20.2, linenWhiteMat);
    topSheet.userData = bedInteractData;
    clickableMeshes.push(topSheet);

    const duvetMain = addBox(2.42, 0.14, 3.6, -6.16, 0.78, -20.2, duvetMat);
    duvetMain.userData = bedInteractData;
    clickableMeshes.push(duvetMain);

    // Drape overhangs on front & sides of duvet for realistic look
    addBox(0.08, 0.28, 3.62, -4.96, 0.68, -20.2, duvetMat);
    addBox(2.42, 0.24, 0.08, -6.16, 0.69, -18.38, duvetMat);
    addBox(2.42, 0.24, 0.08, -6.16, 0.69, -22.02, duvetMat);
    // Decorative foot runner throw
    addBox(0.76, 0.16, 3.64, -5.42, 0.79, -20.2, duvetAccentMat);

    // Fluffy Sleeping Pillows + Accent Throw Cushions
    const pillowGeo = track(new THREE.BoxGeometry(0.68, 0.19, 1.22));
    const p1 = new THREE.Mesh(pillowGeo, linenWhiteMat);
    p1.position.set(-7.66, 0.84, -19.35);
    p1.rotation.z = -0.14;
    p1.castShadow = true;
    p1.userData = bedInteractData;
    scene.add(p1);
    clickableMeshes.push(p1);

    const p2 = new THREE.Mesh(pillowGeo, linenWhiteMat);
    p2.position.set(-7.66, 0.84, -21.05);
    p2.rotation.z = -0.14;
    p2.castShadow = true;
    p2.userData = bedInteractData;
    scene.add(p2);
    clickableMeshes.push(p2);

    [-19.35, -21.05].forEach((cz) => {
      const cushion = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.32, 0.34, 0.56)),
        duvetAccentMat
      );
      cushion.position.set(-7.28, 0.94, cz);
      cushion.rotation.z = -0.35;
      cushion.castShadow = true;
      cushion.userData = bedInteractData;
      scene.add(cushion);
      clickableMeshes.push(cushion);
    });

    // Nightstand + Interactive Warm Table Lamp
    const lampInteractData = { interact: { kind: "lamp" as const } };
    addBox(1.1, 0.65, 1.1, -7.7, 0.325, -17.35, darkWoodMat);
    const bedsideBase = addBox(0.22, 0.35, 0.22, -7.7, 0.82, -17.35, trimGoldMat);
    bedsideBase.userData = lampInteractData;
    clickableMeshes.push(bedsideBase);
    const lampShadeMat = track(new THREE.MeshBasicMaterial({ color: 0xffdfab }));
    const lampShade = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.34, 0.36, 16)),
      lampShadeMat
    );
    lampShade.position.set(-7.7, 1.14, -17.35);
    lampShade.userData = lampInteractData;
    scene.add(lampShade);
    clickableMeshes.push(lampShade);
    const bedsideLampLight = new THREE.PointLight(0xffcb80, 1.9, 10, 1.6);
    bedsideLampLight.position.set(-7.3, 1.45, -17.35);
    scene.add(bedsideLampLight);

    // Standing Corner Floor Lamp (Interactive toggle) in South-West Bedroom corner (X = -7.65, Z = -13.15)
    const floorPole = addBox(0.08, 1.78, 0.08, -7.65, 0.89, -13.15, trimGoldMat);
    floorPole.userData = lampInteractData;
    clickableMeshes.push(floorPole);
    addBox(0.42, 0.06, 0.42, -7.65, 0.03, -13.15, darkWoodMat);
    const floorShade = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.36, 0.38, 16)),
      lampShadeMat
    );
    floorShade.position.set(-7.65, 1.88, -13.15);
    floorShade.userData = lampInteractData;
    scene.add(floorShade);
    clickableMeshes.push(floorShade);
    const floorLampLight = new THREE.PointLight(0xffd6a3, 1.85, 12, 1.5);
    floorLampLight.position.set(-7.35, 2.0, -13.45);
    scene.add(floorLampLight);

    // --- GIRL COSMETICS & MAKEUP VANITY CORNER (X = -6.85, Z = -27.18 — clear of framed photos!) ---
    const vanityCreamMat = track(new THREE.MeshStandardMaterial({ color: 0xfdf5f7, roughness: 0.45 }));
    const vanityPinkMat = track(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }));
    const lipstickMat = track(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32 }));
    const perfumeMat = track(new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.18, metalness: 0.15 }));
    const powderMat = track(new THREE.MeshStandardMaterial({ color: 0xf5d0ba, roughness: 0.5 }));
    // Vanity Table + Drawers + Cushioned Stool
    addBox(2.2, 0.08, 0.92, -6.85, 0.82, -27.18, vanityCreamMat);
    addBox(0.54, 0.78, 0.84, -7.64, 0.39, -27.18, vanityCreamMat);
    addBox(0.54, 0.78, 0.84, -6.06, 0.39, -27.18, vanityCreamMat);
    addBox(0.42, 0.18, 0.04, -7.64, 0.56, -26.74, trimGoldMat);
    addBox(0.42, 0.18, 0.04, -6.06, 0.56, -26.74, trimGoldMat);
    // Vanity Cushioned Pink Stool
    const stoolCushion = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18)),
      vanityPinkMat
    );
    stoolCushion.position.set(-6.85, 0.48, -26.32);
    scene.add(stoolCushion);
    addBox(0.08, 0.42, 0.08, -6.85, 0.21, -26.32, trimGoldMat);
    // Round Illuminated Makeup Mirror (clickable lamp toggle too!)
    const mirrorRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.46, 0.036, 12, 28)),
      lampShadeMat
    );
    mirrorRing.position.set(-6.85, 1.48, -27.52);
    mirrorRing.userData = lampInteractData;
    scene.add(mirrorRing);
    clickableMeshes.push(mirrorRing);
    const mirrorGlass = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.43, 24)),
      dayGlassMat
    );
    mirrorGlass.position.set(-6.85, 1.48, -27.51);
    mirrorGlass.userData = lampInteractData;
    scene.add(mirrorGlass);
    clickableMeshes.push(mirrorGlass);
    addBox(0.14, 0.24, 0.08, -6.85, 0.96, -27.52, trimGoldMat);
    // Cosmetics on Vanity Top: Lipsticks, Perfume Bottle, Brush Holder + Brushes, Compact Powder Palette, Skincare Jars
    [-7.38, -7.28, -7.18].forEach((lx, lIdx) => {
      const tube = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 10)),
        trimGoldMat
      );
      tube.position.set(lx, 0.905, -27.08);
      scene.add(tube);
      const tip = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.015, 0.021, 0.045, 10)),
        lIdx === 1 ? vanityPinkMat : lipstickMat
      );
      tip.position.set(lx, 0.965, -27.08);
      scene.add(tip);
    });
    // Pink Glass Perfume Bottle + Gold Cap
    addBox(0.14, 0.16, 0.1, -6.42, 0.94, -27.14, perfumeMat);
    addBox(0.06, 0.06, 0.06, -6.42, 1.05, -27.14, trimGoldMat);
    // Eyeshadow / Blush Compact Palette + Skincare Cream Jar
    addBox(0.24, 0.03, 0.18, -6.85, 0.875, -26.98, lipstickMat);
    addBox(0.18, 0.035, 0.12, -6.85, 0.88, -26.98, powderMat);
    const creamJar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12)),
      vanityCreamMat
    );
    creamJar.position.set(-6.15, 0.9, -27.02);
    scene.add(creamJar);
    const brushCup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.05, 0.13, 12)),
      vanityPinkMat
    );
    brushCup.position.set(-7.52, 0.925, -27.28);
    scene.add(brushCup);
    [-0.02, 0, 0.02].forEach((bx) => {
      addBox(0.014, 0.14, 0.014, -7.52 + bx, 1.02, -27.28, darkWoodMat);
    });

    // Interactive Lounge Sofa + Cake Coffee Table + 2 Plush Sittable Armchairs Beside Cake
    const sofaMat = track(
      new THREE.MeshStandardMaterial({ color: 0x8c2341, roughness: 0.85 })
    );
    const sofaInteractData = {
      interact: {
        kind: "chair" as const,
        seatPos: [0, 1.24, -19.9] as [number, number, number],
        seatYaw: 0,
        seatPitch: -0.06,
      },
    };
    const sofaSeat = addBox(3.4, 0.52, 1.25, 0, 0.26, -19.9, sofaMat);
    const sofaBack = addBox(3.4, 0.65, 0.32, 0, 0.72, -19.42, sofaMat);
    const sofaArmL = addBox(0.28, 0.72, 1.25, -1.65, 0.42, -19.9, sofaMat);
    const sofaArmR = addBox(0.28, 0.72, 1.25, 1.65, 0.42, -19.9, sofaMat);
    [sofaSeat, sofaBack, sofaArmL, sofaArmR].forEach((m) => {
      m.userData = sofaInteractData;
      clickableMeshes.push(m);
    });
    // Decorative pillows on sofa
    addBox(0.45, 0.38, 0.18, -1.1, 0.68, -19.68, duvetAccentMat);
    addBox(0.45, 0.38, 0.18, 1.1, 0.68, -19.68, balloonMats[1]);

    // 2 Plush Velvet Accent Chairs beside the Birthday Cake Table (Sittable!)
    const cakeChairMat = track(
      new THREE.MeshStandardMaterial({ color: 0xb83b64, roughness: 0.76 })
    );
    const cakeCushionMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf7b2c6, roughness: 0.78 })
    );
    const addCakeArmchair = (
      cx: number,
      cz: number,
      rotY: number,
      seatYaw: number
    ) => {
      const chInteract = {
        interact: {
          kind: "chair" as const,
          seatPos: [cx, 1.22, cz] as [number, number, number],
          seatYaw,
          seatPitch: -0.1,
        },
      };
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = rotY;
      scene.add(cg);

      [
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ].forEach(([lx, lz]) => addBox(0.08, 0.3, 0.08, lx, 0.15, lz, darkWoodMat, cg));

      const seat = addBox(0.84, 0.2, 0.82, 0, 0.4, 0, cakeChairMat, cg);
      const cushion = addBox(0.7, 0.1, 0.68, 0, 0.52, 0.04, cakeCushionMat, cg);
      const back = addBox(0.84, 0.62, 0.16, 0, 0.78, -0.34, cakeChairMat, cg);
      const armL = addBox(0.12, 0.32, 0.78, -0.38, 0.62, 0, cakeChairMat, cg);
      const armR = addBox(0.12, 0.32, 0.78, 0.38, 0.62, 0, cakeChairMat, cg);
      const hit = addBox(0.95, 1.1, 0.95, 0, 0.56, 0, invisibleHitMat, cg);
      [seat, cushion, back, armL, armR, hit].forEach((m) => {
        m.userData = chInteract;
        clickableMeshes.push(m);
      });
    };
    addCakeArmchair(-1.85, -22.9, Math.PI * 0.65, -Math.PI * 0.35);
    addCakeArmchair(1.85, -22.9, -Math.PI * 0.65, Math.PI * 0.35);

    addBox(2.05, 0.08, 1.35, 0, 0.56, -22.9, oakMat);
    addBox(0.12, 0.54, 0.12, -0.82, 0.27, -23.4, darkWoodMat);
    addBox(0.12, 0.54, 0.12, 0.82, 0.27, -23.4, darkWoodMat);
    addBox(0.12, 0.54, 0.12, -0.82, 0.27, -22.4, darkWoodMat);
    addBox(0.12, 0.54, 0.12, 0.82, 0.27, -22.4, darkWoodMat);

    // --- LARGE REALISTIC INTERACTIVE BIRTHDAY CAKE (NO PAPER PLAQUE, SCALE 1.55x) ---
    const cakeInteractData = { interact: { kind: "cake" as const } };
    const cakeGroup = new THREE.Group();
    cakeGroup.position.set(0, 0.6, -22.9);
    cakeGroup.scale.setScalar(1.55);
    scene.add(cakeGroup);

    // Gold Cake Stand Pedestal
    const standPlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.54, 0.5, 0.05, 24)),
      trimGoldMat
    );
    standPlate.position.y = 0.08;
    standPlate.userData = cakeInteractData;
    cakeGroup.add(standPlate);
    clickableMeshes.push(standPlate);

    const standStem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.24, 0.1, 16)),
      trimGoldMat
    );
    standStem.position.y = 0.03;
    cakeGroup.add(standStem);

    // Tier 1 (Vanilla Cream) + Tier 2 (Pastel Strawberry Pink) + Berry Frosting Crown
    const tier1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.43, 0.44, 0.24, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0xfff3e6, roughness: 0.55 }))
    );
    tier1.position.y = 0.22;
    tier1.userData = cakeInteractData;
    cakeGroup.add(tier1);
    clickableMeshes.push(tier1);

    const tier2 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.3, 0.31, 0.2, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0xffbfd3, roughness: 0.5 }))
    );
    tier2.position.y = 0.44;
    tier2.userData = cakeInteractData;
    cakeGroup.add(tier2);
    clickableMeshes.push(tier2);

    const frostingTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.315, 0.315, 0.04, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }))
    );
    frostingTop.position.y = 0.55;
    frostingTop.userData = cakeInteractData;
    cakeGroup.add(frostingTop);
    clickableMeshes.push(frostingTop);

    // Frosting Pearls around Tier 1 + Strawberry Toppings around Tier 2
    for (let pi = 0; pi < 14; pi++) {
      const ang = (pi / 14) * Math.PI * 2;
      const pearl = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.035, 8, 8)),
        balloonMats[pi % 2 === 0 ? 0 : 1]
      );
      pearl.position.set(Math.cos(ang) * 0.43, 0.12, Math.sin(ang) * 0.43);
      cakeGroup.add(pearl);
    }
    const berryMat = track(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }));
    for (let si = 0; si < 8; si++) {
      const ang = (si / 8) * Math.PI * 2;
      const berry = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), berryMat);
      berry.position.set(Math.cos(ang) * 0.23, 0.59, Math.sin(ang) * 0.23);
      cakeGroup.add(berry);
    }

    // Birthday Candles + Animated Flames + Blow-out Particles
    const candleFlames: THREE.Mesh[] = [];
    const candleOffsets: Array<[number, number, number]> = [
      [-0.14, 0.57, 0.06],
      [-0.07, 0.57, 0.12],
      [0.0, 0.57, 0.14],
      [0.07, 0.57, 0.12],
      [0.14, 0.57, 0.06],
    ];
    candleOffsets.forEach(([cx, cy, cz], ci) => {
      const stick = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8)),
        balloonMats[ci % balloonMats.length]
      );
      stick.position.set(cx, cy + 0.08, cz);
      stick.userData = cakeInteractData;
      cakeGroup.add(stick);
      clickableMeshes.push(stick);

      const flame = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.026, 8, 8)),
        track(new THREE.MeshBasicMaterial({ color: 0xffd166 }))
      );
      flame.position.set(cx, cy + 0.19, cz);
      flame.scale.set(0.8, 1.45, 0.8);
      cakeGroup.add(flame);
      candleFlames.push(flame);
    });

    const cakeLight = new THREE.PointLight(0xffcb77, 1.35, 6.5, 1.7);
    cakeLight.position.set(0, 1.78, -22.9);
    scene.add(cakeLight);

    // Hitbox covering the larger cake nicely for easy click/tap to blow candles
    const cakeHitbox = addBox(1.2, 1.05, 1.2, 0, 0.52, 0, invisibleHitMat, cakeGroup);
    cakeHitbox.userData = cakeInteractData;
    clickableMeshes.push(cakeHitbox);

    // Blow-out smoke wisps + confetti particle pool
    const blowParticles: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
    }> = [];
    const smokeMat = track(
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.75 })
    );
    let lastHandledBlowTs = 0;
    const spawnBlowParticles = () => {
      for (let i = 0; i < 30; i++) {
        const isSmoke = i < 12;
        const mat = isSmoke
          ? smokeMat
          : balloonMats[i % balloonMats.length];
        const geo = isSmoke
          ? track(new THREE.SphereGeometry(0.04, 6, 6))
          : track(new THREE.BoxGeometry(0.04, 0.04, 0.012));
        const pm = new THREE.Mesh(geo, mat);
        pm.position.set(
          (Math.random() - 0.5) * 0.42,
          1.76 + Math.random() * 0.1,
          -22.9 + (Math.random() - 0.5) * 0.34
        );
        scene.add(pm);
        blowParticles.push({
          mesh: pm,
          vx: (Math.random() - 0.5) * (isSmoke ? 0.35 : 1.7),
          vy: isSmoke ? 0.75 + Math.random() * 0.5 : 1.5 + Math.random() * 1.4,
          vz: (Math.random() - 0.5) * (isSmoke ? 0.35 : 1.7),
          life: 0,
          maxLife: isSmoke ? 1.45 : 1.9,
        });
      }
    };

    const spawnSurpriseConfetti = () => {
      const origins: Array<[number, number, number]> = [
        [-2.2, 2.5, -14.2],
        [2.2, 2.5, -14.2],
        [0, 2.6, -21.8],
      ];
      const confettiGeo = track(new THREE.BoxGeometry(0.065, 0.04, 0.012));
      for (const [ox, oy, oz] of origins) {
        for (let i = 0; i < 24; i++) {
          const pm = new THREE.Mesh(confettiGeo, balloonMats[i % balloonMats.length]);
          pm.position.set(
            ox + (Math.random() - 0.5) * 0.5,
            oy + Math.random() * 0.3,
            oz + (Math.random() - 0.5) * 0.5
          );
          scene.add(pm);
          blowParticles.push({
            mesh: pm,
            vx: (Math.random() - 0.5) * 3.4,
            vy: 1.4 + Math.random() * 2.2,
            vz: (Math.random() - 0.5) * 3.2,
            life: 0,
            maxLife: 2.5 + Math.random() * 0.9,
          });
        }
      }
    };

    // --- INTERACTIVE HINGED DOUBLE-DOOR WARDROBE (CLICKABLE GIFT, COSMETIC BAG & OUTFITS INSIDE) ---
    const wardInteractData = { interact: { kind: "wardrobe" as const } };
    const wardGiftData = { interact: { kind: "wardrobe-item" as const, item: "gift" as const } };
    const wardBagData = { interact: { kind: "wardrobe-item" as const, item: "bag" as const } };
    const wardDressData = { interact: { kind: "wardrobe-item" as const, item: "dress" as const } };

    // Open cabinet shell (back, left side, right side, top, bottom, center shelf, hanging bar)
    addBox(0.1, 2.75, 2.7, 8.25, 1.375, -14.6, darkWoodMat); // back
    addBox(1.35, 2.75, 0.1, 7.58, 1.375, -13.3, darkWoodMat); // north side
    addBox(1.35, 2.75, 0.1, 7.58, 1.375, -15.9, darkWoodMat); // south side
    addBox(1.4, 0.12, 2.7, 7.6, 2.7, -14.6, darkWoodMat); // top
    addBox(1.4, 0.14, 2.7, 7.6, 0.07, -14.6, darkWoodMat); // bottom
    addBox(1.2, 0.06, 2.48, 7.62, 2.08, -14.6, oakMat); // upper shelf
    addBox(1.2, 0.06, 2.48, 7.62, 0.72, -14.6, oakMat); // lower shelf

    // Hanging rod & interactive pastel party dresses inside
    addBox(0.06, 0.06, 2.44, 7.58, 1.94, -14.6, trimGoldMat);
    const wardDressMeshes: THREE.Mesh[] = [];
    [-15.45, -15.1, -14.75, -14.4, -14.05, -13.7].forEach((hz, hi) => {
      const dm = addBox(0.38, 0.88, 0.16, 7.58, 1.45, hz, balloonMats[hi % balloonMats.length]);
      dm.userData = wardDressData;
      clickableMeshes.push(dm);
      wardDressMeshes.push(dm);
    });

    // Clickable Gift Boxes on upper shelf inside wardrobe
    const wgBox = addBox(0.42, 0.36, 0.42, 7.58, 2.29, -15.2, vanityPinkMat);
    wgBox.userData = wardGiftData;
    clickableMeshes.push(wgBox);
    addBox(0.45, 0.38, 0.07, 7.58, 2.29, -15.2, trimGoldMat);
    addBox(0.07, 0.38, 0.45, 7.58, 2.29, -15.2, trimGoldMat);
    const wgHatBox = addBox(0.52, 0.24, 0.66, 7.58, 2.23, -14.0, linenWhiteMat);
    wgHatBox.userData = wardGiftData;
    clickableMeshes.push(wgHatBox);

    // Clickable Chic Handbag, Shoe Pair & Cosmetic Pouch on lower shelf & floor
    const bagMesh = addBox(0.28, 0.3, 0.42, 7.55, 0.9, -15.05, lipstickMat);
    bagMesh.userData = wardBagData;
    clickableMeshes.push(bagMesh);
    addBox(0.05, 0.14, 0.26, 7.55, 1.09, -15.05, trimGoldMat);
    const pouchMesh = addBox(0.32, 0.18, 0.44, 7.55, 0.84, -14.05, perfumeMat);
    pouchMesh.userData = wardBagData;
    clickableMeshes.push(pouchMesh);
    // Cute pastel heels on wardrobe bottom floor
    addBox(0.26, 0.16, 0.16, 7.5, 0.22, -15.1, vanityPinkMat);
    addBox(0.26, 0.16, 0.16, 7.5, 0.22, -14.8, vanityPinkMat);

    // Interior wardrobe sparkle burst helper
    const spawnWardrobeSparkles = () => {
      for (let i = 0; i < 20; i++) {
        const sp = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.04, 0.04, 0.012)),
          balloonMats[i % balloonMats.length]
        );
        sp.position.set(
          7.25 + (Math.random() - 0.5) * 0.45,
          1.25 + Math.random() * 1.1,
          -14.6 + (Math.random() - 0.5) * 1.6
        );
        scene.add(sp);
        blowParticles.push({
          mesh: sp,
          vx: -0.6 - Math.random() * 0.9,
          vy: 0.7 + Math.random() * 0.9,
          vz: (Math.random() - 0.5) * 1.2,
          life: 0,
          maxLife: 1.5,
        });
      }
    };
    let lastHandledWardBurstTs = 0;

    // Hinged Left Door (hinge at Z = -13.35, swings toward +Z/open)
    const wardLeftPivot = new THREE.Group();
    wardLeftPivot.position.set(6.9, 0, -13.34);
    scene.add(wardLeftPivot);
    const wardLeftPanel = addBox(0.08, 2.52, 1.24, 0, 1.38, -0.63, oakMat, wardLeftPivot);
    wardLeftPanel.userData = wardInteractData;
    clickableMeshes.push(wardLeftPanel);
    const wardLeftHandle = addBox(0.08, 0.36, 0.05, -0.05, 1.38, -1.14, trimGoldMat, wardLeftPivot);
    wardLeftHandle.userData = wardInteractData;
    clickableMeshes.push(wardLeftHandle);

    // Hinged Right Door (hinge at Z = -15.86, swings toward -Z/open)
    const wardRightPivot = new THREE.Group();
    wardRightPivot.position.set(6.9, 0, -15.86);
    scene.add(wardRightPivot);
    const wardRightPanel = addBox(0.08, 2.52, 1.24, 0, 1.38, 0.63, oakMat, wardRightPivot);
    wardRightPanel.userData = wardInteractData;
    clickableMeshes.push(wardRightPanel);
    const wardRightHandle = addBox(0.08, 0.36, 0.05, -0.05, 1.38, 1.14, trimGoldMat, wardRightPivot);
    wardRightHandle.userData = wardInteractData;
    clickableMeshes.push(wardRightHandle);

    // --- 4. SMART TV (STARTS OFF, EXACT ASPECT RATIO SO NEVER SQUISHED/"GEMPENG") ---
    addBox(3.5, 0.62, 0.9, 0, 0.31, -27.25, darkWoodMat);
    const tvInteractData = { interact: { kind: "tv" as const } };
    const tvFrame = addBox(
      3.1,
      1.85,
      0.14,
      TV_3D_POS.x,
      TV_3D_POS.y,
      TV_3D_POS.z,
      track(new THREE.MeshStandardMaterial({ color: 0x111019, roughness: 0.4 }))
    );
    tvFrame.userData = tvInteractData;
    clickableMeshes.push(tvFrame);

    // Matte-black pillarbox backing inside the TV frame
    const tvBacking = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.86, 1.62)),
      track(new THREE.MeshBasicMaterial({ color: 0x050508 }))
    );
    tvBacking.position.set(TV_3D_POS.x, TV_3D_POS.y, TV_3D_POS.z + 0.076);
    tvBacking.userData = tvInteractData;
    scene.add(tvBacking);
    clickableMeshes.push(tvBacking);

    const tvScreenMat = track(
      new THREE.MeshBasicMaterial({ map: offScreenTex, color: 0xffffff, toneMapped: false })
    );
    const tvScreenMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.86, 1.62)),
      tvScreenMat
    );
    tvScreenMesh.position.set(TV_3D_POS.x, TV_3D_POS.y, TV_3D_POS.z + 0.082);
    tvScreenMesh.userData = tvInteractData;
    scene.add(tvScreenMesh);
    clickableMeshes.push(tvScreenMesh);

    // --- 5. GAMING PC DESK + ERGONOMIC GAMING CHAIR + TEMPERED-GLASS RGB PC TOWER ---
    const gamingCarbonMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1b1e2a, roughness: 0.45, metalness: 0.25 })
    );
    const steelLegMat = track(
      new THREE.MeshStandardMaterial({ color: 0x11131d, roughness: 0.38, metalness: 0.65 })
    );
    const rgbNeonPinkMat = track(
      new THREE.MeshBasicMaterial({ color: 0xff5c9a })
    );
    const rgbNeonCyanMat = track(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );

    // Beveled Carbon Gaming Tabletop + Steel Frames + Rear Neon LED Strip
    addBox(2.0, 0.07, 3.85, 7.15, 0.78, -22.4, gamingCarbonMat);
    addBox(0.06, 0.025, 3.76, 8.12, 0.825, -22.4, rgbNeonPinkMat);
    addBox(0.1, 0.75, 0.14, 7.85, 0.375, -20.6, steelLegMat);
    addBox(0.1, 0.75, 0.14, 7.85, 0.375, -24.2, steelLegMat);
    addBox(0.1, 0.75, 0.14, 6.28, 0.375, -20.6, steelLegMat);
    addBox(0.1, 0.75, 0.14, 6.28, 0.375, -24.2, steelLegMat);
    addBox(1.56, 0.08, 0.08, 7.06, 0.12, -20.6, steelLegMat);
    addBox(1.56, 0.08, 0.08, 7.06, 0.12, -24.2, steelLegMat);
    addBox(0.08, 0.08, 3.6, 7.85, 0.56, -22.4, steelLegMat);

    // Ergonomic Racing Gaming Chair (5-star wheelbase, bolstered black/pink cushions, neck/lumbar pillows, sittable!)
    const gChairBaseMat = track(
      new THREE.MeshStandardMaterial({ color: 0x161822, roughness: 0.55 })
    );
    const gChairAccentMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.52 })
    );
    const gChromeMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd4dbe6, roughness: 0.2, metalness: 0.85 })
    );
    const gChairInteract = {
      interact: {
        kind: "chair" as const,
        seatPos: [5.48, 1.36, -22.8] as [number, number, number],
        seatYaw: -Math.PI / 2,
        seatPitch: -0.04,
      },
    };
    const gChairGroup = new THREE.Group();
    gChairGroup.position.set(5.48, 0, -22.8);
    scene.add(gChairGroup);

    // 5-star caster wheelbase + chrome piston
    for (let si = 0; si < 5; si++) {
      const ang = (si / 5) * Math.PI * 2;
      const spoke = addBox(0.38, 0.04, 0.06, Math.cos(ang) * 0.18, 0.06, Math.sin(ang) * 0.18, steelLegMat, gChairGroup);
      spoke.rotation.y = -ang;
      const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.035, 8)), steelLegMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(Math.cos(ang) * 0.34, 0.035, Math.sin(ang) * 0.34);
      gChairGroup.add(wheel);
    }
    const piston = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 10)), gChromeMat);
    piston.position.y = 0.27;
    gChairGroup.add(piston);

    // Seat + Racing Side Bolsters + Twin Armrests
    const gSeat = addBox(0.66, 0.11, 0.64, 0, 0.5, 0, gChairBaseMat, gChairGroup);
    addBox(0.64, 0.13, 0.08, 0, 0.52, -0.31, gChairAccentMat, gChairGroup);
    addBox(0.64, 0.13, 0.08, 0, 0.52, 0.31, gChairAccentMat, gChairGroup);
    [-0.36, 0.36].forEach((az) => {
      addBox(0.05, 0.2, 0.05, 0.02, 0.61, az, steelLegMat, gChairGroup);
      addBox(0.32, 0.045, 0.085, 0.05, 0.72, az, gChairBaseMat, gChairGroup);
    });

    // Tall Contoured Racing Backrest + Pink Stripes + Neck & Lumbar Cushions
    const gBack = addBox(0.11, 0.94, 0.56, -0.31, 0.98, 0, gChairBaseMat, gChairGroup);
    addBox(0.12, 0.88, 0.08, -0.3, 0.99, -0.27, gChairAccentMat, gChairGroup);
    addBox(0.12, 0.88, 0.08, -0.3, 0.99, 0.27, gChairAccentMat, gChairGroup);
    addBox(0.13, 0.16, 0.3, -0.25, 1.4, 0, gChairAccentMat, gChairGroup);
    addBox(0.08, 0.16, 0.26, -0.23, 1.32, 0, gChairAccentMat, gChairGroup); // neck pillow
    addBox(0.08, 0.15, 0.34, -0.22, 0.68, 0, gChairAccentMat, gChairGroup); // lumbar pillow
    const gChairHit = addBox(0.86, 1.48, 0.86, -0.05, 0.76, 0, invisibleHitMat, gChairGroup);
    [gSeat, gBack, gChairHit].forEach((m) => {
      m.userData = gChairInteract;
      clickableMeshes.push(m);
    });

    // Gaming Monitor with V-Stand + Pink Rear Bias Glow
    const pcInteractData = { interact: { kind: "pc" as const } };
    const darkMetalMat = track(
      new THREE.MeshStandardMaterial({ color: 0x141724, roughness: 0.35, metalness: 0.58 })
    );
    addBox(0.1, 0.34, 0.14, 7.45, 0.96, -22.8, darkMetalMat);
    addBox(0.28, 0.025, 0.56, 7.36, 0.825, -22.8, steelLegMat);
    const pcBezel = addBox(0.08, 0.92, 1.62, 7.35, 1.44, -22.8, darkMetalMat);
    pcBezel.userData = pcInteractData;
    clickableMeshes.push(pcBezel);
    addBox(0.02, 0.64, 1.24, 7.4, 1.44, -22.8, rgbNeonPinkMat);

    const pcScreenMat = track(
      new THREE.MeshBasicMaterial({ map: offScreenTex, toneMapped: false })
    );
    const pcBacking = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.5, 0.84)),
      track(new THREE.MeshBasicMaterial({ color: 0x05060a }))
    );
    pcBacking.position.set(PC_3D_POS.x - 0.005, PC_3D_POS.y, PC_3D_POS.z);
    pcBacking.rotation.y = -Math.PI / 2;
    pcBacking.userData = pcInteractData;
    scene.add(pcBacking);

    const pcScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.5, 0.84)),
      pcScreenMat
    );
    pcScreen.position.set(PC_3D_POS.x - 0.012, PC_3D_POS.y, PC_3D_POS.z);
    pcScreen.rotation.y = -Math.PI / 2;
    pcScreen.userData = pcInteractData;
    scene.add(pcScreen);
    clickableMeshes.push(pcScreen);

    // Tempered-Glass RGB Gaming PC Tower with Visible Interior + Spinning Cooling Fans
    const pcCaseGroup = new THREE.Group();
    pcCaseGroup.position.set(7.28, 1.15, -23.92);
    scene.add(pcCaseGroup);
    const pcChassis = addBox(0.56, 0.68, 0.34, 0, 0, 0, darkMetalMat, pcCaseGroup);
    const glassPanelMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1b2436,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.65,
      })
    );
    const glassSide = addBox(0.48, 0.56, 0.02, 0, 0, 0.175, glassPanelMat, pcCaseGroup);
    const rgbStripMat = track(new THREE.MeshBasicMaterial({ color: 0xff5c9a }));
    const rgbStrip = addBox(0.03, 0.62, 0.3, -0.285, 0, 0, rgbStripMat, pcCaseGroup);

    // Spinning RGB Cooling Fans + AIO & GPU glow inside case
    const pcFanMeshes: THREE.Mesh[] = [];
    const fanBladeMat = track(new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    [0.18, 0, -0.18].forEach((fy, fi) => {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.068, 0.012, 8, 18)),
        fi % 2 === 0 ? rgbNeonPinkMat : rgbNeonCyanMat
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(-0.22, fy, 0.02);
      pcCaseGroup.add(ring);

      const blade = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.01, 0.1, 0.022)),
        fanBladeMat
      );
      blade.position.set(-0.22, fy, 0.02);
      pcCaseGroup.add(blade);
      pcFanMeshes.push(blade);
    });
    // GPU side RGB strip + AIO pump circle
    addBox(0.28, 0.035, 0.03, 0.02, -0.06, 0.13, rgbNeonPinkMat, pcCaseGroup);
    addBox(0.08, 0.08, 0.03, 0.04, 0.1, 0.13, rgbNeonCyanMat, pcCaseGroup);
    [pcChassis, glassSide, rgbStrip].forEach((m) => {
      m.userData = pcInteractData;
      clickableMeshes.push(m);
    });

    // XXL RGB Desk Pad + Illuminated Mechanical Keyboard + Gaming Mouse
    addBox(0.54, 0.012, 1.56, 6.66, 0.822, -22.66, darkMetalMat);
    addBox(0.55, 0.008, 1.57, 6.66, 0.819, -22.66, rgbNeonPinkMat);
    const kb = addBox(0.26, 0.032, 0.84, 6.65, 0.842, -22.84, darkMetalMat);
    kb.userData = pcInteractData;
    clickableMeshes.push(kb);
    const kbKeyMat = track(new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
    addBox(0.21, 0.036, 0.78, 6.65, 0.846, -22.84, kbKeyMat);
    const gMouse = addBox(0.13, 0.036, 0.085, 6.65, 0.846, -22.12, gChairAccentMat);
    addBox(0.135, 0.012, 0.09, 6.65, 0.832, -22.12, rgbNeonCyanMat);
    gMouse.userData = pcInteractData;
    clickableMeshes.push(gMouse);

    // Compact Gaming Speakers + Pink Gaming Headset Stand
    [-23.62, -21.95].forEach((sz) => {
      addBox(0.14, 0.24, 0.14, 7.22, 0.935, sz, darkMetalMat);
      addBox(0.02, 0.18, 0.09, 7.145, 0.94, sz, rgbNeonPinkMat);
    });
    addBox(0.14, 0.02, 0.14, 7.1, 0.825, -24.16, steelLegMat);
    addBox(0.03, 0.34, 0.03, 7.1, 0.995, -24.16, steelLegMat);
    const headsetBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.09, 0.018, 8, 14, Math.PI)), gChairAccentMat);
    headsetBand.rotation.y = Math.PI / 2;
    headsetBand.position.set(7.1, 1.15, -24.16);
    scene.add(headsetBand);

    const pcHitbox = addBox(1.5, 1.45, 1.9, 7.1, 1.42, -22.9, invisibleHitMat);
    pcHitbox.userData = pcInteractData;
    clickableMeshes.push(pcHitbox);

    // --- 5B. INTERACTIVE 3D PINK SCRAPBOOK RIGHT BESIDE PC ON DESK ---
    const bookInteractData = { interact: { kind: "book" as const } };
    const bookCoverTex = makeBookCoverTexture(track);
    const bookGroup = new THREE.Group();
    bookGroup.position.set(BOOK_3D_POS.x, BOOK_3D_POS.y, BOOK_3D_POS.z);
    bookGroup.rotation.y = -Math.PI / 2 - 0.16;
    scene.add(bookGroup);

    const bookPinkMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf29ab4, roughness: 0.6 })
    );
    const bookBottom = addBox(0.42, 0.018, 0.54, 0, -0.025, 0, bookPinkMat, bookGroup);
    bookBottom.userData = bookInteractData;
    clickableMeshes.push(bookBottom);

    const bookPages = addBox(0.39, 0.046, 0.5, 0.01, 0.005, 0, linenWhiteMat, bookGroup);
    bookPages.userData = bookInteractData;
    clickableMeshes.push(bookPages);

    const bookTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.02, 0.54)),
      [
        bookPinkMat,
        bookPinkMat,
        track(new THREE.MeshStandardMaterial({ map: bookCoverTex, roughness: 0.55 })),
        bookPinkMat,
        bookPinkMat,
        bookPinkMat,
      ]
    );
    bookTop.position.set(0, 0.036, 0);
    bookTop.userData = bookInteractData;
    bookGroup.add(bookTop);
    clickableMeshes.push(bookTop);

    // Pink Spine + Bookmark Ribbon + Easy Click Hitbox
    const bookSpine = addBox(0.03, 0.08, 0.54, -0.21, 0.005, 0, bookPinkMat, bookGroup);
    bookSpine.userData = bookInteractData;
    clickableMeshes.push(bookSpine);
    addBox(0.035, 0.006, 0.14, 0.02, 0.008, 0.31, trimGoldMat, bookGroup);

    const bookHitbox = addBox(0.76, 0.45, 0.86, 0, 0.12, 0, invisibleHitMat, bookGroup);
    bookHitbox.userData = bookInteractData;
    clickableMeshes.push(bookHitbox);

    // Live PC & TV Media Sync (DOM-mounted tiny hidden video nodes keep Chromium/Android decoders at full 30/60fps!)
    const mountVideoNode = (loop: boolean) => {
      const v = document.createElement("video");
      v.loop = loop;
      v.playsInline = true;
      v.preload = "auto";
      v.crossOrigin = "anonymous";
      v.setAttribute("webkit-playsinline", "true");
      v.style.position = "fixed";
      v.style.left = "0";
      v.style.bottom = "0";
      v.style.width = "2px";
      v.style.height = "2px";
      v.style.opacity = "0.005";
      v.style.pointerEvents = "none";
      v.style.zIndex = "-1";
      container.appendChild(v);
      return v;
    };

    const pcVideoEl = mountVideoNode(false);
    let activePcVideoTex: THREE.VideoTexture | null = null;
    let pcLetterScroll = 0;
    let pcLetterMaxScroll = 800;

    const renderPcLetter = () => {
      pcLetterMaxScroll = drawPcLetterCanvas(pcLetterCanvas, pcLetterScroll);
      pcLetterTex.needsUpdate = true;
    };

    const applyPcAspect = (mediaW: number, mediaH: number) => {
      const maxW = 1.5;
      const maxH = 0.84;
      const frameAspect = maxW / maxH;
      if (mediaW > 0 && mediaH > 0) {
        const mediaAspect = mediaW / mediaH;
        if (mediaAspect < frameAspect) {
          pcScreen.scale.set((maxH * mediaAspect) / maxW, 1, 1);
        } else {
          pcScreen.scale.set(1, (maxW / mediaAspect) / maxH, 1);
        }
      } else {
        pcScreen.scale.set(1, 1, 1);
      }
    };

    pcVideoEl.addEventListener("loadedmetadata", () => {
      if (pcModeRef.current === "boot-anim") {
        applyPcAspect(pcVideoEl.videoWidth, pcVideoEl.videoHeight);
      }
    });
    pcVideoEl.addEventListener("ended", () => {
      if (pcModeRef.current === "boot-anim") {
        pcLetterScroll = 0;
        setPcMode("letter");
      }
    });

    const tvVideoEl = mountVideoNode(true);
    let activeTvVideoTex: THREE.VideoTexture | null = null;
    let currentTvLoadedKey = "";
    const texLoader = new THREE.TextureLoader();

    const applyTvAspect = (mediaW: number, mediaH: number) => {
      const maxW = 2.86;
      const maxH = 1.62;
      const frameAspect = maxW / maxH;
      if (mediaW > 0 && mediaH > 0) {
        const mediaAspect = mediaW / mediaH;
        if (mediaAspect < frameAspect) {
          tvScreenMesh.scale.set((maxH * mediaAspect) / maxW, 1, 1);
        } else {
          tvScreenMesh.scale.set(1, (maxW / mediaAspect) / maxH, 1);
        }
      } else {
        tvScreenMesh.scale.set(1, 1, 1);
      }
    };

    tvVideoEl.addEventListener("loadedmetadata", () => {
      if (tvOnRef.current) {
        applyTvAspect(tvVideoEl.videoWidth, tvVideoEl.videoHeight);
      }
    });

    const syncPcVisuals = () => {
      rgbStripMat.color.setHex(pcOnRef.current ? 0xff5c9a : 0x38bdf8);
      kbKeyMat.color.setHex(pcOnRef.current ? 0x67e8f9 : 0xf472b6);

      if (pcModeRef.current !== "boot-anim") {
        pcVideoEl.pause();
        pcScreen.scale.set(1, 1, 1);
        if (activePcVideoTex) {
          activePcVideoTex.dispose();
          activePcVideoTex = null;
        }
        // Resume TV video smoothly if TV is ON while exiting PC playback
        if (tvOnRef.current && tvVideoEl.src && tvVideoEl.paused) {
          tvVideoEl.play().catch(() => {});
        }
      }

      if (pcModeRef.current === "os-select") {
        // Pre-buffer typography video right when user opens PC screen so playback has zero stutter
        if (!pcVideoEl.src.includes("Hajra_typography_motion")) {
          pcVideoEl.src = "/videos/Hajra_typography_motion.mp4";
          pcVideoEl.load();
        }
        pcScreenMat.map = pcOsSelectTex;
        pcScreenMat.needsUpdate = true;
      } else if (pcModeRef.current === "boot-anim") {
        // Pause background TV decoder while playing HD animation on PC so mobile decoder runs cleanly
        if (!tvVideoEl.paused) tvVideoEl.pause();
        if (!pcVideoEl.src.includes("Hajra_typography_motion")) {
          pcVideoEl.src = "/videos/Hajra_typography_motion.mp4";
        }
        pcVideoEl.currentTime = 0;
        pcVideoEl.muted = false;
        pcVideoEl.play().catch(() => {
          pcVideoEl.muted = true;
          pcVideoEl.play().catch(() => {});
        });
        if (pcVideoEl.readyState >= 1) {
          applyPcAspect(pcVideoEl.videoWidth, pcVideoEl.videoHeight);
        }
        if (!activePcVideoTex) {
          const pvTex = new THREE.VideoTexture(pcVideoEl);
          pvTex.colorSpace = THREE.SRGBColorSpace;
          pvTex.minFilter = THREE.LinearFilter;
          pvTex.magFilter = THREE.LinearFilter;
          pvTex.generateMipmaps = false;
          activePcVideoTex = pvTex;
        }
        pcScreenMat.map = activePcVideoTex;
        pcScreenMat.needsUpdate = true;
      } else if (pcModeRef.current === "letter") {
        renderPcLetter();
        pcScreenMat.map = pcLetterTex;
        pcScreenMat.needsUpdate = true;
      } else if (pcOnRef.current) {
        pcScreenMat.map = pcOsSelectTex;
        pcScreenMat.needsUpdate = true;
      } else {
        pcScreenMat.map = offScreenTex;
        pcScreenMat.needsUpdate = true;
      }
    };

    const syncTvVisuals = () => {
      if (!tvOnRef.current) {
        currentTvLoadedKey = "";
        if (activeTvVideoTex) {
          activeTvVideoTex.dispose();
          activeTvVideoTex = null;
        }
        tvVideoEl.pause();
        tvVideoEl.removeAttribute("src");
        tvScreenMesh.scale.set(1, 1, 1);
        tvScreenMat.map = offScreenTex;
        tvScreenMat.needsUpdate = true;
        return;
      }

      const ch = TV_CHANNELS[tvChannelRef.current] ?? TV_CHANNELS[0];
      const nextKey = `${ch.id}_${ch.src}`;
      if (nextKey === currentTvLoadedKey) return;
      currentTvLoadedKey = nextKey;

      if (activeTvVideoTex) {
        activeTvVideoTex.dispose();
        activeTvVideoTex = null;
      }

      if (ch.type === "video") {
        tvVideoEl.src = ch.src;
        tvVideoEl.muted = false;
        tvVideoEl.play().catch(() => {
          tvVideoEl.muted = true;
          tvVideoEl.play().catch(() => {});
        });
        if (tvVideoEl.readyState >= 1) {
          applyTvAspect(tvVideoEl.videoWidth, tvVideoEl.videoHeight);
        }
        const vTex = new THREE.VideoTexture(tvVideoEl);
        vTex.colorSpace = THREE.SRGBColorSpace;
        vTex.minFilter = THREE.LinearFilter;
        vTex.magFilter = THREE.LinearFilter;
        vTex.generateMipmaps = false;
        activeTvVideoTex = vTex;
        tvScreenMat.map = vTex;
        tvScreenMat.needsUpdate = true;
      } else {
        tvVideoEl.pause();
        texLoader.load(ch.src, (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.anisotropy = maxAniso;
          track(loaded);
          if (tvOnRef.current && currentTvLoadedKey === nextKey) {
            const img = loaded.image as { width?: number; height?: number } | undefined;
            applyTvAspect(img?.width || 0, img?.height || 0);
            tvScreenMat.map = loaded;
            tvScreenMat.needsUpdate = true;
          }
        });
      }
    };

    syncPcVisualsRef.current = syncPcVisuals;
    syncTvVisualsRef.current = syncTvVisuals;
    syncPcVisuals();
    syncTvVisuals();

    // --- 6. ALL 19 ORNATE FRAMED GALLERY PHOTOS (WALNUT + STEPPED GOLD MOLDING + MAT + SPOTLIGHT) ---
    const matCreamMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.86 })
    );
    const frameLightBarMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffeacc })
    );
    GALLERY_PHOTOS.forEach((ph, idx) => {
      const group = new THREE.Group();
      group.position.set(ph.pos[0], ph.pos[1], ph.pos[2]);
      group.rotation.y = ph.rotY;
      scene.add(group);

      const photoInteractData = { interact: { kind: "photo" as const, photoIndex: idx } };

      // Stepped Walnut Outer Frame + Brushed Gold Inner Molding + Cream Passe-Partout Mat
      const walnutOuter = addBox(1.56, 1.92, 0.055, 0, 0, 0, darkWoodMat, group);
      walnutOuter.userData = photoInteractData;
      clickableMeshes.push(walnutOuter);

      const frameOuter = addBox(1.42, 1.78, 0.075, 0, 0, 0.01, trimGoldMat, group);
      frameOuter.userData = photoInteractData;
      clickableMeshes.push(frameOuter);

      const innerMat = addBox(1.3, 1.66, 0.085, 0, 0, 0.012, matCreamMaterial, group);
      innerMat.userData = photoInteractData;
      clickableMeshes.push(innerMat);

      const photoMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const photoPlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.14, 1.48)),
        photoMat
      );
      photoPlane.position.set(0, 0, 0.058);
      photoPlane.userData = photoInteractData;
      group.add(photoPlane);
      clickableMeshes.push(photoPlane);

      // Brass Gallery Plaque + Overhead Warm Picture Spotlight Bar
      addBox(0.46, 0.09, 0.03, 0, -0.89, 0.045, trimGoldMat, group);
      addBox(0.56, 0.04, 0.22, 0, 1.06, 0.14, trimGoldMat, group);
      addBox(0.48, 0.02, 0.06, 0, 1.035, 0.21, frameLightBarMat, group);

      texLoader.load(ph.src, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        track(tex);
        photoMat.map = tex;
        photoMat.needsUpdate = true;
      });
    });

    // --- 7. SMOOTH DESKTOP POINTER LOCK (+ DRAG FALLBACK) & MOBILE SILKY TOUCH LOOK ---
    const raycaster = new THREE.Raycaster();
    const domEl = renderer.domElement;
    let dragPointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let totalMove = 0;
    let touchVelYaw = 0;
    let touchVelPitch = 0;
    let lastTouchMoveTs = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!startedRef.current || dragPointerId !== null) return;
      if (modalOpenRef.current && pcModeRef.current === "none") return;
      dragPointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      totalMove = 0;
      touchVelYaw = 0;
      touchVelPitch = 0;
      lastTouchMoveTs = performance.now();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!startedRef.current) return;

      // Scroll handwritten letter cleanly by dragging vertically on PC monitor
      if (pcModeRef.current === "letter" && e.pointerId === dragPointerId) {
        const dy = e.clientY - lastY;
        lastY = e.clientY;
        totalMove += Math.abs(dy);
        pcLetterScroll = clamp(pcLetterScroll - dy * 2.2, 0, pcLetterMaxScroll);
        renderPcLetter();
        return;
      }

      if (modalOpenRef.current || isSleepingRef.current) return;

      // Desktop FPS Pointer Lock: unlimited smooth 360deg rotation with ZERO left-click hold & ZERO edge stutter
      if (document.pointerLockElement === domEl) {
        const mdx = clamp(e.movementX || 0, -140, 140);
        const mdy = clamp(e.movementY || 0, -140, 140);
        playerRef.current.yaw -= mdx * 0.0021;
        playerRef.current.pitch = clamp(
          playerRef.current.pitch - mdy * 0.0017,
          -1.15,
          1.15
        );
        return;
      }

      if (e.pointerId !== dragPointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalMove += Math.hypot(dx, dy);

      // Unlocked desktop drag fallback OR silky mobile touch swipe with gentle inertia
      const isMouse = e.pointerType === "mouse";
      const sensX = isMouse ? 0.0032 : 0.0056;
      const sensY = isMouse ? 0.0026 : 0.0044;
      const dYaw = -dx * sensX;
      const dPitch = -dy * sensY;
      playerRef.current.yaw += dYaw;
      playerRef.current.pitch = clamp(
        playerRef.current.pitch + dPitch,
        -1.15,
        1.15
      );
      if (!isMouse) {
        const nowTs = performance.now();
        const segDt = Math.max(0.008, (nowTs - lastTouchMoveTs) / 1000);
        lastTouchMoveTs = nowTs;
        if (segDt < 0.08) {
          touchVelYaw = clamp(dYaw / segDt, -4.5, 4.5);
          touchVelPitch = clamp(dPitch / segDt, -2.5, 2.5);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== dragPointerId) return;
      dragPointerId = null;

      if (!startedRef.current || totalMove >= 10) return;

      const isLockedDesktop = document.pointerLockElement === domEl;
      let ndc: THREE.Vector2;
      if (isLockedDesktop) {
        ndc = new THREE.Vector2(0, 0);
      } else {
        const rect = domEl.getBoundingClientRect();
        ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
      }
      raycaster.setFromCamera(ndc, camera);

      // Direct 3D Monitor UI Clicking (NO HTML popups!)
      if (pcModeRef.current !== "none") {
        const monHits = raycaster.intersectObjects([pcScreen, pcBacking], false);
        if (monHits.length > 0 && monHits[0].uv) {
          const { x: u, y: v } = monHits[0].uv;
          if (pcModeRef.current === "os-select") {
            // HBD "Mulai" pill button & "Berdiri" pill inside 3D monitor wallpaper
            if (u >= 0.25 && u <= 0.75 && v >= 0.34 && v <= 0.56) {
              setPcMode("boot-anim");
            } else if (u >= 0.38 && u <= 0.62 && v >= 0.21 && v <= 0.335) {
              exitPcView();
            }
          } else if (pcModeRef.current === "letter") {
            // Close X inside monitor top-right
            if (u >= 0.88 && u <= 0.98 && v >= 0.84 && v <= 0.96) {
              exitPcView();
            } else {
              // Tapping anywhere in the lower half scrolls down, upper half scrolls up
              pcLetterScroll = clamp(
                pcLetterScroll + (v < 0.5 ? 160 : -160),
                0,
                pcLetterMaxScroll
              );
              renderPcLetter();
            }
          }
        }
        return;
      }

      let openedModal = false;
      if (!modalOpenRef.current) {
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0 && hits[0].distance < 20) {
          const data = hits[0].object.userData?.interact as
            | InteractTarget
            | undefined;
          if (data) {
            openedModal =
              data.kind === "photo" ||
              data.kind === "gift-box" ||
              data.kind === "book" ||
              data.kind === "pc";
            executeInteract(data);
          }
        }
      }

      // Engage Desktop Pointer Lock on canvas click when no UI modal opened
      if (
        e.pointerType === "mouse" &&
        !isLockedDesktop &&
        !openedModal &&
        !modalOpenRef.current &&
        !isSleepingRef.current
      ) {
        requestDesktopPointerLock();
      }
    };

    // Dedicated Center-Reticle Interact (wired to Mobile Interaksi button)
    triggerCenterInteractRef.current = () => {
      if (!startedRef.current || modalOpenRef.current) return;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].distance < 20) {
        const data = hits[0].object.userData?.interact as InteractTarget | undefined;
        if (data) executeInteract(data);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (pcModeRef.current === "letter") {
        e.preventDefault();
        pcLetterScroll = clamp(pcLetterScroll + e.deltaY * 0.75, 0, pcLetterMaxScroll);
        renderPcLetter();
      }
    };

    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getOptimalPixelRatio());
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    // --- 8. SMOOTH 60FPS ANIMATION LOOP ---
    let rafId = 0;
    let prevTime = performance.now();
    let camY = 1.66;
    let smoothYaw = playerRef.current.yaw;
    let smoothPitch = playerRef.current.pitch;
    let smoothMoveFwd = 0;
    let smoothMoveRight = 0;

    const animate = (now: number) => {
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const tSec = now / 1000;

      // Animate both hinged doors smoothly (only update shadow map when doors move)
      const targetFrontRot = frontDoorOpenRef.current ? -1.62 : 0;
      const frontDiff = targetFrontRot - frontDoorPivot.rotation.y;
      frontDoorPivot.rotation.y += frontDiff * Math.min(1, dt * 7.5);

      const targetBedDoorRot = doorOpenRef.current ? -1.62 : 0;
      const bedDiff = targetBedDoorRot - doorPivot.rotation.y;
      doorPivot.rotation.y += bedDiff * Math.min(1, dt * 7.5);

      if (Math.abs(frontDiff) > 0.005 || Math.abs(bedDiff) > 0.005) {
        renderer.shadowMap.needsUpdate = true;
      }

      // Animate hinged wardrobe doors smoothly
      const targetWardLeft = wardrobeOpenRef.current ? -1.52 : 0;
      const targetWardRight = wardrobeOpenRef.current ? 1.52 : 0;
      wardLeftPivot.rotation.y +=
        (targetWardLeft - wardLeftPivot.rotation.y) * Math.min(1, dt * 6.5);
      wardRightPivot.rotation.y +=
        (targetWardRight - wardRightPivot.rotation.y) * Math.min(1, dt * 6.5);

      // Animate floating birthday balloons & 3D foil letter balloons
      for (const b of balloons) {
        b.group.position.y = b.baseY + Math.sin(tSec * 1.8 + b.phase) * 0.08;
        b.group.rotation.z = Math.sin(tSec * 1.3 + b.phase) * 0.05;
      }
      for (const fb of foilBalloons) {
        fb.group.position.y = fb.baseY + Math.sin(tSec * 1.5 + fb.phase) * 0.028;
      }

      // Animate birthday cake flames + blow-out smoke & confetti particles
      const isCakeLit = cakeLitRef.current;
      candleFlames.forEach((f, idx) => {
        f.visible = isCakeLit;
        if (isCakeLit) {
          const s = 0.85 + 0.22 * Math.sin(tSec * 14 + idx * 1.4);
          f.scale.set(0.8 * s, 1.45 * s, 0.8 * s);
        }
      });
      cakeLight.intensity += ((isCakeLit ? 1.35 : 0) - cakeLight.intensity) * Math.min(1, dt * 10);

      // Interactive bedroom lamps & wardrobe item feedback
      const areLampsOn = lampOnRef.current;
      bedsideLampLight.intensity += ((areLampsOn ? 1.9 : 0) - bedsideLampLight.intensity) * Math.min(1, dt * 10);
      floorLampLight.intensity += ((areLampsOn ? 1.85 : 0) - floorLampLight.intensity) * Math.min(1, dt * 10);
      lampShadeMat.color.setHex(areLampsOn ? 0xffdfab : 0x5c534a);

      if (wardrobeBurstRef.current > lastHandledWardBurstTs) {
        lastHandledWardBurstTs = wardrobeBurstRef.current;
        spawnWardrobeSparkles();
      }
      wardDressMeshes.forEach((dm, idx) => {
        const sway = wardrobeGlowRef.current ? Math.sin(tSec * 4 + idx) * 0.08 : 0;
        dm.rotation.z = sway;
      });

      if (blowTriggerRef.current > lastHandledBlowTs) {
        lastHandledBlowTs = blowTriggerRef.current;
        spawnBlowParticles();
      }
      for (let i = blowParticles.length - 1; i >= 0; i--) {
        const bp = blowParticles[i];
        bp.life += dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        bp.vy -= 1.2 * dt;
        bp.mesh.rotation.x += 4 * dt;
        bp.mesh.rotation.y += 3 * dt;
        const scale = Math.max(0.01, 1 - bp.life / bp.maxLife);
        bp.mesh.scale.setScalar(scale);
        if (bp.life >= bp.maxLife) {
          scene.remove(bp.mesh);
          blowParticles.splice(i, 1);
        }
      }

      // Gently drift daytime clouds across the sky + spin Gaming PC RGB fans
      for (const c of clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 66) c.group.position.x = -66;
      }
      for (const fan of pcFanMeshes) {
        fan.rotation.x += dt * 7.5;
      }

      const p = playerRef.current;

      // Bedroom Entry SURPRISE Celebration! Triggers once on stepping inside bedroom
      if (startedRef.current && !bedroomSurpriseTriggeredRef.current && p.z < -12.35) {
        bedroomSurpriseTriggeredRef.current = true;
        surpriseTriggerRef.current = performance.now();
        soundFx.playCelebrate();
        spawnSurpriseConfetti();
        setShowSurpriseBanner(true);
        window.setTimeout(() => {
          setShowSurpriseBanner(false);
        }, 5500);
      }

      if (pcModeRef.current !== "none") {
        // Smooth cinematic camera glide close to the 3D PC monitor screen (scales nicely on portrait & mobile landscape)
        const distNeeded = camera.aspect < 1.25 ? Math.max(0.86, 0.84 / camera.aspect) : 0.86;
        const targetX = PC_3D_POS.x - distNeeded;
        const targetY = PC_3D_POS.y;
        const targetZ = PC_3D_POS.z;
        const k = Math.min(1, dt * 6.5);
        p.x += (targetX - p.x) * k;
        p.z += (targetZ - p.z) * k;
        camY += (targetY - camY) * k;
        // Shortest angular interpolation to yaw = -Math.PI/2 (facing +X straight at monitor)
        const targetYaw = -Math.PI / 2;
        let diffYaw = targetYaw - p.yaw;
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        p.yaw += diffYaw * k;
        p.pitch += (0 - p.pitch) * k;
      } else if (isSleepingRef.current) {
        // Smoothly settle camera onto pillow lying on the bed
        p.x += (BED_3D_POS.x - 0.5 - p.x) * Math.min(1, dt * 6);
        p.z += (BED_3D_POS.z - p.z) * Math.min(1, dt * 6);
        p.y = 1.66;
        p.vy = 0;
        p.isGrounded = true;
        camY += (1.08 - camY) * Math.min(1, dt * 6);
      } else if (isSittingRef.current && activeSeatRef.current) {
        // Smoothly settle camera onto seated chair/sofa height
        const [sx, sy, sz] = activeSeatRef.current.seatPos;
        const k = Math.min(1, dt * 8);
        p.x += (sx - p.x) * k;
        p.z += (sz - p.z) * k;
        p.y = 1.66;
        p.vy = 0;
        p.isGrounded = true;
        camY += (sy - camY) * k;
      } else {
        let moveFwd = 0;
        let moveRight = 0;
        if (startedRef.current && !modalOpenRef.current) {
          const keys = keysRef.current;
          if (keys.has("w") || keys.has("arrowup")) moveFwd += 1;
          if (keys.has("s") || keys.has("arrowdown")) moveFwd -= 1;
          if (keys.has("d") || keys.has("arrowright")) moveRight += 1;
          if (keys.has("a") || keys.has("arrowleft")) moveRight -= 1;

          if (
            Math.abs(joyVecRef.current.x) > 0.06 ||
            Math.abs(joyVecRef.current.y) > 0.06
          ) {
            moveRight = joyVecRef.current.x;
            moveFwd = -joyVecRef.current.y;
          }
        }

        const moveAlpha = Math.min(1, dt * 14);
        smoothMoveFwd += (moveFwd - smoothMoveFwd) * moveAlpha;
        smoothMoveRight += (moveRight - smoothMoveRight) * moveAlpha;

        const mLen = Math.hypot(smoothMoveFwd, smoothMoveRight);
        const speed = 5.4;
        if (mLen > 0.01) {
          const fNorm = mLen > 1 ? smoothMoveFwd / mLen : smoothMoveFwd;
          const rNorm = mLen > 1 ? smoothMoveRight / mLen : smoothMoveRight;
          const sinY = Math.sin(p.yaw);
          const cosY = Math.cos(p.yaw);
          p.x += (-sinY * fNorm + cosY * rNorm) * speed * dt;
          p.z += (-cosY * fNorm - sinY * rNorm) * speed * dt;
          if (Math.hypot(moveFwd, moveRight) > 0.1) {
            p.stepTimer += dt;
            if (p.stepTimer > 0.36) {
              p.stepTimer = 0;
              soundFx.playStep();
            }
          }
        }

        for (const box of STATIC_COLLIDERS) {
          const res = resolveCircleBox(p.x, p.z, 0.42, box);
          p.x = res.x;
          p.z = res.z;
        }
        if (!frontDoorOpenRef.current) {
          const frontRes = resolveCircleBox(p.x, p.z, 0.42, {
            minX: -1.08,
            maxX: 1.08,
            minZ: 15.65,
            maxZ: 16.35,
          });
          p.x = frontRes.x;
          p.z = frontRes.z;
        }
        if (!doorOpenRef.current) {
          const doorRes = resolveCircleBox(p.x, p.z, 0.42, {
            minX: -1.08,
            maxX: 1.08,
            minZ: -12.35,
            maxZ: -11.65,
          });
          p.x = doorRes.x;
          p.z = doorRes.z;
        }

        // Climbable Bed Mattress Elevation (allows walking & jumping right on the bed!)
        const onBed =
          p.x >= -7.95 && p.x <= -4.95 && p.z >= -22.1 && p.z <= -18.3;
        const groundEyeY = onBed ? 2.42 : 1.66;

        // Vertical jump physics (crisp arc without ceiling clipping)
        p.vy -= 17.5 * dt;
        p.y += p.vy * dt;
        if (p.y <= groundEyeY) {
          p.y = groundEyeY;
          p.vy = 0;
          p.isGrounded = true;
        } else {
          p.isGrounded = false;
        }
        if (p.y > 3.55) {
          p.y = 3.55;
          if (p.vy > 0) p.vy = 0;
        }
        camY += (p.y - camY) * Math.min(1, dt * 16);
      }

      // Gentle inertial glide after quick mobile swipe
      if (
        dragPointerId === null &&
        startedRef.current &&
        !modalOpenRef.current &&
        !isSleepingRef.current &&
        (Math.abs(touchVelYaw) > 0.01 || Math.abs(touchVelPitch) > 0.01)
      ) {
        p.yaw += touchVelYaw * dt;
        p.pitch = clamp(p.pitch + touchVelPitch * dt, -1.15, 1.15);
        const damp = Math.exp(-11 * dt);
        touchVelYaw *= damp;
        touchVelPitch *= damp;
      }

      // Crisp 1:1 mouse aim when Pointer Locked on Desktop, silky smooth on Mobile Touch
      const lookK =
        document.pointerLockElement === domEl
          ? Math.min(1, dt * 48)
          : Math.min(1, dt * 32);
      smoothYaw += (p.yaw - smoothYaw) * lookK;
      smoothPitch += (p.pitch - smoothPitch) * lookK;

      camera.position.set(p.x, camY, p.z);
      camera.rotation.y = smoothYaw;
      camera.rotation.x = smoothPitch;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      pcVideoEl.pause();
      pcVideoEl.src = "";
      pcVideoEl.remove();
      activePcVideoTex?.dispose();
      tvVideoEl.pause();
      tvVideoEl.src = "";
      tvVideoEl.remove();
      activeTvVideoTex?.dispose();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", onResize);
      if (document.pointerLockElement === domEl) {
        document.exitPointerLock?.();
      }
      canvasDomRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [executeInteract, requestDesktopPointerLock]);

  // =========================================================================
  // ZERO-RE-RENDER DIRECT DOM ANALOG JOYSTICK (60-120FPS SILKY ON ANDROID)
  // =========================================================================
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyRectRef = useRef<{ cx: number; cy: number; maxR: number } | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);

  const updateJoystick = useCallback((clientX: number, clientY: number) => {
    let info = joyRectRef.current;
    if (!info) {
      const base = joyBaseRef.current;
      if (!base) return;
      const r = base.getBoundingClientRect();
      info = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, maxR: r.width / 2 - 14 };
      joyRectRef.current = info;
    }
    let dx = clientX - info.cx;
    let dy = clientY - info.cy;
    const dist = Math.hypot(dx, dy);
    if (dist > info.maxR) {
      dx = (dx / dist) * info.maxR;
      dy = (dy / dist) * info.maxR;
    }
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transition = "none";
      joyKnobRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }
    joyVecRef.current.x = dx / info.maxR;
    joyVecRef.current.y = dy / info.maxR;
  }, []);

  const resetJoystick = useCallback(() => {
    joyPointerIdRef.current = null;
    joyRectRef.current = null;
    joyVecRef.current.x = 0;
    joyVecRef.current.y = 0;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transition = "transform 130ms cubic-bezier(0.22, 1, 0.36, 1)";
      joyKnobRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  }, []);

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (e.pointerId === joyPointerIdRef.current) {
        updateJoystick(e.clientX, e.clientY);
      }
    };
    const onWinUp = (e: PointerEvent) => {
      if (e.pointerId === joyPointerIdRef.current) {
        resetJoystick();
      }
    };
    window.addEventListener("pointermove", onWinMove);
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinUp);
    return () => {
      window.removeEventListener("pointermove", onWinMove);
      window.removeEventListener("pointerup", onWinUp);
      window.removeEventListener("pointercancel", onWinUp);
    };
  }, [updateJoystick, resetJoystick]);

  const handleStartPlay = useCallback(() => {
    onStartGame?.();
    requestDesktopPointerLock();
  }, [onStartGame, requestDesktopPointerLock]);

  return (
    <div className="game-viewport">
      <div
        ref={mountRef}
        style={{
          position: "absolute",
          inset: 0,
          cursor: started ? "crosshair" : "default",
          touchAction: "none",
        }}
      />

      {/* Right-Aligned Glassmorphic Hero Main Menu */}
      {!started && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 55,
            background:
              "linear-gradient(270deg, rgba(16, 20, 32, 0.78) 0%, rgba(16, 20, 32, 0.36) 52%, rgba(16, 20, 32, 0.08) 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            padding:
              "max(12px, env(safe-area-inset-top)) max(22px, 5vw) max(12px, env(safe-area-inset-bottom))",
            overflowY: "auto",
          }}
        >
          <div
            className="modal-pop"
            style={{
              width: "min(86vw, 356px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "clamp(6px, 1.4vh, 11px)",
            }}
          >
            {/* Top pill badge */}
            <div
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                border: "1px solid rgba(255, 255, 255, 0.25)",
                background: "rgba(255, 255, 255, 0.08)",
                color: "rgba(241, 245, 249, 0.9)",
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: "0.14em",
              }}
            >
              EDISI KE-18
            </div>

            {/* Single-line crisp bold Hero Title */}
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(24px, 4.4vh, 38px)",
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: "-0.02em",
                whiteSpace: "nowrap",
                color: "#ffffff",
                textShadow: "0 4px 18px rgba(0, 0, 0, 0.45)",
              }}
            >
              Hajratul Aswat
            </h1>

            {/* Subtitle */}
            <p
              style={{
                margin: "0 0 2px",
                fontSize: "clamp(11.5px, 2.2vh, 13.5px)",
                color: "rgba(241, 245, 249, 0.85)",
                lineHeight: 1.4,
                textShadow: "0 1px 6px rgba(0, 0, 0, 0.35)",
              }}
            >
              Petualangan dimulai dari depan pintu rumah.
            </p>

            {/* Primary Pill CTA (Hover -> Solid White!) */}
            <button
              type="button"
              className="menu-play-btn"
              onClick={handleStartPlay}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 11 }}>▶</span>
                <span>MAIN SEKARANG</span>
              </span>
              <span className="menu-play-enter">ENTER</span>
            </button>

            {/* Secondary Pill Buttons */}
            <button
              type="button"
              className="menu-secondary-btn"
              onClick={() => setShowMenuHelp((p) => !p)}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  border: "1.4px solid #fde68a",
                  color: "#fde68a",
                  fontSize: 11,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                ?
              </span>
              <span>BANTUAN</span>
            </button>

            {showMenuHelp && (
              <div
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 14,
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  color: "rgba(255, 255, 255, 0.9)",
                  background: "rgba(18, 22, 34, 0.72)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  backdropFilter: "blur(8px)",
                }}
              >
                Jalan dengan WASD / Panah / Joystick, gerakkan mouse untuk menoleh (klik layar untuk bebas putar tanpa tahan klik, ESC lepas kursor), klik objek untuk interaksi, dan Spasi / Lompat untuk melompat.
              </div>
            )}

            <button
              type="button"
              className="menu-secondary-btn"
              onClick={() => onReplayIntro?.()}
            >
              <span style={{ color: "#fde68a", fontSize: 15, lineHeight: 1 }}>↻</span>
              <span>PUTAR ULANG INTRO</span>
            </button>

            {/* Footer edition caption */}
            <div
              style={{
                marginTop: 2,
                fontSize: 11,
                fontWeight: 600,
                color: "rgba(241, 245, 249, 0.76)",
              }}
            >
              Hajratul Aswat · 18th Edition
            </div>
          </div>
        </div>
      )}

      {/* Surprise Banner when entering the Bedroom for the first time */}
      {started && showSurpriseBanner && (
        <div
          style={{
            position: "fixed",
            top: "max(18px, env(safe-area-inset-top))",
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            zIndex: 48,
            pointerEvents: "none",
          }}
        >
          <div
            className="modal-pop"
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "linear-gradient(90deg, rgba(244, 114, 182, 0.94), rgba(251, 146, 60, 0.94))",
              border: "1.5px solid rgba(255, 255, 255, 0.78)",
              color: "#ffffff",
              fontSize: "clamp(12px, 2.6vw, 15px)",
              fontWeight: 800,
              letterSpacing: "0.02em",
              boxShadow: "0 14px 36px rgba(0, 0, 0, 0.42)",
              whiteSpace: "nowrap",
            }}
          >
            SURPRISEEEE! Happy 18th Birthday, Hajratul Aswat!
          </div>
        </div>
      )}

      {/* Subtle Dim Vignette while Lying Down in Bed */}
      {started && isSleeping && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(4, 3, 10, 0.25)",
            pointerEvents: "none",
            zIndex: 15,
          }}
        />
      )}

      {/* Minimal Center Dot */}
      {started && activePhotoIndex === null && activeGiftPhoto === null && !bookOpen && pcMode === "none" && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.55)",
            pointerEvents: "none",
            zIndex: 20,
          }}
        />
      )}

      {/* Analog Joystick + Interaksi & Lompat / Stand-up Controls */}
      {started && !bookOpen && activePhotoIndex === null && activeGiftPhoto === null && pcMode === "none" && (
        <div
          style={{
            position: "fixed",
            bottom: "max(36px, calc(env(safe-area-inset-bottom) + 20px))",
            left: "max(42px, calc(env(safe-area-inset-left) + 26px))",
            right: "max(28px, calc(env(safe-area-inset-right) + 16px))",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            pointerEvents: "none",
            zIndex: 30,
          }}
        >
          {!isSleeping && !isSitting ? (
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                joyPointerIdRef.current = e.pointerId;
                const r = e.currentTarget.getBoundingClientRect();
                joyRectRef.current = {
                  cx: r.left + r.width / 2,
                  cy: r.top + r.height / 2,
                  maxR: r.width / 2 - 14,
                };
                try {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch {}
                updateJoystick(e.clientX, e.clientY);
              }}
              style={{
                pointerEvents: "auto",
                width: 96,
                height: 96,
                borderRadius: "50%",
                background: "rgba(18, 16, 28, 0.54)",
                border: "1.5px solid rgba(255, 255, 255, 0.28)",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                touchAction: "none",
                cursor: "pointer",
                willChange: "transform",
              }}
            >
              <div
                ref={joyKnobRef}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: "rgba(255, 255, 255, 0.92)",
                  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.36)",
                  transform: "translate3d(0px, 0px, 0)",
                  pointerEvents: "none",
                  willChange: "transform",
                }}
              />
            </div>
          ) : (
            <div />
          )}

          {!isSleeping && !isSitting ? (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 12,
              }}
            >
              <button
                type="button"
                aria-label="Interaksi"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerCenterInteractRef.current?.();
                }}
                style={{
                  pointerEvents: "auto",
                  width: 68,
                  height: 68,
                  marginBottom: 8,
                  borderRadius: "50%",
                  background: "rgba(18, 16, 28, 0.58)",
                  border: "1.5px solid rgba(255, 224, 236, 0.38)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11.5,
                  fontWeight: 700,
                  touchAction: "manipulation",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                Interaksi
              </button>

              <button
                type="button"
                aria-label="Lompat"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerJump();
                }}
                style={{
                  pointerEvents: "auto",
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  background: "rgba(18, 16, 28, 0.58)",
                  border: "1.5px solid rgba(255, 255, 255, 0.34)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  touchAction: "none",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                Lompat
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isSleeping) toggleBedSleep();
                else standUpFromChair();
              }}
              style={{
                pointerEvents: "auto",
                padding: "10px 18px",
                borderRadius: 999,
                border: "1px solid rgba(255, 255, 255, 0.25)",
                background: "rgba(255, 255, 255, 0.92)",
                color: "#090710",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {isSleeping ? "Bangun" : "Berdiri"}
            </button>
          )}
        </div>
      )}

      {/* Subtle corner exit button ONLY when seated at 3D PC monitor */}
      {pcMode !== "none" && (
        <button
          type="button"
          onClick={exitPcView}
          style={{
            position: "fixed",
            bottom: "max(14px, env(safe-area-inset-bottom))",
            right: "max(16px, env(safe-area-inset-right))",
            zIndex: 45,
            padding: "8px 16px",
            borderRadius: 999,
            border: "1px solid rgba(255, 255, 255, 0.25)",
            background: "rgba(15, 13, 24, 0.72)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Berdiri
        </button>
      )}

      {/* Interactive 3D Pink Scrapbook Modal (X-only close) */}
      {bookOpen && <ScrapbookModal onClose={() => setBookOpen(false)} />}

      {/* Minimalist Enlarged Photo Popup (X-only close) */}
      {activePhotoIndex !== null && GALLERY_PHOTOS[activePhotoIndex] && (
        <PhotoModal
          photo={GALLERY_PHOTOS[activePhotoIndex]}
          onClose={() => setActivePhotoIndex(null)}
        />
      )}

      {/* Random Gift Box Photo Popup (X-only close) */}
      {activeGiftPhoto && (
        <PhotoModal
          photo={activeGiftPhoto}
          badge="🎁 Kado Kenangan"
          onClose={() => setActiveGiftPhoto(null)}
        />
      )}
    </div>
  );
};
