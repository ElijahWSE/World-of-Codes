// Store Room background "Nordic Oak" — layout (pure data).
// Ported verbatim from the owner's sample (store-room-sample-scandenevia woody.html), built on an external
// platform from the doc's "Background build prompt"; only BACKGROUND was added.
export const BACKGROUND = { id: 'nordic', name: 'Nordic Oak' };
export const ROOM_W = 1280;
export const ROOM_H = 720;
export const BACKDROP_COLOR = '#DBDFD7';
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
  ink: '#323F3B', outline: '#736E5E', outerShade: '#B8BDB4', trim: '#FFFBEF',
  plaster: '#F5F2E8', mortar: '#E6E3D8', wallShade: '#D2D3C6', side: '#E3E3D7',
  oak: '#D2AE7D', oakLight: '#EBCFA4', oakDark: '#947652', oakEdge: '#B69770',
  floor: ['#EAD2AE', '#E6CDA8', '#E8CFAA', '#ECD7B7', '#E3C9A4', '#EAD3B1'],
  grain: '#BFA17D', grainLight: '#F3E1C4', sun: '#FFF8CD', sky: '#C0DDDA',
  skyLight: '#DEEAE0', hillFar: '#A3BDB0', hillNear: '#71978D', pine: '#557D71',
  latch: '#586D63', glow: '#FFFCEF'
};
