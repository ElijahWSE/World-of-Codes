// townSquareArt.js — the town square's artwork (Codex redesign, 2026-11-26).
// Ported from the standalone "World of Codes (updated).html" prototype. All
// art is painted with the 2D canvas API into Phaser CanvasTextures once at
// startup (zero image files), then placed as images. Painter coordinates are
// local to each texture.
//
// Depth convention (matches WorldScene): ground layers use negative depths
// (-80 sky … -7 lamp pools); anything that stands up uses depthAt(y) =
// 5 + y/200 — the same formula players use — so players walk behind props
// north of them and in front of props south of them.
//
// WorldScene owns gameplay (players, portals' room data, claims); this module
// only draws. Functions take the scene `s` and may stash animation handles on
// it (s.trees, s.lights, s.clouds, s.traffic, s.signals, s.junctions).

import Phaser from 'phaser';
import {
  WORLD_W, WORLD_H, CITY_W, CITY_H, CITY_X0, CITY_Y0,
  HUB_BOUNDS, PLOTS, ROAD_LOOPS, STREET_PROPS, PALETTE, mulberry32,
} from '../shared/townSquareLayout.js';

// Art colours. The layout supplies its own plot colours.
export const ART = {
  ink:'#233537', deep:'#192d3e', teal:'#007d86', patina:'#47acaa', sage:'#7aae38',
  lawn:'#a8d342', lawnLight:'#c4df57', grass:'#7bb430', moss:'#4c8727', leaf:'#247035',
  pine:'#194a34', jade:'#409538', lime:'#a8d932', sunLeaf:'#e0f358',
  bark:'#a76938', barkShade:'#543b35', barkLight:'#d69446',
  paper:'#fff6df', cream:'#ffebb9', butter:'#ffdc6d', gold:'#f8af34', ochre:'#b87e40',
  terracotta:'#ca5142', coral:'#fa6652', rose:'#f44186', blush:'#f5c7bc',
  plaster:'#f5ddb3', shade:'#b3a189', paving:'#dbbc96', street:'#f0ccb1',
  stone:'#99afa6', stoneLight:'#dae0c0', stoneShade:'#687f82', grout:'#a48f80',
  sea:'#00b7cb', water:'#55e7e0', foam:'#e2ffff', waterDeep:'#15728c',
  sky:'#2dbdff', haze:'#a0e7ff', far:'#9dd8f0', near:'#539ccb',
  night:'#38386c', honey:'#ffe392', shadow:'#425739', empty:'#555566',
  coat:'#eb8237', fur:'#98462c', face:'#ffe4b5', boot:'#513731',
  linen:'#faf0d8', white:'#fffaf0', petal:'#ff97b7', tar:'#525666', asphaltChip:'#606473', cobalt:'#225cb2', cloudShade:'#84c9ee'
};

