// Store Room background "Nordic Oak" — art. Ported verbatim from store-room-sample-scandenevia woody.html.
// Static cutaway shell. All coordinates are room pixels. This module owns
// only its art objects. The caller owns input, bodies, presets and the HUD.
export function createStoreRoomArt(scene, layout) {
  const { ROOM_W: W, ROOM_H: H, FLOOR: floor, PALETTE: p } = layout;
  const key = 'store-room/scandinavian/shell-v1';
  if (scene.storeRoomArt) {
    for (const object of scene.storeRoomArt.objects) object.destroy();
  }
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, W, H);
    const c = texture.getContext();
    function rect(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
    function poly(points,color) {
      c.beginPath(); c.moveTo(...points[0]);
      for (const point of points.slice(1)) c.lineTo(...point);
      c.closePath(); c.fillStyle=color; c.fill();
    }
    function line(points,color,width=2) {
      c.beginPath(); c.moveTo(...points[0]);
      for (const point of points.slice(1)) c.lineTo(...point);
      c.strokeStyle=color; c.lineWidth=width; c.stroke();
    }
    function disk(x,y,r,color) {
      c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=color; c.fill();
    }
    const right=floor.x+floor.w, bottom=floor.y+floor.h;
    // The plinth's front edge stays below the player's feet at the south limit.
    poly([[43,62],[1237,62],[1253,655],[1246,674],[37,674],[27,659]],p.outerShade);
    poly([[47,55],[1233,55],[1250,654],[1243,668],[37,668],[30,654]],p.outline);
    poly([[49,58],[1231,58],[1247,653],[1240,665],[40,665],[33,653]],p.oakEdge);
    rect(floor.x,70,floor.w,bottom-69,p.plaster);

    // Wide staggered oak boards with occasional long, forked grain marks.
    let seed=4031;
    function random(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; }
    c.save(); c.beginPath(); c.rect(54,floor.y,1172,bottom-floor.y); c.clip();
    rect(54,floor.y,1172,floor.h,p.oak);
    for(let row=0;row<10;row++){
      const y=floor.y+row*50;
      let x=28-Math.floor(random()*210);
      while(x<1250){
        const w=185+Math.floor(random()*143);
        rect(x+2,y+2,w-2,48,p.floor[Math.floor(random()*p.floor.length)]);
        c.globalAlpha=.47; rect(x+4,y+3,w-6,2,p.grainLight);
        if(random()>.23){
          const gx=x+18+random()*40, gy=y+17+random()*20;
          line([[gx,gy],[gx+30,gy],[gx+50,gy-3],[gx+82,gy-3]],p.grain,2);
          if(random()>.64) line([[gx+24,gy+5],[gx+42,gy+5],[gx+55,gy+2]],p.grain,2);
        }
        c.globalAlpha=1; x+=w;
      }
    }
    // One window casts a fan of cool-edged highlights across the floor.
    for(let i=0;i<4;i++){
      const x=484+i*79;
      c.globalAlpha=.31;
      poly([[x,192],[x+67,192],[x-14,346],[x-80,346]],p.sun);
      c.globalAlpha=.21;
      poly([[x-84,354],[x-18,354],[x-78,462],[x-144,462]],p.sun);
    }
    c.globalAlpha=.10;poly([[59,191],[1219,191],[1219,200],[67,202],[52,638],[43,650]],p.ink);
    c.restore();

    // Limewashed horizontal boards on the back wall.
    rect(59,68,1162,118,p.plaster);
    for(const yy of [102,140]) {
      rect(59,yy,1162,2,p.mortar); rect(59,yy+2,1162,2,p.trim);
    }
    rect(61,174,1158,5,p.trim); rect(61,179,1158,7,p.wallShade);
    rect(61,186,1158,5,p.oakDark);
    // Corner battens give depth to the enclosing walls.
    for(const x of [64,1163]){
      rect(x,70,53,106,p.oak);
      for(let k=0;k<5;k++){
        rect(x+k*11,70,3,106,p.oakEdge);rect(x+k*11+3,70,4,106,p.oakLight);
      }
    }
    poly([[49,65],[63,78],[63,191],[54,655],[34,655]],p.side);
    poly([[1231,65],[1217,78],[1217,191],[1226,655],[1246,655]],p.wallShade);
    poly([[49,60],[61,72],[46,652],[34,652]],p.trim);
    poly([[1231,60],[1219,72],[1234,652],[1246,652]],p.plaster);
    line([[63,191],[54,655]],p.oakEdge,3); line([[1217,191],[1226,655]],p.oakEdge,3);
    for(const yy of [228,370,518]) {
      const t=(yy-65)/590;
      line([[48-14*t,yy],[61-9*t,yy+9]],p.mortar,2);
      line([[1218+9*t,yy+9],[1232+14*t,yy]],p.outerShade,2);
    }
    // Oak header and low threshold complete the cutaway on all four sides.
    poly([[48,55],[1232,55],[1217,67],[63,67]],p.oakLight);
    rect(62,67,1156,6,p.oak);rect(64,73,1152,3,p.oakEdge);
    poly([[34,651],[1246,651],[1239,658],[41,658]],p.oakLight);
    rect(41,658,1198,5,p.oak);rect(41,663,1198,2,p.oakDark);

    // Recessed lake window. Its landscape is painted into the glass.
    const wx=472, wy=80, ww=336, wh=88;
    rect(wx+4,wy+5,ww,wh+3,p.wallShade);rect(wx,wy,ww,wh,p.oakDark);
    rect(wx+3,wy+3,ww-6,wh-6,p.oakLight);rect(wx+9,wy+9,ww-18,wh-18,p.latch);
    c.save();c.beginPath();c.rect(wx+12,wy+12,ww-24,wh-24);c.clip();
    rect(wx,wy,ww,wh,p.sky);disk(719,103,12,p.sun);
    poly([[475,143],[505,134],[538,136],[579,118],[598,121],[640,104],[687,128],[729,118],[771,132],[813,121],[813,170],[475,170]],p.hillFar);
    poly([[475,146],[525,143],[561,147],[611,136],[646,128],[681,137],[721,143],[766,133],[814,141],[814,170],[475,170]],p.hillNear);
    rect(wx,148,ww,13,p.skyLight);
    line([[569,152],[594,152]],p.sky,2);line([[696,155],[743,155]],p.sky,2);
    for(const [x,y,h] of [[495,157,24],[509,153,16],[519,156,22],[764,155,19],[775,157,33],[790,156,23]]){
      poly([[x,y-h],[x-4,y-h/2],[x-2,y-h/2],[x-8,y-2],[x+7,y-2],[x+2,y-h/2],[x+4,y-h/2]],p.pine);
      rect(x-1,y-6,3,8,p.pine);
    }
    c.restore();
    for(const x of [557,638,719]){
      rect(x,wy+8,6,wh-15,p.oakLight); rect(x+5,wy+8,2,wh-15,p.oakEdge);
    }
    rect(wx+8,118,ww-16,4,p.oakLight);
    poly([[wx-5,164],[wx+ww+4,164],[wx+ww+12,171],[wx-12,171]],p.trim);
    rect(wx-12,171,ww+24,4,p.oakEdge);
    texture.refresh();
  }
  const shell=scene.add.image(0,0,key).setOrigin(0).setDepth(-40);
  scene.storeRoomArt={objects:[shell]};
}

export function animateStoreRoomArt(scene, time) {
  // Daylight is baked into the shell. No animation or redraw is needed.
}
