// Store Room background "Neon Arcade" — art. Ported verbatim from store-room-sample-neon gaming room.html.
// Build the architectural layer once. Presets, players and their bodies are
// owned by the host scene, separately from the room shell.
export function createStoreRoomArt(scene, layout) {
  const {ROOM_W: W, ROOM_H: H, FLOOR: floor, PALETTE: p} = layout;
  const key = 'store-room/neon/shell-v1';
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
    function luminous(points,accent) {
      c.save();c.lineJoin='bevel';c.lineCap='round';
      for(const [width,alpha] of [[16,.06],[9,.15],[4,.88]]){
        c.globalAlpha=alpha;seam(points,accent,width);
      }
      c.restore();
    }
    function paintFloor(){
      rect(40,floor.y,1200,floor.h,p.deck);
      // Broad deck modules use chamfered joints instead of a busy neon grid.
      for(let r=0;r<4;r++)for(let k=-1;k<6;k++){
        const x=59+k*238+(r%2)*119,y=floor.y+r*127;
        panel([[x+11,y+2],[x+223,y+2],[x+236,y+15],[x+236,y+114],[x+226,y+125],[x+13,y+125],[x+2,y+115],[x+2,y+12]],p.plates[(r+k+5)%3]);
        seam([[x+13,y+4],[x+221,y+4],[x+232,y+15]],p.seam,2);
        if((r+k)%3===0)seam([[x+17,y+116],[x+34,y+116]],p.seam,3);
      }
      // Tinted bounce from the LED channels, painted once into the floor.
      for(const [x,col] of [[64,p.cyan],[1216,p.pink]]){
        const wash=c.createRadialGradient(x,387,0,x,387,318);
        wash.addColorStop(0,col);wash.addColorStop(1,'transparent');
        c.save();c.globalAlpha=.15;rect(52,191,1180,466,wash);c.restore();
      }
      for(const [x,d,col] of [[76,1,p.cyan],[1204,-1,p.pink]]){
        luminous([[x+28*d,235],[x,263],[x,356]],col);
        luminous([[x,476],[x,580],[x+42*d,622],[x+155*d,622]],col);
        for(let k=0;k<3;k++)seam([[x+11*d,549+k*9],[x+20*d,540+k*9]],col,2);
      }
    }
    function paintBackWall(){
      rect(61,68,1158,121,p.wall);
      for(const x of [78,843]){
        panel([[x+14,81],[x+345,81],[x+359,95],[x+359,157],[x+346,171],[x+14,171],[x,157],[x,95]],p.wallPanel);
        seam([[x+14,83],[x+342,83],[x+355,96]],p.seam,2);
      }
      // An illuminated glass recess with a striped sun and two mountain layers.
      const screen=[[472,74],[807,74],[827,93],[827,149],[808,168],[473,168],[454,149],[454,93]];
      panel(screen,p.dark);
      c.save();path([[479,81],[801,81],[818,97],[818,145],[802,160],[478,160],[463,145],[463,97]]);
      c.closePath();c.clip();
      const sky=c.createLinearGradient(0,82,0,153);
      sky.addColorStop(0,p.sky);sky.addColorStop(1,p.dusk);rect(455,76,376,94,sky);
      for(const [x,y] of [[499,94],[519,105],[560,90],[592,97],[690,92],[754,99],[784,89]])disc(x,y,2,p.star);
      c.save();c.beginPath();c.arc(666,119,26,0,Math.PI*2);c.clip();
      rect(638,91,55,29,p.peach);
      for(const [y,h] of [[122,5],[130,4],[137,3],[143,2]])rect(638,y,55,h,p.pink);
      c.restore();
      panel([[456,151],[504,119],[524,127],[553,107],[611,143],[641,127],[671,145],[713,119],[752,138],[794,107],[825,132],[825,165],[456,165]],p.ridge);
      const ridge=[[460,157],[510,137],[535,144],[573,118],[616,147],[644,142],[680,154],[730,132],[764,142],[805,123],[826,139]];
      panel([...ridge,[826,165],[460,165]],p.land);seam(ridge,p.lilac,2);
      c.restore();
      luminous([[454,105],[454,92],[472,74],[536,74]],p.cyan);
      luminous([[745,168],[808,168],[827,149],[827,137]],p.pink);
      rect(61,177,1158,14,p.dark);
      luminous([[79,181],[414,181],[428,175]],p.cyan);
      luminous([[852,175],[866,181],[1201,181]],p.pink);
    }
    function paintEdges(){
      panel([[47,55],[1233,55],[1217,68],[63,68]],p.rail);
      seam([[67,66],[1214,66]],p.seam,3);
      for(const [x,d,col] of [[48,1,p.cyan],[1232,-1,p.pink]]){
        panel([[x,56],[x+16*d,71],[x+14*d,193],[x+5*d,652],[x-16*d,652]],p.rail);
        seam([[x+11*d,76],[x+10*d,192],[x-2*d,640]],p.dark,4);
        luminous([[x+5*d,92],[x+4*d,179],[x-1*d,301]],col);
        luminous([[x-5*d,475],[x-10*d,631]],col);
        for(const y of [318,337,356]){
          const xx=x-5*d;seam([[xx,y],[xx+8*d,y-7]],p.seam,3);
        }
      }
      panel([[32,651],[1248,651],[1238,662],[42,662]],p.rail);
      rect(43,662,1194,5,p.dark);
      luminous([[70,654],[306,654],[312,650],[365,650]],p.cyan);
      luminous([[915,650],[968,650],[974,654],[1210,654]],p.pink);
    }
  }
  const shell=scene.add.image(0,0,key).setOrigin(0).setDepth(-40);
  scene.storeRoomArt={objects:[shell]};
}
export function animateStoreRoomArt(scene, time) {
  // All architectural lighting is baked into the shell at creation.
}