const A = ART;
const TAU = Math.PI * 2;
export const depthAt = y => 5 + y / 200;
export const css = value => typeof value === 'number' ? '#' + value.toString(16).padStart(6,'0') : value;
export const tint = value => parseInt(css(value).slice(1),16);
function mix(a,b,t) {
  const x=tint(a), y=tint(b);
  const channel = shift => Math.round(((x>>shift)&255)*(1-t)+((y>>shift)&255)*t);
  return 'rgb('+[channel(16),channel(8),channel(0)].join(',')+')';
}
function grad(c,y,h,top,bottom) {
  const ramp=c.createLinearGradient(0,y,0,y+h);
  for(const [stop,ink] of [[0,top],[.60,top],[.60,bottom],[1,bottom]])ramp.addColorStop(stop,ink);
  return ramp;
}
function paint(c,fill,stroke,width=1) {
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function oval(c,x,y,rx,ry,fill,stroke,w=1,angle=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); paint(c,fill,stroke,w);
}
function box(c,x,y,w,h,r,fill,stroke,lw=1) {
  c.beginPath(); c.roundRect(x,y,w,h,r); paint(c,fill,stroke,lw);
}
function line(c,points,colour,width=1,closed=false,fill=null) {
  c.beginPath(); c.moveTo(...points[0]); for(const p of points.slice(1))c.lineTo(...p);
  if(closed)c.closePath(); paint(c,fill,colour,width);
}
function curve(c,a,b,d,e,colour,width) {
  c.beginPath(); c.moveTo(...a); c.bezierCurveTo(...b,...d,...e); paint(c,null,colour,width);
}
function glow(c,x,y,rx,ry,colour,alpha) {
  c.save();c.globalAlpha*=alpha;oval(c,x,y,rx,ry,colour);c.restore();
}
function flecks(c,rng,w,h,count,colour,alpha=.28) {
  c.save();c.globalAlpha=alpha;
  for(let i=0;i<count;i++){const x=rng()*w,y=rng()*h;line(c,[[x,y],[x+1+rng()*3,y-rng()*1.4]],colour,.6+rng());}
  c.restore();
}
function texture(s,key,w,h,painter) {
  if(s.textures.exists(key))return key;
  const tex=s.textures.createCanvas(key,Math.ceil(w),Math.ceil(h));
  // Sample on a two-world-pixel grid, then snap blended edge samples to ink colours.
  // The nearest-colour table is shared by every baked prop.
  const avatar=key.startsWith('avatar-');
  const step=avatar?1:2;
  const stamp=document.createElement('canvas');
  stamp.width=Math.ceil(w/step);stamp.height=Math.ceil(h/step);
  const ctx=stamp.getContext('2d',{willReadFrequently:true});
  ctx.scale(1/step,1/step);ctx.lineJoin='miter';painter(ctx);
  const pixels=ctx.getImageData(0,0,stamp.width,stamp.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    if(avatar)continue; // Preserve student-defined colours and alpha.
    if(d[i+3]<85){d[i+3]=0;continue;}
    const cell=((d[i]>>3)<<10)|((d[i+1]>>3)<<5)|(d[i+2]>>3);
    let entry=inkTable[cell];
    if(!entry){
      let distance=Infinity;
      for(const colour of inkColours){
        const err=(colour[0]-d[i])**2+1.4*(colour[1]-d[i+1])**2+(colour[2]-d[i+2])**2;
        if(err<distance){distance=err;entry=colour;}
      }
      inkTable[cell]=entry;
    }
    d[i]=entry[0];d[i+1]=entry[1];d[i+2]=entry[2];d[i+3]=d[i+3]<177?128:255;
  }
  ctx.putImageData(pixels,0,0);
  const c=tex.getContext();c.imageSmoothingEnabled=false;
  c.drawImage(stamp,0,0,stamp.width*step,stamp.height*step);
  tex.refresh();tex.setFilter(Phaser.Textures.FilterMode.NEAREST);return key;
}
const inkTable=[];
const inkColours=[...Object.values(A),...PALETTE].map(col=>{
 const n=tint(col);return [n>>16,(n>>8)&255,n&255];
});
function image(s,x,y,key,ox=.5,oy=.5,z=0) {
  return s.add.image(x,y,key).setOrigin(ox,oy).setDepth(z);
}
function blossom(c,x,y,r,col) {
  for(let i=0;i<5;i++){const a=i*TAU/5; oval(c,x+Math.cos(a)*r*.57,y+Math.sin(a)*r*.57,r*.49,r*.49,col);}
  oval(c,x,y,r*.29,r*.27,A.butter);
}
function shrub(c,x,y,w,h,seed,flowers=true) {
  const r=mulberry32(seed);
  oval(c,x+3,y+4,w*.52,h*.43,A.moss);
  oval(c,x,y,w*.5,h*.5,grad(c,y-h/2,h,A.jade,A.leaf));
  for(let i=0;i<w*.92;i++){
    const t=r()*TAU,rad=Math.sqrt(r()),lx=x+Math.cos(t)*rad*w*.48,ly=y+Math.sin(t)*rad*h*.43;
    oval(c,lx,ly,2+r()*4,1.3+r()*1.5,r()>.42?A.grass:A.sage,null,1,r()-.7);
    if(flowers && i%5===0)blossom(c,lx,ly,2+r()*1.4,i%2?A.petal:A.cream);
  }
}
function createGround(s) {
  texture(s,'pavers',160,112,c=>{
    box(c,0,0,160,112,0,A.street);
    const r=mulberry32(47);
    for(let row=0;row<7;row++)for(let col=-1;col<6;col++){
      const x=col*32+(row%2)*16,y=row*16;
      box(c,x+1,y+1,30.5,14.8,0,r()>.84?A.plaster:A.street);
      line(c,[[x+3,y+15],[x+29,y+15]],A.paving,1.4);
    }
    flecks(c,r,160,112,360,A.ochre,.17);
  });
  // A grid of modest TileSprites shares one repeating texture in both renderers.
  const tile=640;
  for(let y=0;y<CITY_H;y+=tile)for(let x=0;x<CITY_W;x+=tile)
    s.add.tileSprite(CITY_X0+x,CITY_Y0+y,Math.min(tile,CITY_W-x),Math.min(tile,CITY_H-y),'pavers').setOrigin(0).setDepth(-30).setTilePosition(x,y);
}
function lawn(c,x,y,w,h,seed) {
  const r=mulberry32(seed);
  box(c,x,y,w,h,18,grad(c,y,h,A.lawnLight,A.lawn));
  c.save(); c.beginPath();c.roundRect(x,y,w,h,18);c.clip();
  for(let i=0;i<w*h/200;i++){
    const xx=x+r()*w,yy=y+r()*h;
    if(i%5===0){line(c,[[xx-2,yy-3],[xx,yy],[xx+2,yy-5]],mix(A.lawn,A.moss,.42),1);}
    else oval(c,xx,yy,1+r()*1.8,.8,r()>.55?A.lime:A.grass);
  }
  c.restore();
}
// Paint heliconia, fine leaf veins and tiny flowers once per planting bed.
function tropicalBed(c,x,y,w,seed) {
  const r=mulberry32(seed);
  oval(c,x+3,y+3,w*.53,11,A.grass);
  for(let i=0;i<w*.58;i++){
    const xx=x+(r()-.5)*w,yy=y+r()*6,dx=(r()-.5)*24,dy=-8-r()*23;
    const tipX=xx+dx,tipY=yy+dy;
    c.beginPath();c.moveTo(xx,yy);
    c.quadraticCurveTo(xx+dx*.6-5,yy+dy*.7,tipX,tipY);
    c.quadraticCurveTo(xx+dx*.8+6,yy+dy*.25,xx,yy);
    paint(c,grad(c,tipY,-dy,i%2?A.jade:A.lime,i%3?A.pine:A.leaf));
    line(c,[[xx,yy],[tipX,tipY+1]],A.sage,.65);
    if(i%5===0){
      const sy=yy-13-r()*15;
      line(c,[[xx,yy],[xx-2,sy]],A.pine,1.2);
      for(let j=0;j<3;j++)oval(c,xx-2+(j%2?2:-2),sy+j*3,3.9,1.8,j===2?A.butter:A.coral,null,1,j%2?-.6:.6);
    }
  }
}
function createStairs(c,x,y,w,n,tread,rise) {
  for(let i=0;i<n;i++){
    const yy=y+i*(tread+rise);
    box(c,x,yy,w,tread+rise,1,A.stoneShade);
    box(c,x,yy,w,tread+.2,1,grad(c,yy,tread,A.cream,A.stoneLight));
    line(c,[[x+1,yy+tread],[x+w-1,yy+tread]],A.paper,1.5);
    line(c,[[x+2,yy+tread+rise],[x+w-2,yy+tread+rise]],A.grout,1);
  }
}
function createRaisedPlatform(c,x,y,w=187,h=99) {
  glow(c,x+w*.53,y+h+41,w*.62,23,A.shadow,.35);
  box(c,x,y+27,w,h+13,5,A.stoneShade,A.stoneShade);
  for(let row=0;row<3;row++)for(let col=-1;col<7;col++){
    const xx=x+col*32+(row%2)*16,yy=y+h+row*13;
    if(xx>=x && xx<x+w-2)line(c,[[xx,yy],[xx,yy+10]],A.stone,1.4);
    line(c,[[x+3,yy],[x+w-3,yy]],A.stone,1);
  }
  box(c,x-2,y-1,w+4,h+2,5,A.cream,A.shade,2);
  box(c,x+4,y+4,w-8,h-8,4,grad(c,y,h,A.paper,A.plaster),A.butter,1.5);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const xx=x+16+i*30,yy=y+17+j*29;
    line(c,[[xx-9,yy],[xx,yy-8],[xx+9,yy],[xx,yy+8]],A.paving,1,true);
    oval(c,xx,yy,2,1.7,A.coral);
  }
  // Wheel-cut balustrade and two potted gingers frame the upper terrace.
  for(let i=0;i<9;i++){
    const xx=x+10+i*(w-20)/8;
    box(c,xx-2,y-7,4,15,1,A.stoneLight,A.stoneShade,.8);
  }
  box(c,x+4,y-10,w-8,5,2,A.cream,A.stoneShade,1);
  for(const xx of [x+15,x+w-15]){
    line(c,[[xx-9,y+7],[xx+9,y+7],[xx+6,y+20],[xx-6,y+20]],A.bark,.9,true,A.terracotta);
    tropicalBed(c,xx,y+7,14,Math.round(xx));
  }
  line(c,[[x+2,y+h],[x+w-2,y+h]],A.white,3);
  createStairs(c,x+w*.28,y+h+1,w*.44,5,5,3);
}
function createSunkenArea(c,x,y,w=176,h=114) {
  box(c,x-4,y-5,w+8,h+10,12,A.cream,A.stoneShade,2);
  box(c,x,y,w,h,9,A.stoneShade);
  box(c,x+5,y+29,w-10,h-35,6,grad(c,y+26,h-30,A.stone,A.sage));
  for(let i=1;i<7;i++)line(c,[[x+i*w/7,y+3],[x+i*w/7,y+24]],A.stone,1.3);
  box(c,x+5,y+4,w-10,8,3,grad(c,y+4,8,A.pine,A.stoneShade));
  line(c,[[x+7,y+29],[x+w-8,y+29]],A.deep,1.5);
  for(let row=0;row<4;row++)for(let col=0;col<9;col++){
    const xx=x+12+col*18,yy=y+41+row*17;
    line(c,[[xx-5,yy],[xx,yy-3],[xx+5,yy],[xx,yy+3]],A.stoneLight,.75,true);
  }
  tropicalBed(c,x+29,y+58,31,14);
  shrub(c,x+35,y+h-30,42,26,19);shrub(c,x+w-31,y+h-40,38,23,27);
  createStairs(c,x+w*.35,y+2,w*.3,5,4.5,2);
  box(c,x+w*.36,y+h-24,w*.29,10,3,A.ochre,A.bark);
  line(c,[[x+w*.37,y+h-20],[x+w*.63,y+h-20]],A.butter,1.5);
}
function createGarden(s) {
  const {x,y,w,h}=HUB_BOUNDS, m=26;
  texture(s,'garden',w+2*m,h+2*m,c=>{
    c.translate(m,m);
    box(c,-9,-7,w+18,h+20,30,A.shade);
    box(c,-9,-12,w+18,h+19,30,A.cream,A.grout,1.6);
    box(c,-3,-6,w+6,h+10,24,A.stoneLight,A.stoneShade,1.5);
    lawn(c,1,0,w-2,h-2,158);
    const cx=w/2,cy=h/2;
    // Sand paths meet a tiled mosaic around the fountain.
    for(const [weight,col] of [[57,A.grass],[53,A.cream],[46,A.street]]){
      line(c,[[cx,0],[cx,h]],col,weight);
      line(c,[[0,cy],[w,cy]],col,weight);
    }
    for(let yy=0;yy<h;yy+=16)for(let xx=0;xx<w;xx+=16){
      if(Math.abs(xx+8-cx)<22 || Math.abs(yy+8-cy)<22){
        box(c,xx,yy,15,15,0,((xx+yy)/16)%2?A.cream:A.terracotta);
      }
    }
    oval(c,cx,cy,112,100,A.cream,A.paving,2);
    oval(c,cx,cy,104,92,A.plaster,A.stone,2);
    for(let i=0;i<40;i++){
      const a=i*TAU/40;line(c,[[cx+Math.cos(a)*84,cy+Math.sin(a)*72],[cx+Math.cos(a)*102,cy+Math.sin(a)*90]],A.paving,1.4);
      oval(c,cx+Math.cos(a)*108,cy+Math.sin(a)*96,1.5,1.5,A.terracotta);
    }
    const r=mulberry32(91);
    for(let i=0;i<600;i++){
      const xx=r()*w,yy=r()*h;
      if(Math.abs(xx-cx)<22 || Math.abs(yy-cy)<22)oval(c,xx,yy,1+r()*2,.8,A.paving);
    }
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      if(Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))<.30)continue;
      const bx=cx+Math.cos(a)*118,by=cy+Math.sin(a)*104;
      shrub(c,bx,by,23,15,225+i,false);
      for(let j=0;j<5;j++)blossom(c,bx+r()*16-8,by-r()*9,3+i%2,[A.petal,A.coral,A.butter][i%3]);
    }
    createRaisedPlatform(c,26,33);createSunkenArea(c,w-209,h-164);
    for(const [bx,by,bw,bh] of [[85,173,88,31],[w-100,67,116,32],[90,h-68,115,37],[w-86,174,88,32]])
      shrub(c,bx,by,bw,bh,bx+by);
    for(const [bx,by,bw] of [[49,462,56],[180,485,86],[202,109,20],[408,135,78],[530,161,60],[52,326,58],[552,316,43]])
      tropicalBed(c,bx,by,bw,bx+by);
    // Short tiled garden walls leave all four approaches open.
    for(const left of [14,w-142])for(const yy of [7,h-12]){
      box(c,left,yy,128,12,3,A.stoneShade);box(c,left-2,yy-4,132,7,3,A.stoneLight,A.stone,1);
      for(const xx of [left,left+122]){box(c,xx,yy-8,9,18,2,A.stone);box(c,xx-2,yy-10,13,6,2,A.cream);}
    }
  });
  image(s,x-m,y-m,'garden',0,0,-15);
}
function createTree(s,x,y,variant=0,scale=1) {
  const key='rain-tree-'+variant;
  texture(s,key,148,164,c=>{
    const r=mulberry32(71+variant);
    glow(c,83,145,52,14,A.shadow,.55);
    // Flared roots, forked trunk and reflected light on the west side.
    line(c,[[64,145],[69,130],[68,99],[49,77],[55,74],[72,90],[79,66],[87,68],[78,100],[80,135],[88,145],[76,143],[71,147]],A.barkShade,1.7,true,A.bark);
    curve(c,[73,138],[69,120],[74,97],[72,88],A.barkLight,3);
    curve(c,[77,117],[81,96],[99,89],[104,76],A.barkShade,5);
    // Layer forked boughs beneath interlocking leaf clusters. Each crown has a
    // deep underside, midtone body and broken sunlit rim from the northwest.
    for(const [bx,by] of [[22,65],[117,60],[45,30],[92,27]]){
      curve(c,[74,122],[70,95],[bx,by+45],[bx,by],A.barkShade,9);
      curve(c,[72,114],[70,93],[bx-2,by+37],[bx-2,by],A.barkLight,3);
    }
    const foliage=[[29,69,25],[58,74,25],[95,75,31],[121,59,22],[28,47,26],[62,51,33],[101,43,32],[51,29,25],[80,27,28]];
    for(const [lx,ly,rad] of foliage){
      oval(c,lx,ly,rad,rad*.72,A.pine,A.ink,2);
      for(let i=0;i<78;i++){
        const a=r()*TAU,rr=Math.sqrt(r()),xx=lx+Math.cos(a)*rad*.94*rr,yy=ly+Math.sin(a)*rad*.60*rr;
        const sun=(yy-ly)/rad+(xx-lx)/rad*.28;
        const col=sun<-.22?(r()>.3?A.lime:A.sunLeaf):sun<.13?(r()>.4?A.jade:A.grass):(r()>.6?A.leaf:A.pine);
        const n=2+Math.floor(r()*3);
        c.fillStyle=col;c.fillRect(xx,yy,n*2,n);c.fillRect(xx+2,yy-2,n,2);
      }
    }
  });
  const sprite=image(s,x,y,key,74/148,145/164,depthAt(y)).setScale(scale);
  s.trees.push({sprite,phase:x*.07+y*.03});
}
function createLamp(s,x,y) {
  texture(s,'lantern',56,116,c=>{
    glow(c,32,107,22,5,A.shadow,.5);
    oval(c,28,104,9,4,A.ink);
    box(c,22,96,12,8,2,A.teal,A.ink);
    box(c,25,48,6,49,2,grad(c,48,49,A.teal,A.ink),A.ink);
    line(c,[[26.5,50],[26.5,93]],A.patina,1.6);
    for(const yy of [51,87,96])box(c,23,yy,10,3,1.5,A.gold,A.ink,.8);
    line(c,[[19,24],[37,24],[34,47],[28,51],[22,47]],A.ink,2,true,grad(c,25,23,A.paper,A.gold));
    line(c,[[26,25],[27,46]],A.ochre,1.5);
    line(c,[[14,25],[20,19],[25,16],[28,10],[31,16],[37,19],[42,25]],A.ink,1.7,true,A.teal);
    line(c,[[18,23],[38,23]],A.patina,2);oval(c,28,9,2,3,A.gold,A.ink);
  });
  // Hand-stepped alpha preserves transparent pixel rings in daylight and dusk.
  for(const [key,w,h,col] of [['lamp-halo',80,78,A.honey],['lamp-pool',112,39,A.gold]]){
    if(s.textures.exists(key))continue;
    const tex=s.textures.createCanvas(key,w,h),c=tex.getContext();
    for(let yy=0;yy<h;yy+=2)for(let xx=0;xx<w;xx+=2){
      const d=Math.hypot((xx-w/2)/(w/2),(yy-h/2)/(h/2));
      if(d>=1)continue;
      const level=Math.ceil((1-d)*9)/9;
      c.globalAlpha=level*level*(key==='lamp-halo'?.9:.58);c.fillStyle=col;c.fillRect(xx,yy,2,2);
    }
    tex.refresh();tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  const z=depthAt(y);image(s,x,y,'lantern',.5,104/116,z);
  s.lights.push(image(s,x,y-69,'lamp-halo',.5,.5,z+.001).setAlpha(0));
  s.lights.push(image(s,x+4,y,'lamp-pool',.5,.5,-7).setAlpha(0));
}

export function createDragonPlayground(s) {
  const {cx,cy}=HUB_BOUNDS;
  texture(s,'dragon-playground',310,185,c=>{
    const poly=(pts,fill,edge=A.deep,w=2)=>line(c,pts,edge,w,true,fill);
    oval(c,158,151,137,20,A.shade);
    // Tapered blue mosaic piers carry the winding steel tunnel.
    for(const [x,y] of [[40,111],[96,96],[154,104]]){
      poly([[x-8,y],[x+7,y],[x+12,150],[x-12,150]],A.cobalt,A.cream,4);
    }
    const rings=[];
    for(let i=0;i<41;i++){
      const t=i/40,xx=17+170*t,yy=122-32*Math.sin(t*Math.PI)+2*Math.sin(3*t*Math.PI);
      rings.push([xx,yy]);
      oval(c,xx,yy,9,16,null,A.deep,4);
      oval(c,xx-1,yy-1,8,15,null,[A.coral,A.gold,A.leaf,A.cobalt,A.paper][Math.floor(i/8)%5],2.5);
    }
    line(c,rings.map(([x,y])=>[x,y+15]),A.barkShade,3);
    // Asymmetrical horns, octagonal eye opening and stepped snout from the reference.
    const head=[[158,22],[167,15],[204,52],[216,53],[216,38],[226,40],[251,68],[275,70],[284,80],[284,97],[276,111],[260,109],[256,120],[243,118],[244,134],[230,133],[222,122],[218,147],[204,151],[187,143],[183,166],[160,166],[168,120],[160,111],[171,101],[160,94],[171,83],[158,78],[167,67],[156,62],[173,56]];
    poly(head,A.stoneShade,A.deep,3);
    c.save();c.translate(-4,-5);poly(head,A.terracotta,A.cream,6);
    c.save();c.clip();c.globalAlpha=.85;
    for(let y=11;y<175;y+=5)line(c,[[148,y],[291,y]],A.ochre,1.6);
    for(let x=148;x<291;x+=5)line(c,[[x,10],[x,173]],A.ochre,1);
    c.restore();
    poly([[212,68],[221,62],[233,68],[236,80],[228,87],[216,86],[209,77]],A.cobalt,A.paper,5);
    box(c,273,79,5,4,0,A.deep);c.restore();
    // The concrete slide descends to the sand in front of the tunnel.
    poly([[183,102],[195,114],[123,158],[99,160],[99,151]],A.terracotta,A.cream,4);
    line(c,[[181,102],[114,147],[98,150]],A.stone,5);
  });
  image(s,cx,cy+20,'dragon-playground',.5,150/185,depthAt(cy+26));
  const solid=s.add.zone(cx,cy+9,223,62);s.physics.add.existing(solid,true);s.physics.add.collider(s.player,solid);
  texture(s,'ice-cream-trike',98,110,c=>{
    for(const [x,y,r] of [[14,92,12],[65,93,10],[85,90,8]]){oval(c,x,y,r,r,null,A.ink,3);oval(c,x,y,r-4,r-4,null,A.stone,1);}
    line(c,[[14,92],[25,69],[40,89],[14,92],[35,74],[65,93]],A.teal,3);
    box(c,38,66,51,25,1,A.terracotta,A.deep,2);box(c,37,63,53,7,0,A.paper,A.stoneShade,2);
    box(c,77,54,7,9,0,A.butter);box(c,45,71,21,14,1,A.cream);blossom(c,55,76,5,A.rose);
    box(c,57,43,16,21,3,A.coral,A.deep,2);oval(c,65,41,7,9,A.face,A.boot,2);
    oval(c,64,35,7,4,A.stoneLight);line(c,[[60,52],[55,61],[48,61]],A.face,4);
    line(c,[[49,68],[49,15]],A.stoneShade,3);
    for(let i=0;i<6;i++)line(c,[[48,7],[5+i*14,28],[12+i*14,33],[19+i*14,28]],A.ink,1,true,[A.butter,A.coral,A.rose,A.cream,A.coral,A.gold][i]);
    oval(c,48,7,3,2,A.gold);
  });
  image(s,cx+138,cy+57,'ice-cream-trike',.5,.88,depthAt(cy+57));
}

function createFacade(s,x,y,index,colour,wide,shop=false) {
  const w=wide?222:138,h=121,key='hdb-'+index%8+'-'+w+'-'+shop;
  texture(s,key,w+14,h+14,c=>{
    const tile=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    tile(11,14,w,h,A.shade);tile(1,2,w+3,h,A.deep);
    tile(3,5,w-1,61,A.stoneLight);tile(7,8,w-10,52,A.plaster);
    for(let xx=12;xx<w-6;xx+=26)tile(xx,10,1,50,A.paving);
    for(let yy=18;yy<59;yy+=15)tile(9,yy,w-13,1,A.paving);
    // Parapet, water tank, conduit, windows, laundry and numbered block plates.
    tile(3,2,w,4,A.white);tile(3,60,w,5,A.cream);tile(2,65,w,4,A.grout);
    tile(18,14,21,23,A.stoneShade);tile(16,12,21,22,A.stone);
    oval(c,26,12,11,5,A.stoneLight,A.deep,1.8);
    line(c,[[31,34],[31,41],[65,41],[65,49],[93,49]],A.stoneShade,3);
    tile(4,69,w-4,23,A.cream);tile(4,89,w-4,5,A.plaster);
    for(let xx=10;xx<w-28;xx+=21){
      tile(xx,72,15,12,A.deep);tile(xx+2,73,5,8,A.patina);tile(xx+8,72,1,12,A.paper);
      tile(xx-1,84,17,2,A.shade);
    }
    for(let j=0;j<3;j++)tile(28+j*10,80,7,9+j%2*3,[A.coral,A.cobalt,A.white][j]);
    tile(w-31,72,27,14,A.cobalt);c.fillStyle=A.white;c.font='bold 12px monospace';c.fillText(String(401+index%90),w-29,83);
    tile(4,94,w-4,27,A.stoneShade);
    for(let xx=6;xx<w-4;xx+=40){
      tile(xx,95,30,19,A.deep);tile(xx+1,113,30,6,A.grout);
      tile(xx,94,6,27,A.paper);tile(xx,116,6,5,A.gold);
    }
    if(shop){
      const sw=Math.floor(w*.47);
      tile(9,99,sw,20,A.barkShade);
      for(let j=0;j<2;j++)for(let k=0;k<sw/6-1;k++){
        tile(12+k*6,102+j*9,4,6,[A.coral,A.butter,A.sea,A.lime][(j+k)%4]);
      }
      for(let j=0;j<7;j++)tile(6+j*sw/7,90,sw/7+1,10,j%2?A.white:A.coral);
      tile(14,116,24,6,A.bark);tile(40,114,17,7,A.ochre);
    }else{
      tile(w-43,108,23,4,A.barkLight);tile(w-40,112,3,6,A.deep);tile(w-25,112,3,6,A.deep);
    }
  });
  return image(s,x,y,key,.5,121/(h+14),depthAt(y));
}
function createCivicBuilding(s,p,i) {
  const [x,y]=p.building,kind=p.type;
  if(kind==='green')return;
  if(kind==='hdb'){createFacade(s,x,y,i,p.color,false);return;}
  const food=kind==='kopitiam'||kind==='food',w=kind==='mall'?172:kind==='food'?156:136;
  const key='landmark-'+kind;
  texture(s,key,w+12,112,c=>{
    const rect=(x,y,w,h,col)=>box(c,x,y,w,h,0,col);
    rect(8,20,w,84,A.shade);rect(3,12,w,87,A.ink);
    if(food){
      rect(5,54,w-4,43,A.paper);rect(10,62,w-14,31,A.barkShade);
      // Each open stall has a hanging menu, prep counter and lit display.
      for(let j=0;j<(kind==='food'?4:3);j++){
        const xx=11+j*35;
        rect(xx,61,30,9,[A.coral,A.gold,A.teal,A.cobalt][j]);
        for(let k=0;k<4;k++)rect(xx+3+k*6,64,4,2,A.paper);
        rect(xx+2,77,21,9,A.stoneLight);
        for(let k=0;k<3;k++)oval(c,xx+5+k*6,80,3,2,[A.gold,A.lime,A.coral][k]);
        rect(xx,88,29,6,A.terracotta);
      }
      const roof=kind==='food'?A.leaf:A.terracotta;
      line(c,[[2,49],[12,15],[w-8,15],[w+2,49]],A.deep,2,true,roof);
      for(let j=15;j<w-8;j+=10)line(c,[[j,18],[j-6,48]],kind==='food'?A.jade:A.coral,2);
      rect(0,48,w+6,9,A.cream);
      for(let j=0;j<w;j+=16)rect(j,48,8,9,roof);
    }else if(kind==='school'){
      rect(6,24,w-5,70,A.plaster);rect(9,14,w-12,21,A.terracotta);
      for(let row=0;row<2;row++)for(let col=0;col<6;col++){
        const xx=12+col*19,yy=39+row*20;rect(xx,yy,15,12,A.cobalt);rect(xx+1,yy,6,8,A.patina);
        rect(xx-1,yy+11,17,2,A.paper);
      }
      rect(0,79,w+6,5,A.coral);
      for(let xx=7;xx<w;xx+=30)rect(xx,83,5,16,A.cream);
      oval(c,w/2,26,8,8,A.white,A.deep,2);line(c,[[w/2,20],[w/2,26],[w/2+4,28]],A.deep,2);
    }else{
      rect(5,15,w-4,40,A.stoneLight);
      for(let j=0;j<6;j++){rect(15+j*23,23,19,19,A.stoneShade);rect(17+j*23,25,15,14,A.patina);}
      rect(4,54,w-2,39,A.cobalt);
      for(let j=0;j<8;j++){rect(8+j*20,59,17,29,A.teal);line(c,[[9+j*20,72],[19+j*20,61]],A.sea,3);}
      rect(1,72,w+5,7,A.gold);rect(w*.42,78,30,20,A.deep);rect(w*.49,78,2,20,A.cream);
    }
  });
  const z=depthAt(y);
  image(s,x,y,key,.5,100/112,z);
  const names={school:'School',mall:'Mall',kopitiam:'Kopitiam',food:'Food Centre'};
  phaserText(s,x,y-46,p.district+' '+names[kind],11,A.white,A.deep).setDepth(z+.01);
}
function createPlots(s) {
  PLOTS.forEach((p,i)=>{
    const xs=p.points.map(pt=>pt[0]),ys=p.points.map(pt=>pt[1]);
    const x=Math.min(...xs)-8,y=Math.min(...ys)-8,w=Math.max(...xs)-x+8,h=Math.max(...ys)-y+8;
    const key='parcel-'+p.key;
    texture(s,key,w,h,c=>{
      c.translate(-x,-y);
      line(c,p.points,A.grout,8,true,A.cream);
      line(c,p.points,A.stoneLight,4,true,p.type==='green'||p.type==='hdb'?A.lawn:A.plaster);
      c.save();c.clip();
      const r=mulberry32(100+i);flecks(c,r,x+w,y+h,600,A.ochre,.2);
      if(p.type==='school'){
        const xx=p.building[0]-76,yy=p.building[1]+13;
        box(c,xx,yy,58,77,0,A.terracotta,A.paper,2);
        line(c,[[xx,yy+38],[xx+58,yy+38]],A.paper,2);oval(c,xx+29,yy+38,9,9,null,A.paper,2);
      }
      if(p.type==='hdb'||p.type==='green')shrub(c,x+w*.75,y+h*.44,42,20,i+1);
      if(p.type==='kopitiam'||p.type==='food'){
        for(const offset of [-48,0,48]){
          const xx=p.building[0]+offset,yy=p.building[1]+15;
          for(const k of [-1,1])oval(c,xx+k*12,yy+4,5,4,A.coral,A.barkShade);
          oval(c,xx,yy,10,7,A.paper,A.teal,1.8);oval(c,xx+2,yy-1,2,2,A.bark);
        }
      }
      if(p.tucked){
        for(let j=0;j<3;j++)shrub(c,p.x+75,p.y-24+j*26,19,28,270+i+j);
      }
      c.restore();
    });
    image(s,x,y,key,0,0,-20);createCivicBuilding(s,p,i);
    if(p.type==='green')createTree(s,p.building[0]+35,p.building[1]+9,i%3,.84);
  });
}
function roadSegments() {
  const seen=new Set(),edges=[];
  for(const loop of ROAD_LOOPS)loop.forEach((a,i)=>{
    const b=loop[(i+1)%loop.length],key=[a.join(),b.join()].sort().join('|');
    if(seen.has(key))return;seen.add(key);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    edges.push({a,b,len,ux:(b[0]-a[0])/len,uy:(b[1]-a[1])/len});
  });
  return edges;
}
function createStreets(s) {
  const edges=roadSegments(),size=448,degree=new Map();
  for(const e of edges)for(const node of [e.a,e.b]){
    const id=node.join();degree.set(id,(degree.get(id)||0)+1);
  }
  s.junctions=new Set([...degree].filter(([,count])=>count>2).map(([id])=>id));
  for(let y=CITY_Y0;y<CITY_Y0+CITY_H;y+=size)for(let x=CITY_X0;x<CITY_X0+CITY_W;x+=size){
    const local=edges.filter(({a,b})=>Math.max(a[0],b[0])+50>x&&Math.min(a[0],b[0])-50<x+size&&Math.max(a[1],b[1])+50>y&&Math.min(a[1],b[1])-50<y+size);
    if(!local.length)continue;
    const key='road-'+x+'-'+y;
    texture(s,key,size,size,c=>{
      c.translate(-x,-y);c.lineCap='round';
      for(const [ink,width] of [[A.grout,83],[A.cream,80],[A.tar,72]])
        for(const {a,b} of local)line(c,[a,b],ink,width);
      for(const {a,b,len,ux,uy} of local){
        c.save();c.translate(...a);c.rotate(Math.atan2(uy,ux));
        for(let t=72;t<len-50;t+=38)box(c,t,-1,17,2,0,A.stoneLight);
        for(const t of [...(s.junctions.has(a.join())?[46]:[]),...(s.junctions.has(b.join())?[len-48]:[])])for(let j=-27;j<=27;j+=9)box(c,t-6,j,13,5,0,A.white);
        const r=mulberry32(a[0]+b[1]);for(let j=0;j<len/2;j++)box(c,r()*len,(r()-.5)*62,2,1,0,A.asphaltChip);
        c.restore();
      }
    });image(s,x,y,key,0,0,-24);
  }
  s.signals=[];
  texture(s,'signal',22,54,c=>{
    box(c,9,20,4,31,0,A.stoneShade,A.deep);box(c,4,1,14,27,2,A.deep,A.ink);
    for(let j=0;j<3;j++)oval(c,11,7+j*8,3,3,A.stoneShade);
  });
  texture(s,'bus-stop',96,65,c=>{
    for(const x of [8,82])box(c,x,18,3,41,0,A.stoneShade,A.ink);
    box(c,12,38,44,6,0,A.ochre,A.barkShade);box(c,15,44,3,11,0,A.ink);box(c,49,44,3,11,0,A.ink);
    box(c,62,19,17,28,1,A.paper,A.ink,2);box(c,63,20,15,6,0,A.teal);
    for(let j=0;j<4;j++)box(c,65,30+j*4,10-j,2,0,A.stoneShade);
    line(c,[[1,18],[10,4],[85,4],[94,18]],A.ink,2,true,A.leaf);box(c,1,17,93,4,0,A.jade);
  });
  for(const [i,e] of edges.entries()){
    const {a,len,ux,uy}=e;
    for(const endpoint of [0,1]){
      const node=endpoint?e.b:a;
      if(!s.junctions.has(node.join()))continue;
      const sign=endpoint?-1:1;
      const x=node[0]+sign*(ux*48-uy*40),y=node[1]+sign*(uy*48+ux*40);
      image(s,x,y,'signal',.5,51/54,depthAt(y));
      const bulb=s.add.circle(x,y-44,3,tint(A.coral)).setDepth(depthAt(y)+.01);
      s.signals.push({bulb,y,phase:Math.abs(ux)>.7?0:1});
    }
    if(i%6===0){
      const x=a[0]+ux*len*.3+uy*56,y=a[1]+uy*len*.3-ux*56;
      image(s,x,y,'bus-stop',.5,56/65,depthAt(y));
      phaserText(s,x,y-42,'BUS  '+(8+i),10,A.white,A.pine).setDepth(depthAt(y)+.01);
    }
  }
}
function createTraffic(s){
  s.traffic=[];
  for(const [i,kind] of ['bus','cab-blue','cycle','bus','cab-yellow','cycle','cycle','cab-blue','cab-yellow'].entries()){
    const key='traffic-'+kind,cycle=kind==='cycle',bus=kind==='bus';
    const w=cycle?34:bus?82:43,h=cycle?27:bus?33:25;
    texture(s,key,w+8,h+8,c=>{
      if(cycle){
        for(const x of [7,29])oval(c,x,23,6,6,null,A.deep,2);
        line(c,[[7,23],[13,13],[19,22],[7,23],[24,14],[29,23]],A.coral,3);
        line(c,[[16,14],[21,18],[18,24]],A.cobalt,3);
        oval(c,16,12,5,7,A.teal,A.ink);oval(c,18,5,4,5,A.face,A.boot);box(c,14,0,9,3,1,A.gold);
      }else{
        const body=bus?A.lime:kind==='cab-blue'?A.cobalt:A.gold;
        for(const x of [12,w-9])oval(c,x,h,5,4,A.deep);
        box(c,2,5,w,h-6,4,body,A.deep,2);box(c,5,5,w-7,8,2,bus?A.paper:body);
        if(bus)for(let x=8;x<w-12;x+=11)box(c,x,14,9,9,0,A.teal,A.deep,1);
        else{box(c,12,9,19,8,1,A.teal,A.ink);box(c,18,6,10,4,0,A.white);}
        box(c,w-9,9,8,h-15,1,A.patina,A.deep);box(c,w-2,h-9,3,4,0,A.honey);box(c,3,h-8,3,4,0,A.coral);
        if(bus)box(c,5,h-7,w-8,3,0,A.teal);
      }
    });
    const lane=cycle?30:17,route=ROAD_LOOPS[i%4];
    // Intersect successive lane offsets, so a vehicle's path stays connected through a bend.
    const normals=route.map((a,j)=>{
      const b=route[(j+1)%route.length],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
      return [dy/d,-dx/d];
    });
    const lanePath=route.map(([x,y],j)=>{
      const n=normals[j],prev=normals[(j+route.length-1)%route.length];
      const scale=lane/(1+n[0]*prev[0]+n[1]*prev[1]);
      return [x+(n[0]+prev[0])*scale,y+(n[1]+prev[1])*scale];
    });
    const segments=lanePath.map((a,j)=>{
      const next=(j+1)%route.length,b=lanePath[next],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      return {a,len,ux:dx/len,uy:dy/len,signal:s.junctions.has(route[next].join())};
    });
    for(const north of [false,true]){
      texture(s,key+(north?'-north':'-south'),38,bus?84:cycle?35:46,c=>{
        if(cycle){
          oval(c,19,18,3,14,A.deep);
          box(c,17,8,5,20,1,A.coral);box(c,11,north?8:22,16,3,0,A.ink);
          box(c,14,12,10,11,2,A.teal,A.ink);oval(c,19,10,5,5,north?A.boot:A.face,A.boot,1);
          box(c,14,5,10,4,1,A.gold);
          box(c,14,north?1:25,9,5,1,A.grout,A.deep,1);
        }else{
          const h=bus?78:40,col=bus?A.lime:kind==='cab-blue'?A.cobalt:A.gold;
          box(c,5,3,28,h,4,col,A.deep,2);
          box(c,8,north?8:h-13,22,10,1,A.teal,A.deep,1);
          box(c,8,north?h-13:7,22,7,1,A.patina);
          box(c,9,18,20,bus?42:5,1,bus?A.paper:col);
          if(bus)for(let j=0;j<3;j++)box(c,14,21+j*12,10,7,1,A.stoneLight,A.stoneShade,1);
          else box(c,14,19,10,4,1,A.white);
          for(const xx of [7,27])box(c,xx,north?4:h,4,2,0,A.honey);
        }
      });
    }
    s.traffic.push({key,sprite:image(s,0,0,key),segments,index:i%segments.length,along:segments[i%segments.length].len*(.12+.07*i),speed:cycle?49:bus?83:103,lane:cycle?32:18});
  }
}
function animateTraffic(s,time,delta){
  const phase=Math.floor(time/5100)%2;
  for(const signal of s.signals){
    const go=phase===signal.phase;
    signal.bulb.y=signal.y-(go?28:44);signal.bulb.setFillStyle(tint(go?A.lime:A.coral));
  }
  for(const actor of s.traffic){
    let e=actor.segments[actor.index];
    const red=phase!==(Math.abs(e.ux)>.7?0:1),stop=e.len-68;
    const advance=actor.speed*Math.min(delta,80)/1000;
    actor.along=e.signal&&red&&actor.along<=stop?Math.min(stop,actor.along+advance):actor.along+advance;
    if(actor.along>=e.len){actor.along-=e.len;actor.index=(actor.index+1)%actor.segments.length;e=actor.segments[actor.index];}
    const x=e.a[0]+e.ux*actor.along,y=e.a[1]+e.uy*actor.along;
    const vertical=Math.abs(e.uy)>Math.abs(e.ux);
    const key=actor.key+(vertical?(e.uy<0?'-north':'-south'):'');
    if(actor.sprite.texture.key!==key)actor.sprite.setTexture(key);
    const angle=vertical?-Math.atan(e.ux/e.uy):Math.atan(e.uy/e.ux);
    actor.sprite.setPosition(x,y).setFlipX(!vertical&&e.ux<0).setRotation(angle).setDepth(depthAt(y+10));
  }
}

export function phaserText(s,x,y,value,size=15,colour=A.linen,stroke=A.ink) {
  return s.add.text(x,y,value,{fontFamily:'monospace',fontSize:size+'px',fontStyle:'bold',color:colour,stroke,strokeThickness:3,resolution:Math.min(2,window.devicePixelRatio||1),padding:{x:3,y:2}}).setOrigin(.5);
}
export function portalArt(s,colour,active) {
  const id=(active?'active-':'quiet-')+colour.slice(1),ring='ring-'+id,well='well-'+id,gem='gem-'+id;
  texture(s,well,168,105,c=>{
    const col=colour;glow(c,84,55,83,47,col,active?.86:.28);
    oval(c,84,54,73,38,mix(col,A.paving,.53),mix(col,A.stoneShade,.55),1.6);
    oval(c,84,50,72,37,mix(col,A.cream,.69),mix(col,A.grout,.5),1.4);
    oval(c,84,50,65,32,active?A.waterDeep:A.empty,A.deep,2);
    for(let n=0;n<3;n++)oval(c,84,50,50-n*14,24-n*6,null,active?[A.sea,A.water,A.foam][n]:A.stoneShade,3);

    for(let j=0;j<12;j++){const a=j*TAU/12;oval(c,84+69*Math.cos(a),50+34*Math.sin(a),2,1.5,active?A.paper:A.grout);}
  });
  texture(s,ring,152,152,c=>{
    const rim=active?A.paper:mix(colour,A.stoneLight,.75);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      c.beginPath();c.arc(76,76,62,a+.12,a+.85);paint(c,null,rim,3);
      const xx=76+62*Math.cos(a),yy=76+62*Math.sin(a);
      line(c,[[xx,yy-4],[xx+3,yy],[xx,yy+4],[xx-3,yy]],null,1,true,rim);
    }
  });
  texture(s,gem,65,75,c=>{
    // Small suspended sparks keep the ring itself at pavement level.
    if(active)for(const [x,y,r] of [[11,27,3],[52,44,4],[45,11,2]]){
      line(c,[[x,y-r],[x+1,y-1],[x+r,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r,y],[x-1,y-1]],null,1,true,A.white);
    }
  });
  return {well,ring,gem};
}

