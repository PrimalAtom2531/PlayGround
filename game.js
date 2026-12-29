import * as THREE from 'three';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d12);
scene.fog = new THREE.FogExp2(0x0b1115, 0.011);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 110);
camera.position.set(0, 1.72, 5.5);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;

const mats = {};
function material(color, roughness=.8, extra={}) { const key = `${color}_${roughness}_${JSON.stringify(extra)}`; return mats[key] ||= new THREE.MeshStandardMaterial({color, roughness, ...extra}); }
const dark = material(0x171a18), wood = material(0x483a2b), fadedWood = material(0x725839), cream = material(0xb7a77c), rust = material(0x58342a), red = material(0x942f29), gold = material(0xd1aa58, .47, {emissive:0x33200a}), teal = material(0x435856), cloth = material(0x292a28), glowGold = material(0xffc866,.35,{emissive:0x9f4e12,emissiveIntensity:2}), glowRed=material(0xff4536,.35,{emissive:0x8d120c,emissiveIntensity:1.7}), eyeMat=material(0xff3827,.3,{emissive:0xb61407,emissiveIntensity:3});
scene.add(new THREE.HemisphereLight(0x98a7bd, 0x19140e, 1.15));
const moon = new THREE.DirectionalLight(0x9bb6d3, 1.7); moon.position.set(-15,27,9); moon.castShadow=true; moon.shadow.mapSize.set(1024,1024); moon.shadow.camera.left=-34; moon.shadow.camera.right=34; moon.shadow.camera.top=34; moon.shadow.camera.bottom=-34; moon.shadow.bias=-.001; scene.add(moon);
const redLight = new THREE.PointLight(0xe63d2d, 45, 22, 2); redLight.position.set(0,5,-17); scene.add(redLight);
const amberLight = new THREE.PointLight(0xffb84e, 42, 19, 2); amberLight.position.set(-13,5,-18); scene.add(amberLight);
const blueLight = new THREE.PointLight(0x597894, 32, 20, 2); blueLight.position.set(14,6,-19); scene.add(blueLight);

