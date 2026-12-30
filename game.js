import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createWorld } from './world.js';
import { ensureAudio, sfx, setMasterVolume } from './audio.js';
import { makeGun, makeZombie, zombieFlashMat, makeAlly } from './entities.js';

const canvas=document.querySelector('#world');
const isCoarse=matchMedia('(pointer: coarse)').matches||(navigator.maxTouchPoints||0)>0;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x030506);
scene.fog=new THREE.FogExp2(0x070c0e,.021);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.07,170);
camera.rotation.order='YXZ';camera.position.set(0,1.72,5.5);
const renderer=new THREE.WebGLRenderer({canvas,antialias:!isCoarse,powerPreference:'high-performance'});
const DPR_CAP=isCoarse?1.35:1.6;
renderer.setPixelRatio(Math.min(devicePixelRatio||1,DPR_CAP));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
scene.add(camera);

const world=createWorld(scene);
let composer=null,bloom=null;
try{
  composer=new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(devicePixelRatio||1,DPR_CAP));
  composer.setSize(innerWidth,innerHeight);
  composer.addPass(new RenderPass(scene,camera));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.38,.6,.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}catch(e){ console.warn('Post-processing unavailable',e); composer=null; }

const $=id=>document.getElementById(id);
const intro=$('intro'),hud=$('hud'),pauseScreen=$('pause-screen'),gameover=$('gameover'),touchControls=$('touch-controls');
const CHEST_POS=new THREE.Vector3(-8,0,8), BARRICADE_POS=new THREE.Vector3(0,0,11.2);
const state={started:false,paused:false,over:false,locked:false,wave:0,score:0,rangerPoints:0,junoPoints:0,health:100,ammo:12,reserve:81,kills:0,shots:0,reloading:false,reloadTime:0,elapsed:0,spawnClock:0,spawnLeft:0,waveTotal:0,invulnerable:0,boxOwned:false,weaponLevel:0,waveBreak:0,brutes:0,looked:false};
let yaw=0,pitch=0,fireHeld=false,fireCooldown=0,recoil=0,shotFlash=0,drumSpin=0,camShake=0,moveBob=0,lastToast=0,pointerLockFailed=false,hitTimer=0,crossHitTimer=0,crossFireTimer=0;
const keys={};const touchMove={x:0,y:0};let touchSprint=false;
const player={pos:new THREE.Vector3(0,0,5.5),moving:false,sprinting:false};
const zombies=[];const clock=new THREE.Clock();
const raycaster=new THREE.Raycaster();raycaster.far=70;

// ── Settings, layout persistence & pause menu ───────────────
const SETTINGS_KEY='mm_settings_v1',LAYOUT_KEY='mm_control_layout_v1';
const DEFAULT_SETTINGS={touchSens:1,mouseSens:1,invertY:false,fov:75,brightness:100,shake:100,volume:100,buttonScale:100,buttonOpacity:90};
const numSetting=(v,lo,hi,def)=>typeof v==='number'&&Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):def;
let settings={...DEFAULT_SETTINGS};
try{
  const raw=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')||{};
  settings={
    touchSens:numSetting(raw.touchSens,.3,2,1),
    mouseSens:numSetting(raw.mouseSens,.3,2,1),
    invertY:!!raw.invertY,
    fov:numSetting(raw.fov,60,95,75),
    brightness:numSetting(raw.brightness,70,140,100),
    shake:numSetting(raw.shake,0,100,100),
    volume:numSetting(raw.volume,0,100,100),
    buttonScale:numSetting(raw.buttonScale,80,130,100),
    buttonOpacity:numSetting(raw.buttonOpacity,40,100,90)
  };
}catch{}
let savedLayout={};
try{const raw=JSON.parse(localStorage.getItem(LAYOUT_KEY)||'{}');if(raw&&typeof raw==='object') savedLayout=raw;}catch{}
const rangeSpecs=[
  {id:'set-touch-sens',out:'out-touch-sens',key:'touchSens',mul:100,fmt:v=>v.toFixed(2)+'×'},
  {id:'set-mouse-sens',out:'out-mouse-sens',key:'mouseSens',mul:100,fmt:v=>v.toFixed(2)+'×'},
  {id:'set-fov',out:'out-fov',key:'fov',mul:1,fmt:v=>Math.round(v)+'°'},
  {id:'set-brightness',out:'out-brightness',key:'brightness',mul:1,fmt:v=>Math.round(v)+'%'},
  {id:'set-shake',out:'out-shake',key:'shake',mul:1,fmt:v=>Math.round(v)+'%'},
  {id:'set-volume',out:'out-volume',key:'volume',mul:1,fmt:v=>Math.round(v)+'%'},
  {id:'set-btn-scale',out:'out-btn-scale',key:'buttonScale',mul:1,fmt:v=>Math.round(v)+'%'},
  {id:'set-btn-opacity',out:'out-btn-opacity',key:'buttonOpacity',mul:1,fmt:v=>Math.round(v)+'%'}
];
function syncSettingsUi(){
  for(const spec of rangeSpecs){
    const el=$(spec.id),out=$(spec.out);if(!el) continue;
    el.value=Math.round(settings[spec.key]*spec.mul);
    if(out) out.textContent=spec.fmt(settings[spec.key]);
  }
  const inv=$('set-invert');if(inv) inv.checked=!!settings.invertY;
}
function applySettings(){
  camera.fov=settings.fov;camera.updateProjectionMatrix();
  renderer.toneMappingExposure=1.04*(settings.brightness/100);
  setMasterVolume(settings.volume/100);
  touchControls.style.setProperty('--touch-scale',settings.buttonScale/100);
  touchControls.style.setProperty('--touch-opacity',settings.buttonOpacity/100);
  syncSettingsUi();
}
function saveSettings(){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));}catch{}}
const layoutButtons=[...document.querySelectorAll('.touch-action')];
let layoutEditing=false,layoutDrag=null;
function placeButton(btn,x,y){
  btn.style.left=x+'%';btn.style.top=y+'%';btn.style.right='auto';btn.style.bottom='auto';btn.style.transform='translate(-50%,-50%)';
}
function applySavedLayout(){
  for(const btn of layoutButtons){
    const p=savedLayout[btn.id];
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)) placeButton(btn,p.x,p.y);
  }
}
function saveLayout(){try{localStorage.setItem(LAYOUT_KEY,JSON.stringify(savedLayout));}catch{}}
function resetLayout(){
  savedLayout={};
  try{localStorage.removeItem(LAYOUT_KEY);}catch{}
  for(const btn of layoutButtons){btn.style.left=btn.style.top=btn.style.right=btn.style.bottom=btn.style.transform='';}
}
function enterLayoutEditing(){
  if(layoutEditing) return;
  layoutEditing=true;
  pauseScreen.classList.add('hidden');
  $('layout-overlay').classList.remove('hidden');
  $('layout-toolbar').classList.remove('hidden');
  touchControls.classList.add('layout-editing');
  document.body.classList.add('layout-editing');
}
function exitLayoutEditing(){
  if(!layoutEditing) return;
  layoutEditing=false;layoutDrag=null;
  saveLayout();
  $('layout-overlay').classList.add('hidden');
  $('layout-toolbar').classList.add('hidden');
  touchControls.classList.remove('layout-editing');
  document.body.classList.remove('layout-editing');
  pauseScreen.classList.remove('hidden');
  selectPauseTab('controls');
}
function startLayoutDrag(e,btn){
  if(!layoutEditing) return;
  e.preventDefault();e.stopImmediatePropagation();
  const r=btn.getBoundingClientRect();
  layoutDrag={pointerId:e.pointerId,btn,offX:e.clientX-(r.left+r.width/2),offY:e.clientY-(r.top+r.height/2),w:r.width,h:r.height};
  btn.classList.add('dragging');
  try{btn.setPointerCapture(e.pointerId);}catch{}
}

