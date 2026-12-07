// Store Room background "Neon Arcade" — layout (pure data).
// Ported verbatim from the owner's sample (store-room-sample-neon gaming room.html), built on an external
// platform from the doc's "Background build prompt"; only BACKGROUND was added.
export const BACKGROUND = { id: 'neon', name: 'Neon Arcade' };
export const ROOM_W = 1280;
export const ROOM_H = 720;
export const BACKDROP_COLOR = '#161A31';
export const SPAWN = { x: 634, y: 435 };
export const FLOOR = { x: 62, y: 191, w: 1156, h: 466 };
export const BLOCKERS = [];
export const PLACEMENT_ZONES = [
  { id: 'west', x: 96, y: 205, w: 445, h: 433 },
  { id: 'east', x: 737, y: 205, w: 447, h: 433 }
];
export const WALL_ZONES = [
  { id: 'west-wall', x: 148, y: 83, w: 287, h: 91 },
  { id: 'east-wall', x: 845, y: 83, w: 287, h: 91 }
];
export const PALETTE = {
  "shadow": "#111428",
  "frame": "#10182A",
  "wall": "#303251",
  "deck": "#2E3455",
  "plates": [
    "#393F62",
    "#3A4063",
    "#373D60"
  ],
  "seam": "#515777",
  "dark": "#191F38",
  "rail": "#343B5E",
  "cyan": "#55EBE0",
  "pink": "#FF76B9",
  "wallPanel": "#454664",
  "sky": "#413065",
  "dusk": "#BC6A92",
  "peach": "#FFD096",
  "star": "#D7DBF8",
  "ridge": "#574C85",
  "land": "#313659",
  "lilac": "#AA8BD1"
};