function mesh(geometry, mat, x=0,y=0,z=0, parent=scene) { const o=new THREE.Mesh(geometry,mat); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o; }
function box(x,y,z,sx,sy,sz,mat,parent=scene){return mesh(new THREE.BoxGeometry(sx,sy,sz),mat,x,y,z,parent)}
function cylinderBetween(a,b,r1,r2,mat,parent=scene,radial=8){const d=new THREE.Vector3().subVectors(b,a);const m=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),radial),mat,...a.clone().add(b).multiplyScalar(.5).toArray(),parent);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m}
function sphere(x,y,z,r,mat,parent=scene,detail=10){return mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat,x,y,z,parent)}
function torus(x,y,z,r,t,mat,parent=scene){return mesh(new THREE.TorusGeometry(r,t,8,48),mat,x,y,z,parent)}
function addGround(){
  const floor=mesh(new THREE.CircleGeometry(39,96),material(0x20221f),0,-.12,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  const inner=mesh(new THREE.CircleGeometry(25,96),material(0x292720),0,-.105,0);inner.rotation.x=-Math.PI/2;
  for(let i=0;i<18;i++){const a=i*Math.PI/9;const r=24.5;const tile=box(Math.cos(a)*r,-.055,Math.sin(a)*r,3.15,.08,.31,i%2?material(0x3b3429):material(0x4b4030));tile.rotation.y=-a;}
  for(let i=0;i<64;i++){const a=i*Math.PI/32;const x=Math.cos(a)*34,z=Math.sin(a)*34;const p=box(x,.55,z,.16,1.1,.16,wood);const b=box(x,.45,z,.24,.19,.24,material(0x28221c));}
  for(const y of [.27,.68]){const rail=mesh(new THREE.TorusGeometry(34,y===.27?.045:.035,5,128),fadedWood,0,y,0);rail.rotation.x=Math.PI/2;}
  for(let i=0;i<48;i++){const a=i*Math.PI/24;const x=Math.cos(a)*34,z=Math.sin(a)*34;const bulb=sphere(x,1.12,z,.095,i%3===0?glowRed:glowGold);}
  const platform=mesh(new THREE.CylinderGeometry(6.3,6.6,.36,64),material(0x453b2b),0,.08,-13);platform.receiveShadow=true;
  const trim=mesh(new THREE.TorusGeometry(6.35,.12,8,64),gold,0,.29,-13);trim.rotation.x=Math.PI/2;
  // Scatter worn boards, tickets and tiny grass tufts around the midway.
  for(let i=0;i<42;i++){const a=i*2.399,r=8+(i%7)*3.3,x=Math.cos(a)*r,z=Math.sin(a)*r;const plank=box(x,-.03,z,.28+Math.random()*.55,.035,.12,i%3?wood:rust);plank.rotation.y=a;}
}
function makeSign(text,x,y,z,w,h,color='#e1bd68'){
 const c=document.createElement('canvas');c.width=512;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#181510';ctx.fillRect(0,0,512,160);ctx.strokeStyle=color;ctx.lineWidth=7;ctx.strokeRect(9,9,494,142);ctx.fillStyle=color;ctx.font='bold 64px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,80);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});const p=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z);return p;
}
function buildTent(x,z,scale=1){
 const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(scale);
 mesh(new THREE.CylinderGeometry(5.1,5.8,4.6,12,1,true),material(0x6c2922,{roughness:.9}),0,2.3,0,g);
 mesh(new THREE.ConeGeometry(5.9,2.4,12,1,true),material(0xa54131),0,5.8,0,g);
 mesh(new THREE.CylinderGeometry(5.88,5.2,.22,12),gold,0,4.55,0,g);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const p=box(Math.cos(a)*5.15,2.25,Math.sin(a)*5.15,.09,4.35,.09,wood,g);}
 box(0,1.18,5.63,2.4,2.35,.18,dark,g);box(-1.25,.06,5.66,.08,2.5,.16,gold,g);box(1.25,.06,5.66,.08,2.5,.16,gold,g);
 const sign=makeSign('FREAK SHOW',x,5.22,z+5.7,3.8,.65,'#f1c861');sign.rotation.y=Math.PI;
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const b=sphere(x+Math.cos(a)*5.22,4.18,z+Math.sin(a)*5.22,.11,i%2?glowGold:glowRed);}
 return g;
}
function buildFerris(){
 const x=14,z=-20,y=8,r=6.4;
 const rim=torus(x,y,z,r,.2,material(0x534838));
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const end=new THREE.Vector3(x+Math.cos(a)*r,y+Math.sin(a)*r,z);cylinderBetween(new THREE.Vector3(x,y,z),end,.055,.055,gold);sphere(end.x,end.y,end.z,.19,gold);}
 sphere(x,y,z,.4,material(0x322a20));
 cylinderBetween(new THREE.Vector3(x-2,0,z),new THREE.Vector3(x,y,z),.22,.17,wood);cylinderBetween(new THREE.Vector3(x+2,0,z),new THREE.Vector3(x,y,z),.22,.17,wood);
 cylinderBetween(new THREE.Vector3(x-3.6,0,z),new THREE.Vector3(x+3.6,0,z),.14,.14,wood);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const gx=x+Math.cos(a)*r,gy=y+Math.sin(a)*r;const pod=box(gx,gy-.58,z,.9,.82,.72,i%3===0?red:teal);box(gx,gy-.16,z,.94,.12,.78,gold);cylinderBetween(new THREE.Vector3(gx,gy,z),new THREE.Vector3(gx,gy-.25,z),.045,.045,dark);}
 for(let i=0;i<42;i++){const a=i*Math.PI/21;sphere(x+Math.cos(a)*r,y+Math.sin(a)*r,z-.18,.075,i%4?glowGold:glowRed);}
 box(x,1,z,.4,1.8,.5,dark);
}
function buildCarousel(){
 const x=-13,z=-15;
 const base=mesh(new THREE.CylinderGeometry(4.4,4.5,.45,32),material(0x47382b),x,.2,z);torus(x,.44,z,4.15,.11,gold).rotation.x=Math.PI/2;
 cylinderBetween(new THREE.Vector3(x,.5,z),new THREE.Vector3(x,4.4,z),.26,.19,gold);
 const roof=mesh(new THREE.ConeGeometry(4.6,1.6,12),material(0x7b3028),x,4.9,z);roof.rotation.y=Math.PI/12;
 const roofEdge=mesh(new THREE.CylinderGeometry(4.63,4.63,.17,12),gold,x,4.25,z);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;const px=x+Math.cos(a)*3.7,pz=z+Math.sin(a)*3.7;cylinderBetween(new THREE.Vector3(px,.5,pz),new THREE.Vector3(px,4.3,pz),.06,.05,cream);sphere(px,4.36,pz,.13,glowGold);
  const horse=new THREE.Group();scene.add(horse);horse.position.set(px,.9,pz);horse.rotation.y=-a;const body=sphere(0,.27,0,.36,cream,horse);body.scale.set(1.25,.63,.48);sphere(.37,.56,0,.19,cream,horse);cylinderBetween(new THREE.Vector3(-.16,.12,-.25),new THREE.Vector3(-.22,-.42,-.25),.055,.045,dark,horse);cylinderBetween(new THREE.Vector3(.2,.12,.25),new THREE.Vector3(.24,-.42,.25),.055,.045,dark,horse);horse.userData.spin=a;
 }
 for(let i=0;i<12;i++){const a=i*Math.PI/6;sphere(x+Math.cos(a)*4.48,4.33,z+Math.sin(a)*4.48,.095,i%2?glowRed:glowGold);}
 makeSign('TICKETS',-13,5.75,-10.3,3.1,.7,'#d9ae5e').rotation.y=Math.PI;
}
function buildStalls(){
 const stalls=[[-22,-10,'PRIZES',0x8a5b37],[23,-12,'CANDY',0x9b4234],[-22,5,'CLOSED',0x484544],[22,5,'PHOTOS',0x446163]];
 for(const [x,z,label,col] of stalls){box(x,1.3,z,5,2.6,3.2,material(col));box(x,2.8,z,5.5,.18,3.6,gold);const roof=mesh(new THREE.ConeGeometry(3.7,1.55,4),material(col),x,3.55,z);roof.rotation.y=Math.PI/4;box(x,1.7,z+1.67,4.2,.16,.12,wood);for(let i=-2;i<=2;i++){sphere(x+i*.85,2.85,z+1.7,.09,glowGold);}
 makeSign(label,x,2.25,z+1.71,2.6,.55,'#f0c66f');}
}
function buildStreetlights(){
 for(const [x,z] of [[-8,-4],[8,-4],[-23,-22],[23,-24],[-27,15],[27,13]]){
  cylinderBetween(new THREE.Vector3(x,0,z),new THREE.Vector3(x,5.5,z),.12,.09,dark);cylinderBetween(new THREE.Vector3(x,5.5,z),new THREE.Vector3(x+.6,5.5,z),.08,.06,dark);sphere(x+.7,5.4,z,.22,glowGold);const l=new THREE.PointLight(0xffb84e,11,9,2);l.position.set(x+.7,5,z);scene.add(l);
 }
}
function buildTrees(){
 for(const [x,z,s] of [[-30,-27,1.2],[30,-30,1.4],[-31,0,1],[31,7,1.25],[-28,27,1.2],[28,27,1.1]]){
  cylinderBetween(new THREE.Vector3(x,0,z),new THREE.Vector3(x,5*s,z),.32*s,.2*s,material(0x29241f));
  for(let i=0;i<5;i++){const a=i*2.4;const from=new THREE.Vector3(x,2+i*.55,z),to=new THREE.Vector3(x+Math.cos(a)*2.8*s,4+i*.45,z+Math.sin(a)*2.8*s);cylinderBetween(from,to,.16*s,.035*s,material(0x29241f));}
 }
}
function buildWorld(){
 addGround();buildTent(0,-29,.92);buildTent(-24,-25,.61);buildFerris();buildCarousel();buildStalls();buildStreetlights();buildTrees();
 // Ticket booth and a glowing, battered mystery chest.
 box(0,.8,12,3.2,1.6,2.3,wood);box(0,1.65,12,3.7,.2,2.7,red);box(0,1.3,10.82,1.1,.6,.08,dark);makeSign('BOX',0,2.05,10.58,1.2,.38,'#f3c95f').rotation.y=Math.PI;
 const chest=box(-8,.62,8,1.4,1.05,1.05,material(0x34261a));box(-8,1.2,8,1.5,.16,1.15,gold);sphere(-8,1.34,7.45,.12,glowGold);const chestLight=new THREE.PointLight(0xffbd51,18,8,2);chestLight.position.set(-8,1.7,8);scene.add(chestLight);
 // Strung bulbs criss-cross above the playable midway.
 for(const [ax,az,bx,bz] of [[-20,-20,20,-20],[-22,2,22,-8],[-18,14,17,-17]]){const a=new THREE.Vector3(ax,8,az),b=new THREE.Vector3(bx,8,bz);cylinderBetween(a,b,.022,.022,material(0x55452e));for(let i=0;i<14;i++){const t=i/13,p=a.clone().lerp(b,t);p.y-=Math.sin(t*Math.PI)*1.7;sphere(p.x,p.y,p.z,.09,i%4===0?glowRed:glowGold);}}
 // Moon and quiet stars.
 const moonDisc=sphere(-27,22,-42,4.4,material(0xc3d0d0,.95,{emissive:0x344050,emissiveIntensity:.22}));
 const starsGeo=new THREE.BufferGeometry(),pos=[];for(let i=0;i<420;i++){const a=Math.random()*Math.PI*2, y=10+Math.random()*38,r=55+Math.random()*20;pos.push(Math.cos(a)*r,y,Math.sin(a)*r-15);}starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));scene.add(new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0xa9bac0,size:.12,transparent:true,opacity:.7})));
}
buildWorld();

