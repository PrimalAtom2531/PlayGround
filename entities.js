import * as THREE from 'three';

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rng=seed=>mulberry32(seed);

function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
const css=hex=>'#'+hex.toString(16).padStart(6,'0');
const std=(color,roughness=.9,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});

function makeMetalTex(seed,base,rust='rgba(92,50,26,ALPHA)'){
  return canvasTex(256,256,(g,w,h)=>{
    const r=rng(seed);
    g.fillStyle=base;g.fillRect(0,0,w,h);
    // cloudy patina and oil darkening
    for(let i=0;i<44;i++){
      const x=r()*w,y=r()*h,rad=16+r()*74,dark=r()>.46;
      const gr=g.createRadialGradient(x,y,0,x,y,rad);
      gr.addColorStop(0,dark?`rgba(4,7,9,${.08+r()*.16})`:`rgba(190,204,210,${.035+r()*.075})`);
      gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rad,rad*(.4+r()*.6),r()*Math.PI,0,Math.PI*2);g.fill();
    }
    // fine brushed streaks
    for(let i=0;i<380;i++){
      const y=r()*h,x=r()*w,len=6+r()*80;
      g.strokeStyle=r()>.5?`rgba(214,226,232,${.02+r()*.055})`:`rgba(4,6,8,${.04+r()*.1})`;
      g.lineWidth=.5+r()*1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+(r()-.5)*2);g.stroke();
    }
    // worn rust and oil patina blooms
    for(let i=0;i<12;i++){
      const x=r()*w,y=r()*h,rad=8+r()*26;
      const gr=g.createRadialGradient(x,y,0,x,y,rad);
      gr.addColorStop(0,rust.replace('ALPHA',(.25+r()*.28).toFixed(2)));
      gr.addColorStop(.58,rust.replace('ALPHA',(.1+r()*.12).toFixed(2)));
      gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
    }
    // bright edge wear scratches
    for(let i=0;i<36;i++){
      const x=r()*w,y=r()*h,ang=r()*Math.PI,len=6+r()*32;
      g.strokeStyle=`rgba(228,236,238,${.08+r()*.18})`;g.lineWidth=.6+r()*.8;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);g.stroke();
    }
    // pitting and dark specks
    for(let i=0;i<1100;i++){
      const x=r()*w,y=r()*h,s=.5+r()*1.4;
      g.fillStyle=r()>.5?`rgba(0,0,0,${.1+r()*.25})`:`rgba(220,228,230,${.03+r()*.07})`;
      g.fillRect(x,y,s,s);
    }
  });
}

function makeWoodTex(seed){
  return canvasTex(192,256,(g,w,h)=>{
    const r=rng(8+seed);
    const bg=g.createLinearGradient(0,0,w,h);
    bg.addColorStop(0,'#4b2c19');bg.addColorStop(.5,'#613a21');bg.addColorStop(1,'#382013');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    // flowing wood grain
    for(let i=0;i<74;i++){
      const x=r()*w,amp=2+r()*8,freq=1+r()*2,ph=r()*6;
      g.strokeStyle=r()>.35?`rgba(28,14,8,${.1+r()*.25})`:`rgba(164,108,62,${.06+r()*.12})`;
      g.lineWidth=.6+r()*1.6;g.beginPath();
      for(let y=0;y<=h;y+=8){const xx=x+Math.sin(y/h*Math.PI*freq+ph)*amp;y?g.lineTo(xx,y):g.moveTo(xx,y);}
      g.stroke();
    }
    // knots
    for(const [kx,ky] of [[w*.34,h*.3],[w*.62,h*.68]]){
      for(let k=0;k<4;k++){g.strokeStyle=`rgba(26,13,7,${.25-k*.04})`;g.lineWidth=1.2;g.beginPath();g.ellipse(kx,ky,6+k*4,12+k*7,r()*.2,0,Math.PI*2);g.stroke();}
    }
    // worn checkering on the lower grip panel
    g.save();g.globalAlpha=.38;g.strokeStyle='#1b0f09';g.lineWidth=1.25;
    for(let d=-w;d<w*2;d+=9){g.beginPath();g.moveTo(d,h*.55);g.lineTo(d+h*.45,h);g.stroke();g.beginPath();g.moveTo(d+h*.45,h*.55);g.lineTo(d,h);g.stroke();}
    g.restore();
    // scuffs and grime
    for(let i=0;i<26;i++){const x=r()*w,y=r()*h;g.fillStyle=`rgba(16,8,5,${.08+r()*.2})`;g.beginPath();g.ellipse(x,y,2+r()*10,1+r()*3,r()*Math.PI,0,Math.PI*2);g.fill();}
    for(let i=0;i<32;i++){const x=r()*w,y=r()*h,len=6+r()*28,ang=(r()-.5)*.8;g.strokeStyle=r()>.5?'rgba(206,158,105,.16)':'rgba(20,10,6,.25)';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);g.stroke();}
  });
}

