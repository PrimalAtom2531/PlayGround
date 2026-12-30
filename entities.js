import * as THREE from 'three';

const std=(color,roughness=.9,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});

export function makeGun(camera, FLASH){
  const gun = new THREE.Group(); camera.add(gun); gun.position.set(.31,-.25,-.54); gun.rotation.set(-.03,.04,0); gun.scale.setScalar(.84);
  const gunRoot = new THREE.Group(); gun.add(gunRoot);
  const steel = std(0x666d6f,.32,{metalness:.82});
  const blued = std(0x2c3336,.4,{metalness:.78});
  const wood = std(0x5c3a23,.62,{metalness:.05});
  const brass = std(0xc79a45,.35,{metalness:.85});
  const leather = std(0x2a231d,.85);
  const sleeve = std(0x232a2c,.95);
  const B=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;gunRoot.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,rad=12)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=false;gunRoot.add(m);return m;};

  B(0,.02,-.02,.13,.15,.32,steel);
  B(0,.1,-.06,.09,.05,.34,steel);
  C(0,.065,-.18,0,.065,-.66,.042,.036,steel,12);
  B(0,.108,-.42,.036,.022,.44,blued);
  B(0,.125,-.4,.018,.028,.03,blued);
  B(0,.133,-.63,.014,.034,.028,brass);
  C(0,.02,-.2,0,.02,-.56,.018,.014,blued,8);

  const drum = new THREE.Group(); drum.position.set(0,.025,-.08); gunRoot.add(drum);
  const drumMesh = new THREE.Mesh(new THREE.CylinderGeometry(.082,.082,.17,12),steel);
  drumMesh.rotation.x = Math.PI/2; drumMesh.castShadow = false; drum.add(drumMesh);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const ch=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.014,8),blued);
    ch.rotation.x=Math.PI/2;ch.position.set(Math.cos(a)*.045,Math.sin(a)*.045,-.088);ch.castShadow=false;drum.add(ch);
  }

  const hammer = new THREE.Group(); hammer.position.set(0,.11,.13); gunRoot.add(hammer);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(.028,.075,.04),blued); hm.position.set(0,.03,0); hm.castShadow=false; hammer.add(hm);

  const tg = new THREE.Mesh(new THREE.TorusGeometry(.047,.011,6,14,Math.PI),blued);
  tg.position.set(0,-.048,-.01);tg.rotation.set(0,Math.PI/2,Math.PI);tg.castShadow=false;gunRoot.add(tg);
  B(0,-.062,-.015,.018,.05,.018,steel);

  const grip = B(0,-.14,.115,.13,.25,.14,wood); grip.rotation.x = -.33;
  const gripCap = B(0,-.265,.19,.135,.035,.15,brass); gripCap.rotation.x = -.33;

  const palm = new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),leather);
  palm.scale.set(1.0,1.25,.95);palm.position.set(.02,-.15,.16);palm.castShadow=false;gunRoot.add(palm);
  for(let i=0;i<3;i++){const f=B(.055,-.1-i*.045,.115-i*.012,.1,.038,.09,leather);f.rotation.x=-.3;f.rotation.z=-.15;}
  const thumb=B(-.055,-.08,.14,.045,.11,.055,leather);thumb.rotation.x=-.5;
  C(.06,-.25,.28,.13,-.36,.44,.085,.1,sleeve,10);
  C(.04,-.21,.24,.07,-.28,.31,.095,.09,std(0x3a2d22,.9),10);

  const muzzleFlash = new THREE.Sprite(new THREE.SpriteMaterial({map:FLASH,color:0xffd9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  muzzleFlash.position.set(0,.065,-.7);muzzleFlash.scale.set(.6,.6,1);muzzleFlash.visible=false;gunRoot.add(muzzleFlash);
  const muzzleLight = new THREE.PointLight(0xffb45a,0,16,2);muzzleLight.position.set(0,.09,-.82);gunRoot.add(muzzleLight);

  return {gun,gunRoot,drum,hammer,muzzleFlash,muzzleLight,muzzleLocal:new THREE.Vector3(0,.065,-.68),steel};
}

const zombiePalettes = [
  {cloth:std(0x3a4238,.96), shirt:std(0x5b5243,.95), skin:std(0x7e8a74,.92), pants:std(0x2b3038,.95)},
  {cloth:std(0x4a3a30,.96), shirt:std(0x6a5a48,.95), skin:std(0x8a927b,.92), pants:std(0x2e2b29,.95)},
  {cloth:std(0x343a48,.96), shirt:std(0x474c5a,.95), skin:std(0x74846f,.92), pants:std(0x262a30,.95)}
];
const zp = {
  boot: std(0x1b1917,.92),
  blood: std(0x5c1512,.8),
  socket: new THREE.MeshBasicMaterial({color:0x120b0a}),
  hair: std(0x201a16,.95),
  eyeAmber: new THREE.MeshBasicMaterial({color:0xffb347}),
  eyeRed: new THREE.MeshBasicMaterial({color:0xff3b2f})
};
export const zombieFlashMat = new THREE.MeshBasicMaterial({color:0xd45e46});

export function makeZombie(scene, type, wave){
  const cfg = type==='runner'
    ? {scale:[.86,.96], hp:62, speed:[2.0,2.4], dmg:[7,10], eye:zp.eyeAmber}
    : type==='brute'
    ? {scale:[1.22,1.34], hp:210, speed:[.75,.92], dmg:[15,20], eye:zp.eyeRed}
    : {scale:[.94,1.07], hp:100, speed:[1.1,1.45], dmg:[8,12], eye:zp.eyeAmber};
  const pal = zombiePalettes[Math.floor(Math.random()*zombiePalettes.length)];
  const sc = cfg.scale[0] + Math.random()*(cfg.scale[1]-cfg.scale[0]);
  const root = new THREE.Group(); root.position.set(0,0,0); root.scale.setScalar(sc); scene.add(root);
  const tilt = new THREE.Group(); root.add(tilt);
  const body = new THREE.Group(); tilt.add(body);

  const B=(x,y,z,sx,sy,sz,mat,parent=body,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,parent=body,rad=8,cast=true)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const S=(x,y,z,r,mat,parent=body,detail=10,cast=false)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};

  // torso / coat
  B(0,1.34,0,.58,.62,.34,pal.cloth);
  B(0,1.05,0,.5,.22,.3,pal.pants);
  B(0,1.02,0,.62,.26,.36,pal.cloth);
  B(0,1.42,.18,.26,.34,.03,pal.shirt,body,false);
  B(-.16,1.5,.178,.13,.2,.025,zp.blood,body,false);
  B(.17,1.2,.178,.14,.14,.025,zp.blood,body,false);
  S(-.33,1.58,0,.13,pal.cloth,body,8,true); S(.33,1.58,0,.13,pal.cloth,body,8,true);
  C(0,1.64,0,0,1.76,.01,.075,.065,pal.skin,body,8,true);

  // head
  const headG=new THREE.Group(); headG.position.set(0,1.9,.02); body.add(headG);
  const skull=S(0,0,0,.23,pal.skin,headG,12,true); skull.scale.set(.94,1.1,.98);
  B(0,-.13,.12,.24,.12,.18,pal.skin,headG,false);
  B(0,-.075,.212,.15,.03,.025,zp.socket,headG,false);
  S(-.088,.025,.195,.066,zp.socket,headG,8,false); S(.088,.025,.195,.066,zp.socket,headG,8,false);
  S(-.088,.025,.235,.03,cfg.eye,headG,8,false); S(.088,.025,.235,.03,cfg.eye,headG,8,false);
  B(0,.15,-.04,.3,.11,.34,zp.hair,headG,false);
  if(type==='brute'){ S(-.2,.1,0,.07,zp.blood,headG,6,false); B(0,1.66,0,.66,.14,.42,pal.cloth); }

  // arms
  const arms=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group(); arm.position.set(side*.35,1.57,.02); body.add(arm);
    C(0,0,0,side*.07,-.26,.28,.085,.07,pal.cloth,arm,7,true);
    C(side*.07,-.26,.28,side*.02,-.3,.64,.062,.05,pal.skin,arm,7,true);
    S(side*.02,-.3,.69,.075,pal.skin,arm,8,false);
    B(side*.02,-.3,.76,.1,.055,.1,pal.skin,arm,false);
    if(side<0) B(side*.05,-.2,.36,.03,.11,.12,zp.blood,arm,false);
    arms.push({group:arm,side});
  }
  // legs
  const legs=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group(); leg.position.set(side*.16,.9,0); body.add(leg);
    C(0,0,0,0,-.42,.02,.105,.082,pal.pants,leg,7,true);
    C(0,-.42,.02,0,-.81,0,.078,.06,pal.pants,leg,7,true);
    B(0,-.855,.075,.15,.09,.27,zp.boot,leg,true);
    legs.push(leg);
  }

  // health bar sprite
  const barCanvas=document.createElement('canvas');barCanvas.width=96;barCanvas.height=14;
  const barTex=new THREE.CanvasTexture(barCanvas);barTex.colorSpace=THREE.SRGBColorSpace;
  const bar=new THREE.Sprite(new THREE.SpriteMaterial({map:barTex,transparent:true,depthWrite:false}));
  bar.position.set(0,2.38,0);bar.scale.set(.98,.145,1);bar.visible=false;root.add(bar);

  const enemy = {
    root,tilt,body,arms,legs,headG,type,scale:sc,hp:cfg.hp,maxHp:cfg.hp,
    speed:(cfg.speed[0]+Math.random()*(cfg.speed[1]-cfg.speed[0]))*(1+Math.min(.25,wave*.025)),
    damage:Math.round(cfg.dmg[0]+Math.random()*(cfg.dmg[1]-cfg.dmg[0])),
    alive:true,dead:false,deathT:0,fallSign:Math.random()<.5?1:-1,attack:0,attackAnim:0,
    phase:Math.random()*7,flash:0,knockX:0,knockZ:0,bar,barCanvas,barTex,barCtx:barCanvas.getContext('2d'),
    hitMeshes:[],walkRate:type==='runner'?11:type==='brute'?4.8:6.5,barDrawn:false
  };
  body.traverse(o=>{ if(o.isMesh){ o.userData.enemy=enemy; o.userData.part='body'; o.userData.baseMat=o.material; enemy.hitMeshes.push(o); } });
  headG.traverse(o=>{ if(o.isMesh) o.userData.part='head'; });
  return enemy;
}