const {gun,gunRoot,drum,hammer,muzzleFlash,muzzleLight,muzzleLocal,steel}=makeGun(camera,world.FLASH);
const handLight=new THREE.PointLight(0xb9cde6,7,7,2);handLight.position.set(.15,.25,.15);camera.add(handLight);
const allies=[makeAlly(scene,'RANGER',0,world.FLASH),makeAlly(scene,'JUNO',1,world.FLASH)];
allies[0].root.position.set(-1.5,0,7.2);allies[1].root.position.set(1.5,0,7.2);

// ── Particles & tracers ─────────────────────────────────────
function makeParticles(max,color,size,blending){
  const pos=new Float32Array(max*3);for(let i=0;i<max;i++) pos[i*3+1]=-999;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const mat=new THREE.PointsMaterial({color,size,transparent:true,opacity:.95,depthWrite:false,blending:blending||THREE.NormalBlending,sizeAttenuation:true});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);
  const data=[];for(let i=0;i<max;i++) data.push({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0});
  return {data,pos,geo,pts,cursor:0,max};
}
const bloodPS=makeParticles(180,0x8f1713,.11);
const sparkPS=makeParticles(80,0xffc36b,.075,THREE.AdditiveBlending);

// ── Muzzle smoke puffs ──────────────────────────────────────
const smokeTex=(()=>{
  const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
  for(let i=0;i<16;i++){
    const x=48+(Math.random()-.5)*38,y=48+(Math.random()-.5)*38,r=10+Math.random()*26;
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,`rgba(210,204,194,${.14+Math.random()*.16})`);
    gr.addColorStop(.55,`rgba(170,163,152,${.06+Math.random()*.08})`);
    gr.addColorStop(1,'rgba(120,116,110,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
})();
const muzzleSmoke=[];
for(let i=0;i<12;i++){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,color:0xd2c8b8,transparent:true,opacity:0,depthWrite:false,fog:false}));
  sp.visible=false;scene.add(sp);
  muzzleSmoke.push({sp,life:0,max:.8,vx:0,vy:0,vz:0,rot:0,spin:0,size:.15});
}
function spawnMuzzleSmoke(pos,dir){
  for(let k=0;k<3;k++){
    let s=muzzleSmoke.find(q=>q.life<=0)||muzzleSmoke[0];
    s.life=s.max=.72+Math.random()*.28;
    s.sp.position.copy(pos).addScaledVector(dir,.06+k*.025);
    const jitter=k===1?1:k===2?-1:0;
    s.sp.position.x+=(Math.random()-.5)*.035+jitter*.014;
    s.sp.position.y+=(Math.random()-.5)*.03;
    s.vx=dir.x*(.2+Math.random()*.24)+(Math.random()-.5)*.14;
    s.vy=.24+Math.random()*.24+dir.y*.16;
    s.vz=dir.z*(.2+Math.random()*.24)+(Math.random()-.5)*.14;
    s.rot=Math.random()*6.28;s.spin=(Math.random()-.5)*1.5;
    s.size=(.13+Math.random()*.08)*(k===0?1.25:1);
    s.sp.material.rotation=s.rot;
    s.sp.scale.setScalar(s.size);
    s.sp.material.opacity=0;
    s.sp.visible=true;
  }
}
function updateMuzzleSmoke(dt){
  for(const s of muzzleSmoke){
    if(s.life<=0) continue;
    s.life-=dt;
    if(s.life<=0){s.sp.visible=false;s.sp.material.opacity=0;continue;}
    const age=1-s.life/s.max;
    const damp=Math.exp(-dt*3.4);
    s.vx*=damp;s.vz*=damp;s.vy=s.vy*Math.exp(-dt*1.2)+.06*dt;
    s.sp.position.x+=s.vx*dt;s.sp.position.y+=s.vy*dt;s.sp.position.z+=s.vz*dt;
    s.rot+=s.spin*dt;s.sp.material.rotation=s.rot;
    const grow=.6+age*3.4;
    s.sp.scale.setScalar(s.size*grow);
    const fade=Math.min(1,age*14)*Math.pow(1-age,1.35);
    s.sp.material.opacity=.56*fade;
  }
}
function spawnParticle(sys,x,y,z,vx,vy,vz,life){
  const i=sys.cursor;sys.cursor=(sys.cursor+1)%sys.max;const p=sys.data[i];
  p.life=life;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;
  sys.pos[i*3]=x;sys.pos[i*3+1]=y;sys.pos[i*3+2]=z;sys.geo.attributes.position.needsUpdate=true;
}
function updateParticles(sys,dt,grav){
  const pos=sys.pos;let any=false;
  for(let i=0;i<sys.max;i++){
    const p=sys.data[i];
    if(p.life>0){p.life-=dt;p.vy-=grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;any=true;}
    else pos[i*3+1]=-999;
  }
  sys.pts.visible=any;sys.geo.attributes.position.needsUpdate=true;
}
function burstBlood(point,dir,count){
  for(let i=0;i<count;i++){
    const s=.8+Math.random()*2.8;
    spawnParticle(bloodPS,point.x,point.y,point.z,dir.x*s+(Math.random()-.5)*2.4,dir.y*s+Math.random()*2.2+.5,dir.z*s+(Math.random()-.5)*2.4,.35+Math.random()*.45);
  }
}
function burstSparks(point,count){
  for(let i=0;i<count;i++) spawnParticle(sparkPS,point.x,point.y,point.z,(Math.random()-.5)*3,Math.random()*2+.3,(Math.random()-.5)*3,.25+Math.random()*.3);
}

