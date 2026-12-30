import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std=(color,roughness=.9,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function canvasTex(w,h,draw,{srgb=true,repeat=[1,1],clamp=false}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);t.anisotropy=4;return t;
}

// Worn dark steel with brushed streaks, scratches, pitting and faint patina.
const steelMap=canvasTex(256,256,(g,w,h)=>{
  const rr=rng(1917);
  g.fillStyle='#707778';g.fillRect(0,0,w,h);
  const base=g.createLinearGradient(0,0,w,h);base.addColorStop(0,'rgba(255,255,255,.07)');base.addColorStop(.5,'rgba(0,0,0,.08)');base.addColorStop(1,'rgba(255,255,255,.04)');g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<180;i++){
    const x=rr()*w,y=rr()*h,len=10+rr()*95;
    g.strokeStyle=rr()>.5?`rgba(214,222,224,${.025+rr()*.085})`:`rgba(0,0,0,${.05+rr()*.12})`;
    g.lineWidth=.5+rr()*1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+(rr()-.5)*8);g.stroke();
  }
  for(let i=0;i<110;i++){
    const x=rr()*w,y=rr()*h;g.fillStyle=rr()>.55?`rgba(204,212,214,${.04+rr()*.11})`:`rgba(8,10,11,${.1+rr()*.22})`;g.fillRect(x,y,1+rr()*2,1+rr()*2);
  }
  for(let i=0;i<12;i++){
    const x=rr()*w,y=rr()*h,len=16+rr()*64,a=rr()*Math.PI;
    g.strokeStyle=`rgba(226,232,232,${.12+rr()*.18})`;g.lineWidth=.6+rr()*.8;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len);g.stroke();
    g.strokeStyle='rgba(0,0,0,.22)';g.beginPath();g.moveTo(x+.8,y+1);g.lineTo(x+Math.cos(a)*len+.8,y+Math.sin(a)*len+1);g.stroke();
  }
  for(let i=0;i<8;i++){
    const x=rr()*w,y=rr()*h,r=6+rr()*16;const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,`rgba(96,59,36,${.1+rr()*.12})`);gr.addColorStop(1,'rgba(96,59,36,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
});
const steelRough=canvasTex(256,256,(g,w,h)=>{
  const rr=rng(3319);
  g.fillStyle='#939393';g.fillRect(0,0,w,h);
  for(let i=0;i<160;i++){const x=rr()*w,y=rr()*h,len=8+rr()*90;g.strokeStyle=rr()>.5?`rgba(230,230,230,${.04+rr()*.12})`:`rgba(20,20,20,${.05+rr()*.16})`;g.lineWidth=.7+rr()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+(rr()-.5)*6);g.stroke();}
  for(let i=0;i<12;i++){const x=rr()*w,y=rr()*h,len=14+rr()*55,a=rr()*Math.PI;g.strokeStyle='rgba(45,45,45,.35)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len);g.stroke();}
},{srgb:false});
// Dark walnut grip with worn varnish and grain.
const woodMap=canvasTex(128,256,(g,w,h)=>{
  const rr=rng(451);
  g.fillStyle='#5b3a24';g.fillRect(0,0,w,h);
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(.35,'rgba(255,215,165,.12)');gr.addColorStop(.65,'rgba(255,200,145,.06)');gr.addColorStop(1,'rgba(0,0,0,.34)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<28;i++){
    const x=6+rr()*(w-12);g.strokeStyle=rr()>.45?`rgba(32,16,8,${.12+rr()*.26})`:`rgba(176,121,74,${.06+rr()*.13})`;g.lineWidth=.6+rr()*1.8;
    g.beginPath();g.moveTo(x,0);for(let y=0;y<=h;y+=16)g.lineTo(x+Math.sin(y*.03+i*1.7)*4+(rr()-.5)*3,y);g.stroke();
  }
  for(let i=0;i<2;i++){const x=24+rr()*80,y=40+rr()*170,r=5+rr()*8;g.strokeStyle='rgba(25,13,7,.4)';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,r,r*.55,rr()*Math.PI,0,Math.PI*2);g.stroke();}
  for(let i=0;i<40;i++){g.fillStyle=`rgba(0,0,0,${.05+rr()*.12})`;g.fillRect(rr()*w,rr()*h,1+rr()*2,2+rr()*7);}
});
const muzzleSmokeTexture=canvasTex(128,128,(g,w,h)=>{
  const rr=rng(808);
  g.clearRect(0,0,w,h);
  for(let i=0;i<26;i++){
    const a=rr()*Math.PI*2,rad=rr()*w*.22,x=w/2+Math.cos(a)*rad*1.2,y=h/2+Math.sin(a)*rad*.85,r=w*(.1+rr()*.19);
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    const al=.05+rr()*.12;gr.addColorStop(0,`rgba(255,255,255,${al})`);gr.addColorStop(.5,`rgba(255,255,255,${al*.45})`);gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
},{clamp:true});
const eyeGlowTex=canvasTex(64,64,(g,w,h)=>{
  const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.28,'rgba(255,255,255,.62)');gr.addColorStop(.62,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
},{clamp:true});
export { muzzleSmokeTexture };

export function makeGun(camera, FLASH){
  const gun = new THREE.Group(); camera.add(gun); gun.position.set(.26,-.19,-.72); gun.rotation.set(-.03,.15,0); gun.scale.setScalar(.8);
  const gunRoot = new THREE.Group(); gun.add(gunRoot);
  const steel = new THREE.MeshStandardMaterial({map:steelMap,roughnessMap:steelRough,bumpMap:steelRough,bumpScale:.012,color:0xb9c1c2,roughness:1,metalness:.82});
  const blued = new THREE.MeshStandardMaterial({map:steelMap,roughnessMap:steelRough,bumpMap:steelRough,bumpScale:.01,color:0x5b666b,roughness:.82,metalness:.78});
  const darkSteel = new THREE.MeshStandardMaterial({color:0x0d1112,roughness:.56,metalness:.7});
  const wood = new THREE.MeshStandardMaterial({map:woodMap,bumpMap:woodMap,bumpScale:.016,color:0xd9b68d,roughness:.56,metalness:.03});
  const brass = std(0xb88f48,.38,{metalness:.8});
  const brassDark = std(0x7c5a2d,.48,{metalness:.74});
  const leather = std(0x261f1a,.88);
  const sleeve = std(0x1e2426,.95);
  const B=(x,y,z,sx,sy,sz,mat,parent=gunRoot)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};
  const RB=(x,y,z,sx,sy,sz,mat,r=.014,parent=gunRoot)=>{const m=new THREE.Mesh(new RoundedBoxGeometry(sx,sy,sz,2,Math.min(r,sx*.44,sy*.44,sz*.44)),mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,rad=12,parent=gunRoot)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};

  // Rounded frame body, recoil shield, top strap and worn side plate
  RB(0,.022,.068,.124,.156,.178,steel,.028);
  const shield=new THREE.Mesh(new THREE.CylinderGeometry(.104,.1,.034,28),steel);
  shield.rotation.x=Math.PI/2;shield.position.set(0,.028,.036);shield.castShadow=false;shield.receiveShadow=false;gunRoot.add(shield);
  const shieldRing=new THREE.Mesh(new THREE.TorusGeometry(.098,.006,8,28),blued);
  shieldRing.position.set(0,.028,.053);shieldRing.castShadow=false;gunRoot.add(shieldRing);
  RB(0,.102,-.075,.09,.036,.31,steel,.016);
  RB(0,.074,-.2,.108,.1,.09,steel,.021);
  RB(-.064,.045,.076,.014,.086,.1,blued,.014);
  C(-.068,.062,.06,-.08,.062,.06,.03,.029,steel,18);
  C(-.078,.062,.06,-.084,.062,.06,.011,.01,brassDark,10);
  C(-.074,.108,-.06,-.081,.108,-.06,.012,.011,steel,10);
  RB(-.065,.113,-.015,.015,.036,.06,blued,.009);
  RB(0,.139,.02,.05,.018,.034,blued,.008);
  RB(-.021,.15,.02,.012,.016,.028,blued,.005);RB(.021,.15,.02,.012,.016,.028,blued,.005);

  // Barrel, rib, sight, ejector rod shroud and muzzle crown
  C(0,.07,-.18,0,.07,-.68,.042,.033,steel,22);
  RB(0,.108,-.43,.036,.022,.47,blued,.01);
  RB(0,.129,-.647,.018,.026,.03,blued,.006);
  B(0,.144,-.647,.012,.016,.022,brass);
  C(0,.022,-.2,0,.022,-.57,.027,.024,blued,12);
  C(0,.022,-.57,0,.022,-.645,.013,.011,brass,8);
  C(0,.022,-.645,0,.022,-.668,.018,.018,steel,10);
  C(0,.07,-.686,0,.07,-.696,.031,.029,blued,20);
  C(0,.07,-.697,0,.07,-.698,.023,.023,darkSteel,16);

  // Rounded fluted cylinder with half-moon clips and visible cartridge rims
  const drum = new THREE.Group(); drum.position.set(0,.03,-.08); gunRoot.add(drum);
  const drumMesh = new THREE.Mesh(new THREE.CylinderGeometry(.086,.086,.168,28,1),steel);
  drumMesh.rotation.x = Math.PI/2; drumMesh.castShadow = false; drum.add(drumMesh);
  for(const zz of [-.085,.085]){
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.086,.009,8,26),blued);
    rim.position.z=zz;rim.castShadow=false;drum.add(rim);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const flute=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.138,8),blued);
    flute.rotation.x=Math.PI/2;flute.position.set(Math.cos(a)*.079,Math.sin(a)*.079,0);flute.castShadow=false;drum.add(flute);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,cx=Math.cos(a)*.047,cy=Math.sin(a)*.047;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.0205,.0205,.011,12),brass);
    rim.rotation.x=Math.PI/2;rim.position.set(cx,cy,.086);rim.castShadow=false;drum.add(rim);
    const hole=new THREE.Mesh(new THREE.CylinderGeometry(.010,.010,.012,10),darkSteel);
    hole.rotation.x=Math.PI/2;hole.position.set(cx,cy,.091);hole.castShadow=false;drum.add(hole);
    const fore=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.008,10),darkSteel);
    fore.rotation.x=Math.PI/2;fore.position.set(cx,cy,-.085);fore.castShadow=false;drum.add(fore);
  }
  for(let k=0;k<2;k++){
    const clip=new THREE.Mesh(new THREE.TorusGeometry(.047,.0075,6,14,Math.PI),brassDark);
    clip.position.z=.088;clip.rotation.z=k*Math.PI;clip.castShadow=false;drum.add(clip);
  }
  const axle=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.19,10),blued);
  axle.rotation.x=Math.PI/2;axle.castShadow=false;drum.add(axle);

  // Rounded hammer with thumb spur
  const hammer = new THREE.Group(); hammer.position.set(0,.108,.118); gunRoot.add(hammer);
  RB(0,.032,0,.028,.068,.036,blued,.009,hammer);
  const spur=RB(0,.073,.028,.042,.015,.05,blued,.006,hammer);spur.rotation.x=.35;

  // Trigger guard and trigger
  const tg = new THREE.Mesh(new THREE.TorusGeometry(.047,.011,7,16,Math.PI),blued);
  tg.position.set(0,-.048,-.01);tg.rotation.set(0,Math.PI/2,Math.PI);tg.castShadow=false;gunRoot.add(tg);
  const trig=C(0,-.022,-.006,0,-.06,.012,.009,.007,steel,8);

  // Rounded walnut grip, checkering bands, brass cap, medallion and lanyard ring
  const gripG=new THREE.Group();gripG.position.set(0,-.132,.12);gripG.rotation.x=-.34;gripG.scale.set(1,1,.84);gunRoot.add(gripG);
  const gripMesh=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.265,20,4),wood);
  gripMesh.position.y=-.004;gripMesh.castShadow=false;gripG.add(gripMesh);
  for(let i=0;i<4;i++){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.08-i*.003,.005,7,20),std(0x2e1d12,.72));
    band.rotation.x=Math.PI/2;band.position.y=-.1+i*.058;band.castShadow=false;gripG.add(band);
  }
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.092,.08,.032,20),brass);
  cap.position.y=-.143;cap.castShadow=false;gripG.add(cap);
  const medallion=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.012,14),brassDark);
  medallion.rotation.z=Math.PI/2;medallion.position.set(-.073,-.002,.012);medallion.castShadow=false;gripG.add(medallion);
  const lanyard=new THREE.Mesh(new THREE.TorusGeometry(.032,.008,7,18),brassDark);
  lanyard.position.set(0,-.18,.012);lanyard.castShadow=false;gripG.add(lanyard);
  const lanyardLug=new THREE.Mesh(new THREE.BoxGeometry(.022,.03,.022),steel);
  lanyardLug.position.set(0,-.158,.012);lanyardLug.castShadow=false;gripG.add(lanyardLug);

  // Weathered gloved hand wrapped around the grip
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.082,12,9),leather);
  palm.scale.set(.94,1.28,.9);palm.position.set(.026,-.15,.17);palm.castShadow=false;gunRoot.add(palm);
  for(let i=0;i<3;i++){const f=B(.06,-.1-i*.045,.125-i*.012,.095,.036,.085,leather);f.rotation.x=-.3;f.rotation.z=-.15;}
  const thumb=B(-.04,-.08,.15,.04,.11,.048,leather);thumb.rotation.x=-.5;
  C(.06,-.245,.285,.13,-.36,.44,.085,.1,sleeve,10);
  C(.04,-.21,.245,.07,-.28,.315,.095,.09,std(0x33271e,.9),10);

  const muzzleFlash = new THREE.Sprite(new THREE.SpriteMaterial({map:FLASH,color:0xffd49a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  muzzleFlash.position.set(0,.07,-.74);muzzleFlash.scale.set(.55,.55,1);muzzleFlash.visible=false;gunRoot.add(muzzleFlash);
  const muzzleLight = new THREE.PointLight(0xffb45a,0,16,2);muzzleLight.position.set(0,.095,-.82);gunRoot.add(muzzleLight);

  return {gun,gunRoot,drum,hammer,muzzleFlash,muzzleLight,muzzleLocal:new THREE.Vector3(0,.07,-.725),steel};
}

// Dark, stained, torn fabrics for decaying clothing.
function makeFabricTexture(seed,{base='#2c302a',tears=7,blood=6}={}){
  return canvasTex(128,128,(g,w,h)=>{
    const rr=rng(seed);
    g.fillStyle=base;g.fillRect(0,0,w,h);
    // woven fibers and grime
    for(let i=0;i<520;i++){
      const x=rr()*w,y=rr()*h,l=2+rr()*9;
      g.strokeStyle=rr()>.5?`rgba(238,226,200,${.015+rr()*.032})`:`rgba(0,0,0,${.035+rr()*.09})`;
      g.lineWidth=.5+rr()*1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rr()-.5)*6,y+l);g.stroke();
    }
    // damp mud / mold stains
    for(let i=0;i<22;i++){
      const x=rr()*w,y=rr()*h,r=4+rr()*20,gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,rr()>.5?`rgba(15,11,8,${.09+rr()*.18})`:`rgba(75,63,44,${.06+rr()*.11})`);
      gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*(.45+rr()*.5),rr()*Math.PI,0,Math.PI*2);g.fill();
    }
    // frayed slits and tears in the cloth
    for(let i=0;i<tears;i++){
      let x=rr()*w,y=rr()*h;const pts=[[x,y]];
      for(let k=0;k<4;k++){x+=(rr()-.5)*6;y+=4+rr()*8;pts.push([x,y]);}
      g.strokeStyle='rgba(202,186,152,.34)';g.lineWidth=2;g.beginPath();pts.forEach(([px,py],j)=>j?g.lineTo(px,py):g.moveTo(px,py));g.stroke();
      g.strokeStyle='rgba(4,3,2,.85)';g.lineWidth=1;g.beginPath();pts.forEach(([px,py],j)=>j?g.lineTo(px,py):g.moveTo(px,py));g.stroke();
    }
    // dried blood splashes and soaked patches
    for(let i=0;i<Math.round(7*blood/6);i++){
      const x=rr()*w,y=rr()*h,r=3+rr()*13,gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,`rgba(78,12,10,${.52+rr()*.3})`);
      gr.addColorStop(.55,`rgba(48,8,7,${.28+rr()*.23})`);
      gr.addColorStop(1,'rgba(28,5,4,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*(.5+rr()*.6),rr()*Math.PI,0,Math.PI*2);g.fill();
      for(let d=0;d<3;d++){g.fillStyle=`rgba(62,9,8,${.35+rr()*.3})`;g.beginPath();g.arc(x+(rr()-.5)*r*2.2,y+rr()*r*1.5,.5+rr()*1.7,0,Math.PI*2);g.fill();}
    }
    // loose frayed threads
    for(let i=0;i<18;i++){
      const x=rr()*w,y=rr()*h;g.strokeStyle=`rgba(190,174,140,${.1+rr()*.13})`;g.lineWidth=.5;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+(rr()-.5)*10,y+4+rr()*7);g.stroke();
    }
  });
}
// Mottled, bruised, dirt-caked decayed skin.
function makeRottenSkin(seed,{base='#747d67',shade='#404737',blood=4}={}){
  return canvasTex(128,128,(g,w,h)=>{
    const rr=rng(seed);
    g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<52;i++){
      const x=rr()*w,y=rr()*h,r=5+rr()*23,gr=g.createRadialGradient(x,y,0,x,y,r),tone=rr();
      gr.addColorStop(0,tone>.62?`rgba(170,158,124,${.1+rr()*.16})`:tone>.3?`rgba(48,52,38,${.14+rr()*.25})`:`rgba(30,26,20,${.12+rr()*.2})`);
      gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*(.5+rr()*.55),rr()*Math.PI,0,Math.PI*2);g.fill();
    }
    // dark veins and creases
    for(let i=0;i<9;i++){
      let x=rr()*w,y=rr()*h;g.strokeStyle=`rgba(36,30,26,${.22+rr()*.25})`;g.lineWidth=.6+rr()*.8;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<5;k++){x+=(rr()-.5)*12;y+=(rr()-.5)*14;g.lineTo(x,y);}g.stroke();
    }
    // dirt flecks
    for(let i=0;i<130;i++){g.fillStyle=`rgba(20,16,11,${.12+rr()*.3})`;g.fillRect(rr()*w,rr()*h,.7+rr()*1.8,.7+rr()*2.2);}
    // blood smears and clotting
    for(let i=0;i<blood;i++){
      const x=rr()*w,y=rr()*h,r=3+rr()*10,gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,`rgba(88,16,12,${.48+rr()*.3})`);gr.addColorStop(.6,`rgba(54,10,8,${.24+rr()*.2})`);gr.addColorStop(1,'rgba(40,7,6,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*(.48+rr()*.52),rr()*Math.PI,0,Math.PI*2);g.fill();
    }
  });
}
const zombieLooks = [
  {
    cloth: new THREE.MeshStandardMaterial({map:makeFabricTexture(211,{base:'#3b4137',tears:8,blood:7}),roughness:.97}),
    shirt: new THREE.MeshStandardMaterial({map:makeFabricTexture(212,{base:'#5a4f41',tears:5,blood:4}),roughness:.96}),
    pants: new THREE.MeshStandardMaterial({map:makeFabricTexture(213,{base:'#2f343b',tears:5,blood:3}),roughness:.96}),
    skin: new THREE.MeshStandardMaterial({map:makeRottenSkin(214,{base:'#87927c',blood:4}),roughness:.94})
  },
  {
    cloth: new THREE.MeshStandardMaterial({map:makeFabricTexture(221,{base:'#4a3a31',tears:7,blood:8}),roughness:.97}),
    shirt: new THREE.MeshStandardMaterial({map:makeFabricTexture(222,{base:'#655647',tears:4,blood:4}),roughness:.96}),
    pants: new THREE.MeshStandardMaterial({map:makeFabricTexture(223,{base:'#343032',tears:5,blood:3}),roughness:.96}),
    skin: new THREE.MeshStandardMaterial({map:makeRottenSkin(224,{base:'#948775',blood:5}),roughness:.94})
  },
  {
    cloth: new THREE.MeshStandardMaterial({map:makeFabricTexture(231,{base:'#35404d',tears:8,blood:6}),roughness:.97}),
    shirt: new THREE.MeshStandardMaterial({map:makeFabricTexture(232,{base:'#514f48',tears:5,blood:4}),roughness:.96}),
    pants: new THREE.MeshStandardMaterial({map:makeFabricTexture(233,{base:'#2d3037',tears:5,blood:4}),roughness:.96}),
    skin: new THREE.MeshStandardMaterial({map:makeRottenSkin(234,{base:'#7f8f85',blood:4}),roughness:.94})
  }
];
const zp = {
  boot: std(0x1b1917,.92),
  blood: std(0x5c1512,.8),
  bloodFresh: std(0x7c1812,.68),
  grime: std(0x15130f,.96),
  socket: new THREE.MeshBasicMaterial({color:0x0e0908}),
  hair: std(0x1e1814,.95)
};
export const zombieFlashMat = new THREE.MeshBasicMaterial({color:0xd45e46});