export function drawZombieBar(e){
  const g=e.barCtx; g.clearRect(0,0,96,14);
  g.fillStyle='rgba(6,8,9,.85)'; g.fillRect(0,0,96,14);
  g.strokeStyle='rgba(255,255,255,.42)'; g.lineWidth=2; g.strokeRect(1,1,94,12);
  const r=Math.max(0,e.hp/e.maxHp);
  g.fillStyle=r>.5?'#e8c56a':r>.25?'#e8873f':'#e14a37';
  g.fillRect(3,3,Math.round(90*r),8);
  e.barTex.needsUpdate=true;
}

export function makeAlly(scene, name, index, FLASH){
  const root=new THREE.Group();scene.add(root);
  const body=new THREE.Group();root.add(body);
  const uniform=std(index?0x2f3f45:0x474d38,.9);
  const uniformDark=std(0x232826,.92);
  const skin=std(0xb28c6e,.85);
  const boots=std(0x1a1a18,.88);
  const woodM=std(0x4c3422,.7);
  const metal=std(0x2c3032,.4,{metalness:.8});
  const B=(x,y,z,sx,sy,sz,mat,parent=body,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,parent=body,rad=8,cast=true)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const S=(x,y,z,r,mat,parent=body,detail=10,cast=false)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};

  // legs (pivot at hip)
  const legs=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.15,.92,0);body.add(leg);
    C(0,0,0,0,-.44,.02,.105,.082,uniform,leg,7,true);
    C(0,-.44,.02,0,-.84,0,.078,.065,uniformDark,leg,7,true);
    B(0,-.875,.065,.15,.09,.28,boots,leg,true);
    legs.push(leg);
  }
  // torso
  B(0,1.33,0,.56,.62,.34,uniform);
  B(0,1.4,0,.6,.42,.39,uniformDark);
  B(0,1.04,0,.58,.085,.36,boots);
  B(-.14,1.46,.2,.16,.14,.04,uniformDark,body,false);
  B(.14,1.46,.2,.16,.14,.04,uniformDark,body,false);
  S(-.32,1.58,0,.12,uniform,body,8,true);S(.32,1.58,0,.12,uniform,body,8,true);
  C(0,1.63,0,0,1.73,0,.08,.07,skin,body,8,true);
  const head=S(0,1.9,0,.235,skin,body,12,true);head.scale.set(.95,1.08,.96);
  // cap
  const crown=C(0,2.08,0,0,2.19,0,.24,.25,uniformDark,body,12,true);
  B(0,2.07,.2,.34,.035,.24,uniformDark,body,false);
  B(0,2.06,.17,.2,.03,.05,std(0xc9a14b,.5,{metalness:.5}),body,false);
  // arms holding rifle
  C(-.34,1.58,0,-.24,1.38,.24,.095,.08,uniform,body,7,true);
  C(-.24,1.38,.24,-.08,1.42,.48,.075,.065,skin,body,7,true);
  C(.34,1.58,0,.28,1.38,.26,.095,.08,uniform,body,7,true);
  C(.28,1.38,.26,.14,1.4,.52,.075,.065,skin,body,7,true);
  if(index===1){B(-.3,1.5,.1,.08,.15,.1,std(0xd6d0c4,.8),body,false);B(-.3,1.5,.16,.08,.035,.02,std(0xb32620,.8),body,false);}
  // rifle pointed along +Z
  const rx=.2, ry=1.43;
  B(rx,ry+.02,.26,.08,.14,.32,woodM,body,true);
  B(rx,ry+.02,.55,.07,.085,.34,metal,body,true);
  C(rx,ry+.04,.68,rx,ry+.04,1.0,.022,.018,metal,body,8,true);
  B(rx,ry+.08,.6,.035,.035,.2,metal,body,false);
  const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:FLASH,color:0xffd9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  flash.position.set(rx,ry+.04,1.06);flash.scale.set(.42,.42,1);flash.visible=false;body.add(flash);

  return {root,body,legs,flash,muzzleLocal:new THREE.Vector3(rx,ry+.04,1.02),name,index,fire:.8+Math.random()*1.2,phase:Math.random()*6,flashLife:0,walkPhase:0,face:0};
}