const Y_AXIS=new THREE.Vector3(0,1,0);
const tracers=[];
{
  const geo=new THREE.CylinderGeometry(.012,.012,1,5,1,true);geo.translate(0,.5,0);
  for(let i=0;i<8;i++){
    const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffd694,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh);tracers.push({mesh,life:0,max:.085});
  }
}
function spawnTracer(a,b){
  let t=null;for(const q of tracers) if(q.life<=0){t=q;break;} if(!t) t=tracers[0];
  const dir=new THREE.Vector3().subVectors(b,a),len=dir.length();if(len<.05) return;
  t.mesh.position.copy(a);t.mesh.quaternion.setFromUnitVectors(Y_AXIS,dir.multiplyScalar(1/len));
  t.mesh.scale.set(1,len,1);t.life=t.max=.11;t.mesh.material.opacity=.95;t.mesh.visible=true;
}

// ── HUD helpers ─────────────────────────────────────────────
function toast(text){const el=$('toast');el.textContent=text;el.classList.add('visible');lastToast=2.4;}
function banner(text){const el=$('wave-banner');el.textContent=text;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}
function renderTally(wave){
  const el=$('tally-marks');
  if(el._wave===wave) return;
  const first=el._wave===undefined;
  el._wave=wave;
  if(wave<=0){el.innerHTML='';return;}
  const groups=Math.ceil(wave/5),groupW=44,gap=8,pad=4,h=62;
  const lastN=wave-(groups-1)*5;
  const lastW=lastN>=5?groupW:lastN*9.5+8;
  const width=pad*2+(groups-1)*(groupW+gap)+lastW;
  const paths=[],specks=[];
  const rnd=(a,b)=>a+Math.random()*(b-a);
  for(let g=0;g<groups;g++){
    const ox=pad+g*(groupW+gap);
    const n=Math.min(5,wave-g*5);
    const verticals=n>=5?4:n;
    for(let v=0;v<verticals;v++){
      const x=ox+7+v*9.5+rnd(-1.4,1.4);
      const y1=rnd(6,10),y2=rnd(50,56);
      const x2=x+rnd(-1.8,1.8),cx=x+rnd(-2.6,2.6),cy=(y1+y2)/2+rnd(-2,2);
      paths.push(`<path d="M${x.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`);
    }
    if(n>=5) paths.push(`<path d="M${(ox+2).toFixed(1)} ${rnd(45,49).toFixed(1)} Q${(ox+21).toFixed(1)} ${rnd(33,38).toFixed(1)} ${(ox+42).toFixed(1)} ${rnd(8,13).toFixed(1)}"/>`);
    const gw=n>=5?groupW:lastW;
    for(let s=0;s<5;s++) specks.push(`<circle cx="${(ox+rnd(2,Math.max(4,gw-2))).toFixed(1)}" cy="${rnd(6,h-4).toFixed(1)}" r="${rnd(.35,.9).toFixed(2)}" opacity="${rnd(.25,.6).toFixed(2)}"/>`);
  }
  el.innerHTML=`<svg viewBox="0 0 ${width} ${h}" role="img" aria-label="Round ${wave} tally marks"><g filter="url(#chalkRough)">${paths.join('')}${specks.join('')}</g></svg>`;
  if(!first){el.classList.remove('fresh');void el.offsetWidth;el.classList.add('fresh');}
}
function updateHud(){
  $('score-value').textContent=String(state.score);
  $('ranger-points').textContent=String(state.rangerPoints);
  $('juno-points').textContent=String(state.junoPoints);
  renderTally(state.wave);
  $('ammo-current').textContent=String(state.ammo).padStart(3,'0');
  $('ammo-reserve').textContent=String(state.reserve).padStart(3,'0');
  $('ammo-current').closest('.ammo-block').classList.toggle('low',state.ammo<=3);
  $('reload-note').classList.toggle('warn',state.ammo<=3||state.reloading);
}
function showHitmarker(head,kill){
  const el=$('hit-marker');el.className='hit-marker';void el.offsetWidth;el.classList.add('show');
  if(head) el.classList.add('head');if(kill) el.classList.add('kill');
  clearTimeout(hitTimer);hitTimer=setTimeout(()=>{el.className='hit-marker';},240);
  const c=$('crosshair');c.classList.add('hit');clearTimeout(crossHitTimer);crossHitTimer=setTimeout(()=>c.classList.remove('hit'),140);
}
function showDamageNumber(point,dmg,head,kill){
  const v=point.clone().project(camera);if(v.z>1||v.z<-1) return;
  const layer=$('damage-layer');while(layer.children.length>16) layer.firstChild.remove();
  const el=document.createElement('div');el.className='dmg'+(kill?' kill':head?' head':'');
  el.textContent=kill?`${dmg} KILL`:`${dmg}`;
  el.style.left=`${Math.round((v.x*.5+.5)*innerWidth)}px`;el.style.top=`${Math.round((-v.y*.5+.5)*innerHeight)}px`;
  layer.appendChild(el);setTimeout(()=>el.remove(),760);
}