// The service revolver is part of the camera rig, so the gun stays in view while aiming.
const gun = new THREE.Group(); camera.add(gun); gun.position.set(.31,-.28,-.55); gun.rotation.set(-.08,.02,0);
const gunMetal=material(0x292d2c,.32,{metalness:.65}), gunGrip=material(0x4a3428,.82);
box(0,0,-.12,.22,.18,.48,gunMetal,gun);box(0,-.07,.04,.15,.2,.13,gunGrip,gun);box(0,.075,-.31,.15,.09,.35,gunMetal,gun);box(0,.09,-.51,.09,.09,.17,gunMetal,gun);
const barrel=mesh(new THREE.CylinderGeometry(.045,.045,.38,10),gunMetal,0,.04,-.62,gun);barrel.rotation.x=Math.PI/2;
box(0,.13,-.28,.04,.018,.16,gold,gun);
const muzzleGlow=sphere(0,0,-.78,.16,glowGold,gun);muzzleGlow.visible=false;
const muzzleLight=new THREE.PointLight(0xffa94e,0,4,2);gun.add(muzzleLight);muzzleLight.position.set(0,0,-.72);

const zombieMat=material(0x48534a,.98), zombieCloth=material(0x393a35), zombieSkin=material(0x75816d,.95), zombieBlood=material(0x41221e), allyUniform=material(0x35413e), allySkin=material(0xb18b6c),
      zombieLimbMat=material(0x4d574d), mutedEye=material(0xe54734,.3,{emissive:0x89140d,emissiveIntensity:2});