export function makeZombie(scene, type, wave){
  const cfg = type==='runner'
    ? {scale:[.86,.96], hp:62, speed:[2.0,2.4], dmg:[7,10], eye:0xffc03c, eyeRate:[8.4,12.6]}
    : type==='brute'
    ? {scale:[1.22,1.34], hp:210, speed:[.75,.92], dmg:[15,20], eye:0xff8a22, eyeRate:[4.2,6.2]}
    : {scale:[.94,1.07], hp:100, speed:[1.1,1.45], dmg:[8,12], eye:0xffb833, eyeRate:[5.8,8.8]};
  const look = zombieLooks[Math.floor(Math.random()*zombieLooks.length)];
  const sc = cfg.scale[0] + Math.random()*(cfg.scale[1]-cfg.scale[0]);
  const R=(a,b)=>a+Math.random()*(b-a);
  const root = new THREE.Group(); root.position.set(0,0,0); root.scale.setScalar(sc); scene.add(root);
  const tilt = new THREE.Group(); root.add(tilt);
  const body = new THREE.Group(); tilt.add(body);

  const B=(x,y,z,sx,sy,sz,mat,parent=body,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,parent=body,rad=8,cast=true)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const S=(x,y,z,r,mat,parent=body,detail=10,cast=false)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};

  // torso / tattered, blood-stained coat over a torn shirt
  B(0,1.34,0,.58,.62,.34,look.cloth);
  B(0,1.05,0,.5,.22,.3,look.pants);
  B(0,1.02,0,.62,.26,.36,look.cloth);
  const shirtPanel=B(R(-.08,.08),1.4,.179,.27,.35,.03,look.shirt,body,false);shirtPanel.rotation.z=R(-.08,.08);
  const lapel=B(-.2,1.3,.182,.1,.27,.026,look.cloth,body,false);lapel.rotation.z=R(-.16,-.04);
  const ripSide=Math.random()<.5?-1:1;
  const rip=S(ripSide*.215,R(1.18,1.36),.086,.09,look.skin,body,8,false);rip.scale.set(.72,1.35,.36);
  const rib=B(ripSide*.215,rip.position.y,.154,.038,.16,.018,zp.grime,body,false);rib.rotation.z=R(-.14,.14);
  // ragged coat tails hanging below the hem
  for(let i=0;i<4;i++){
    const x=-.23+i*.152+R(-.012,.012),len=R(.09,.21),front=i%2===0?1:-1;
    const st=B(x,.89-len*.46,front*.182,R(.075,.12),len,.024,look.cloth,body,false);
    st.rotation.z=R(-.2,.2);st.rotation.x=front*R(-.08,.08);
  }
  // soaked blood patches on chest and waist
  const stain1=S(R(-.18,-.1),R(1.44,1.55),.192,.068,zp.blood,body,8,false);stain1.scale.set(1.15,1.55,.18);stain1.rotation.z=R(-.4,.4);
  const stain2=S(R(.1,.2),R(1.08,1.24),.192,.06,zp.bloodFresh,body,8,false);stain2.scale.set(1.25,1.1,.18);stain2.rotation.z=R(-.5,.5);
  S(-.33,1.58,0,.13,look.cloth,body,8,true); S(.33,1.58,0,.13,look.cloth,body,8,true);
  C(0,1.64,0,0,1.76,.01,.075,.065,look.skin,body,8,true);

  // decayed head with sunken sockets, grimy skin and a blood-smeared jaw
  const headG=new THREE.Group(); headG.position.set(0,1.9,.02); body.add(headG);
  const skull=S(0,0,0,.23,look.skin,headG,12,true); skull.scale.set(.94,1.1,.98);
  B(0,-.13,.12,.24,.12,.18,look.skin,headG,false);
  const cheekSide=Math.random()<.5?-1:1;
  const cheekRot=S(cheekSide*.125,-.02,.175,.052,zp.grime,headG,7,false);cheekRot.scale.set(1,.85,.34);
  const cheekWound=S(cheekSide*.11,-.07,.183,.056,look.skin,headG,8,false);cheekWound.scale.set(.85,1.05,.56);
  S(-.088,.025,.195,.07,zp.socket,headG,8,false); S(.088,.025,.195,.07,zp.socket,headG,8,false);
  const eyeCol=cfg.eye;
  const eyeMat=new THREE.MeshBasicMaterial({color:eyeCol,fog:false,toneMapped:false});
  S(-.088,.025,.242,.031,eyeMat,headG,8,false); S(.088,.025,.242,.031,eyeMat,headG,8,false);
  const browL=B(-.088,.086,.207,.13,.032,.046,zp.grime,headG,false);browL.rotation.z=-.22;
  const browR=B(.088,.086,.207,.13,.032,.046,zp.grime,headG,false);browR.rotation.z=.22;
  B(0,0,.222,.052,.082,.058,look.skin,headG,false);
  B(0,-.088,.205,.145,.048,.028,zp.socket,headG,false);
  const smear=S(cheekSide*-.035,-.118,.194,.04,zp.bloodFresh,headG,7,false);smear.scale.set(.74,1.8,.25);
  B(cheekSide*-.035,-.16,.176,.058,.075,.028,zp.blood,headG,false);
  B(0,.15,-.04,.3,.11,.34,zp.hair,headG,false);
  const tuftL=B(-.15,.1,-.03,.03,.14,.11,zp.hair,headG,false);tuftL.rotation.z=.18;
  const tuftR=B(.17,.115,-.08,.026,.1,.09,zp.hair,headG,false);tuftR.rotation.z=-.22;
  // eerie glowing eyes that pierce the fog
  const eyeGlowMat=new THREE.SpriteMaterial({map:eyeGlowTex,color:eyeCol,transparent:true,opacity:.52,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
  for(const sx of [-1,1]){
    const glow=new THREE.Sprite(eyeGlowMat);glow.position.set(sx*.088,.026,.272);glow.scale.setScalar(.19);glow.renderOrder=3;headG.add(glow);
  }
  if(type==='brute'){ S(-.2,.1,0,.07,zp.blood,headG,6,false); B(0,1.66,0,.66,.14,.42,look.cloth); }

  // arms with torn sleeves, exposed decayed forearms and frayed cuffs
  const arms=[];
  const tornSide=Math.random()<.5?-1:1;
  for(const side of [-1,1]){
    const arm=new THREE.Group(); arm.position.set(side*.35,1.57,.02); body.add(arm);
    const torn=side===tornSide, lenScale=torn?.58:1, slY=-.26*lenScale, slZ=.28*lenScale, slX=side*.07*lenScale;
    C(0,0,0,slX,slY,slZ,.085,.07,look.cloth,arm,7,true);
    C(slX,slY,slZ,side*.02,-.3,.64,.062,.05,look.skin,arm,7,true);
    const cuff=B(slX+side*.015,slY-.045,slZ+.02,R(.034,.05),R(.09,.13),.034,look.cloth,arm,false);cuff.rotation.z=side*R(.12,.28);cuff.rotation.x=.2;
    if(!torn){const cuff2=B(slX-side*.04,slY-.03,slZ-.01,.03,R(.07,.11),.03,look.cloth,arm,false);cuff2.rotation.z=-side*.2;}
    S(side*.02,-.3,.69,.075,look.skin,arm,8,false);
    B(side*.02,-.3,.76,.1,.055,.1,look.skin,arm,false);
    if(side<0){const armBlood=B(side*.05,-.2,.36,.03,.11,.12,zp.blood,arm,false);}
    const foreRot=S(slX*.7,-.26,.42,.05,zp.grime,arm,6,false);foreRot.scale.set(.9,.7,.35);
    arms.push({group:arm,side});
  }
  // legs with dirty, stained trousers and ragged cuffs
  const legs=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group(); leg.position.set(side*.16,.9,0); body.add(leg);
    C(0,0,0,0,-.42,.02,.105,.082,look.pants,leg,7,true);
    C(0,-.42,.02,0,-.81,0,.078,.06,look.pants,leg,7,true);
    const fray=B(R(-.035,.035),-.47,.04,R(.06,.085),R(.09,.14),.035,look.pants,leg,false);fray.rotation.z=R(-.22,.22);
    B(0,-.855,.075,.15,.09,.27,zp.boot,leg,true);
    legs.push(leg);
  }

  const enemy = {
    root,tilt,body,arms,legs,headG,type,scale:sc,hp:cfg.hp,maxHp:cfg.hp,
    speed:(cfg.speed[0]+Math.random()*(cfg.speed[1]-cfg.speed[0]))*(1+Math.min(.25,wave*.025)),
    damage:Math.round(cfg.dmg[0]+Math.random()*(cfg.dmg[1]-cfg.dmg[0])),
    alive:true,dead:false,deathT:0,fallSign:Math.random()<.5?1:-1,attack:0,attackAnim:0,
    phase:Math.random()*7,flash:0,knockX:0,knockZ:0,
    eyeMat,eyeGlowMat,eyeBase:new THREE.Color(eyeCol),eyeRate:R(cfg.eyeRate[0],cfg.eyeRate[1]),eyePhase:Math.random()*10,
    hitMeshes:[],walkRate:type==='runner'?11:type==='brute'?4.8:6.5
  };
  body.traverse(o=>{ if(o.isMesh){ o.userData.enemy=enemy; o.userData.part='body'; o.userData.baseMat=o.material; enemy.hitMeshes.push(o); } });
  headG.traverse(o=>{ if(o.isMesh) o.userData.part='head'; });
  return enemy;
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