// ── Combat ──────────────────────────────────────────────────
function muzzleWorld(){camera.updateMatrixWorld(true);return gunRoot.localToWorld(muzzleLocal.clone());}
function startReload(){
  if(!state.started||state.paused||state.over||state.reloading) return;
  if(state.ammo>=12||state.reserve<=0) return;
  state.reloading=true;state.reloadTime=1.35;sfx.reloadStart();updateHud();
}
function completeReload(){
  const need=12-state.ammo,take=Math.min(need,state.reserve);
  state.ammo+=take;state.reserve-=take;state.reloading=false;sfx.reloadEnd();updateHud();
}
function fire(){
  if(!state.started||state.paused||state.over||state.reloading) return;
  if(fireCooldown>0) return;
  if(state.ammo<=0){sfx.dry();toast('EMPTY — PRESS R TO RELOAD');startReload();return;}
  ensureAudio();
  state.ammo--;state.shots++;fireCooldown=.33;recoil=1;shotFlash=.13;drumSpin=1;camShake=Math.min(1.4,camShake+.5);
  muzzleFlash.visible=true;muzzleFlash.material.rotation=Math.random()*6.28;const fs=.48+Math.random()*.26;muzzleFlash.scale.set(fs,fs,1);muzzleLight.intensity=42;
  sfx.shot();
  const spread=player.sprinting?.022:player.moving?.015:.008;
  camera.updateMatrixWorld(true);
  const targets=[];for(const z of zombies) if(!z.dead) for(const m of z.hitMeshes) targets.push(m);
  raycaster.setFromCamera(new THREE.Vector2((Math.random()-.5)*spread,(Math.random()-.5)*spread),camera);
  const hits=raycaster.intersectObjects(targets,false);
  const start=muzzleWorld();
  spawnMuzzleSmoke(start,new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion));
  let end;
  if(hits.length){
    const hit=hits[0],enemy=hit.object.userData.enemy;end=hit.point.clone();
    if(enemy&&!enemy.dead){
      const head=hit.object.userData.part==='head';
      const base=state.weaponLevel?82:48;
      applyDamage(enemy,Math.round(base*(head?2:1)),head,hit.point,raycaster.ray.direction,true);
    }
  } else end=raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction,44);
  spawnTracer(start,end);
  const ch=$('crosshair');ch.classList.add('firing');clearTimeout(crossFireTimer);crossFireTimer=setTimeout(()=>ch.classList.remove('firing'),70);
  updateHud();
}
function applyDamage(z,dmg,headshot,point,dir,byPlayer,allyIndex=-1){
  if(z.dead) return;
  const killedBefore=z.hp-dmg<=0;
  z.hp-=dmg;z.flash=.11;
  z.tilt.traverse(o=>{if(o.isMesh) o.material=zombieFlashMat;});
  z.knockX+=dir.x*(z.type==='brute'?.18:.55);z.knockZ+=dir.z*(z.type==='brute'?.18:.55);
  if(byPlayer){
    burstBlood(point,dir,headshot?26:14);
    burstSparks(point,headshot?6:3);
    showHitmarker(headshot,killedBefore);
    showDamageNumber(point,dmg,headshot,killedBefore);
    state.score+=headshot?20:10;
    if(killedBefore) sfx.kill(); else sfx.hit(headshot);
  } else if(allyIndex===0) state.rangerPoints+=headshot?20:10;
  else if(allyIndex===1) state.junoPoints+=headshot?20:10;
  if(killedBefore) killZombie(z,byPlayer,allyIndex);
  if(byPlayer||allyIndex>=0) updateHud();
}
function killZombie(z,byPlayer,allyIndex=-1){
  if(z.dead) return;
  z.dead=true;z.alive=false;z.deathT=0;z.hp=0;
  z.tilt.traverse(o=>{if(o.isMesh&&o.userData.baseMat) o.material=o.userData.baseMat;});
  state.kills++;
  if(byPlayer) state.score+=90;
  else if(allyIndex===0) state.rangerPoints+=40;
  else if(allyIndex===1) state.junoPoints+=40;
  if(byPlayer){const p=new THREE.Vector3(z.root.position.x,1.3*z.scale,z.root.position.z);burstBlood(p,new THREE.Vector3(0,1,0),18);}
  updateHud();
}
function damagePlayer(amount){
  if(state.invulnerable>0||state.over) return;
  state.health=Math.max(0,state.health-amount);state.invulnerable=.55;camShake=Math.min(1.6,camShake+.6);sfx.hurt();
  const df=$('damage-flash');df.classList.add('show');clearTimeout(df._t);df._t=setTimeout(()=>df.classList.remove('show'),150);
  updateHud();
  if(state.health<=0) gameOver();
}

// ── Waves, interactions & game flow ─────────────────────────
function startWave(){
  state.wave++;state.spawnLeft=Math.min(24,5+state.wave*2);state.waveTotal=state.spawnLeft;state.spawnClock=.35;state.brutes=0;state.waveBreak=0;
  banner(`ROUND ${String(state.wave).padStart(2,'0')} — HOLD THE LINE`);sfx.wave();updateHud();
}
function chooseType(wave){
  const r=Math.random();
  if(wave>=3&&r<.14&&state.brutes<Math.max(1,Math.floor((wave-2)/2))){state.brutes++;return 'brute';}
  if(wave>=2&&r<.42) return 'runner';
  return 'walker';
}
function spawnZombie(){
  const type=chooseType(state.wave);let x=0,z=-24;
  for(let i=0;i<10;i++){
    const a=Math.random()*Math.PI*2,r=19+Math.random()*4.5;x=Math.cos(a)*r;z=Math.sin(a)*r;
    const clearStalls=Math.hypot(x+21.5,z+8)>5&&Math.hypot(x-21.5,z+10.5)>5&&Math.hypot(x+21.5,z-5)>5&&Math.hypot(x-21.5,z-4)>5;
    if(clearStalls&&Math.hypot(x-14,z+20)>10&&Math.hypot(x+13,z+15)>9&&Math.hypot(x,z+29)>9&&Math.hypot(x-CHEST_POS.x,z-CHEST_POS.z)>3.5) break;
  }
  const e=makeZombie(scene,type,state.wave);e.root.position.set(x,0,z);e.root.rotation.y=Math.atan2(player.pos.x-x,player.pos.z-z);
  zombies.push(e);state.spawnLeft--;updateHud();
  if(Math.random()<.28) sfx.groan();
}
function interact(){
  if(!state.started||state.paused||state.over) return;
  if(player.pos.distanceTo(CHEST_POS)<3.9){
    if(!state.boxOwned){
      if(state.score<750){toast('MYSTERY BOX COSTS 750 POINTS');return;}
      state.score-=750;state.boxOwned=true;state.weaponLevel=1;state.ammo=12;state.reserve=Math.min(120,state.reserve+36);
      $('weapon-name').textContent='SILVER SCREAMER';steel.emissive.setHex(0x4a3312);steel.emissiveIntensity=.55;
      sfx.buy();toast('SILVER SCREAMER ACQUIRED — DOUBLE DAMAGE');
    } else {
      if(state.score<500){toast('AMMO REFILL COSTS 500 POINTS');return;}
      state.score-=500;state.reserve=Math.min(120,state.reserve+24);sfx.buy();toast('AMMO REFILLED');
    }
    updateHud();return;
  }
  if(player.pos.distanceTo(BARRICADE_POS)<3.9){
    if(state.score<500){toast('BARRICADE REPAIR COSTS 500 POINTS');return;}
    state.score-=500;state.health=Math.min(100,state.health+40);sfx.buy();toast('BARRICADE REINFORCED — SQUAD PATCHED UP');updateHud();return;
  }
  toast('NOTHING TO INTERACT WITH');
}
function updateInteraction(){
  let text='',show=false;
  if(player.pos.distanceTo(CHEST_POS)<4.2){text=state.boxOwned?'REFILL AMMO / 500':'MYSTERY BOX / 750';show=true;}
  else if(player.pos.distanceTo(BARRICADE_POS)<4.2){text='REPAIR BARRICADE / 500';show=true;}
  const el=$('interaction');
  if(el._show!==show||el._text!==text){
    el._show=show;el._text=text;el.classList.toggle('hidden',!show);
    $('interaction-text').textContent=text;$('touch-use').classList.toggle('hidden',!show);
  }
}
function startGame(){
  if(state.started) return;
  ensureAudio();
  state.started=true;intro.classList.add('hidden');hud.classList.remove('hidden');
  if(!isCoarse&&innerWidth>800&&!canvas.requestPointerLock) pointerLockFailed=true;
  startWave();
  if(!isCoarse&&innerWidth>800) requestLock();
  else setTimeout(()=>{ if(state.started&&!state.paused&&!state.over&&!state.looked){$('look-hint').classList.remove('hidden','fade');syncUi();} },700);
  syncUi();
}
function requestLock(){
  if(isCoarse||innerWidth<=800||!canvas.requestPointerLock) return;
  try{const p=canvas.requestPointerLock();if(p&&p.catch) p.catch(()=>{pointerLockFailed=true;syncUi();});}
  catch(e){pointerLockFailed=true;syncUi();}
}
function pauseGame(){
  if(!state.started||state.over||state.paused) return;
  state.paused=true;resetTouchInput();dragId=null;
  pauseScreen.classList.remove('hidden');document.exitPointerLock?.();syncUi();
}
function resumeGame(){
  if(!state.started||state.over) return;
  if(layoutEditing) exitLayoutEditing();
  state.paused=false;pauseScreen.classList.add('hidden');ensureAudio();if(!isCoarse) requestLock();syncUi();
}
function gameOver(){
  if(state.over) return;
  state.over=true;state.paused=true;resetTouchInput();dragId=null;document.exitPointerLock?.();
  $('final-score').textContent=`YOUR SQUAD HELD OUT FOR ${state.wave} ROUND${state.wave===1?'':'S'} • ${String(state.score).padStart(6,'0')} POINTS`;
  gameover.classList.remove('hidden');syncUi();
}
function syncUi(){
  const playing=state.started&&!state.paused&&!state.over;
  $('pause-button').classList.toggle('hidden',!playing);
  touchControls.classList.toggle('active',playing&&(isCoarse||innerWidth<=800));
  const mobileHint=playing&&!state.looked&&(isCoarse||innerWidth<=800);
  if(mobileHint) $('look-hint').classList.remove('hidden','fade'); else $('look-hint').classList.add('hidden');
  $('start-tip').classList.toggle('hidden',!(playing&&!state.locked&&!isCoarse&&innerWidth>800));
  const tip=$('start-tip');tip.innerHTML=pointerLockFailed?'DRAG TO LOOK • CLICK FIRE <span>ESC TO PAUSE</span>':'CLICK TO LOCK AIM • DRAG TO LOOK <span>ESC TO PAUSE</span>';
  if(!playing) $('touch-use').classList.add('hidden');
}
// ── Input ───────────────────────────────────────────────────
$('play-button').addEventListener('click',()=>{ensureAudio();startGame();});
$('resume-button').addEventListener('click',resumeGame);
$('restart-button').addEventListener('click',()=>location.reload());
$('pause-button').addEventListener('click',e=>{e.stopPropagation();pauseGame();});