const steelTex=makeMetalTex(301,'#3b4245','rgba(94,49,26,ALPHA)');
const bluedTex=makeMetalTex(307,'#1c2428','rgba(76,39,21,ALPHA)');
const brassTex=makeMetalTex(311,'#94702f','rgba(52,35,16,ALPHA)');
const woodTex=makeWoodTex(317);

export function makeGun(camera, FLASH){
  const gun = new THREE.Group(); camera.add(gun); gun.position.set(.29,-.225,-.56); gun.rotation.set(-.02,.06,.015); gun.scale.setScalar(.84);
  const gunRoot = new THREE.Group(); gun.add(gunRoot);
  const steel=new THREE.MeshStandardMaterial({map:steelTex,color:0xaeb7ba,roughness:.47,metalness:.76});
  const blued=new THREE.MeshStandardMaterial({map:bluedTex,color:0x9fa9ad,roughness:.41,metalness:.78});
  const brass=new THREE.MeshStandardMaterial({map:brassTex,color:0xf0dfc0,roughness:.4,metalness:.72});
  const wood=new THREE.MeshStandardMaterial({map:woodTex,color:0xffffff,roughness:.58,metalness:.02});
  const leather=std(0x241c15,.88);
  const sleeve=std(0x1c2224,.95);
  const dark=new THREE.MeshBasicMaterial({color:0x050708});
  const B=(x,y,z,sx,sy,sz,mat,parent=gunRoot)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,rad=12,parent=gunRoot)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=false;parent.add(m);return m;};
  const S=(x,y,z,r,mat,parent=gunRoot)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),mat);m.position.set(x,y,z);m.castShadow=false;parent.add(m);return m;};

  // frame, recoil shield and side plates
  B(0,.02,-.02,.122,.145,.31,steel);
  B(.062,.032,-.04,.012,.095,.17,blued);
  B(-.062,.032,-.04,.012,.095,.17,steel);
  B(0,.101,-.06,.088,.048,.32,steel);
  B(0,.127,-.03,.064,.018,.14,blued);
  C(0,.03,.035,0,.03,.052,.072,.07,steel,26);
  B(-.067,.072,.025,.016,.022,.08,blued);
  B(-.069,.038,.04,.01,.032,.06,steel);
  for(const z of [-.1,.02,.09]){const pin=C(0,0,0,0,0,0,.008,.008,blued,8);pin.rotation.set(0,0,Math.PI/2);pin.position.set(-.07,.05,z);}

  // barrel, top rib, muzzle crown, front sight and ejector rod
  C(0,.065,-.19,0,.065,-.65,.044,.036,steel,24);
  B(0,.11,-.43,.036,.02,.46,blued);
  const crown=new THREE.Mesh(new THREE.TorusGeometry(.026,.008,8,22),blued);crown.position.set(0,.065,-.665);gunRoot.add(crown);
  const bore=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.018,16),dark);bore.rotation.x=Math.PI/2;bore.position.set(0,.065,-.671);gunRoot.add(bore);
  B(0,.131,-.615,.016,.034,.065,blued);
  S(0,.15,-.63,.012,brass);
  C(0,.02,-.2,0,.02,-.49,.023,.021,blued,16);
  C(0,.02,-.49,0,.02,-.58,.014,.012,steel,12);
  S(0,.02,-.585,.017,steel);

  // rounded fluted cylinder with brass cartridge rims
  const drum = new THREE.Group(); drum.position.set(0,.025,-.08); gunRoot.add(drum);
  const drumMesh = new THREE.Mesh(new THREE.CylinderGeometry(.084,.084,.158,36,1,false),steel);
  drumMesh.rotation.x = Math.PI/2; drumMesh.castShadow = false; drum.add(drumMesh);
  for(const z of [-.079,.079]){
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.074,.0115,10,36),steel);rim.position.z=z;rim.castShadow=false;drum.add(rim);
  }
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.19,16),blued);pin.rotation.x=Math.PI/2;pin.castShadow=false;drum.add(pin);
  const pinCap=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.012,16),steel);pinCap.rotation.x=Math.PI/2;pinCap.position.z=.095;pinCap.castShadow=false;drum.add(pinCap);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+Math.PI/6;
    const flute=new THREE.Mesh(new THREE.BoxGeometry(.009,.026,.112),blued);
    flute.position.set(Math.cos(a)*.0815,Math.sin(a)*.0815,0);flute.rotation.z=a;flute.castShadow=false;drum.add(flute);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const x=Math.cos(a)*.047,y=Math.sin(a)*.047;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.0175,.0175,.01,14),brass);rim.rotation.x=Math.PI/2;rim.position.set(x,y,.086);rim.castShadow=false;drum.add(rim);
    const primer=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.012,12),blued);primer.rotation.x=Math.PI/2;primer.position.set(x,y,.089);primer.castShadow=false;drum.add(primer);
    const hole=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.008,12),dark);hole.rotation.x=Math.PI/2;hole.position.set(x,y,-.082);hole.castShadow=false;drum.add(hole);
  }

  // hammer and rear sight notch
  const hammer = new THREE.Group(); hammer.position.set(0,.11,.13); gunRoot.add(hammer);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(.027,.075,.034),blued); hm.position.set(0,.026,0); hm.castShadow=false; hammer.add(hm);
  const spur = new THREE.Mesh(new THREE.BoxGeometry(.038,.018,.06),steel); spur.position.set(0,.068,.016); spur.rotation.x=-.25; spur.castShadow=false; hammer.add(spur);
  B(0,.122,.072,.07,.022,.06,steel);
  B(-.019,.14,.078,.012,.028,.04,blued);B(.019,.14,.078,.012,.028,.04,blued);

  // trigger guard and trigger
  const tg = new THREE.Mesh(new THREE.TorusGeometry(.047,.011,6,14,Math.PI),blued);
  tg.position.set(0,-.048,-.01);tg.rotation.set(0,Math.PI/2,Math.PI);tg.castShadow=false;gunRoot.add(tg);
  const trigger=B(0,-.035,-.025,.014,.05,.02,blued);trigger.rotation.x=.15;

  // rounded wooden grip with checkering, brass butt cap and grip medallions
  const grip=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.15,7,18),wood);
  grip.position.set(-.008,-.125,.115);grip.rotation.x=-.33;grip.scale.set(1.04,1.01,.72);grip.castShadow=false;gunRoot.add(grip);
  const backstrap=new THREE.Mesh(new THREE.CapsuleGeometry(.034,.13,6,12),wood);
  backstrap.position.set(-.02,-.115,.15);backstrap.rotation.x=-.33;backstrap.scale.set(1.0,1.0,.58);backstrap.castShadow=false;gunRoot.add(backstrap);
  const butt=new THREE.Mesh(new THREE.CylinderGeometry(.064,.059,.022,18),brass);
  butt.position.set(-.008,-.258,.167);butt.rotation.x=-.33;butt.scale.set(1.04,.9,.74);butt.castShadow=false;gunRoot.add(butt);
  for(const sx of [-1,1]){
    const med=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.008,16),brass);
    med.rotation.z=Math.PI/2;med.position.set(-.008+sx*.061,-.105,.098);med.castShadow=false;gunRoot.add(med);
  }

  // gloved hand wrapped to the right so the checkered wood grip stays visible
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),leather);
  palm.scale.set(.95,1.25,.9);palm.position.set(.052,-.16,.165);palm.castShadow=false;gunRoot.add(palm);
  for(let i=0;i<3;i++){const f=B(.068,-.105-i*.045,.112-i*.01,.095,.036,.085,leather);f.rotation.x=-.3;f.rotation.z=-.15;}
  const thumb=B(-.06,-.095,.155,.04,.105,.05,leather);thumb.rotation.x=-.5;thumb.rotation.z=-.22;
  C(.085,-.255,.28,.15,-.36,.44,.082,.098,sleeve,10);
  C(.065,-.215,.24,.095,-.285,.315,.09,.088,std(0x33271d,.9),10);

  const muzzleFlash = new THREE.Sprite(new THREE.SpriteMaterial({map:FLASH,color:0xffd9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  muzzleFlash.position.set(0,.065,-.7);muzzleFlash.scale.set(.5,.5,1);muzzleFlash.visible=false;gunRoot.add(muzzleFlash);
  const muzzleLight = new THREE.PointLight(0xffb45a,0,16,2);muzzleLight.position.set(0,.09,-.82);gunRoot.add(muzzleLight);

  return {gun,gunRoot,drum,hammer,muzzleFlash,muzzleLight,muzzleLocal:new THREE.Vector3(0,.065,-.68),steel};
}

function makeClothTex(seed,base){
  return canvasTex(128,128,(g,w,h)=>{
    const r=rng(seed);
    g.fillStyle=css(base);g.fillRect(0,0,w,h);
    // rough weave
    for(let y=0;y<h;y+=4){g.fillStyle=`rgba(0,0,0,${.08+r()*.09})`;g.fillRect(0,y,w,1);}
    for(let x=0;x<w;x+=4){g.fillStyle=`rgba(255,255,255,${.018+r()*.03})`;g.fillRect(x,0,1,h);}
    // rot, dirt and old stains
    for(let i=0;i<28;i++){
      const x=r()*w,y=r()*h,rad=4+r()*18,gr=g.createRadialGradient(x,y,0,x,y,rad);
      const tone=r()>.45?'10,9,7':'36,30,20';
      gr.addColorStop(0,`rgba(${tone},${.16+r()*.25})`);gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
    }
    // dried blood blotches and splatter
    for(let i=0;i<11;i++){
      const x=r()*w,y=r()*h,rad=5+r()*22,gr=g.createRadialGradient(x,y,0,x,y,rad);
      gr.addColorStop(0,`rgba(74,7,7,${.3+r()*.42})`);gr.addColorStop(.55,`rgba(46,4,4,${.22+r()*.25})`);gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rad,rad*(.45+r()*.5),r()*Math.PI,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<52;i++){g.fillStyle=`rgba(68,6,6,${.2+r()*.35})`;const rad=.6+r()*2;g.beginPath();g.arc(r()*w,r()*h,rad,0,Math.PI*2);g.fill();}
    // frayed scuffs
    for(let i=0;i<20;i++){const x=r()*w,y=r()*h,len=4+r()*14;g.strokeStyle='rgba(8,7,6,.3)';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*len,y+(r()-.5)*len);g.stroke();}
  });
}

function makeSkinTex(seed,base){
  return canvasTex(128,128,(g,w,h)=>{
    const r=rng(seed);
    g.fillStyle=css(base);g.fillRect(0,0,w,h);
    // mottled decay and bruising
    for(let i=0;i<36;i++){
      const x=r()*w,y=r()*h,rad=4+r()*18,dark=r()>.45;
      const gr=g.createRadialGradient(x,y,0,x,y,rad);
      gr.addColorStop(0,dark?`rgba(18,23,16,${.17+r()*.24})`:`rgba(78,50,42,${.11+r()*.18})`);
      gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rad,rad*(.5+r()*.5),r()*Math.PI,0,Math.PI*2);g.fill();
    }
    // dark veins
    for(let i=0;i<15;i++){g.strokeStyle=`rgba(40,29,46,${.16+r()*.17})`;g.lineWidth=.6+r()*.7;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);for(let j=0;j<3;j++){x+=(r()-.5)*20;y+=(r()-.5)*20;g.lineTo(x,y);}g.stroke();}
    // dried blood smears
    for(let i=0;i<8;i++){const x=r()*w,y=r()*h,rad=4+r()*18,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,`rgba(72,8,8,${.24+r()*.36})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rad,rad*.6,r()*Math.PI,0,Math.PI*2);g.fill();}
    // pores and grit
    for(let i=0;i<520;i++){g.fillStyle=`rgba(12,16,11,${.08+r()*.18})`;const s=.5+r()*1.2;g.fillRect(r()*w,r()*h,s,s);}
  });
}

function makePalette(seed,clothC,shirtC,skinC,pantsC,hairC){
  return {
    cloth:new THREE.MeshStandardMaterial({map:makeClothTex(seed,clothC),roughness:.97,metalness:0}),
    shirt:new THREE.MeshStandardMaterial({map:makeClothTex(seed+3,shirtC),roughness:.96,metalness:0}),
    skin:new THREE.MeshStandardMaterial({map:makeSkinTex(seed+7,skinC),roughness:.94,metalness:0}),
    pants:new THREE.MeshStandardMaterial({map:makeClothTex(seed+11,pantsC),roughness:.97,metalness:0}),
    hair:std(hairC,.98)
  };
}
const zombiePalettes=[
  makePalette(11,0x20261f,0x342e26,0x697564,0x181c21,0x120f0c),
  makePalette(29,0x30241d,0x46392c,0x7a826b,0x1e1c19,0x1a130f),
  makePalette(47,0x1f262e,0x2d313a,0x66735f,0x171a1f,0x15110e)
];
const eyeGlowTex=canvasTex(64,64,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  gr.addColorStop(0,'rgba(255,255,255,.98)');gr.addColorStop(.28,'rgba(255,255,255,.62)');gr.addColorStop(.62,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
});
const zp = {
  boot: std(0x151311,.94),
  blood: std(0x5e0e0c,.68,{roughness:.68}),
  bloodWet: std(0x7e130f,.46,{roughness:.46}),
  grime: std(0x201c16,.98),
  mouth: std(0x170808,.85),
  tooth: std(0xa99b7f,.82),
  bone: std(0x91866d,.88),
  socket: new THREE.MeshBasicMaterial({color:0x0c0807}),
  hair: std(0x17130f,.98)
};
export const zombieFlashMat = new THREE.MeshBasicMaterial({color:0xd45e46});

export function makeZombie(scene, type, wave){
  const cfg = type==='runner'
    ? {scale:[.86,.96], hp:62, speed:[2.0,2.4], dmg:[7,10], eye:0xffcc4f, glow:0xffa62e}
    : type==='brute'
    ? {scale:[1.22,1.34], hp:210, speed:[.75,.92], dmg:[15,20], eye:0xff9638, glow:0xff6428}
    : {scale:[.94,1.07], hp:100, speed:[1.1,1.45], dmg:[8,12], eye:0xffc447, glow:0xff9c2c};
  const pal = zombiePalettes[Math.floor(Math.random()*zombiePalettes.length)];
  const sc = cfg.scale[0] + Math.random()*(cfg.scale[1]-cfg.scale[0]);
  const root = new THREE.Group(); root.position.set(0,0,0); root.scale.setScalar(sc); scene.add(root);
  const tilt = new THREE.Group(); root.add(tilt);
  const body = new THREE.Group(); tilt.add(body);

  const B=(x,y,z,sx,sy,sz,mat,parent=body,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const C=(x1,y1,z1,x2,y2,z2,r1,r2,mat,parent=body,rad=8,cast=true)=>{const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),rad),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};
  const S=(x,y,z,r,mat,parent=body,detail=10,cast=false)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;};

  const eyeMat=new THREE.MeshBasicMaterial({color:new THREE.Color(cfg.eye)});
  const eyeGlowMat=new THREE.SpriteMaterial({map:eyeGlowTex,color:cfg.glow,transparent:true,opacity:.58,blending:THREE.AdditiveBlending,depthWrite:false});

  // torn, layered torso / coat
  B(0,1.34,0,.57,.6,.33,pal.cloth);
  B(0,1.05,0,.49,.22,.29,pal.pants);
  B(0,1.01,0,.61,.25,.35,pal.cloth);
  B(0,1.43,.166,.25,.31,.024,pal.shirt,body,false);
  const lapel=B(-.11,1.38,.183,.12,.31,.02,pal.shirt,body,false);lapel.rotation.z=.12;
  B(-.15,1.48,.183,.12,.19,.022,zp.blood,body,false);
  B(.17,1.24,.183,.14,.15,.022,zp.blood,body,false);
  const shoulderBlood=S(.21,1.6,.1,.09,zp.blood,body,8,false);shoulderBlood.scale.set(1.3,.55,.9);
  S(-.33,1.58,0,.13,pal.cloth,body,8,true); S(.33,1.58,0,.13,pal.cloth,body,8,true);
  C(0,1.64,0,0,1.76,.01,.075,.065,pal.skin,body,8,true);
  B(-.08,1.68,.05,.1,.08,.07,zp.blood,body,false);

  // ragged coat hem strips hanging unevenly around the waist
  const rags=[
    [-.25,1.0,.14,.09,.22,.019,pal.cloth,.18,.12],
    [.22,1.0,.158,.1,.3,.019,pal.cloth,-.16,-.11],
    [-.1,1.0,-.172,.11,.27,.019,pal.shirt,.08,.07],
    [.12,1.0,-.168,.12,.2,.019,pal.cloth,-.2,-.09],
    [-.29,.99,.02,.085,.25,.019,pal.pants,.3,.17],
    [.29,.99,-.02,.08,.2,.019,pal.cloth,.2,-.16],
    [-.18,.99,.158,.075,.16,.019,pal.cloth,.1,.24],
    [.06,1.0,.17,.085,.29,.019,pal.shirt,0,.06],
    [.23,1.0,-.1,.09,.34,.019,pal.cloth,.1,-.18],
    [-.23,1.0,-.13,.08,.31,.019,pal.pants,-.1,.14]
  ];
  for(const [x,y,z,w,l,d,mat,ry,rz] of rags){const r=B(x,y-l*.5,z,w,l,d,mat,body,false);r.rotation.y=ry;r.rotation.z=rz;}

  // exposed ribs and decayed chest wound on some of the dead
  if(Math.random()<.68){
    const wx=-.06+Math.random()*.14, wy=1.34+Math.random()*.06;
    B(wx,wy,.197,.2,.25,.012,zp.mouth,body,false);
    for(let k=0;k<3;k++){const rib=B(wx,wy-.07+k*.07,.205,.18-k*.022,.026,.02,zp.bone,body,false);rib.rotation.z=(Math.random()-.5)*.18;}
    const flapL=B(wx-.135,wy,.19,.05,.25,.02,pal.cloth,body,false);flapL.rotation.z=-.17+Math.random()*.16;
    const flapR=B(wx+.135,wy+.015,.19,.045,.21,.02,pal.shirt,body,false);flapR.rotation.z=.18;
  }

  // decayed head and dirty, blood-smeared face
  const headG=new THREE.Group(); headG.position.set(0,1.9,.02); body.add(headG);
  const skull=S(0,0,0,.23,pal.skin,headG,14,true); skull.scale.set(.95,1.1,.98);
  B(0,-.132,.12,.22,.13,.19,pal.skin,headG,false);
  B(0,.076,.19,.25,.035,.055,pal.skin,headG,false);
  B(0,-.075,.216,.15,.03,.025,zp.socket,headG,false);
  S(-.088,.025,.195,.066,zp.socket,headG,8,false); S(.088,.025,.195,.066,zp.socket,headG,8,false);
  S(-.088,.025,.229,.034,eyeMat,headG,10,false); S(.088,.025,.229,.034,eyeMat,headG,10,false);
  const eyeL=new THREE.Sprite(eyeGlowMat);eyeL.position.set(-.088,.025,.268);eyeL.scale.set(.105,.105,1);headG.add(eyeL);
  const eyeR=new THREE.Sprite(eyeGlowMat);eyeR.position.set(.088,.025,.268);eyeR.scale.set(.105,.105,1);headG.add(eyeR);
  // nose cavity, torn mouth and broken teeth
  B(0,-.025,.227,.034,.03,.02,zp.mouth,headG,false);
  B(0,-.118,.211,.14,.06,.024,zp.mouth,headG,false);
  for(const [tx,ty] of [[-.045,-.094],[0,-.09],[.04,-.096],[-.022,-.142],[.035,-.14]]) B(tx,ty,.225,.018,.022,.014,zp.tooth,headG,false);
  // grime smears, cheek wound and dried blood down the chin
  const g1=S(-.105,-.06,.2,.055,zp.grime,headG,8,false);g1.scale.set(1,.72,.28);
  const g2=S(.075,-.048,.208,.05,zp.grime,headG,8,false);g2.scale.set(.85,.8,.26);
  const g3=S(-.02,.11,.203,.04,zp.grime,headG,8,false);g3.scale.set(1.1,.55,.25);
  const smear=B(.04,-.165,.204,.055,.125,.017,zp.blood,headG,false);smear.rotation.z=-.12;
  const cheek=S(.14,-.03,.16,.048,zp.blood,headG,8,false);cheek.scale.set(.7,1.1,.5);
  // patchy, matted hair
  const hair=B(0,.148,-.035,.3,.11,.34,zp.hair,headG,false);hair.rotation.x=.08;
  B(-.13,.09,-.065,.07,.16,.22,zp.hair,headG,false);
  B(.12,.1,-.025,.06,.14,.2,zp.hair,headG,false);
  if(type==='brute'){
    const bh=S(-.2,.1,0,.075,zp.blood,headG,8,false);bh.scale.set(1.1,.9,.8);
    B(0,1.66,0,.68,.14,.43,pal.cloth);
    B(.18,1.27,.18,.16,.28,.03,zp.blood,body,false);
  }

  // torn sleeves, dirty forearms and bloodied hands
  const arms=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group(); arm.position.set(side*.35,1.57,.02); body.add(arm);
    C(0,0,0,side*.07,-.26,.28,.085,.07,pal.cloth,arm,8,true);
    const ragA=B(side*.055,-.25,.255,.075,.16,.018,pal.cloth,arm,false);ragA.rotation.x=.35;ragA.rotation.z=side*.16;
    const ragB=B(side*.095,-.2,.33,.06,.12,.016,pal.shirt,arm,false);ragB.rotation.x=.48;
    C(side*.07,-.26,.28,side*.02,-.3,.64,.062,.05,pal.skin,arm,8,true);
    S(side*.02,-.3,.69,.075,pal.skin,arm,8,false);
    B(side*.02,-.3,.76,.1,.055,.1,pal.skin,arm,false);
    const armBlood=B(side*.045,-.24,.35,.028,.12,.11,zp.blood,arm,false);
    if(side>0){const scrape=S(side*.06,-.39,.48,.05,zp.grime,arm,8,false);scrape.scale.set(.75,.9,.6);}
    arms.push({group:arm,side});
  }
  // torn trousers, exposed shin and scuffed boots
  const legs=[];
  const tornLeft=Math.random()<.45;
  for(const side of [-1,1]){
    const leg=new THREE.Group(); leg.position.set(side*.16,.9,0); body.add(leg);
    C(0,0,0,0,-.42,.02,.105,.082,pal.pants,leg,8,true);
    const tornLeg=(side<0&&tornLeft)||(side>0&&!tornLeft);
    C(0,-.42,.02,0,-.81,0,.078,.06,tornLeg?pal.skin:pal.pants,leg,8,true);
    const ragL=B(side*.03,-.48,.055,.075,.17,.018,pal.pants,leg,false);ragL.rotation.x=.2;ragL.rotation.z=side*.12;
    const ragR=B(-side*.035,-.5,.035,.055,.185,.018,pal.pants,leg,false);ragR.rotation.x=-.12;ragR.rotation.z=-side*.08;
    B(0,-.855,.075,.15,.09,.27,zp.boot,leg,true);
    const legBlood=B(side*.045,-.2,.07,.02,.15,.11,zp.blood,leg,false);
    legs.push(leg);
  }

  const enemy = {
    root,tilt,body,arms,legs,headG,type,scale:sc,hp:cfg.hp,maxHp:cfg.hp,
    speed:(cfg.speed[0]+Math.random()*(cfg.speed[1]-cfg.speed[0]))*(1+Math.min(.25,wave*.025)),
    damage:Math.round(cfg.dmg[0]+Math.random()*(cfg.dmg[1]-cfg.dmg[0])),
    alive:true,dead:false,deathT:0,fallSign:Math.random()<.5?1:-1,attack:0,attackAnim:0,
    phase:Math.random()*7,flash:0,knockX:0,knockZ:0,
    eyeMat,eyeGlowMat,eyeColor:new THREE.Color(cfg.eye),eyeRate:4.6+Math.random()*3.6,eyePhase:Math.random()*6.28,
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
  C(0,2.08,0,0,2.19,0,.24,.25,uniformDark,body,12,true);
  B(0,2.07,.2,.34,.035,.24,uniformDark,body,0,false);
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
