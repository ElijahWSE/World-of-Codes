// Store Room background "Brushed Steel" — art. Ported verbatim from store-room-sample-industrial warehouse.html.
// Build the architectural layer once. Presets, players and their bodies are
// owned by the host scene, separately from the room shell.
export function createStoreRoomArt(scene, layout) {
  const {ROOM_W: W, ROOM_H: H, FLOOR: floor, PALETTE: p} = layout;
  const key = 'store-room/industrial/shell-v1';
  for (const object of scene.storeRoomArt?.objects || []) object.destroy();
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, W, H);
    const c = texture.getContext();
    const rect = (x,y,w,h,ink) => { c.fillStyle=ink; c.fillRect(x,y,w,h); };
    function path(points) {
      c.beginPath(); c.moveTo(...points[0]);
      for (const point of points.slice(1)) c.lineTo(...point);
    }
    function panel(points, ink) { path(points); c.closePath(); c.fillStyle=ink; c.fill(); }
    function seam(points, ink, width=2) { path(points); c.strokeStyle=ink; c.lineWidth=width; c.stroke(); }
    function disc(x,y,r,ink) { c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=ink; c.fill(); }
    const south = floor.y + floor.h;
    const shell = [[47,55],[1233,55],[1250,south-2],[1240,670],[40,670],[30,south-2]];
    panel(shell.map(([x,y])=>[x+2,y+4]),p.shadow);
    panel(shell,p.frame);
    panel([[51,63],[1229,63],[1240,652],[40,652]],p.wall);
    // The side returns flare out toward the low front parapet.
    const floorShape=[[floor.x,floor.y],[floor.x+floor.w,floor.y],[1230,south],[50,south]];
    c.save(); path(floorShape); c.closePath(); c.clip();
    paintFloor();
    c.restore();
    paintBackWall();
    paintEdges();
    texture.refresh();
    function paintFloor() {
      rect(40,floor.y,1200,floor.h,p.concrete);
      for(let r=0;r<4;r++) {
        const yy=floor.y+r*132;
        for(let k=-1;k<6;k++) {
          const xx=64+k*240+(r%2)*120;
          rect(xx+2,yy+2,238,130,p.slabs[(k+6+r*7)%p.slabs.length]);
          rect(xx+2,yy+2,238,2,p.chalk);
        }
      }
      // Faint burnished patches and a few small aggregate chips on each slab.
      let seed=615;
      const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      c.save(); c.globalAlpha=.20;
      for(let i=0;i<270;i++) {
        const x=62+rand()*1156,y=194+rand()*458;
        seam([[x,y],[x+3+rand()*8,y-2]],i%4?p.concrete:p.steel,2);
      }
      c.restore();
      // Inlaid safety paint outlines the open storage apron.
      for(const xx of [86,1194]){
        const sign=xx<640?1:-1;
        for(const [yy,dy] of [[241,1],[620,-1]]){
          seam([[xx+sign*65,yy],[xx,yy],[xx,yy+dy*37]],p.ochre,6);
          seam([[xx+sign*65,yy-1],[xx,yy-1]],p.safety,3);
        }
      }
      c.save(); c.globalAlpha=.28;
      for(let i=0;i<6;i++){
        const x=453+62*i;
        panel([[x,192],[x+48,192],[x-20,288],[x-67,288]],p.light);
      }
      c.restore();
      panel([[62,191],[1218,191],[1218,203],[71,203],[61,624],[52,654]],p.edgeShade);
    }
    function paintBackWall(){
      rect(62,67,1156,116,p.wall);
      for(let k=0;k<10;k++){
        const x=65+k*118;
        rect(x,74,3,104,p.joint);rect(x+3,74,3,104,p.metalLight);
        for(const y of [82,168])disc(x+10,y,2.4,p.steel);
      }
      // Central clerestory, with a factory roofline behind the frosted glass.
      rect(449,76,382,91,p.steel);rect(445,72,382,91,p.frame);
      rect(452,79,368,77,p.glass);
      panel([[453,133],[495,112],[495,131],[541,111],[541,130],[589,111],[589,135],[625,126],[654,131],[699,113],[699,131],[749,111],[749,130],[790,116],[819,124],[819,155],[453,155]],p.skyline);
      for(let k=0;k<6;k++){
        const x=453+k*61;
        panel([[x+6,80],[x+29,80],[x+7,104],[x,104],[x,88]],p.glassLight);
        rect(x,80,5,74,p.frame); rect(x,80,2,74,p.metalLight);
      }
      rect(452,112,369,5,p.steel);rect(452,112,369,2,p.metalLight);
      rect(440,159,393,6,p.metalLight);rect(443,165,387,4,p.steel);
      // Rolled section uprights, raised flange, and anchor plates.
      for(const x of [78,1171]){
        rect(x,70,28,108,p.frame);rect(x+4,70,18,109,p.steel);rect(x+7,70,7,106,p.metalLight);
        rect(x-3,159,34,17,p.steel);disc(x+3,168,3,p.metalLight);disc(x+25,168,3,p.metalLight);
      }
      rect(61,177,1158,12,p.steel);rect(61,177,1158,3,p.metalLight);
      rect(61,187,1158,4,p.frame);
    }
    function paintEdges(){
      panel([[48,58],[64,70],[64,191],[53,654],[32,654]],p.steel);
      panel([[1232,58],[1216,70],[1216,191],[1227,654],[1248,654]],p.steel);
      for(const x of [48,1232]){
        const sign=x<640?1:-1;
        seam([[x,59],[x-13*sign,653]],p.metalLight,5);
        seam([[x+13*sign,75],[x+12*sign,188],[x+2*sign,650]],p.joint,4);
        for(const y of [222,348,477,602]){
          const xx=x-(y-56)*.022*sign;
          seam([[xx,y],[xx+13*sign,y+7]],p.frame,3);
          disc(xx+6*sign,y+12,2.6,p.metalLight);
        }
      }
      panel([[47,55],[1233,55],[1218,68],[62,68]],p.metalLight);
      rect(62,68,1156,5,p.steel);
      for(const x of [73,238,405,864,1032,1197])disc(x,62,2.6,p.steel);
      panel([[32,650],[1248,650],[1239,660],[41,660]],p.metalLight);
      rect(41,660,1198,6,p.steel);
      // Small hazard strips at the corners leave the front sill quiet.
      for(const x of [65,1102]){
        rect(x,650,113,10,p.safety);
        for(let k=0;k<5;k++){const xx=x+8+k*21;panel([[xx,650],[xx+9,650],[xx+3,660],[xx-6,660]],p.frame);}
      }
    }
  }
  const shell=scene.add.image(0,0,key).setOrigin(0).setDepth(-40);
  scene.storeRoomArt={objects:[shell]};
}
export function animateStoreRoomArt(scene, time) {
  // All architectural lighting is baked into the shell at creation.
}