const pauseTabs=[...document.querySelectorAll('.pause-tab')];
function selectPauseTab(tab){
  for(const b of pauseTabs){const on=b.dataset.tab===tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',on?'true':'false');}
  $('pane-settings').classList.toggle('hidden',tab!=='settings');
  $('pane-controls').classList.toggle('hidden',tab!=='controls');
}
for(const b of pauseTabs) b.addEventListener('click',()=>selectPauseTab(b.dataset.tab));
for(const spec of rangeSpecs){
  const el=$(spec.id);if(!el) continue;
  el.addEventListener('input',()=>{settings[spec.key]=Number(el.value)/spec.mul;applySettings();saveSettings();});
}
$('set-invert')?.addEventListener('change',e=>{settings.invertY=e.target.checked;applySettings();saveSettings();});
$('reset-settings-button')?.addEventListener('click',()=>{settings={...DEFAULT_SETTINGS};applySettings();saveSettings();});
$('move-controls-button')?.addEventListener('click',enterLayoutEditing);
$('reset-layout-button')?.addEventListener('click',resetLayout);
$('layout-reset')?.addEventListener('click',resetLayout);
$('layout-done')?.addEventListener('click',exitLayoutEditing);
$('pause-controls-note').innerHTML=isCoarse?'LEFT SIDE MOVE <span>•</span> RIGHT SIDE LOOK <span>•</span> FIRE BUTTON':'WASD TO MOVE <span>•</span> MOUSE / DRAG TO AIM <span>•</span> CLICK TO FIRE <span>•</span> ESC TO PAUSE';

for(const btn of layoutButtons) btn.addEventListener('pointerdown',e=>startLayoutDrag(e,btn),true);
window.addEventListener('pointermove',e=>{
  if(!layoutEditing||!layoutDrag||e.pointerId!==layoutDrag.pointerId) return;
  e.preventDefault();
  const {btn,offX,offY,w,h}=layoutDrag;
  const cx=THREE.MathUtils.clamp(e.clientX-offX,w/2+6,innerWidth-w/2-6);
  const cy=THREE.MathUtils.clamp(e.clientY-offY,h/2+6,innerHeight-h/2-6);
  const x=cx/innerWidth*100,y=cy/innerHeight*100;
  placeButton(btn,x,y);
  savedLayout[btn.id]={x:+x.toFixed(2),y:+y.toFixed(2)};
},{passive:false});
const endLayoutDrag=e=>{
  if(!layoutDrag||e.pointerId!==layoutDrag.pointerId) return;
  layoutDrag.btn.classList.remove('dragging');layoutDrag=null;saveLayout();
};
window.addEventListener('pointerup',endLayoutDrag);
window.addEventListener('pointercancel',endLayoutDrag);

applySettings();
applySavedLayout();

function applyLook(dx,dy,sens){
  yaw-=dx*sens;pitch-=dy*sens*(settings.invertY?-1:1);pitch=THREE.MathUtils.clamp(pitch,-1.15,1.12);
}
function markLooked(){
  if(state.looked) return;
  state.looked=true;
  const hint=$('look-hint');hint.classList.add('fade');
  setTimeout(()=>hint.classList.add('hidden'),320);
}

document.addEventListener('pointerlockchange',()=>{
  const was=state.locked;state.locked=document.pointerLockElement===canvas;
  if(state.locked){pointerLockFailed=false;syncUi();}
  else if(was&&state.started&&!state.paused&&!state.over) pauseGame();
  else syncUi();
});
document.addEventListener('pointerlockerror',()=>{pointerLockFailed=true;syncUi();});
document.addEventListener('mousemove',e=>{if(state.locked&&!state.paused&&!state.over) applyLook(e.movementX,e.movementY,.0022*settings.mouseSens);});
document.addEventListener('mousedown',e=>{
  if(e.button===0&&state.locked&&state.started&&!state.paused&&!state.over){fireHeld=true;fire();}
});
document.addEventListener('mouseup',e=>{if(e.button===0) fireHeld=false;});
window.addEventListener('blur',()=>{resetTouchInput();dragId=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetTouchInput();dragId=null;}});