const zombies=[];
function makeZombie(x,z){
 const root=new THREE.Group();scene.add(root);root.position.set(x,0,z);root.rotation.y=Math.random()*Math.PI*2;
 const body=new THREE.Group();root.add(body);
 const torso=mesh(new THREE.BoxGeometry(.78,1.05,.44),zombieCloth,0,1.27,0,body);torso.rotation.z=(Math.random()-.5)*.22;
 sphere(0,2.02,0,.31,zombieSkin,body,12);box(-.1,1.55,.228,.2,.22,.025,zombieBlood,body);
 sphere(-.115,2.045,.275,.045,mutedEye,body,8);sphere(.115,2.045,.275,.045,mutedEye,body,8);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.47,1.55,0);body.add(arm);
  cylinderBetween(new THREE.Vector3(0,0,0),new THREE.Vector3(side*.08,-.68,.2),.16,.12,zombieLimbMat,arm);
  cylinderBetween(new THREE.Vector3(side*.08,-.68,.2),new THREE.Vector3(side*.04,-1.03,.38),.105,.065,zombieSkin,arm);
  sphere(side*.04,-1.08,.4,.12,zombieSkin,arm,8);arms.push({mesh:arm,side});
  const leg=new THREE.Group();leg.position.set(side*.22,.78,0);body.add(leg);cylinderBetween(new THREE.Vector3(0,0,0),new THREE.Vector3(0,-.56,.04),.16,.11,zombieCloth,leg);cylinderBetween(new THREE.Vector3(0,-.56,.04),new THREE.Vector3(0,-.96,.1),.11,.08,zombieSkin,leg);legs.push(leg);
 }
 const blood=sphere(.25,1.75,.14,.18,zombieBlood,body,7);blood.scale.set(.7,1.8,.25);
 root.userData={body,arms,legs,torso,phase:Math.random()*6,hit:0};
 const enemy={root,body,arms,legs,hp:100,maxHp:100,speed:.85+Math.random()*.3,attack:0,alive:true,flash:0};zombies.push(enemy);return enemy;
}
function makeAlly(name,index){
 const root=new THREE.Group();scene.add(root);
 const coat=mesh(new THREE.BoxGeometry(.58,1.05,.38),allyUniform,0,1.12,0,root);box(0,1.26,.21,.32,.35,.06,allySkin,root);const head=sphere(0,1.94,0,.25,allySkin,root,10);box(0,2.14,0,.55,.14,.47,material(0x282c2b),root);
 for(const side of [-1,1]){cylinderBetween(new THREE.Vector3(side*.18,.6,0),new THREE.Vector3(side*.2,.06,.06),.12,.08,allyUniform,root);cylinderBetween(new THREE.Vector3(side*.3,1.5,0),new THREE.Vector3(side*.35,1.05,.25),.11,.085,allyUniform,root);}
 const rifle=box(.35,1.42,.28,.12,.12,.8,gunMetal,root);rifle.rotation.x=-.08;
 const ally={root,name,index,target:null,fire:Math.random()*1.3};return ally;
}
const allies=[makeAlly('RANGER',0),makeAlly('JUNO',1)];