function createSky(s) {
  texture(s,'sky',4,4,c=>box(c,0,0,4,4,0,A.sky));
  image(s,WORLD_W/2,WORLD_H/2,'sky',.5,.5,-80).setDisplaySize(WORLD_W*2,WORLD_H*2);
  texture(s,'sun',96,96,c=>{
    oval(c,48,48,40,40,A.butter);oval(c,46,45,32,32,A.honey);
  });
  image(s,CITY_X0+CITY_W*.56,CITY_Y0-300,'sun',.5,.5,-75).setScrollFactor(.92,.96);
  texture(s,'cloud',184,64,c=>{
    for(const [xx,yy,rx,ry] of [[37,45,36,12],[65,32,31,23],[102,29,33,27],[133,40,32,17],[156,48,26,9]]){
      oval(c,xx,yy+4,rx,ry,A.cloudShade);oval(c,xx-3,yy,rx-2,ry-2,A.white);
    }
  });
  texture(s,'swifts',66,34,c=>{
    for(const [x,y] of [[2,5],[31,21],[47,3]])line(c,[[x,y],[x+7,y+2],[x+13,y+8],[x+17,y+3],[x+13,y+12]],null,1,true,A.deep);
  });
  texture(s,'plane',52,33,c=>{
    line(c,[[2,15],[49,2],[22,29],[18,18]],A.ink,1.5,true,A.white);
    line(c,[[18,18],[47,3],[23,24]],null,1,true,A.cloudShade);
  });
  texture(s,'balloons',52,75,c=>{
    for(const [x,y,col] of [[13,21,A.coral],[35,23,A.cobalt],[24,12,A.butter]]){
      line(c,[[x,y+11],[24,65]],A.ink,1.5);oval(c,x,y,9,12,col,A.ink,1.5);box(c,x-4,y-7,3,4,0,A.white);
    }
  });
  s.clouds=[];
  const rand=mulberry32(2468);
  for(let i=0;i<125;i++){
    const side=i%4,ax=rand()*WORLD_W,ay=rand()*WORLD_H,dist=30+rand()*495;
    const xx=side===0?CITY_X0-dist:side===1?CITY_X0+CITY_W+dist:ax;
    const yy=side===2?CITY_Y0-dist:side===3?CITY_Y0+CITY_H+dist:ay;
    const kind=i%11===0?'balloons':i%9===0?'plane':i%7===0?'swifts':'cloud';
    const o=image(s,xx,yy,kind,.5,.5,-69).setScale(.75+rand()*.65);
    s.clouds.push(o);o.drift=kind==='swifts'?32:kind==='plane'?22:kind==='balloons'?3:7;
  }
}
// Visual perimeter only. All four rail runs use the shared city rectangle.
// The land beyond them is backdrop and has no Arcade bodies or gameplay data.
function createIslandPerimeter(s) {
  const left=CITY_X0, top=CITY_Y0, right=left+CITY_W, bottom=top+CITY_H;
  const cx=(left+right)/2, cy=(top+bottom)/2;
  const random=mulberry32(28491);
  const rim=[];
  function shore(x,y,dx,dy,length) {
    // Start and finish at the same corner as the adjoining side. Between
    // corners, alternate rocky headlands with long, shallow grassy shelves.
    const append=(t,out)=>rim.push([x+dx*t+dy*out,y+dy*t-dx*out]);
    append(0,0);
    let t=30, offset=24;
    while(t<length-124){
      append(t,offset);
      t+=32+Math.floor(random()*32)*2;
      append(t,offset);
      t+=12+Math.floor(random()*10)*2;
      offset=10+Math.floor(random()*34)*2;
    }
    append(length-20,18);
  }
  const gap=22;
  shore(left-gap,top-gap,1,0,CITY_W+gap*2);
  shore(right+gap,top-gap,0,1,CITY_H+gap*2);
  shore(right+gap,bottom+gap,-1,0,CITY_W+gap*2);
  shore(left-gap,bottom+gap,0,-1,CITY_H+gap*2);
  const lower=rim.map(([x,y])=>[
    x+Math.round((cx-x)/(CITY_W/2)*(28+random()*34)),
    y+Math.round(64+random()*66+(cy-y)/(CITY_H/2)*16)
  ]);
  const faces=rim.map((a,i)=>{
    const j=(i+1)%rim.length,b=rim[j],base=lower[i],end=lower[j];
    return {a,b,base,end,seed:917+i,minX:Math.min(a[0],b[0],base[0],end[0]),
      maxX:Math.max(a[0],b[0],base[0],end[0]),minY:Math.min(a[1],b[1]),maxY:Math.max(base[1],end[1])};
  }).sort((a,b)=>a.maxY-b.maxY);
  const between=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  // Bake the rim in camera-cullable tiles. Use common world coordinates so
  // the strata, contour and planting stay continuous across tile boundaries.
  const size=384;
  for(let y=top-128;y<bottom+270;y+=size)for(let x=left-128;x<right+128;x+=size){
    if(x>left && x+size<right && y>top && y+size<bottom)continue;
    const key='shore-'+x+'-'+y;
    texture(s,key,size,size,c=>{
      c.translate(-x,-y);
      const nearby=faces.filter(f=>f.maxX>=x-36&&f.minX<=x+size+36&&f.maxY>=y-36&&f.minY<=y+size+36);
      for(const {a,b,base,end,seed} of nearby){
        const r=mulberry32(seed);
        const midA=between(a,base,.43),midB=between(b,end,.43);
        const lowerInk=b[0]>a[0]?A.deep:A.barkShade;
        line(c,[a,b,end,base],A.ink,2,true,lowerInk);
        line(c,[a,b,midB,midA],null,1,true,A.bark);
        const cut=between(base,end,.20+r()*.55);
        line(c,[midA,midB,cut],null,1,true,b[1]>a[1]?A.grout:A.ochre);
        line(c,[midB,end,cut],null,1,true,A.barkShade);
        for(let i=0;i<9;i++){
          const t=r(),u=.13+r()*.50;
          const p=between(between(a,b,t),between(base,end,t),u);
          c.fillStyle=i%3?A.barkShade:A.barkLight;c.fillRect(...p,2+r()*5,2);
        }
      }
      line(c,rim,A.pine,4,true,A.grass);
      for(const {a,b,seed} of nearby){
        const r=mulberry32(seed+803),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const nx=-(b[1]-a[1])/length,ny=(b[0]-a[0])/length;
        line(c,[[a[0]+nx*3,a[1]+ny*3],[b[0]+nx*3,b[1]+ny*3]],A.lime,4);
        for(let i=4;i<length;i+=7){
          const p=between(a,b,i/length),d=6+r()*19,xx=p[0]+nx*d,yy=p[1]+ny*d;
          c.fillStyle=i%3?A.lawnLight:A.leaf;c.fillRect(xx,yy,4,2);
          if(r()>.80){c.fillRect(xx+2,yy-2,2,2);if(r()>.65)blossom(c,xx,yy-3,2.6,A.butter);}
          if(r()>.81 && ny<.8){
            const h=10+r()*29;
            line(c,[p,[p[0]+2,p[1]+h*.55],[p[0]-2,p[1]+h]],A.pine,2);
            for(let n=3;n<h;n+=7){c.fillStyle=n%2?A.jade:A.leaf;c.fillRect(p[0]-(n%2?3:0),p[1]+n,5,3);}
          }
        }
      }
    });
    image(s,x,y,key,0,0,-32);
  }
  createPerimeterRails(s,left,top,right,bottom);
}
function createPerimeterRails(s,left,top,right,bottom) {
  // One post per bay. Shared corners belong to the next clockwise run.
  const runs=[[left,top,1,0,CITY_W],[right,top,0,1,CITY_H],
    [right,bottom,-1,0,CITY_W],[left,bottom,0,-1,CITY_H]];
  for(const [x,y,dx,dy,length] of runs){
    const count=Math.round(length/60),span=length/count;
    const ex=dx*span,ey=dy*span,ox=8-Math.min(0,ex),oy=33-Math.min(0,ey);
    const key='rail-'+dx+'-'+dy,w=Math.ceil(Math.abs(ex))+16,h=Math.ceil(Math.abs(ey))+40;
    texture(s,key,w,h,c=>{
      c.translate(ox,oy);
      for(const height of [14,25]){
        line(c,[[0,-height],[ex,ey-height]],A.ink,5);
        line(c,[[0,-height-1],[ex,ey-height-1]],A.patina,2);
      }
      box(c,-4,-4,9,6,0,A.stoneShade,A.ink,1);
      box(c,-3,-29,6,26,0,A.teal,A.deep,1);
      box(c,-3,-28,2,23,0,A.patina);
      box(c,-4,-31,8,4,0,A.butter,A.ink,1);
    });
    for(let i=0;i<count;i++){
      const px=x+ex*i,py=y+ey*i;
      image(s,px,py,key,ox/w,oy/h,depthAt(py+Math.max(0,ey)*.5));
    }
  }
}