// ── Multi-touch input ──────────────────────────────────────
// Every finger gets its own slot, so moving, looking, sprinting and firing can all happen at once.
let dragId=null,dragX=0,dragY=0,dragDist=0;
let moveOX=0,moveOY=0,moveRadius=54;
const activeTouches=new Map();
const ACTION_ROLES={'touch-fire':'fire','touch-sprint':'sprint','touch-reload':'reload','touch-use':'use'};
const moveIndicator=$('move-indicator'),moveKnob=moveIndicator?.querySelector('.move-touch-knob');
const sprintBtn=$('touch-sprint');
function resetMoveTouch(){
  touchMove.x=0;touchMove.y=0;
  if(moveKnob) moveKnob.style.transform='translate(0,0)';
  moveIndicator?.classList.remove('on');
}
function releaseTouchAction(role,btn){
  if(role==='fire') fireHeld=false;
  else if(role==='sprint'){touchSprint=false;sprintBtn?.classList.remove('on');}
  btn?.classList.remove('pressed');
}
function resetTouchInput(){
  for(const info of activeTouches.values()){if(info.btn) info.btn.classList.remove('pressed');}
  activeTouches.clear();
  fireHeld=false;touchSprint=false;
  sprintBtn?.classList.remove('on');
  resetMoveTouch();
  for(const btn of layoutButtons) btn.classList.remove('pressed');
}
function startMoveTouch(e){
  moveOX=e.clientX;moveOY=e.clientY;
  moveRadius=Math.max(42,Math.min(innerWidth,innerHeight)*.14);
  if(moveIndicator){moveIndicator.style.left=e.clientX+'px';moveIndicator.style.top=e.clientY+'px';moveIndicator.classList.add('on');}
  if(moveKnob) moveKnob.style.transform='translate(0,0)';
  touchMove.x=0;touchMove.y=0;
}
function updateMoveTouch(e){
  let dx=e.clientX-moveOX,dy=e.clientY-moveOY;
  const m=Math.hypot(dx,dy);
  if(m>moveRadius){dx*=moveRadius/m;dy*=moveRadius/m;}
  touchMove.x=dx/moveRadius;touchMove.y=dy/moveRadius;
  if(moveKnob) moveKnob.style.transform=`translate(${dx}px,${dy}px)`;
}
function touchRoleActive(role){
  for(const info of activeTouches.values()) if(info.role===role) return true;
  return false;
}
function onTouchPointerDown(e){
  if(e.pointerType!=='touch') return;
  if(!state.started||state.paused||state.over||layoutEditing) return;
  const target=e.target instanceof Element?e.target:null;
  const actionBtn=target?.closest('.touch-action');
  if(actionBtn){
    if(!touchControls.classList.contains('active')||actionBtn.classList.contains('hidden')) return;
    const role=ACTION_ROLES[actionBtn.id];if(!role) return;
    e.preventDefault();e.stopPropagation();
    if(touchRoleActive(role)) return;
    activeTouches.set(e.pointerId,{role,btn:actionBtn});
    actionBtn.classList.add('pressed');
    if(role==='fire'){ensureAudio();fireHeld=true;fire();}
    else if(role==='sprint'){touchSprint=true;sprintBtn.classList.add('on');}
    else if(role==='reload'){ensureAudio();startReload();}
    else if(role==='use'){interact();}
    return;
  }
  if(target!==canvas) return;
  const leftSide=e.clientX<innerWidth*.5;
  if(leftSide){
    e.preventDefault();e.stopPropagation();
    if(touchRoleActive('move')) return;
    activeTouches.set(e.pointerId,{role:'move'});
    startMoveTouch(e);markLooked();
    return;
  }
  e.preventDefault();e.stopPropagation();
  if(touchRoleActive('look')) return;
  activeTouches.set(e.pointerId,{role:'look',x:e.clientX,y:e.clientY});
  markLooked();
}
function onTouchPointerMove(e){
  if(e.pointerType!=='touch') return;
  const info=activeTouches.get(e.pointerId);if(!info||state.paused||state.over) return;
  if(info.role==='move'){
    updateMoveTouch(e);e.preventDefault();
  } else if(info.role==='look'){
    const dx=e.clientX-info.x,dy=e.clientY-info.y;info.x=e.clientX;info.y=e.clientY;
    applyLook(dx,dy,.0048*settings.touchSens);markLooked();e.preventDefault();
  }
}
function onTouchPointerEnd(e){
  const info=activeTouches.get(e.pointerId);if(!info) return;
  activeTouches.delete(e.pointerId);
  if(info.role==='move') resetMoveTouch();
  else if(info.role==='look'){/* release look only; fire/move on other fingers stay live */}
  else releaseTouchAction(info.role,info.btn);
  if(e.cancelable) e.preventDefault();
}
window.addEventListener('pointerdown',onTouchPointerDown,{capture:true,passive:false});
window.addEventListener('pointermove',onTouchPointerMove,{capture:true,passive:false});
window.addEventListener('pointerup',onTouchPointerEnd,{capture:true,passive:false});
window.addEventListener('pointercancel',onTouchPointerEnd,{capture:true,passive:false});

canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!state.started||state.paused||state.over) return;
  if(e.button===0&&!state.locked){
    dragId=e.pointerId;dragX=e.clientX;dragY=e.clientY;dragDist=0;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    e.preventDefault();
  }
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||e.pointerId!==dragId) return;
  const dx=e.clientX-dragX,dy=e.clientY-dragY;dragX=e.clientX;dragY=e.clientY;
  dragDist+=Math.abs(dx)+Math.abs(dy);
  if(dragDist>3) applyLook(dx,dy,.0032*settings.mouseSens);
  e.preventDefault();
});
function endCanvasPointer(e){
  if(e.pointerType==='touch'||e.pointerId!==dragId) return;
  dragId=null;
  if(e.type==='pointerup'&&dragDist<8&&state.started&&!state.paused&&!state.over){
    if(pointerLockFailed||isCoarse) fire();
    else{
      requestLock();
      setTimeout(()=>{if(!document.pointerLockElement&&state.started&&!state.paused&&!state.over) fire();},380);
    }
  }
}
canvas.addEventListener('pointerup',endCanvasPointer);
canvas.addEventListener('pointercancel',endCanvasPointer);
canvas.addEventListener('lostpointercapture',endCanvasPointer);