const raycaster=new THREE.Raycaster();const clock=new THREE.Clock();
const state={started:false,paused:false,over:false,locked:false,wave:0,score:0,health:100,ammo:12,reserve:72,kills:0,shots:0,reloading:false,reloadTime:0,elapsed:0,spawnClock:0,spawnLeft:0,waveTotal:0,invulnerable:0,boxOwned:false,weaponLevel:0};
let yaw=0,pitch=0,fireHeld=false,lastToast=0,shotKick=0,moveBob=0,damagePulse=0;
const keys={};const touchMove={x:0,y:0};let touchSprint=false;
const player={pos:new THREE.Vector3(0,0,5.5),velocity:new THREE.Vector3()};
const $=id=>document.getElementById(id);
const intro=$('intro'),hud=$('hud'),pauseScreen=$('pause-screen'),gameover=$('gameover');
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');lastToast=2.2;}
function updateHud(){
 $('wave-number').textContent=String(state.wave).padStart(2,'0');$('score-value').textContent=String(state.score).padStart(6,'0');$('ammo-current').textContent=String(state.ammo).padStart(3,'0');$('ammo-reserve').textContent=String(state.reserve).padStart(3,'0');
 $('health-value').textContent=Math.ceil(state.health);$('health-bar').style.width=`${state.health}%`;
 const left=state.spawnLeft+zombies.filter(z=>z.alive).length;$('enemy-count').innerHTML=`HOSTILES <b>${String(left).padStart(2,'0')}</b> REMAINING`;
 $('wave-progress').style.width=`${state.waveTotal?Math.min(100,100*(state.waveTotal-left)/state.waveTotal):0}%`;
 $('wave-status').textContent=left?'THEY\'RE COMING':'AREA CLEAR';
}
function startWave(){state.wave++;state.spawnLeft=5+state.wave*2;state.waveTotal=state.spawnLeft;state.spawnClock=0.25;toast(`WAVE ${String(state.wave).padStart(2,'0')} INCOMING — HOLD THE LINE`);updateHud();}
function startGame(){if(state.started)return;state.started=true;intro.classList.add('hidden');hud.classList.remove('hidden');$('start-tip').classList.remove('hidden');startWave();if(innerWidth>800)lockPointer();}
function lockPointer(){canvas.requestPointerLock?.();}
function pauseGame(){if(!state.started||state.over)return;state.paused=true;pauseScreen.classList.remove('hidden');document.exitPointerLock?.();}
function resumeGame(){state.paused=false;pauseScreen.classList.add('hidden');if(innerWidth>800)lockPointer();}
function gameOver(){state.over=true;state.paused=true;document.exitPointerLock?.();$('final-score').textContent=`YOUR SQUAD HELD OUT FOR ${state.wave} WAVE${state.wave===1?'':'S'} • ${String(state.score).padStart(6,'0')} POINTS`;gameover.classList.remove('hidden');}
$('play-button').addEventListener('click',startGame);$('resume-button').addEventListener('click',resumeGame);
$('restart-button').addEventListener('click',()=>location.reload());
document.addEventListener('pointerlockchange',()=>{state.locked=document.pointerLockElement===canvas;if(state.started&&!state.paused&&!state.over&&innerWidth>800&&!state.locked)pauseGame();$('start-tip').classList.toggle('hidden',state.locked||!state.started);});
document.addEventListener('mousemove',e=>{if(state.locked&&!state.paused){yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-1.18,1.18);}});
canvas.addEventListener('click',()=>{if(!state.started){startGame();return;}if(state.paused){resumeGame();return;}if(innerWidth>800&&!state.locked){lockPointer();return;}fire();});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&state.started&&!state.paused)pauseGame();if(e.code==='KeyR')reload();if(e.code==='KeyE')interact();});
document.addEventListener('keyup',e=>{keys[e.code]=false;});
document.addEventListener('mousedown',e=>{if(e.button===0&&state.started&&!state.paused){fireHeld=true;}});document.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false;});

