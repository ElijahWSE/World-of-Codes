// The Store Room's backgrounds (Store Room M3). Players pick one; the choice
// is saved as storeRooms/{uid}.backgroundId.
//
// Each background is a folder with layout.js (pure data) and art.js
// (createStoreRoomArt / animateStoreRoomArt), built on an external platform
// from the doc's "Background build prompt" and ported verbatim. Adding one
// later = a new folder plus one line below; the server takes its list of
// valid ids from STORE_ROOM_BACKGROUND_IDS in ../roomSchema.js, so add the
// id there too.
import * as nordicLayout from './nordic/layout.js';
import * as nordicArt from './nordic/art.js';
import * as industrialLayout from './industrial/layout.js';
import * as industrialArt from './industrial/art.js';
import * as neonLayout from './neon/layout.js';
import * as neonArt from './neon/art.js';

function entry(layout, art) {
  return {
    id: layout.BACKGROUND.id,
    name: layout.BACKGROUND.name,
    layout,
    createArt: art.createStoreRoomArt,
    animateArt: art.animateStoreRoomArt,
  };
}

export const BACKGROUNDS = [
  entry(nordicLayout, nordicArt),
  entry(industrialLayout, industrialArt),
  entry(neonLayout, neonArt),
];

export function backgroundById(id) {
  return BACKGROUNDS.find(b => b.id === id) ?? BACKGROUNDS[0];
}