function createBench(s,x,y) {
  texture(s,'bench',68,48,c=>{
    glow(c,37,38,30,7,A.shadow,.38);
    for(const xx of [11,51]){
      line(c,[[xx,8],[xx+1,27],[xx-1,37]],A.ink,3);
      line(c,[[xx+6,25],[xx+7,38]],A.ink,3);
    }
    for(const yy of [9,15,24,29]){
      box(c,5,yy,56,4.5,1.5,A.barkLight,A.barkShade,.9);
      line(c,[[8,yy+1],[57,yy+1]],A.cream,.8);
    }
  });
  image(s,x,y,'bench',.5,38/48,depthAt(y));
}
function createPromenade(s) {
  const {x,y,w,h,cx,cy}=HUB_BOUNDS;

  for(const [xx,yy,k,size] of [[51,222,0,.91],[378,90,2,.83],[547,107,1,.95],[76,456,2,1],[206,414,0,.83],[547,309,1,.87]])
    createTree(s,x+xx,y+yy,k,size);
  for(const [xx,yy] of [[241,57],[348,57],[241,480],[359,480]])createLamp(s,x+xx,y+yy);
  texture(s,'bicycle',48,31,c=>{
    for(const xx of [9,37]){oval(c,xx,21,8,8,null,A.deep,2);oval(c,xx,21,5,5,null,A.stoneLight,1);}
    line(c,[[9,21],[17,10],[24,21],[9,21],[31,11],[37,21]],A.cobalt,2);
    line(c,[[17,10],[14,6],[19,6]],A.deep,2);line(c,[[30,10],[29,4],[34,4]],A.ink,2);
  });
  image(s,x+w-128,y+217,'bicycle',.5,1,depthAt(y+217));
  createBench(s,x+122,y+205);createBench(s,x+w-133,y+211);
  // Enamel park sign with a small cast-iron finial at the north entrance.
  texture(s,'park-sign',172,64,c=>{
    for(const xx of [22,150]){
      box(c,xx-2,20,5,38,1,A.teal,A.ink);oval(c,xx,14,3,4,A.gold,A.ink);
    }
    box(c,7,14,158,28,12,A.teal,A.ink,1.5);box(c,10,17,152,22,10,null,A.butter,1);
    for(const xx of [16,156])oval(c,xx,27,1.8,1.8,A.butter);
  });
  const signY=y-13,z=depthAt(signY);
  image(s,cx,signY,'park-sign',.5,58/64,z);phaserText(s,cx,signY-30,'TOA PAYOH DRAGON',11,A.cream,A.teal).setLetterSpacing(1.4).setDepth(z+.001);
}
export function createEmblem(s) {
  texture(s,'garden-emblem',62,62,c=>{
    oval(c,31,31,29,29,A.teal,A.ink,2);oval(c,31,31,25.5,25.5,null,A.butter,1.1);
    for(const side of [-1,1]){
      curve(c,[31,50],[31+side*15,43],[31+side*16,30],[31+side*14,23],A.butter,1.2);
      for(let i=0;i<5;i++)oval(c,31+side*(7+i*1.9),47-i*4,3.1,1.45,A.butter,null,1,side*-.7);
    }
    line(c,[[17,13],[26,20],[28,17],[34,24],[42,24],[46,30],[41,35],[36,33],[32,38],[28,34],[25,44],[20,43],[25,29]],A.butter,2,true,A.terracotta);
    oval(c,34,27,2.5,2.5,A.paper);
  });
}