let fireCooldown=0;
function fire(){
 if(!state.started||state.paused||state.over)return;
 if(state.reloading)return;
 if(state.ammo<=0){toast('EMPTY — PRESS R TO RELOAD');reload();return;}
 if(fireCooldown>0)return;
 state.ammo--;state.shots++;fireCooldown=.32;shotKick=1;muzzleGlow.visible=true;muzzleLight.intensity=26;
 const spread=(keys.ShiftLeft||keys.ShiftRight)?.035:.012;
 raycaster.setFromCamera(new THREE.Vector2((Math.random()-.5)*spread,(Math.random()-.5)*spread),camera);raycaster.far=48;
 const targets=zombies.filter(z=>z.alive).flatMap(z=>z.root.children);
 const hit=raycaster.intersectObjects(targets,true)[0];
 if(hit){const enemy=zombies.find(z=>z.alive&&z.root===hit.object.parent);const found=enemy||zombies.find(z=>z.alive&&z.root.children.some(c=>c===hit.object||c.children.includes(hit.object)));
   if(found){const head=hit.point.y>found.root.position.y+1.76;found.hp-=state.weaponLevel?50:head?90:48;found.flash=.12;state.score+=head?20:10;showHit();if(found.hp<=0)killZombie(found);}}
 updateHud();
}
function showHit(){const el=$('hit-marker');el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}
function killZombie(enemy){if(!enemy.alive)return;enemy.alive=false;enemy.root.userData.dead=true;enemy.root.rotation.z=(Math.random()-.5)*1.7;enemy.root.position.y=.05;enemy.root.userData.body.rotation.x=-1.15;state.kills++;state.score+=90;updateHud();}
function reload(){if(!state.started||state.paused||state.reloading||state.ammo>=12||state.reserve<=0)return;state.reloading=true;state.reloadTime=1.35;toast('RELOADING');}
function completeReload(){const need=12-state.ammo,take=Math.min(need,state.reserve);state.ammo+=take;state.reserve-=take;state.reloading=false;updateHud();}
function interact(){
 if(!state.started||state.paused)return;
 if(player.pos.distanceTo(new THREE.Vector3(-8,0,8))<3.5){if(state.score<950){toast('MYSTERY BOX COSTS 950 POINTS');return;}state.score-=950;state.weaponLevel=1;state.ammo=12;state.reserve=Math.min(120,state.reserve+36);state.boxOwned=true;$('weapon-name').innerHTML='SILVER SCREAMER <i>•</i> UPGRADED';toast('SILVER SCREAMER ACQUIRED — DOUBLE DAMAGE');updateHud();return;}
 if(player.pos.distanceTo(new THREE.Vector3(0,0,12))<3.5){if(state.score<500){toast('BARRICADE REPAIR COSTS 500 POINTS');return;}state.score-=500;state.health=Math.min(100,state.health+35);toast('BARRICADE REINFORCED — SQUAD PATCHED UP');updateHud();return;}
 toast('NOTHING TO INTERACT WITH');
}
function updateInteraction(){let text='',show=false;if(player.pos.distanceTo(new THREE.Vector3(-8,0,8))<4){text=state.boxOwned?'E  •  BUY AMMO / 500':'E  •  MYSTERY BOX / 950';show=true;}else if(player.pos.distanceTo(new THREE.Vector3(0,0,12))<4){text='E  •  REPAIR BARRICADE / 500';show=true;}$('interaction-text').textContent=text;$('interaction').classList.toggle('hidden',!show);}
function damagePlayer(amount){if(state.invulnerable>0)return;state.health=Math.max(0,state.health-amount);state.invulnerable=.45;damagePulse=.18;$('damage-flash').classList.add('show');setTimeout(()=>$('damage-flash').classList.remove('show'),140);updateHud();if(state.health<=0)gameOver();}