document.addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.repeat) return;
  if(e.code==='Escape'&&state.started&&!state.over){
    if(layoutEditing) exitLayoutEditing();
    else if(state.paused) resumeGame();
    else pauseGame();
    return;
  }
  if(e.code==='KeyR') startReload();
  if(e.code==='KeyE') interact();
  if(e.code==='Space'&&state.started&&!state.paused&&!state.over){fireHeld=true;fire();}
});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space') fireHeld=false;});

// Mouse/pen fallback for on-screen buttons (touch is routed through the multi-touch manager above).
function bindHold(el,down,up){
  if(!el) return;
  el.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||layoutEditing) return;
    e.preventDefault();e.stopPropagation();
    try{el.setPointerCapture(e.pointerId);}catch{}
    el.classList.add('pressed');down();
  });
  const end=e=>{if(e&&e.pointerType==='touch') return;if(e)e.preventDefault();el.classList.remove('pressed');up();};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
}
bindHold($('touch-fire'),()=>{ensureAudio();fireHeld=true;fire();},()=>{fireHeld=false;});
$('touch-reload')?.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||layoutEditing) return;
  e.preventDefault();e.stopPropagation();ensureAudio();startReload();
});
bindHold(sprintBtn,()=>{touchSprint=true;sprintBtn.classList.add('on');},()=>{touchSprint=false;sprintBtn.classList.remove('on');});
$('touch-use')?.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||layoutEditing) return;
  e.preventDefault();e.stopPropagation();interact();
});

// ── Simulation ──────────────────────────────────────────────
const _fwd=new THREE.Vector3(),_right=new THREE.Vector3(),_mv=new THREE.Vector3();
function updatePlayer(dt){
  if(!state.started||state.paused||state.over) return;
  _fwd.set(-Math.sin(yaw),0,-Math.cos(yaw));
  _right.set(Math.cos(yaw),0,-Math.sin(yaw));
  _mv.set(0,0,0);
  if(keys.KeyW||keys.ArrowUp) _mv.add(_fwd);
  if(keys.KeyS||keys.ArrowDown) _mv.sub(_fwd);
  if(keys.KeyD||keys.ArrowRight) _mv.add(_right);
  if(keys.KeyA||keys.ArrowLeft) _mv.sub(_right);
  if(Math.abs(touchMove.x)+Math.abs(touchMove.y)>.02){
    _mv.addScaledVector(_right,touchMove.x);
    _mv.addScaledVector(_fwd,-touchMove.y);
  }
  player.moving=_mv.lengthSq()>.0004;
  if(_mv.lengthSq()>1) _mv.normalize();
  player.sprinting=player.moving&&(keys.ShiftLeft||keys.ShiftRight||touchSprint);
  const speed=player.sprinting?8.1:5.4;
  player.pos.addScaledVector(_mv,speed*dt);
  const rad=Math.hypot(player.pos.x,player.pos.z);
  if(rad>29){player.pos.x*=29/rad;player.pos.z*=29/rad;}
  if(player.moving) moveBob+=dt*(player.sprinting?13:9.6);else moveBob+=dt*1.7;

  if(state.spawnLeft>0){
    state.spawnClock-=dt;
    let alive=0;for(const z of zombies) if(!z.dead) alive++;
    if(state.spawnClock<=0&&alive<9){spawnZombie();state.spawnClock=Math.max(.5,1.1-state.wave*.05);}
  }
  if(state.reloading){state.reloadTime-=dt;if(state.reloadTime<=0) completeReload();}
  if(state.invulnerable>0) state.invulnerable-=dt;
  if(fireHeld&&fireCooldown<=0) fire();
  updateInteraction();
}

function updateAllies(dt){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  allies.forEach((a,i)=>{
    const ang=i?-.55:.55;
    const bx=Math.sin(yaw+ang)*2.5+fx*.4,bz=Math.cos(yaw+ang)*2.5+fz*.4;
    const tx=THREE.MathUtils.clamp(player.pos.x+bx,-27,27),tz=THREE.MathUtils.clamp(player.pos.z+bz,-27,27);
    const adx=tx-a.root.position.x,adz=tz-a.root.position.z,ad=Math.hypot(adx,adz);
    let moving=false;
    if(ad>1.0){
      const step=Math.min(ad-.8,4.4*dt);
      a.root.position.x+=adx/ad*step;a.root.position.z+=adz/ad*step;moving=true;a.walkPhase+=dt*10;
    }
    let best=null,bestD=26;
    for(const z of zombies){
      if(z.dead) continue;
      const dd=Math.hypot(z.root.position.x-a.root.position.x,z.root.position.z-a.root.position.z);
      if(dd<bestD){bestD=dd;best=z;}
    }
    if(best){
      a.root.rotation.y=Math.atan2(best.root.position.x-a.root.position.x,best.root.position.z-a.root.position.z);
      a.fire-=dt;
      if(a.fire<=0&&state.started&&!state.paused&&!state.over){
        a.fire=1.25+Math.random()*.65;
        a.root.updateMatrixWorld(true);
        const start=a.root.localToWorld(a.muzzleLocal.clone());
        const end=best.root.position.clone();end.y=1.25*best.scale;
        spawnTracer(start,end);
        a.flash.visible=true;a.flash.material.rotation=Math.random()*6.28;a.flashLife=.06;sfx.ally();
        const dir=new THREE.Vector3(best.root.position.x-a.root.position.x,0,best.root.position.z-a.root.position.z).normalize();
        applyDamage(best,20+Math.round(Math.random()*8),false,end,dir,false,i);
      }
    } else {
      a.root.rotation.y=Math.atan2(fx,fz)+(i?.22:-.22);
      if(moving) a.fire=Math.min(a.fire,.45);
    }
    if(a.flashLife>0){a.flashLife-=dt;if(a.flashLife<=0) a.flash.visible=false;}
    a.body.position.y=moving?Math.abs(Math.sin(a.walkPhase))*.03:Math.sin(state.elapsed*1.8+a.phase)*.008;
    if(moving){a.legs[0].rotation.x=Math.sin(a.walkPhase)*.5;a.legs[1].rotation.x=-Math.sin(a.walkPhase)*.5;}
    else{const k=Math.max(0,1-dt*8);a.legs[0].rotation.x*=k;a.legs[1].rotation.x*=k;}
  });
}

