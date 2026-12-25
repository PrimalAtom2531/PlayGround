(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const canvas = $('#game'), ctx = canvas.getContext('2d', { alpha: false });
  const map = [
    '################',
    '#..............#',
    '#..##......##..#',
    '#..#........#..#',
    '#..............#',
    '#....##..##....#',
    '#..............#',
    '#..#........#..#',
    '#..#........#..#',
    '#..............#',
    '#....##..##....#',
    '#..............#',
    '#..#........#..#',
    '#..##......##..#',
    '#..............#',
    '################'
  ];
  const W = map[0].length, H = map.length, FOV = Math.PI / 2.9;
  const names = { dm: 'DEATHMATCH', tdm: 'TEAM DEATHMATCH', ctf: 'CAPTURE THE FLAG' };
  const botNames = ['VEX', 'KILO', 'NYX', 'BRICK', 'GHOST', 'ZERO'];
  let mode = 'dm', running = false, paused = true, ended = false, lock = false, last = 0, elapsed = 0;
  let keys = {}, pointer = {x:0,y:0}, player, bots, particles, pickups, flags, score, blueScore, redScore;
  let ammo=30, reserve=120, reloading=false, reloadTime=0, shootCooldown=0, damage=0, hitUntil=0, muzzle=0, bob=0;
  let zbuf=[], viewW=400, viewH=225, rayStep=2, lastFeed=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const norm=a=>{while(a>Math.PI)a-=Math.PI*2;while(a< -Math.PI)a+=Math.PI*2;return a};
  function resize(){const d=Math.min(devicePixelRatio||1,1.3);canvas.width=Math.floor(innerWidth*d);canvas.height=Math.floor(innerHeight*d);viewW=Math.min(480,Math.max(300,Math.floor(canvas.width/2)));viewH=Math.round(viewW*canvas.height/canvas.width);rayStep=1;ctx.imageSmoothingEnabled=false;}
  addEventListener('resize',resize); resize();
  function cell(x,y){const a=Math.floor(x),b=Math.floor(y);return b<0||a<0||b>=H||a>=W?'#':map[b][a]}
  function solid(x,y){return cell(x,y)==='#'}
  function clearLine(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1),steps=Math.ceil(d*8);for(let i=1;i<steps;i++){const t=i/steps;if(solid(x1+(x2-x1)*t,y1+(y2-y1)*t))return false}return true}
  function spawnPoint(team){const points=team===0?[[2,2],[3,12],[2,8],[5,2],[2,5],[5,13]]:[[13,13],[12,3],[13,8],[10,13],[13,5],[10,2]];const p=points[Math.floor(Math.random()*points.length)];return{x:p[0]+.5,y:p[1]+.5}}
  function newMatch(){
    player={x:2.5,y:2.5,a:.2,hp:100,armor:50,team:0,alive:true};
    const count=mode==='dm'?5:6;
    bots=Array.from({length:count},(_,i)=>{const team=mode==='dm'?i%2+1:i%2+1,p=spawnPoint(team);return{id:i,name:botNames[i],x:p.x,y:p.y,a:Math.random()*6.28,hp:100,team,alive:true,respawn:0,fire:Math.random(),think:0,kills:0,shot:0}});
    particles=[];score=0;blueScore=0;redScore=0;elapsed=0;ammo=30;reserve=120;reloading=false;shootCooldown=0;damage=0;ended=false;paused=false;last=performance.now();
    pickups=[{x:8.5,y:4.5,type:'health',active:true,t:0},{x:7.5,y:8.5,type:'armor',active:true,t:0},{x:4.5,y:10.5,type:'ammo',active:true,t:0},{x:11.5,y:6.5,type:'health',active:true,t:0},{x:8.5,y:12.5,type:'ammo',active:true,t:0}];
    flags=mode==='ctf'?{blue:{x:2.5,y:2.5,homeX:2.5,homeY:2.5,carrier:null},red:{x:13.5,y:13.5,homeX:13.5,homeY:13.5,carrier:null}}:null;
    $('#health').textContent='100';$('#armor').textContent='50';$('#ammo').textContent=ammo;$('#reserve').textContent=reserve;$('#kills').textContent='00';$('#blue-score').textContent='0';$('#red-score').textContent='0';$('#mode-name').textContent=names[mode];
    $('#team-score').classList.toggle('hidden',mode==='dm');$('#flag-status').classList.toggle('hidden',mode!=='ctf');$('#overlay').classList.add('hidden');$('#game-screen').classList.remove('hidden');$('#title-screen').classList.add('hidden');
    running=true; requestPointer(); requestAnimationFrame(loop);
  }
  function requestPointer(){if(innerWidth>650&&canvas.requestPointerLock)canvas.requestPointerLock()}
  document.addEventListener('pointerlockchange',()=>{lock=document.pointerLockElement===canvas;if(!lock&&running&&!paused&&!ended)pauseGame()});
  document.addEventListener('mousemove',e=>{if(lock&&!paused){player.a+=e.movementX*.0024;pointer.y=clamp(pointer.y+e.movementY,-80,80)}});
  function pauseGame(){if(!running||ended)return;paused=true;$('#overlay-title').textContent='PAUSED';$('#overlay-sub').textContent='Catch your breath, operator.';$('#overlay-score').textContent=`FRAGS  ${String(score).padStart(2,'0')}     ·     ${names[mode]}`;$('#resume').classList.remove('hidden');$('#overlay').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock()}
  function resumeGame(){if(ended){newMatch();return}paused=false;last=performance.now();$('#overlay').classList.add('hidden');requestPointer()}
  function finish(){ended=true;paused=true;$('#overlay-title').textContent=mode==='dm'?'MATCH OVER':'VICTORY';$('#overlay-sub').textContent=mode==='ctf'?'Flag captured. The arena is yours.':'Combat simulation complete.';$('#overlay-score').textContent=`YOUR FRAGS  ${String(score).padStart(2,'0')}     ·     BLUE ${blueScore}  /  RED ${redScore}`;$('#resume').textContent='PLAY AGAIN  ↻';$('#resume').classList.remove('hidden');$('#overlay').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock()}
  function toast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),1650)}
  function feed(text,assist=false){const f=document.createElement('div');f.className=assist?'assist':'';f.textContent=text;$('#feed').prepend(f);while($('#feed').children.length>4)$('#feed').lastChild.remove();setTimeout(()=>f.remove(),3200)}
  function hurt(amount,source){if(!player.alive)return;let a=Math.min(player.armor,Math.ceil(amount*.55));player.armor-=a;player.hp-=amount-a;damage=.3;$('#damage-flash').classList.add('hit');setTimeout(()=>$('#damage-flash').classList.remove('hit'),110);if(player.hp<=0){player.hp=0;player.alive=false;feed(`YOU WERE ELIMINATED BY ${source}`);setTimeout(()=>{if(!ended){player.hp=100;player.armor=35;const p=spawnPoint(0);player.x=p.x;player.y=p.y;player.alive=true;toast('REDEPLOYED · GET BACK IN THERE')}} ,1600)}updateVitals()}
  function updateVitals(){$('#health').textContent=Math.max(0,Math.ceil(player.hp));$('#armor').textContent=Math.max(0,Math.ceil(player.armor));$('#health-bar').style.width=clamp(player.hp,0,100)+'%';$('#armor-bar').style.width=clamp(player.armor,0,100)+'%'}
  function reload(){if(reloading||ammo===30||reserve<=0||paused)return;reloading=true;reloadTime=1.05;toast('RELOADING PULSE RIFLE')}
  function fire(){if(!running||paused||ended||shootCooldown>0||reloading)return;if(ammo<=0){reload();return}ammo--;$('#ammo').textContent=ammo;shootCooldown=.19;muzzle=.1;bob+=.15;
    const range=12;let target=null,best=.075;for(const b of bots){if(!b.alive)continue;const dx=b.x-player.x,dy=b.y-player.y,d=Math.hypot(dx,dy),ang=Math.abs(norm(Math.atan2(dy,dx)-player.a));const radius=Math.atan2(.33,d);if(d<range&&ang<radius&&ang<best&&clearLine(player.x,player.y,b.x,b.y)){best=ang;target=b}}
    if(target){target.hp-=34;target.shot=1;hitUntil=performance.now()+120;$('#hit-marker').classList.add('show');setTimeout(()=>$('#hit-marker').classList.remove('show'),130);if(target.hp<=0)killBot(target)}
  }
  function killBot(b){b.alive=false;b.respawn=2.1;score++;$('#kills').textContent=String(score).padStart(2,'0');if(mode==='dm'){if(b.team===1)blueScore++;else redScore++}else if(b.team===1)redScore++;else blueScore++;$('#blue-score').textContent=blueScore;$('#red-score').textContent=redScore;feed(`YOU  ›  ${b.name}`);for(let i=0;i<9;i++)particles.push({x:b.x,y:b.y,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,t:.7,color:'#ff7046'});if(flags&&flags.red.carrier===b.id){flags.red.carrier=null;flags.red.x=b.x;flags.red.y=b.y;toast('ENEMY FLAG DROPPED')}if(mode==='dm'&&score>=15||mode!=='dm'&&(blueScore>=10||redScore>=10))finish()}
  function controls(dt){if(!player.alive)return;let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);if(touch.move){forward+=touch.move.y;side+=touch.move.x}const sprint=keys.ShiftLeft||keys.ShiftRight,speed=(sprint?3.8:2.65)*dt;let vx=(Math.cos(player.a)*forward+Math.cos(player.a+Math.PI/2)*side),vy=(Math.sin(player.a)*forward+Math.sin(player.a+Math.PI/2)*side),len=Math.hypot(vx,vy);if(len>0){vx=vx/len*speed;vy=vy/len*speed;const r=.2;if(!solid(player.x+vx+r*Math.sign(vx),player.y))player.x+=vx;if(!solid(player.x,player.y+vy+r*Math.sign(vy)))player.y+=vy;bob+=dt*(sprint?13:9)}else bob*=.92;
    if(keys.Space&&player.jump<=0)player.jump=.55;if(player.jump>0)player.jump-=dt;
    if(keys.KeyR)reload();if(keys.Digit1){}if(keys.Mouse0||touch.firing)fire();
  }
  const touch={move:null,firing:false};
  function botsTick(dt){for(const b of bots){if(!b.alive){b.respawn-=dt;if(b.respawn<=0){const p=spawnPoint(b.team);b.x=p.x;b.y=p.y;b.hp=100;b.alive=true}continue}b.shot=Math.max(0,b.shot-dt);b.think-=dt;if(b.think<=0){b.think=.3+Math.random()*.3;b.target=mode==='ctf'&&b.team===2?{x:flags.blue.x,y:flags.blue.y}:player}
      const target=b.target||player,dx=target.x-b.x,dy=target.y-b.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);b.a=a;const toward=clearLine(b.x,b.y,target.x,target.y);if(d>2.6||!toward){const sp=(b.team===2?1.1:1.25)*dt,xx=Math.cos(a)*sp,yy=Math.sin(a)*sp;if(!solid(b.x+xx+Math.sign(xx)*.2,b.y))b.x+=xx;if(!solid(b.x,b.y+yy+Math.sign(yy)*.2))b.y+=yy;if(Math.random()<.015)b.a+=Math.random()-.5}
      if(toward&&d<8&&b.fire<=0){b.fire=1.05+Math.random()*1.3;if(Math.random()<clamp((8-d)/9,.15,.65)){if(mode==='dm'||b.team!==0)hurt(7+Math.random()*8,b.name)}else if(Math.random()<.3)particles.push({x:player.x+Math.cos(player.a)*1.5,y:player.y+Math.sin(player.a)*1.5,t:.2,color:'#ffb45c'});}else b.fire-=dt;
    }}
  function objectives(dt){if(mode==='ctf'){for(const key of ['blue','red']){const f=flags[key];if(f.carrier!==null){const carrier=bots.find(b=>b.id===f.carrier);if(carrier){f.x=carrier.x;f.y=carrier.y}}}
      const red=flags.red;if(!red.carrier&&Math.hypot(player.x-red.x,player.y-red.y)<.65){red.carrier='player';toast('ENEMY FLAG TAKEN · RETURN TO BASE')}
      if(red.carrier==='player'&&Math.hypot(player.x-flags.blue.homeX,player.y-flags.blue.homeY)<1){blueScore++;$('#blue-score').textContent=blueScore;red.carrier=null;red.x=red.homeX;red.y=red.homeY;toast('FLAG CAPTURED!');feed('FLAG CAPTURED');if(blueScore>=3)finish()}
      const blue=flags.blue;if(!blue.carrier&&Math.hypot(player.x-blue.x,player.y-blue.y)<.65){blue.carrier='player';toast('YOUR FLAG RECOVERED')}
      $('#flag-status').textContent=red.carrier==='player'?'⚑ ENEMY FLAG IN HAND · RETURN TO BLUE BASE':blue.carrier==='player'?'⚑ YOUR FLAG · RETURN TO BASE':'⚑ CAPTURE ENEMY FLAG · DEFEND YOUR BASE';
    }
    for(const p of pickups){if(!p.active){p.t-=dt;if(p.t<=0)p.active=true;continue}if(Math.hypot(player.x-p.x,player.y-p.y)<.6){let got=false;if(p.type==='health'&&player.hp<100){player.hp=Math.min(100,player.hp+35);got=true;toast('HEALTH +35')}if(p.type==='armor'&&player.armor<100){player.armor=Math.min(100,player.armor+35);got=true;toast('ARMOR +35')}if(p.type==='ammo'&&reserve<180){reserve=Math.min(180,reserve+45);$('#reserve').textContent=reserve;got=true;toast('AMMO +45')}if(got){p.active=false;p.t=12;updateVitals()}}}
  }

  const scene=document.createElement('canvas'),g=scene.getContext('2d');
  function cast(angle){let dx=Math.cos(angle),dy=Math.sin(angle),mx=Math.floor(player.x),my=Math.floor(player.y),ddx=Math.abs(1/(dx||.00001)),ddy=Math.abs(1/(dy||.00001)),sx=dx<0?-1:1,sy=dy<0?-1:1,sdx=(dx<0?player.x-mx:mx+1-player.x)*ddx,sdy=(dy<0?player.y-my:my+1-player.y)*ddy,side=0,steps=0;while(steps++<32){if(sdx<sdy){sdx+=ddx;mx+=sx;side=0}else{sdy+=ddy;my+=sy;side=1}if(cell(mx+.01,my+.01)==='#')break}let dist=side?sdy-ddy:sdx-ddx;dist=Math.max(.08,dist*Math.cos(angle-player.a));let wallX=side?player.x+dist*dx:player.y+dist*dy;wallX-=Math.floor(wallX);return{dist,side,wallX,mx,my}}
  function renderWorld(){
    scene.width=viewW;scene.height=viewH;g.imageSmoothingEnabled=false;
    const horizon=Math.floor(viewH*.49+pointer.y*.15-(player.jump>0?Math.sin((.55-player.jump)/.55*Math.PI)*viewH*.08:0));
    const sky=g.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#172128');sky.addColorStop(.7,'#29383b');sky.addColorStop(1,'#7b7968');g.fillStyle=sky;g.fillRect(0,0,viewW,horizon);
    const floor=g.createLinearGradient(0,horizon,0,viewH);floor.addColorStop(0,'#5f6055');floor.addColorStop(.17,'#343b38');floor.addColorStop(1,'#131b1c');g.fillStyle=floor;g.fillRect(0,horizon,viewW,viewH-horizon);
    g.lineWidth=1;for(let r=1;r<13;r++){const y=horizon+Math.pow(r/13,1.7)*(viewH-horizon);g.strokeStyle=`rgba(180,184,160,${.10*(1-r/15)})`;g.beginPath();g.moveTo(0,y);g.lineTo(viewW,y);g.stroke()}
    const rays=Math.ceil(viewW/rayStep);zbuf=new Array(rays);for(let i=0;i<rays;i++){let x=i*rayStep,a=player.a-FOV/2+(x/viewW)*FOV,hit=cast(a);zbuf[i]=hit.dist;const height=Math.min(viewH*2,viewH/hit.dist),top=Math.floor(horizon-height*.53),shade=clamp(1-hit.dist/13,.18,1)*(hit.side?.74:1),pattern=(Math.floor(hit.wallX*12)%3===0?.81:1),base=hit.wallX>.4&&hit.wallX<.58?.76:1;let r=85*shade*pattern*base,gg=102*shade*pattern*base,bb=92*shade*pattern*base;g.fillStyle=`rgb(${r|0},${gg|0},${bb|0})`;g.fillRect(x,top,rayStep+1,height);if(Math.floor(hit.wallX*8)%2===0){g.fillStyle=`rgba(215,203,166,${.12*shade})`;g.fillRect(x,top,rayStep+1,2)}if(hit.wallX>.46&&hit.wallX<.54){g.fillStyle=`rgba(244,112,67,${.18*shade})`;g.fillRect(x,top+height*.48,rayStep+1,2)}g.fillStyle=`rgba(5,10,13,${clamp(hit.dist/14,.08,.78)})`;g.fillRect(x,top,rayStep+1,height)}
    for(let i=0;i<8;i++){const xx=((i*137+Math.sin(elapsed*1.7+i)*12)%viewW),yy=horizon*.13+(i%3)*horizon*.19;g.fillStyle=`rgba(255,181,105,${.14+Math.sin(elapsed*2+i)*.08})`;g.fillRect(xx,yy,2,2)}
    const sprites=[];for(const b of bots)if(b.alive)sprites.push({x:b.x,y:b.y,type:'bot',data:b});for(const p of pickups)if(p.active)sprites.push({x:p.x,y:p.y,type:p.type,data:p});if(flags){for(const team of ['blue','red']){const f=flags[team];if(f.carrier!=='player'&&f.carrier===null)sprites.push({x:f.x,y:f.y,type:team+'flag',data:f})}}
    sprites.sort((a,b)=>Math.hypot(b.x-player.x,b.y-player.y)-Math.hypot(a.x-player.x,a.y-player.y));for(const s of sprites)drawSprite(s,horizon);
    drawWeapon();ctx.imageSmoothingEnabled=true;ctx.drawImage(scene,0,0,canvas.width,canvas.height);drawMini();
  }
  function drawSprite(s,horizon){const dx=s.x-player.x,dy=s.y-player.y,d=Math.hypot(dx,dy),ang=norm(Math.atan2(dy,dx)-player.a);if(Math.abs(ang)>FOV*.66||d<.16)return;const sx=(.5+ang/FOV)*viewW,zi=Math.floor(sx/rayStep);if(zi>=0&&zi<zbuf.length&&d>zbuf[zi]+.3)return;const size=viewH/d,foot=horizon+size*.48,scale=clamp(size/95,.28,2.4);g.save();g.translate(sx,foot);
    if(s.type==='bot'){const b=s.data,col=b.team===1?'#55b9df':'#ed684b',shade=b.team===1?'#244454':'#552e2b';g.scale(scale,scale);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,15,4,0,0,Math.PI*2);g.fill();g.fillStyle=shade;g.fillRect(-10,-43,7,28);g.fillRect(4,-43,7,28);g.fillStyle=col;g.fillRect(-12,-72,24,31);g.fillStyle='#79847f';g.fillRect(-8,-86,16,15);g.fillStyle='#20292c';g.fillRect(-10,-80,20,5);g.fillStyle=col;g.fillRect(-18,-68,7,19);g.fillRect(11,-68,7,19);g.fillStyle='#252d2e';g.fillRect(7,-61,25,5);g.fillStyle='#ffb172';g.fillRect(28,-60,5,2);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-17,-97,34,5);g.fillStyle=b.team===1?'#55d8ff':'#ff765b';g.fillRect(-17,-97,34*b.hp/100,4);if(d<6){g.fillStyle='#e0e3da';g.font='8px monospace';g.textAlign='center';g.fillText(b.name,0,-101)}}
    else if(s.type==='health'||s.type==='armor'||s.type==='ammo'){const color=s.type==='health'?'#ff6b48':s.type==='armor'?'#55d6d0':'#e8c46c';g.scale(scale,scale);g.translate(0,Math.sin(elapsed*3+s.x)*3);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,11,3,0,0,Math.PI*2);g.fill();g.fillStyle='rgba(6,14,17,.88)';g.fillRect(-9,-24,18,18);g.strokeStyle=color;g.lineWidth=2;g.strokeRect(-9,-24,18,18);g.fillStyle=color;if(s.type==='health'){g.fillRect(-2,-21,4,12);g.fillRect(-6,-17,12,4)}else if(s.type==='armor'){g.beginPath();g.moveTo(0,-22);g.lineTo(6,-19);g.lineTo(5,-12);g.lineTo(0,-9);g.lineTo(-5,-12);g.lineTo(-6,-19);g.fill()}else{g.fillRect(-5,-20,10,3);g.fillRect(-5,-14,10,3)}}
    else {g.scale(scale,scale);const color=s.type==='redflag'?'#ff594b':'#5dcaff';g.fillStyle='#a9b2a7';g.fillRect(-1,-38,2,38);g.fillStyle=color;g.beginPath();g.moveTo(1,-38);g.lineTo(20,-32);g.lineTo(1,-24);g.fill();g.fillStyle=color;g.beginPath();g.ellipse(0,0,9,3,0,0,Math.PI*2);g.fill()}
    g.restore();
  }
  function drawWeapon(){const w=viewW,h=viewH,move=Math.sin(bob)*2;g.save();g.translate(w*.69+move,h*.93+(muzzle?3:0));g.fillStyle='#10191d';g.beginPath();g.moveTo(-20,0);g.lineTo(-10,-61);g.lineTo(22,-78);g.lineTo(57,-69);g.lineTo(70,0);g.fill();g.fillStyle='#344248';g.beginPath();g.moveTo(-9,-53);g.lineTo(16,-85);g.lineTo(48,-81);g.lineTo(65,-16);g.lineTo(21,-4);g.fill();g.fillStyle='#192329';g.fillRect(14,-113,17,60);g.fillStyle='#516168';g.fillRect(17,-108,11,47);g.fillStyle='#131c20';g.fillRect(8,-117,29,12);g.fillStyle='#29373b';g.fillRect(17,-131,11,18);g.fillStyle='#ff7048';g.fillRect(19,-129,7,3);g.fillStyle='#788783';g.fillRect(-1,-55,17,12);if(muzzle){g.fillStyle='rgba(255,214,119,.9)';g.beginPath();g.moveTo(21,-137);g.lineTo(8,-164);g.lineTo(24,-155);g.lineTo(39,-174);g.lineTo(34,-140);g.fill()}g.restore()}
  function drawMini(){const c=$('#minimap'),m=c.getContext('2d'),scale=7.2;m.clearRect(0,0,120,120);m.save();m.translate(60-player.x*scale,60-player.y*scale);for(let y=0;y<H;y++)for(let x=0;x<W;x++){m.fillStyle=map[y][x]==='#'?'#596368':'rgba(104,133,130,.16)';m.fillRect(x*scale,y*scale,scale-.5,scale-.5)}for(const b of bots)if(b.alive){m.fillStyle=b.team===1?'#58d9ff':'#ff7457';m.beginPath();m.arc(b.x*scale,b.y*scale,2.5,0,7);m.fill()}for(const p of pickups)if(p.active){m.fillStyle=p.type==='health'?'#ff7457':p.type==='armor'?'#56d6d0':'#e8c46c';m.fillRect(p.x*scale-1,p.y*scale-1,2,2)}if(flags)for(const t of ['blue','red']){const f=flags[t];if(!f.carrier){m.fillStyle=t==='blue'?'#5dcaff':'#ff594b';m.fillRect(f.x*scale-2,f.y*scale-2,4,4)}}m.fillStyle='#fff4d8';m.beginPath();m.arc(player.x*scale,player.y*scale,2.5,0,7);m.fill();m.strokeStyle='#fff4d8';m.beginPath();m.moveTo(player.x*scale,player.y*scale);m.lineTo((player.x+Math.cos(player.a)*1.7)*scale,(player.y+Math.sin(player.a)*1.7)*scale);m.stroke();m.restore()}
  function tick(dt){elapsed+=dt;shootCooldown=Math.max(0,shootCooldown-dt);muzzle=Math.max(0,muzzle-dt);if(reloading){reloadTime-=dt;if(reloadTime<=0){const take=Math.min(30-ammo,reserve);ammo+=take;reserve-=take;$('#ammo').textContent=ammo;$('#reserve').textContent=reserve;reloading=false}}if(player.alive){controls(dt);botsTick(dt);objectives(dt)}for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}particles=particles.filter(p=>p.t>0);const remaining=Math.max(0,300-elapsed);$('#clock').textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(Math.floor(remaining%60)).padStart(2,'0')}`;if(remaining<=0&&!ended)finish();updateVitals()}
  function loop(now){if(!running)return;const dt=Math.min(.04,(now-last)/1000||0);last=now;if(!paused&&!ended)tick(dt);if(!paused||ended)renderWorld();if(running)requestAnimationFrame(loop)}
  document.querySelectorAll('.mode-card').forEach(card=>card.addEventListener('click',()=>{document.querySelectorAll('.mode-card').forEach(c=>c.classList.remove('active'));card.classList.add('active');mode=card.dataset.mode}));
  $('#launch').addEventListener('click',newMatch);$('#pause-btn').addEventListener('click',pauseGame);$('#resume').addEventListener('click',resumeGame);$('#restart').addEventListener('click',newMatch);$('#quit').addEventListener('click',()=>{running=false;paused=true;if(document.pointerLockElement)document.exitPointerLock();$('#game-screen').classList.add('hidden');$('#title-screen').classList.remove('hidden');$('#overlay').classList.add('hidden');$('#resume').textContent='RESUME MATCH  ↗'});
  addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&running){if(!paused)pauseGame();else if(!ended)resumeGame()}if(e.code==='KeyR')reload()});addEventListener('keyup',e=>keys[e.code]=false);
  canvas.addEventListener('mousedown',e=>{if(e.button===0){keys.Mouse0=true;if(!lock&&innerWidth>650)requestPointer();else if(innerWidth<=650)fire()}});addEventListener('mouseup',()=>keys.Mouse0=false);canvas.addEventListener('touchstart',e=>{if(e.touches.length===1){pointer.touchX=e.touches[0].clientX;pointer.touchY=e.touches[0].clientY}},{passive:true});canvas.addEventListener('touchmove',e=>{if(e.touches.length===1&&pointer.touchX!==undefined){const t=e.touches[0],dx=t.clientX-pointer.touchX;player.a+=dx*.009;pointer.touchX=t.clientX;pointer.touchY=t.clientY}},{passive:true});
  const stick=$('#stick');let stickId=null;stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stickMove(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)stickMove(e)});function stickMove(e){const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=34,x=dx/Math.max(max,len),y=dy/Math.max(max,len);touch.move={x,y:-y};stick.firstElementChild.style.transform=`translate(${x*max}px,${y*max}px)`}stick.addEventListener('pointerup',()=>{stickId=null;touch.move=null;stick.firstElementChild.style.transform=''});$('#touch-fire').addEventListener('pointerdown',e=>{e.preventDefault();touch.firing=true;fire()});$('#touch-fire').addEventListener('pointerup',()=>touch.firing=false);$('#touch-jump').addEventListener('pointerdown',e=>{e.preventDefault();keys.Space=true;setTimeout(()=>keys.Space=false,100)});
})();