function updatePlayer(dt){
 if(!state.started||state.paused||state.over)return;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const move=new THREE.Vector3();
 if(keys.KeyW||keys.ArrowUp)move.add(forward);if(keys.KeyS||keys.ArrowDown)move.sub(forward);if(keys.KeyD||keys.ArrowRight)move.add(right);if(keys.KeyA||keys.ArrowLeft)move.sub(right);
 move.x+=touchMove.x;move.z+=touchMove.y;
 if(move.lengthSq()>1)move.normalize();const sprint=keys.ShiftLeft||keys.ShiftRight||touchSprint;const speed=sprint?8.1:5.3;
 player.pos.addScaledVector(move,speed*dt);const radius=Math.hypot(player.pos.x,player.pos.z);if(radius>29){player.pos.x*=29/radius;player.pos.z*=29/radius;}
 moveBob=Math.max(0,moveBob-dt*3);if(move.lengthSq())moveBob+=dt*(sprint?13:9);
 camera.position.set(player.pos.x,1.72+Math.sin(moveBob)*.025,player.pos.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 gun.position.y=-.28-Math.abs(Math.sin(moveBob))*.018;gun.rotation.x=-.08+shotKick*.11+(state.reloading?Math.sin((1.35-state.reloadTime)*Math.PI)*.7:0);shotKick=Math.max(0,shotKick-dt*5);fireCooldown=Math.max(0,fireCooldown-dt);muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*160);if(muzzleLight.intensity<1)muzzleGlow.visible=false;
 if(fireHeld&&fireCooldown<=0)fire();if(state.reloading){state.reloadTime-=dt;if(state.reloadTime<=0)completeReload();}
 if(state.invulnerable>0)state.invulnerable-=dt;if(damagePulse>0)damagePulse-=dt;
 if(state.spawnLeft>0){state.spawnClock-=dt;if(state.spawnClock<=0){const a=Math.random()*Math.PI*2,r=23+Math.random()*5;makeZombie(Math.cos(a)*r,Math.sin(a)*r);state.spawnLeft--;state.spawnClock=Math.max(.48,1.25-state.wave*.04);updateHud();}}
 updateInteraction();
}
function updateEnemies(dt){
 for(const z of zombies){if(!z.alive){z.root.userData.body.rotation.x=THREE.MathUtils.lerp(z.root.userData.body.rotation.x,-1.18,dt*3);continue;}
  const p=z.root.position,dx=player.pos.x-p.x,dz=player.pos.z-p.z,d=Math.hypot(dx,dz)||1;
  if(d>1.45){p.x+=dx/d*z.speed*dt;p.z+=dz/d*z.speed*dt;z.root.rotation.y=Math.atan2(dx,dz);z.body.position.y=1.23+Math.sin(state.elapsed*7+z.root.userData.phase)*.055;for(const limb of z.legs)limb.rotation.x=Math.sin(state.elapsed*7+z.root.userData.phase)*.48;for(const arm of z.arms)arm.mesh.rotation.x=Math.sin(state.elapsed*5+arm.side)*.18-.24;}
  else{z.attack-=dt;if(z.attack<=0){damagePlayer(9+Math.min(8,state.wave));z.attack=1.35;}}
  const radial=Math.hypot(p.x,p.z);if(radial>31){p.x*=31/radial;p.z*=31/radial;}
  if(z.flash>0){z.flash-=dt;z.body.traverse(o=>{if(o.isMesh)o.material=material(0xc3a99b);});}else z.body.traverse(o=>{if(o.isMesh&&o.material!==zombieCloth&&o.material!==zombieSkin&&o.material!==zombieBlood&&o.material!==mutedEye)o.material=zombieLimbMat;});
 }
 // The two AI rangers hold formation and cover the nearest target.
 allies.forEach((a,i)=>{
  const back=new THREE.Vector3(Math.sin(yaw+(i?-.45:.45))*2.3,0,Math.cos(yaw+(i?-.45:.45))*2.3);const target=player.pos.clone().add(back);const delta=target.clone().sub(a.root.position);if(delta.length()>1.1)a.root.position.addScaledVector(delta.normalize(),Math.min(delta.length()-1,4.2*dt));
  a.root.position.y=0;a.root.rotation.y=Math.atan2(player.pos.x-a.root.position.x,player.pos.z-a.root.position.z);
  a.fire-=dt;if(a.fire<=0){const enemy=zombies.filter(q=>q.alive&&q.root.position.distanceTo(a.root.position)<24).sort((u,v)=>u.root.position.distanceTo(a.root.position)-v.root.position.distanceTo(a.root.position))[0];if(enemy){enemy.hp-=22;if(enemy.hp<=0)killZombie(enemy);a.fire=1.45+Math.random()*.55;}else a.fire=.3;}
 });
 const alive=zombies.some(z=>z.alive);if(!alive&&state.spawnLeft===0&&state.started&&!state.paused&&!state.over){if(!state.waveBreak){state.waveBreak=3.5;toast('MIDWAY CLEAR — RELOAD & REGROUP');}else{state.waveBreak-=dt;if(state.waveBreak<=0){state.waveBreak=0;state.reserve=Math.min(120,state.reserve+12);state.health=Math.min(100,state.health+12);startWave();}}}else state.waveBreak=0;
}

