// Store Room background "Brushed Steel" — layout (pure data).
// Ported verbatim from the owner's sample (store-room-sample-industrial warehouse.html), built on an external
// platform from the doc's "Background build prompt"; only BACKGROUND was added.
export const BACKGROUND = { id: 'industrial', name: 'Brushed Steel' };
export const ROOM_W = 1280;
export const ROOM_H = 720;
export const BACKDROP_COLOR = '#CFD6D7';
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
  "shadow": "#A2ACAD",
  "frame": "#35464D",
  "wall": "#BDCACB",
  "concrete": "#A5ADAA",
  "slabs": [
    "#CCD0CB",
    "#C9CEC9",
    "#D0D2CC",
    "#C9CDC8",
    "#CFD2CB",
    "#CCCEC8"
  ],
  "chalk": "#DADDDA",
  "steel": "#63747B",
  "metalLight": "#DFE7E3",
  "joint": "#9DADAE",
  "glass": "#B1D2D2",
  "skyline": "#96B4B6",
  "glassLight": "#D9E9E1",
  "light": "#FFF2D5",
  "ochre": "#B3904B",
  "safety": "#FFD165",
  "edgeShade": "#9DA9A7"
};
