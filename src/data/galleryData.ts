export interface PhotoExhibit {
  id: string;
  file: string;
  src: string;
  title: string;
  caption: string;
  zone: "corridor-left" | "corridor-right" | "bedroom";
  pos: [number, number, number];
  rotY: number;
  accent: string;
}

export interface TvChannel {
  id: string;
  channelNumber: number;
  type: "video" | "photo";
  src: string;
  thumbSrc?: string;
  title: string;
  subtitle: string;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

// Player spawns outside on the sunlit house walkway facing the front garden & house porch
export const PLAYER_START = { x: 0, z: 24.6, yaw: 0 };

export const FRONT_DOOR_CONFIG = {
  hingeX: -1.05,
  z: 16.0,
  width: 2.1,
  height: 2.65,
};

export const DOOR_CONFIG = {
  hingeX: -1.05,
  z: -12.0,
  width: 2.1,
  height: 2.65,
};

export const TV_3D_POS = { x: 0, y: 1.85, z: -27.45 };
export interface ScrapbookEntry {
  id: string;
  src: string;
  title: string;
  note: string;
  tag: string;
}

export const PC_3D_POS = { x: 7.3, y: 1.44, z: -22.8 };
export const BOOK_3D_POS = { x: 6.72, y: 0.86, z: -21.15 };
export const BED_3D_POS = { x: -6.65, y: 0.72, z: -20.2 };

// All 19 unique photos from public/photos/
export const GALLERY_PHOTOS: PhotoExhibit[] = [
  // === CORRIDOR LEFT WALL (X = -3.46, facing +X) ===
  {
    id: "p01",
    file: "p01.jpg",
    src: "/photos/p01.jpg",
    title: "Senyum Pertama",
    caption: "Momen manis yang selalu bikin kangen — 08 Desember 2026.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, 12.2],
    rotY: Math.PI / 2,
    accent: "#ff5c7a",
  },
  {
    id: "p02",
    file: "p02.jpg",
    src: "/photos/p02.jpg",
    title: "Di Bawah Sinar Sore",
    caption: "Senyum terindah di usia 18 tahunmu, My Princess.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, 8.6],
    rotY: Math.PI / 2,
    accent: "#ffd166",
  },
  {
    id: "p03",
    file: "p03.jpg",
    src: "/photos/p03.jpg",
    title: "Sudut Favorit",
    caption: "Setiap detik bersamamu selalu terasa istimewa.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, 5.0],
    rotY: Math.PI / 2,
    accent: "#ff5c7a",
  },
  {
    id: "p04",
    file: "p04.jpg",
    src: "/photos/p04.jpg",
    title: "Cahaya Lembut",
    caption: "Pesona yang tidak pernah berubah sejak hari pertama.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, 1.4],
    rotY: Math.PI / 2,
    accent: "#5ce1e6",
  },
  {
    id: "p05",
    file: "p05.jpg",
    src: "/photos/p05.jpg",
    title: "Potret Kesayangan",
    caption: "Foto profil kesayangan yang selalu muncul di chat WhatsApp.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, -2.2],
    rotY: Math.PI / 2,
    accent: "#25d366",
  },
  {
    id: "p06",
    file: "p06.jpg",
    src: "/photos/p06.jpg",
    title: "Hari Cerah Kita",
    caption: "Tetap ceria dan selalu jadi dirimu yang paling aku sayang.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, -5.8],
    rotY: Math.PI / 2,
    accent: "#ffd166",
  },
  {
    id: "p07",
    file: "p07.jpg",
    src: "/photos/p07.jpg",
    title: "Kenangan Tenang",
    caption: "Potongan cerita indah menuju lembaran ke-18.",
    zone: "corridor-left",
    pos: [-3.46, 1.72, -9.4],
    rotY: Math.PI / 2,
    accent: "#c084fc",
  },

  // === CORRIDOR RIGHT WALL (X = +3.46, facing -X) ===
  {
    id: "p08",
    file: "p08.jpg",
    src: "/photos/p08.jpg",
    title: "Empat Pose Manis",
    caption: "Kolase ekspresi gemas yang selalu bikin senyum.",
    zone: "corridor-right",
    pos: [3.46, 1.72, 12.2],
    rotY: -Math.PI / 2,
    accent: "#ff5c7a",
  },
  {
    id: "p09",
    file: "p09.jpg",
    src: "/photos/p09.jpg",
    title: "Gaya Photobox I",
    caption: "Empat frame lucu penuh kehangatan.",
    zone: "corridor-right",
    pos: [3.46, 1.72, 8.6],
    rotY: -Math.PI / 2,
    accent: "#ff85a1",
  },
  {
    id: "p10",
    file: "p10.jpg",
    src: "/photos/p10.jpg",
    title: "Filter Hati Merah Muda",
    caption: "Banyak gaya, tetap cantik di semua sudut.",
    zone: "corridor-right",
    pos: [3.46, 1.72, 5.0],
    rotY: -Math.PI / 2,
    accent: "#ff5c7a",
  },
  {
    id: "p11",
    file: "p11.jpg",
    src: "/photos/p11.jpg",
    title: "Momen Santai",
    caption: "Sederhana tapi selalu terasa lengkap saat bersamamu.",
    zone: "corridor-right",
    pos: [3.46, 1.72, 1.4],
    rotY: -Math.PI / 2,
    accent: "#ffd166",
  },
  {
    id: "p12",
    file: "p12.jpg",
    src: "/photos/p12.jpg",
    title: "Taman & Langit Biru",
    caption: "Hari indah di luar ruangan dengan senyum paling manis.",
    zone: "corridor-right",
    pos: [3.46, 1.72, -2.2],
    rotY: -Math.PI / 2,
    accent: "#5ce1e6",
  },
  {
    id: "p13",
    file: "p13.jpg",
    src: "/photos/p13.jpg",
    title: "Close-Up Spesial",
    caption: "Tatapan hangat yang selalu jadi tempat pulang.",
    zone: "corridor-right",
    pos: [3.46, 1.72, -5.8],
    rotY: -Math.PI / 2,
    accent: "#ffd166",
  },
  {
    id: "wa_wallpaper",
    file: "wa_wallpaper.jpg",
    src: "/photos/wa_wallpaper.jpg",
    title: "Photobooth Cinta Kita",
    caption: "Strip photobooth spesial yang jadi wallpaper WhatsApp kita!",
    zone: "corridor-right",
    pos: [3.46, 1.72, -9.4],
    rotY: -Math.PI / 2,
    accent: "#ff3b6b",
  },

  // === INSIDE BEDROOM WALLS (5 Highlight Memories, clear above headboard) ===
  {
    id: "fb_img1",
    file: "fb_img1.jpg",
    src: "/photos/fb_img1.jpg",
    title: "Memori Klasik I",
    caption: "Tersimpan rapi sebagai awal perjalanan indah kita.",
    zone: "bedroom",
    pos: [-8.38, 1.9, -15.4],
    rotY: Math.PI / 2,
    accent: "#ffd166",
  },
  {
    id: "fb_img2",
    file: "fb_img2.jpg",
    src: "/photos/fb_img2.jpg",
    title: "Memori Klasik II",
    caption: "Momen hangat yang tidak pernah tergantikan waktu.",
    zone: "bedroom",
    pos: [-8.38, 2.58, -20.2],
    rotY: Math.PI / 2,
    accent: "#ff85a1",
  },
  {
    id: "fb_img3",
    file: "fb_img3.jpg",
    src: "/photos/fb_img3.jpg",
    title: "Tangan Berbentuk Hati",
    caption: "Bentuk cinta kecil dari dua tangan yang saling menggenggam.",
    zone: "bedroom",
    pos: [-8.38, 1.9, -24.8],
    rotY: Math.PI / 2,
    accent: "#ff3b6b",
  },
  {
    id: "finale_cafe",
    file: "finale_cafe.jpg",
    src: "/photos/finale_cafe.jpg",
    title: "Kencan di Kafe",
    caption: "Salah satu momen paling seru berdua di meja kafe.",
    zone: "bedroom",
    pos: [-3.35, 1.82, -27.88],
    rotY: 0,
    accent: "#5ce1e6",
  },
  {
    id: "finale_img5",
    file: "finale_img5.jpg",
    src: "/photos/finale_img5.jpg",
    title: "My Princess — 18th Edition",
    caption: "Bintang utama hari ini: selamat ulang tahun ke-18 sayang!",
    zone: "bedroom",
    pos: [4.5, 1.82, -27.88],
    rotY: 0,
    accent: "#ffd166",
  },
];

// Scrapbook Photos: 6 newest photos FIRST, followed by existing gallery photos
export const SCRAPBOOK_PHOTOS: ScrapbookEntry[] = [
  {
    id: "new01",
    src: "/photos/new01.jpg",
    title: "the day it all started",
    note: "duduk santai dengan senyum paling manis di halaman kayu.",
    tag: "OUR MOMENTS",
  },
  {
    id: "new02",
    src: "/photos/new02.jpg",
    title: "calm sunset sky",
    note: "menatap langit sore yang hangat, tenang, dan indah.",
    tag: "GOLDEN HOUR",
  },
  {
    id: "new03",
    src: "/photos/new03.jpg",
    title: "sweet glance",
    note: "tatapan manis yang selalu bikin hati langsung adem.",
    tag: "SWEET MEMORIES",
  },
  {
    id: "new04",
    src: "/photos/new04.jpg",
    title: "laughing together",
    note: "santai di bawah payung besar menikmati udara segar.",
    tag: "TOGETHER",
  },
  {
    id: "new05",
    src: "/photos/new05.jpg",
    title: "pure happiness",
    note: "senyum tipis penuh kehangatan di sore hari.",
    tag: "18TH ERA",
  },
  {
    id: "new06",
    src: "/photos/new06.jpg",
    title: "always by ur side",
    note: "momen kebersamaan sederhana yang tidak pernah terlupakan.",
    tag: "FOREVER",
  },
  ...GALLERY_PHOTOS.map((ph, idx) => ({
    id: `book-${ph.id}`,
    src: ph.src,
    title: ph.title.toLowerCase(),
    note: ph.caption,
    tag: `CHAPTER ${String(idx + 7).padStart(2, "0")}`,
  })),
];

// Random photo pool for interactive Gift Boxes (user's uploaded photos)
export const GIFT_SURPRISE_PHOTOS: Array<{ src: string; title: string }> = [
  { src: "/photos/new01.jpg", title: "Kado Kenangan 1" },
  { src: "/photos/new02.jpg", title: "Kado Kenangan 2" },
  { src: "/photos/new03.jpg", title: "Kado Kenangan 3" },
  { src: "/photos/new04.jpg", title: "Kado Kenangan 4" },
  { src: "/photos/new05.jpg", title: "Kado Kenangan 5" },
  { src: "/photos/new06.jpg", title: "Kado Kenangan 6" },
  { src: "/photos/pc_wallpaper.jpg", title: "Kolase Manis" },
  { src: "/photos/book_cover.jpg", title: "Good Vibes Only" },
  { src: "/photos/book_back.jpg", title: "Four Cute Poses" },
  ...GALLERY_PHOTOS.map((g) => ({ src: g.src, title: g.title })),
];

export const TV_CHANNELS: TvChannel[] = [
  {
    id: "vid-main",
    channelNumber: 1,
    type: "video",
    src: "/videos/happy_birthday_08dec2026_remotion.mp4",
    thumbSrc: "/photos/finale_img5.jpg",
    title: "Birthday Movie 08.12.2026",
    subtitle: "Video Utama • Coding -> WhatsApp -> IG -> TikTok",
  },
  {
    id: "vid-grid",
    channelNumber: 2,
    type: "video",
    src: "/videos/couple_grid.mp4",
    thumbSrc: "/photos/p08.jpg",
    title: "Couple 3x3 Photobooth",
    subtitle: "Video Kolase Lucu Berdua",
  },
  {
    id: "vid-selfie",
    channelNumber: 3,
    type: "video",
    src: "/videos/couple_selfie.mp4",
    thumbSrc: "/photos/finale_cafe.jpg",
    title: "Couple Selfie Reel",
    subtitle: "Klip Singkat Instagram Feed",
  },
  {
    id: "vid-typography",
    channelNumber: 4,
    type: "video",
    src: "/videos/Hajra_typography_motion.mp4",
    thumbSrc: "/photos/finale_img5.jpg",
    title: "Hajra Birthday Typography",
    subtitle: "Animasi Motion Typography Spesial",
  },
  {
    id: "vid-fb1",
    channelNumber: 5,
    type: "video",
    src: "/videos/fb_vid1.mp4",
    thumbSrc: "/photos/fb_img1.jpg",
    title: "Momen Kenangan I",
    subtitle: "Rekaman Video Spesial",
  },
  {
    id: "vid-fb3",
    channelNumber: 6,
    type: "video",
    src: "/videos/fb_vid3.mp4",
    thumbSrc: "/photos/fb_img3.jpg",
    title: "Momen Kenangan II",
    subtitle: "Rekaman Video Berdua",
  },
  ...GALLERY_PHOTOS.map((photo, index) => ({
    id: `tv-${photo.id}`,
    channelNumber: 7 + index,
    type: "photo" as const,
    src: photo.src,
    thumbSrc: photo.src,
    title: photo.title,
    subtitle: `Foto Galeri #${String(index + 1).padStart(2, "0")} • ${photo.file}`,
  })),
];

export const STATIC_COLLIDERS: ColliderBox[] = [
  // Front Yard Outer Fence Bounds (X: -8..+8, Z: +16..+26.2)
  { minX: -9.0, maxX: 9.0, minZ: 25.8, maxZ: 27.0, label: "Yard South Boundary" },
  { minX: -9.0, maxX: -8.0, minZ: 15.8, maxZ: 26.5, label: "Yard West Boundary" },
  { minX: 8.0, maxX: 9.0, minZ: 15.8, maxZ: 26.5, label: "Yard East Boundary" },
  // Yard Garden Bench & Mailbox
  { minX: -5.65, maxX: -3.55, minZ: 21.1, maxZ: 22.5, label: "Garden Bench" },
  { minX: 1.9, maxX: 2.7, minZ: 24.1, maxZ: 24.9, label: "Mailbox Post" },

  // House Front Facade Flanking the Front Door (Z = 16, doorway X = -1.05..+1.05)
  { minX: -9.0, maxX: -1.05, minZ: 15.65, maxZ: 16.35, label: "Front Facade Left" },
  { minX: 1.05, maxX: 9.0, minZ: 15.65, maxZ: 16.35, label: "Front Facade Right" },

  // Corridor Left & Right Walls (X: -3.6..+3.6, Z: -12..+16)
  { minX: -4.4, maxX: -3.45, minZ: -12.1, maxZ: 16.2, label: "Corridor Left Wall" },
  { minX: 3.45, maxX: 4.4, minZ: -12.1, maxZ: 16.2, label: "Corridor Right Wall" },

  // Corridor End Jambs Flanking Bedroom Door (Z = -12)
  { minX: -8.8, maxX: -1.05, minZ: -12.35, maxZ: -11.65, label: "Bedroom Door Left" },
  { minX: 1.05, maxX: 8.8, minZ: -12.35, maxZ: -11.65, label: "Bedroom Door Right" },

  // Bedroom Outer Walls (X in [-8.5, +8.5], Z in [-12, -28])
  { minX: -9.2, maxX: -8.35, minZ: -28.6, maxZ: -11.7, label: "Bedroom West Wall" },
  { minX: 8.35, maxX: 9.2, minZ: -28.6, maxZ: -11.7, label: "Bedroom East Wall" },
  { minX: -9.2, maxX: 9.2, minZ: -28.6, maxZ: -27.85, label: "Bedroom North Wall" },

  // Bedroom Bed Headboard Only (Mattress is climbable!) + Nightstand
  { minX: -8.4, maxX: -7.95, minZ: -22.2, maxZ: -18.2, label: "Bed Headboard" },
  { minX: -8.4, maxX: -6.9, minZ: -17.9, maxZ: -16.7, label: "Nightstand" },

  // Bedroom TV Cabinet + Sofa + Cake Coffee Table + 2 Plush Cake Side Chairs
  { minX: -1.9, maxX: 1.9, minZ: -27.9, maxZ: -26.5, label: "TV Cabinet" },
  { minX: -1.1, maxX: 1.1, minZ: -23.7, maxZ: -22.1, label: "Birthday Cake Table" },
  { minX: -2.4, maxX: -1.35, minZ: -23.5, maxZ: -22.3, label: "Cake Left Chair" },
  { minX: 1.35, maxX: 2.4, minZ: -23.5, maxZ: -22.3, label: "Cake Right Chair" },
  { minX: -1.8, maxX: 1.8, minZ: -20.6, maxZ: -19.2, label: "Lounge Sofa" },

  // East Desk holding Desktop PC
  { minX: 5.7, maxX: 8.4, minZ: -24.4, maxZ: -20.2, label: "PC Desk" },

  // North-West Girl Cosmetics Vanity Desk (clear of finale_cafe frame)
  { minX: -8.35, maxX: -5.5, minZ: -27.95, maxZ: -26.35, label: "Cosmetic Vanity" },

  // South-East Wardrobe
  { minX: 6.85, maxX: 8.4, minZ: -16.1, maxZ: -13.1, label: "Wardrobe" },
];