const stick=$('touch-stick');const stickKnob=stick?.querySelector('.stick-knob');
if(stick){
 let stickId=null;
 const resetStick=()=>{stickId=null;touchMove.x=0;touchMove.y=0;if(stickKnob){stickKnob.style.transform='translate(0,0)';}};
 stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);});
 stick.addEventListener('pointermove',e=>{if(e.pointerId!==stickId)return;const r=stick.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=Math.hypot(dx,dy),lim=34;if(m>lim){dx=dx/m*lim;dy=dy/m*lim;}touchMove.x=dx/lim;touchMove.y=dy/lim;if(stickKnob)stickKnob.style.transform=`translate(${dx}px,${dy}px)`;});
 stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);
}
$('touch-fire')?.addEventListener('pointerdown',e=>{e.preventDefault();fireHeld=true;fire();});
$('touch-fire')?.addEventListener('pointerup',()=>{fireHeld=false;});
$('touch-fire')?.addEventListener('pointercancel',()=>{fireHeld=false;});
$('touch-reload')?.addEventListener('pointerdown',e=>{e.preventDefault();reload();});
const sprintTouch=$('touch-sprint');
sprintTouch?.addEventListener('pointerdown',e=>{e.preventDefault();touchSprint=true;});
sprintTouch?.addEventListener('pointerup',()=>{touchSprint=false;});
sprintTouch?.addEventListener('pointercancel',()=>{touchSprint=false;});

window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});

function animate(){requestAnimationFrame(animate);const dt=Math.min(.033,clock.getDelta());state.elapsed+=dt;if(lastToast>0){lastToast-=dt;if(lastToast<=0)$('toast').classList.remove('visible');}updatePlayer(dt);if(state.started&&!state.paused&&!state.over)updateEnemies(dt);renderer.render(scene,camera);}
updateHud();animate();