function updateEnemies(dt){
  for(let i=zombies.length-1;i>=0;i--){
    const z=zombies[i];
    if(z.dead){
      z.deathT+=dt;
      if(z.deathT<.55){const e=1-Math.pow(1-z.deathT/.55,3);z.tilt.rotation.x=-z.fallSign*e*1.42;}
      if(z.deathT>3.2){const k=Math.min(1,(z.deathT-3.2)/1.1);z.root.position.y=-k*2.2;}
      if(z.deathT>4.5){scene.remove(z.root);zombies.splice(i,1);}
      continue;
    }
    if(z.flash>0){
      z.flash-=dt;
      if(z.flash<=0) z.tilt.traverse(o=>{if(o.isMesh&&o.userData.baseMat) o.material=o.userData.baseMat;});
    }
    const p=z.root.position;
    const dx=player.pos.x-p.x,dz=player.pos.z-p.z,d=Math.hypot(dx,dz)||1;
    const reach=1.0*z.scale+.5;
    let moving=false;
    if(d>reach){p.x+=dx/d*z.speed*dt;p.z+=dz/d*z.speed*dt;moving=true;}
    else{
      z.attack-=dt;
      if(z.attack<=0){z.attack=1.25+Math.random()*.35;z.attackAnim=1;damagePlayer(z.damage);}
    }
    z.root.rotation.y=Math.atan2(dx,dz);
    if(Math.abs(z.knockX)+Math.abs(z.knockZ)>.002){
      p.x+=z.knockX*dt*9;p.z+=z.knockZ*dt*9;
      const decay=Math.exp(-dt*8);z.knockX*=decay;z.knockZ*=decay;
    } else {z.knockX=0;z.knockZ=0;}
    const rr=Math.hypot(p.x,p.z);if(rr>31.5){p.x*=31.5/rr;p.z*=31.5/rr;}

    const walk=state.elapsed*z.walkRate+z.phase;
    if(z.attackAnim>0) z.attackAnim=Math.max(0,z.attackAnim-dt*4.2);
    const lunge=z.attackAnim;
    if(moving){
      z.body.position.y=Math.abs(Math.sin(walk))*.03;
      z.legs[0].rotation.x=Math.sin(walk)*.55;z.legs[1].rotation.x=-Math.sin(walk)*.55;
    } else {
      z.body.position.y=Math.sin(state.elapsed*2.2+z.phase)*.01;
      const k=Math.max(0,1-dt*8);z.legs[0].rotation.x*=k;z.legs[1].rotation.x*=k;
    }
    z.body.position.z=lunge*.16;
    z.body.rotation.x=.05+lunge*.26+Math.sin(walk*2)*.014;
    z.arms[0].group.rotation.x=Math.sin(walk*.85)*.13-.05-lunge*.85;
    z.arms[1].group.rotation.x=Math.sin(walk*.85+1.8)*.13-.05-lunge*.85;
    z.headG.rotation.z=Math.sin(walk*.5)*.07;
    z.headG.rotation.x=Math.sin(walk*1.7)*.05;
    // flickering orange-yellow eye glow cutting through the fog
    const ef=Math.max(.38,1.08+.32*Math.sin(state.elapsed*z.eyeRate+z.eyePhase)+.18*Math.sin(state.elapsed*z.eyeRate*2.73+z.eyePhase*1.7));
    z.eyeMat.color.copy(z.eyeColor).multiplyScalar(1.22*ef);
    z.eyeGlowMat.opacity=Math.min(1,.5+.5*ef);
  }
  updateAllies(dt);

  const anyAlive=zombies.some(z=>!z.dead);
  if(state.started&&!state.paused&&!state.over){
    if(!anyAlive&&state.spawnLeft===0){
      if(!state.waveBreakActive&&state.waveBreak<=0){
        state.waveBreak=3.2;state.waveBreakActive=true;banner('MIDWAY CLEAR');toast('RELOAD & REGROUP — NEXT WAVE INCOMING');
      } else if(state.waveBreakActive){
        state.waveBreak-=dt;
        if(state.waveBreak<=0){
          state.waveBreakActive=false;state.reserve=Math.min(120,state.reserve+12);state.health=Math.min(100,state.health+12);updateHud();startWave();
        }
      }
    } else state.waveBreakActive=false;
  }
}

function updateEffects(dt){
  if(fireCooldown>0) fireCooldown-=dt;
  if(shotFlash>0){
    shotFlash-=dt;
    if(shotFlash<=0){muzzleFlash.visible=false;muzzleLight.intensity=0;}
    else muzzleLight.intensity=42*Math.min(1,shotFlash/.13);
  }
  if(recoil>0){recoil*=Math.exp(-dt*12.5);if(recoil<.003) recoil=0;}
  updateMuzzleSmoke(dt);
  if(drumSpin>0){drum.rotation.z-=drumSpin*dt*22;drumSpin=Math.max(0,drumSpin-dt*3.5);}
  if(camShake>0) camShake=Math.max(0,camShake-dt*4.5);
  if(lastToast>0){lastToast-=dt;if(lastToast<=0) $('toast').classList.remove('visible');}
  for(const t of tracers){
    if(t.life>0){t.life-=dt;if(t.life<=0) t.mesh.visible=false;else t.mesh.material.opacity=Math.max(0,t.life/t.max);}
  }
  updateParticles(bloodPS,dt,9.5);
  updateParticles(sparkPS,dt,6);
}

function updateCamera(dt){
  const stride=player.moving?1:.16;
  const bobY=Math.sin(moveBob)*(.032*stride)+Math.sin(state.elapsed*1.6)*.006;
  camera.position.set(player.pos.x,1.72+bobY,player.pos.z);
  const sh=camShake*settings.shake/100;
  camera.rotation.x=pitch+Math.sin(state.elapsed*83)*sh*.011+recoil*.018;
  camera.rotation.y=yaw+Math.sin(state.elapsed*71)*sh*.007;
  camera.rotation.z=Math.sin(state.elapsed*59)*sh*.009;
  const rt=state.reloading?THREE.MathUtils.clamp(1-state.reloadTime/1.35,0,1):0;
  const rl=state.reloading?Math.sin(rt*Math.PI):0;
  const bobX=Math.sin(moveBob*.5)*.009*stride;
  const bobWeaponY=Math.abs(Math.sin(moveBob*.5))*.014*stride;
  const bobRoll=Math.sin(moveBob*.5)*.02*stride;
  gunRoot.position.set(bobX,-bobWeaponY-rl*.12+recoil*.025,recoil*.13);
  gunRoot.rotation.set(-recoil*.44+rl*.55,rl*.32+recoil*.05,-rl*.34+bobRoll-recoil*.04);
  hammer.rotation.x=-recoil*.68;
}

window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  const dpr=Math.min(devicePixelRatio||1,DPR_CAP);
  renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight);
  if(composer){composer.setPixelRatio(dpr);composer.setSize(innerWidth,innerHeight);}
  syncUi();
});

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(.05,clock.getDelta());
  state.elapsed+=dt;
  world.update(dt,state.elapsed);
  if(state.started&&!state.paused&&!state.over){updatePlayer(dt);updateEnemies(dt);}
  updateEffects(dt);
  updateCamera(dt);
  if(composer) composer.render(); else renderer.render(scene,camera);
}
updateHud();syncUi();animate();
