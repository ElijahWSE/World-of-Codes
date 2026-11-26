// townSquareLayout.js — shared town-square layout (Codex redesign, 2026-11-26).
// Single source of truth for the world's plot/street/hub geometry — imported
// by BOTH the server (server/index.js) and the client (WorldScene.js +
// townSquareArt.js), so portal positions can never drift between them.
// Deterministic: re-running it always produces the exact same map.
// Room ownership is keyed by plot `key` (slot01..slot74), never by position.
// Plot x/y is the portal entrance (inside the polygon, not always centred).
// PALETTE and mulberry32 are exported for the client art module only.
export const CITY_W=3600, CITY_H=2700, MARGIN=100;
export const CITY_X0=700, CITY_Y0=700;
export const WORLD_W=CITY_W+2*CITY_X0, WORLD_H=CITY_H+2*CITY_Y0;
export const HUB_BOUNDS={x:2200,y:1790,w:600,h:520,cx:2500,cy:2050};
export const SPAWN_POINT={x:2500,y:2190};
export const PALETTE=[0x8ECAE6,0xF4A261,0xE9C46A,0x90BE6D,0x5FA8A0,0xE07A5F,0xB5838D,0xC9ADA7];
export function mulberry32(seed){
  return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
// The same intersections define street routes and the adjoining parcels.
const cols=[0,310,638,1006,1290,1700,2110,2414,2772,3084,3400];
const rows=[0,302,622,898,1250,1602,1880,2200,2500];
function junction(c,r){
  const ox=(c===0||c===10||c===4||c===6)?0:[0,36,44,-22,-38,12,38,18,0][r];
  const oy=(r===0||r===8||r===3||r===5)?0:[0,-20,-38,24,30,0,-28,20,36,14,0][c];
  return [CITY_X0+MARGIN+cols[c]+ox,CITY_Y0+MARGIN+rows[r]+oy];
}
function circuit(l,t,r,b){
  const points=[];
  for(let c=l;c<r;c++)points.push(junction(c,t));
  for(let y=t;y<b;y++)points.push(junction(r,y));
  for(let c=r;c>l;c--)points.push(junction(c,b));
  for(let y=b;y>t;y--)points.push(junction(l,y));
  return points;
}
export const ROAD_LOOPS=[circuit(4,3,6,5),circuit(1,1,4,6),circuit(6,2,9,7),circuit(2,6,8,7)];
const kinds=['hdb','kopitiam','green','school','hdb','food','green','mall','hdb','green','kopitiam','green'];
const districts=['Pandan','Tembusu','Angsana','Rain Tree','Orchid','Sunbird','Meranti','Casuarina'];
const plots=[];
for(let r=0;r<8;r++)for(let c=0;c<10;c++){
  if(r>=3&&r<=4&&c>=4&&c<=5)continue;
  if((r===0&&c===3)||(r===7&&c===7))continue;
  const width=(r===0&&c===2)||(r===7&&c===6)?2:1;
  const corners=[junction(c,r),junction(c+width,r),junction(c+width,r+1),junction(c,r+1)];
  function at(u,v){
    return [0,1].map(i=>Math.round((1-v)*((1-u)*corners[0][i]+u*corners[1][i])+v*((1-u)*corners[3][i]+u*corners[2][i])));
  }
  const i=plots.length,type=kinds[(c*3+r*5+i)%kinds.length],tucked=i%7===2;
  const outlines=[
    [[.16,.17],[.84,.17],[.84,.83],[.16,.83]],
    [[.16,.17],[.74,.17],[.84,.31],[.84,.83],[.32,.83],[.16,.66]],
    [[.16,.17],[.84,.17],[.84,.59],[.65,.59],[.65,.83],[.16,.83]],
    [[.26,.17],[.84,.17],[.84,.72],[.68,.83],[.16,.83],[.16,.30]]
  ];
  const points=outlines[i%4].map(([u,v])=>at(u,v));
  const [x,y]=at(tucked?.35:[.45,.56,.48,.55][i%4],tucked?.54:.64);
  plots.push({key:'slot'+String(i+1).padStart(2,'0'),shape:'polygon',points,x,y,color:PALETTE[i%8],
    type,district:districts[(c+3*r)%districts.length],tucked,building:at(tucked?.61:.48,.30)});
}
export const PLOTS=plots;
export const STREET_PROPS=ROAD_LOOPS.flatMap((loop,j)=>loop.flatMap(([x,y],i)=>{
  if(i%2)return [];
  const [xx,yy]=loop[(i+1)%loop.length],d=Math.hypot(xx-x,yy-y);
  return [{x:Math.round((x+xx)/2+(yy-y)/d*47),y:Math.round((y+yy)/2-(xx-x)/d*47)}];
}));