// ── Entry points used by WorldScene ──────────────────────────────────────────
// Static scenery, in the prototype's draw order. The dragon playground is NOT
// included: its collider needs the player, so WorldScene calls
// createDragonPlayground(s) itself after creating the player.
export function createTownArt(s) {
  s.trees = []; s.lights = []; s.dusk = false;
  createSky(s); createIslandPerimeter(s); createGround(s); createStreets(s);
  createTraffic(s); createGarden(s); createPlots(s); createPromenade(s);
  for (const lamp of STREET_PROPS) createLamp(s, lamp.x, lamp.y);
}

// Per-frame scenery animation: traffic + signals, tree sway, lamp glow at
// dusk, drifting clouds. Off-screen trees/lamps are skipped.
export function animateTownArt(s, time, delta) {
  animateTraffic(s, time, delta);
  const view = s.cameras.main.worldView;
  const visible = (xx, yy) => xx > view.x - 130 && xx < view.right + 130 && yy > view.y - 100 && yy < view.bottom + 170;
  for (const t of s.trees) if (visible(t.sprite.x, t.sprite.y)) t.sprite.rotation = Math.sin(time * .001 + t.phase) * .012;
  for (const l of s.lights) if (visible(l.x, l.y)) l.setAlpha(s.dusk ? .94 + .035 * Math.sin(time * .002 + l.y) : 0);
  for (const cloud of s.clouds) cloud.x = (cloud.x + Math.min(delta, 100) * cloud.drift / 1000 + 140) % (WORLD_W + 280) - 140;
}
