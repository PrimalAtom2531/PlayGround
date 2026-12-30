import * as THREE from 'three';

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd = mulberry32(1987);

function canvasTex(w,h,draw,repeat=[1,1]){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);t.anisotropy=4;return t;
}
function cloneTex(t,rx,ry){const c=t.clone();c.needsUpdate=true;c.repeat.set(rx,ry);return c;}

export function createWorld(scene){
  const FLASH = canvasTex(128,128,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gr.addColorStop(0,'rgba(255,250,220,1)');gr.addColorStop(.22,'rgba(255,196,90,.95)');gr.addColorStop(.55,'rgba(255,110,30,.35)');gr.addColorStop(1,'rgba(255,80,0,0)');
    g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);
    for(let i=0;i<7;i++){
      g.rotate(Math.PI*2/7+(i%2)*.32);const len=w*(i%2?.32:.5);
      const sg=g.createLinearGradient(0,0,len,0);sg.addColorStop(0,'rgba(255,240,190,.95)');sg.addColorStop(1,'rgba(255,120,40,0)');
      g.fillStyle=sg;g.beginPath();g.moveTo(0,-5);g.lineTo(len,0);g.lineTo(0,5);g.closePath();g.fill();
    }
  });
  FLASH.wrapS=FLASH.wrapT=THREE.ClampToEdgeWrapping;

  const glowTex = canvasTex(64,64,(g,w,h)=>{
    g.clearRect(0,0,w,h);const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.fillRect(0,0,w,h);
  });
  glowTex.wrapS=glowTex.wrapT=THREE.ClampToEdgeWrapping;

  const mistTex = canvasTex(128,64,(g,w,h)=>{
    g.clearRect(0,0,w,h);const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gr.addColorStop(0,'rgba(190,210,220,.5)');gr.addColorStop(.45,'rgba(150,175,190,.22)');gr.addColorStop(1,'rgba(120,150,170,0)');
    g.save();g.translate(w/2,h/2);g.scale(1,.5);g.translate(-w/2,-h/2);g.fillStyle=gr;g.fillRect(0,0,w,h);g.restore();
  });
  mistTex.wrapS=mistTex.wrapT=THREE.ClampToEdgeWrapping;

  const asphaltTex = canvasTex(256,256,(g,w,h)=>{
    g.fillStyle='#20241f';g.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){const x=rnd()*w,y=rnd()*h,r=.4+rnd()*1.5;g.fillStyle=rnd()>.5?`rgba(255,244,214,${rnd()*.05})`:`rgba(0,0,0,${rnd()*.14})`;g.fillRect(x,y,r,r);}
    for(let i=0;i<9;i++){const x=rnd()*w,y=rnd()*h,r=14+rnd()*36;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,.2)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
    g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=1;
    for(let i=0;i<6;i++){g.beginPath();let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);for(let j=0;j<5;j++){x+=(rnd()-.5)*38;y+=(rnd()-.5)*38;g.lineTo(x,y);}g.stroke();}
  },[16,16]);

  const woodTex = canvasTex(128,128,(g,w,h)=>{
    g.fillStyle='#2f2015';g.fillRect(0,0,w,h);
    for(let p=0;p<4;p++){const y=p*32;g.fillStyle=`hsl(26,32%,${15+(p%2)*4}%)`;g.fillRect(0,y+1,w,30);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,y,w,2);
      for(let i=0;i<7;i++){g.strokeStyle=`rgba(${p%2?'190,150,100':'20,12,6'},${.08+rnd()*.12})`;g.beginPath();const yy=y+4+rnd()*24;g.moveTo(0,yy);g.bezierCurveTo(w*.3,yy+(rnd()-.5)*5,w*.7,yy+(rnd()-.5)*5,w,yy);g.stroke();}}
  },[2,2]);

  const stripeCache={};
  function stripeTex(a,b,reps=2){
    const key=a+'|'+b+'|'+reps;if(stripeCache[key])return stripeCache[key];
    return stripeCache[key]=canvasTex(256,64,(g,w,h)=>{
      g.fillStyle=b;g.fillRect(0,0,w,h);
      for(let i=0;i<16;i+=2){g.fillStyle=a;g.fillRect(i*w/16,0,w/16,h);}
      const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.32)');gr.addColorStop(.45,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.45)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let i=0;i<300;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.1})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*2);}
    },[reps,1]);
  }

  function makeSignTex(text,color){
    const c=document.createElement('canvas');c.width=512;c.height=144;const g=c.getContext('2d');
    g.fillStyle='#120f0c';g.fillRect(0,0,512,144);
    const gr=g.createLinearGradient(0,0,0,144);gr.addColorStop(0,'rgba(255,220,150,.1)');gr.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=gr;g.fillRect(0,0,512,144);
    g.strokeStyle=color;g.lineWidth=6;g.strokeRect(8,8,496,128);g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=2;g.strokeRect(17,17,478,110);
    g.fillStyle=color;for(const [bx,by] of [[30,30],[482,30],[30,114],[482,114]]){g.beginPath();g.arc(bx,by,5,0,7);g.fill();}
    g.textAlign='center';g.textBaseline='middle';
    let fs=66;g.font=`900 ${fs}px Georgia, serif`;while(g.measureText(text).width>420&&fs>34){fs-=4;g.font=`900 ${fs}px Georgia, serif`;}
    g.shadowColor=color;g.shadowBlur=14;g.fillStyle=color;g.fillText(text,256,76);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
  }

  const std=(color,roughness=.85,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
  const M={
    dark:std(0x15181a,.85,{metalness:.15}), iron:std(0x2b3031,.55,{metalness:.6}), rust:std(0x67382a,.88,{metalness:.2}),
    wood:new THREE.MeshStandardMaterial({map:woodTex,color:0xc4a37c,roughness:.84,metalness:.02}),
    woodDark:new THREE.MeshStandardMaterial({map:woodTex,color:0x7d654c,roughness:.88}),
    fadedWood:std(0x6b5337,.9), cream:std(0xc4b489,.86), red:std(0x8c2721,.82), crimson:std(0x631b18,.86),
    gold:std(0xc4963c,.42,{metalness:.7}), teal:std(0x38524f,.84), straw:std(0x9a7f42,.95), stone:std(0x3b3d39,.95),
    cloth:std(0x5a2a24,.9)
  };
  M.tent=new THREE.MeshStandardMaterial({map:stripeTex('#8a2620','#c8b184',3),roughness:.9,side:THREE.DoubleSide});
  M.tentRoof=new THREE.MeshStandardMaterial({map:stripeTex('#701c19','#ad9569',3),roughness:.9,side:THREE.DoubleSide,color:0xd9d0c2});
  M.redAwning=new THREE.MeshStandardMaterial({map:stripeTex('#a02a24','#d8c39a',2),roughness:.88});
  M.tealAwning=new THREE.MeshStandardMaterial({map:stripeTex('#2c6663','#d3c39e',2),roughness:.88});
  M.grayAwning=new THREE.MeshStandardMaterial({map:stripeTex('#3d3c3a','#77705e',2),roughness:.9});
  M.ground=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xc2bfb2,roughness:.92,metalness:.04});
  M.plaza=new THREE.MeshStandardMaterial({map:cloneTex(asphaltTex,11,11),color:0xd6cfbd,roughness:.9,metalness:.05});
  M.puddle=new THREE.MeshStandardMaterial({color:0x0c151a,roughness:.06,metalness:.85,transparent:true,opacity:.62,emissive:0x0d1c26,emissiveIntensity:.55});

  const glowGold=new THREE.MeshBasicMaterial({color:0xffc56b});
  const glowRed=new THREE.MeshBasicMaterial({color:0xff4a36});
  const glowCream=new THREE.MeshBasicMaterial({color:0xffe0a3});
  const glowCyan=new THREE.MeshBasicMaterial({color:0x6fd8d6});
  const glowWarm=new THREE.MeshStandardMaterial({color:0x2a1608,emissive:0xff8a3a,emissiveIntensity:1.6,roughness:.6});

  function mesh(geo,mat,x=0,y=0,z=0,parent=scene,cast=true,receive=true){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=receive;parent.add(o);return o;}
  function box(x,y,z,sx,sy,sz,mat,parent=scene,cast=true){return mesh(new THREE.BoxGeometry(sx,sy,sz),mat,x,y,z,parent,cast,true);}
  function sphere(x,y,z,r,mat,parent=scene,detail=10,cast=false){return mesh(new THREE.SphereGeometry(r,detail,Math.max(6,Math.floor(detail*.7))),mat,x,y,z,parent,cast,false);}
  function cyl(x1,y1,z1,x2,y2,z2,r1,r2,mat,parent=scene,radial=8,cast=true){
    const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2);const d=new THREE.Vector3().subVectors(b,a);
    const m=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),radial),mat,0,0,0,parent,cast,true);
    m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
  }
  function torus(x,y,z,r,t,mat,parent=scene,cast=true){const o=mesh(new THREE.TorusGeometry(r,t,8,48),mat,x,y,z,parent,cast,true);return o;}
  function makeSign(text,x,y,z,w,h,color='#e6c173',parent=scene,rotY=0){
    const tex=makeSignTex(text,color);
    const mat=new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.42,roughness:.72});
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);p.position.set(x,y,z);p.rotation.y=rotY;parent.add(p);return p;
  }

  function buildSky(){
    const skyMat=new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,fog:false,
      uniforms:{top:{value:new THREE.Color(0x04070c)},mid:{value:new THREE.Color(0x0c1a22)},bottom:{value:new THREE.Color(0x241a12)}},
      vertexShader:'varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec3 vP;uniform vec3 top;uniform vec3 mid;uniform vec3 bottom;void main(){float h=normalize(vP).y;vec3 c=mix(bottom,mid,smoothstep(-0.08,0.16,h));c=mix(c,top,smoothstep(0.14,0.72,h));gl_FragColor=vec4(c,1.0);}'
    });
    const sky=new THREE.Mesh(new THREE.SphereGeometry(95,32,16),skyMat);scene.add(sky);
    const pos=[];for(let i=0;i<380;i++){const a=Math.random()*Math.PI*2,y=8+Math.random()*46,r=62+Math.random()*22;pos.push(Math.cos(a)*r,y,Math.sin(a)*r-12);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xb9c8cf,size:.14,transparent:true,opacity:.7,fog:false,sizeAttenuation:true})));
    const moon=sphere(-30,27,-58,4.4,new THREE.MeshBasicMaterial({color:0xe6eee6,fog:false}),scene,20,false);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xbcd4e8,transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
    glow.position.set(-30,27,-60);glow.scale.set(30,30,1);scene.add(glow);
    // sweeping searchlights
    const beams=[];
    for(const [x,z,ry,mat] of [[-26,-30,0,new THREE.MeshBasicMaterial({color:0x9dc9ff,transparent:true,opacity:.022,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false})],[27,-32,2.2,new THREE.MeshBasicMaterial({color:0xffd2a0,transparent:true,opacity:.018,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false})]]){
      const g=new THREE.Group();g.position.set(x,0,z);
      const cone=new THREE.Mesh(new THREE.CylinderGeometry(.7,4.4,58,14,1,true),mat);cone.position.y=29;g.add(cone);scene.add(g);beams.push({group:g,phase:ry});
    }
    return {beams};
  }

  function buildGround(){
    const outer=mesh(new THREE.CircleGeometry(62,64),M.ground,0,-.03,0,scene,false,true);outer.rotation.x=-Math.PI/2;
    const plaza=mesh(new THREE.CircleGeometry(25.5,72),M.plaza,0,-.008,0,scene,false,true);plaza.rotation.x=-Math.PI/2;
    const rim=torus(0,.015,0,25.5,.16,M.stone,scene,false);rim.rotation.x=Math.PI/2;
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;const r=30.2;const slab=box(Math.cos(a)*r,.005,Math.sin(a)*r,3.4,.03,.55,i%2?M.stone:M.woodDark,scene,false);slab.rotation.y=-a;slab.receiveShadow=true;
    }
    // puddles with a wet sheen
    for(const [x,z,rx,rz] of [[-5.5,2.2,2.6,1.2],[6.8,-3.5,2.2,1.5],[-1.5,-9,3.2,1.4],[10,3,1.8,1.0],[-10.5,-4.5,2.1,1.1],[4.5,-15,2.6,1.3],[0,7.5,2.3,1.0]]){
      const p=mesh(new THREE.CircleGeometry(1,24),M.puddle,x,.012,z,scene,false,true);p.rotation.x=-Math.PI/2;p.scale.set(rx,rz,1);
    }
    // scattered tickets, planks, stones
    for(let i=0;i<46;i++){
      const a=rnd()*Math.PI*2,r=5+rnd()*22,x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(i%3===0){const t=box(x,.022,z,.16,.01,.09,rnd()>.5?M.cream:M.crimson,scene,false);t.rotation.y=rnd()*Math.PI;t.receiveShadow=true;}
      else if(i%3===1){const p=box(x,.03,z,.22+rnd()*.5,.045,.1,rnd()>.5?M.woodDark:M.rust,scene,false);p.rotation.y=rnd()*Math.PI;}
      else {const s=mesh(new THREE.DodecahedronGeometry(.1+rnd()*.12,0),M.stone,x,.05,z,scene,true);s.rotation.set(rnd()*3,rnd()*3,rnd()*3);}
    }
  }

  function buildTent(x,z,scale,label,interiorLight){
    const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(scale);
    const wall=mesh(new THREE.CylinderGeometry(5.15,5.6,4.4,20,1,true),M.tent,0,2.2,0,g,true,true);
    const roof=mesh(new THREE.ConeGeometry(6.05,2.6,20,1,true),M.tentRoof,0,5.7,0,g,true,false);
    torus(0,4.42,0,5.86,.13,M.gold,g,false).rotation.x=Math.PI/2;
    cyl(0,6.8,0,0,8.1,0,.045,.03,M.dark,g,6,false);
    const flagShape=new THREE.Shape();flagShape.moveTo(0,0);flagShape.lineTo(.95,-.24);flagShape.lineTo(0,-.48);flagShape.closePath();
    const flag=new THREE.Mesh(new THREE.ShapeGeometry(flagShape),new THREE.MeshStandardMaterial({color:0x9c271f,side:THREE.DoubleSide,roughness:.9}));flag.position.set(0,8.0,0);g.add(flag);
    // glowing entrance facing +Z
    box(0,1.42,5.5,2.75,2.9,.14,M.dark,g,false);
    box(0,1.5,5.58,2.15,2.4,.05,glowWarm,g,false);
    box(-1.48,1.42,5.62,.46,2.7,.08,M.crimson,g,false);
    box(1.48,1.42,5.62,.46,2.7,.08,M.crimson,g,false);
    box(0,2.98,5.64,3.6,.36,.12,M.crimson,g,false);
    box(-1.6,1.4,5.6,.11,2.9,.18,M.gold,g,false);box(1.6,1.4,5.6,.11,2.9,.18,M.gold,g,false);
    makeSign(label,0,5.25,5.95,4.4,.9,'#f1c861',g);
    for(let i=0;i<18;i++){const a=i*Math.PI/9;sphere(Math.cos(a)*5.94,4.28,Math.sin(a)*5.94,.115,i%2?glowGold:glowRed,g,8,false);}
    // side pennants
    for(const sx of [-1,1]){for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.13,.34,3),M.gold);f.position.set(sx*5.9,3.6-i*.45,1.2+i*.8);f.rotation.z=sx>.5?Math.PI:0;g.add(f);}}
    if(interiorLight){const l=new THREE.PointLight(interiorLight,52,30,2);l.position.set(x,5,z+5.5);scene.add(l);}
  }

  function buildFerris(){
    const g=new THREE.Group();scene.add(g);g.position.set(14,0,-20);
    const cy=8.3,R=6.7;
    box(0,.18,0,7.8,.36,3.4,M.stone,g);box(0,.42,0,6.4,.24,2.3,M.woodDark,g);
    for(const sx of [-2.7,2.7]){
      for(const sz of [-1.15,1.15]) cyl(sx,0,sz,0,cy,0,.17,.12,M.iron,g,8);
      cyl(sx,.4,-1.1,sx,4.6,0,.07,.07,M.iron,g,6);cyl(sx,.4,1.1,sx,4.6,0,.07,.07,M.iron,g,6);
    }
    cyl(-3.4,.5,0,3.4,.5,0,.15,.15,M.iron,g,8);
    const wheel=new THREE.Group();wheel.position.set(0,cy,0);g.add(wheel);
    torus(0,0,0,R,.13,M.red,wheel,true);torus(0,0,.07,R-.08,.05,M.gold,wheel,false);
    torus(0,0,0,R*.55,.07,M.iron,wheel,true);torus(0,0,0,R*.28,.06,M.iron,wheel,true);
    sphere(0,0,0,.46,M.gold,wheel,14,true);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;cyl(0,0,0,Math.cos(a)*(R-.14),Math.sin(a)*(R-.14),0,.055,.045,M.iron,wheel,6,true);}
    for(let i=0;i<24;i++){const a=i*Math.PI/12;sphere(Math.cos(a)*(R+.03),Math.sin(a)*(R+.03),.14,.1,i%3===0?glowRed:i%3===1?glowGold:glowCream,wheel,8,false);}
    for(let i=0;i<12;i++){const a=i*Math.PI/6+Math.PI/12;sphere(Math.cos(a)*(R*.55),Math.sin(a)*(R*.55),.09,.07,glowGold,wheel,6,false);}
    const gondolas=[];const cols=[M.red,M.teal,M.cream,M.crimson];
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;const gg=new THREE.Group();gg.position.set(Math.cos(a)*(R-.08),Math.sin(a)*(R-.08),0);wheel.add(gg);
      cyl(0,0,0,0,-.42,0,.035,.035,M.iron,gg,6,false);
      box(0,-.56,0,1.06,.12,.82,cols[i%4],gg,false);
      box(0,-.92,0,.94,.6,.74,cols[i%4],gg,true);
      box(0,-.64,0,1.1,.08,.88,M.gold,gg,false);
      const roofG=mesh(new THREE.ConeGeometry(.76,.36,4),cols[(i+1)%4],0,-.36,0,gg,false);roofG.rotation.y=Math.PI/4;
      box(0,-.92,.38,.52,.3,.03,glowCream,gg,false);
      gondolas.push(gg);
    }
    makeSign('FERRIS WHEEL',0,1.4,1.78,3.8,.76,'#f2c569',g);
    return {wheel,gondolas,g};
  }

  function buildCarousel(){
    const g=new THREE.Group();scene.add(g);g.position.set(-13,0,-15);
    mesh(new THREE.CylinderGeometry(4.72,4.86,.55,32),M.stone,0,.275,0,g,true,true);
    torus(0,.56,0,4.5,.1,M.gold,g,false).rotation.x=Math.PI/2;
    cyl(0,.5,0,0,5.4,0,.27,.2,M.gold,g,12);
    const rot=new THREE.Group();g.add(rot);
    const canopy=mesh(new THREE.ConeGeometry(5.1,1.95,16,1,true),M.redAwning,0,5.5,0,rot,true,false);
    const trim=mesh(new THREE.CylinderGeometry(4.9,4.9,.28,16,1,true),M.gold,0,4.46,0,rot,true,false);
    const valance=mesh(new THREE.CylinderGeometry(4.88,4.88,.42,16,1,true),M.crimson,0,4.16,0,rot,true,false);
    sphere(0,6.6,0,.24,glowGold,rot,10,false);
    const horses=[];const bodyCols=[M.cream,M.red,M.teal,M.gold];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;const px=Math.cos(a)*3.5,pz=Math.sin(a)*3.5;
      cyl(px,.5,pz,px,4.1,pz,.05,.048,M.cream,rot,8,false);
      const hg=new THREE.Group();hg.position.set(px,1.35,pz);hg.rotation.y=Math.PI/2-a;rot.add(hg);
      const bodyMat=bodyCols[i%bodyCols.length];
      const hb=sphere(0,.05,0,.34,bodyMat,hg,10,true);hb.scale.set(1.3,.62,.48);
      cyl(.28,.2,0,.5,.62,0,.13,.09,bodyMat,hg,8,true);
      const head=box(.58,.68,0,.3,.2,.18,bodyMat,hg,true);head.rotation.z=-.35;
      for(const lx of [-.3,-.16,.16,.3]){const dz=lx>0?.06:-.06;const leg=cyl(lx,.0,dz,lx+(lx>0?.16:-.1),-.56,dz*2,.06,.04,M.dark,hg,6,false);leg.castShadow=true;}
      box(0,.26,0,.32,.09,.34,i%2?M.crimson:M.gold,hg,false);
      cyl(-.38,.18,0,-.5,.02,0,.04,.02,M.dark,hg,5,false);
      horses.push({group:hg,baseY:1.35,phase:i*.85});
    }
    for(let i=0;i<16;i++){const a=i*Math.PI/8;sphere(Math.cos(a)*4.92,4.12,Math.sin(a)*4.92,.1,i%2?glowRed:glowGold,rot,8,false);}
    makeSign('CAROUSEL',-13,5.55,-10.05,3.3,.72,'#f2c569',scene);
    return {rot,horses};
  }

  function buildStalls(){
    const stalls=[[-21.5,-8,'PRIZES',0x7c5435,M.redAwning,Math.PI/2,0xffa050], [21.5,-10.5,'CANDY',0x8a3a30,M.redAwning,-Math.PI/2,0xff8f6a], [-21.5,5,'CLOSED',0x46433f,M.grayAwning,Math.PI/2,0], [21.5,4,'PHOTOS',0x355054,M.tealAwning,-Math.PI/2,0x7fc8d8]];
    for(const [x,z,label,col,awning,rotY,lightCol] of stalls){
      const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=rotY;
      const bodyMat=std(col,.88);
      box(0,1.28,0,4.6,2.55,2.9,bodyMat,g);
      box(0,.52,1.5,4.6,.95,.42,M.fadedWood,g);
      box(0,1.78,1.47,4.05,1.38,.08,M.dark,g,false);
      box(0,1.72,1.52,3.55,1.05,.03,glowWarm,g,false);
      // goods on the counter
      for(let i=0;i<8;i++){
        const gx=-1.55+i*.44,gy=1.28+(i%2)*.32;
        if(i%3===0) sphere(gx,gy,1.57,.12,[M.red,M.gold,M.teal][i%3],g,8,false);
        else box(gx,gy,1.57,.22,.28,.16,[M.cream,M.crimson,M.gold][i%3],g,false);
      }
      box(0,1.14,1.62,4.0,.08,.26,M.wood,g,false);
      // awning + valance
      const aw=box(0,2.98,.35,5.1,.12,3.7,awning,g);aw.rotation.x=.15;
      box(0,2.82,2.12,5.1,.42,.08,awning,g,false);
      for(const sx of [-2.15,2.15]){cyl(sx,0,1.5,sx,2.9,1.5,.07,.07,M.wood,g,6,true);}
      box(0,3.36,1.48,5.15,.46,.1,M.woodDark,g);
      makeSign(label,0,3.86,1.55,3.4,.74,'#f2c569',g);
      for(let i=-2;i<=2;i++) sphere(i*.95,2.56,2.17,.085,i%2?glowGold:glowRed,g,7,false);
      if(lightCol){const l=new THREE.PointLight(lightCol,26,13,2);const v=new THREE.Vector3(0,2.2,1.9).applyAxisAngle(new THREE.Vector3(0,1,0),rotY);l.position.set(x+v.x,2.2,z+v.z);scene.add(l);}
    }
  }

  function buildStreetlights(){
    const posts=[[-8,-4,true],[8,-4,true],[-22.5,-17,true],[22.5,-18,true],[-27,13,false],[27,12,false]];
    for(const [x,z,lit] of posts){
      cyl(x,0,z,x,5.3,z,.13,.085,M.iron,scene,8,true);
      cyl(x,0,z,x,.7,z,.24,.16,M.stone,scene,10,true);
      cyl(x,5.25,z,x+.8,5.42,z,.07,.055,M.iron,scene,6,false);
      mesh(new THREE.ConeGeometry(.26,.24,10),M.iron,x+.8,5.36,z,scene,false,false);
      sphere(x+.8,5.1,z,.19,lit?glowGold:glowCream,scene,10,false);
      if(lit){const l=new THREE.PointLight(0xffb45a,30,15,2);l.position.set(x+.8,4.95,z);scene.add(l);}
    }
  }

  function buildStrings(){
    const flagGeo=new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(-.17,0);s.lineTo(.17,0);s.lineTo(0,-.44);s.closePath();return s;})());
    const flagMats=[M.red,M.gold,M.teal,M.cream].map(m=>new THREE.MeshStandardMaterial({color:m.color,roughness:.9,side:THREE.DoubleSide}));
    function string(a,b,sag,flags){
      const N=12;let prev=null;const pts=[];
      for(let i=0;i<=N;i++){const t=i/N;pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t-Math.sin(t*Math.PI)*sag,a[1]+(b[1]-a[1])*t));}
      for(let i=0;i<N;i++){
        const p=pts[i],q=pts[i+1];
        cyl(p.x,p.y,p.z,q.x,q.y,q.z,.02,.02,M.woodDark,scene,5,false);
        if(i>0){const mat=i%4===0?glowRed:i%3===0?glowGold:glowCream;const bp=pts[i];sphere(bp.x,bp.y-.11,bp.z,.085,mat,scene,6,false);}
        if(flags&&i>0){
          const f=new THREE.Mesh(flagGeo,flagMats[(i*3+1)%4]);const mid=new THREE.Vector3().addVectors(p,q).multiplyScalar(.5);
          f.position.set(mid.x,mid.y-.03,mid.z);f.rotation.y=Math.atan2(-(q.z-p.z),q.x-p.x);f.castShadow=false;scene.add(f);
        }
      }
    }
    string([-20,-19,7.4],[20,-19,7.4],1.3,true);
    string([-21,-1,7.0],[21,-10,7.0],1.5,true);
    string([-18,12,7.1],[17,-16,7.3],1.6,false);
    string([-26,-8,6.6],[-2,-17,7.2],1.1,false);
    string([3,-16,7.1],[25,-11,6.7],1.1,true);
    string([-22,8,6.8],[22,8,6.8],1.5,true);
  }

  function buildPerimeter(){
    for(let i=0;i<56;i++){
      const a=i*Math.PI/28,x=Math.cos(a)*34,z=Math.sin(a)*34;
      box(x,.52,z,.16,1.15,.16,M.fadedWood,scene,false);
      box(x,.42,z,.24,.2,.24,M.iron,scene,false);
      if(i%2===0) sphere(x,1.2,z,.09,i%5===0?glowRed:glowGold,scene,6,false);
    }
    for(const y of [.34,.7]){const rail=torus(0,y,0,34,.04,M.fadedWood,scene,false);rail.rotation.x=Math.PI/2;}
    // dead trees
    const bark=std(0x241e18,.95);
    for(const [x,z,s] of [[-31,-29,1.15],[31,-31,1.35],[-34,2,1.0],[34,8,1.2],[-29,29,1.15],[29,29,1.1]]){
      cyl(x,0,z,x,5.4*s,z,.34*s,.2*s,bark,scene,8,true);
      for(let i=0;i<6;i++){const a=i*2.37+i*.4,h=2.3+i*.5*s;const len=2.4*s*(i%2?.75:1);cyl(x,h*s,z,x+Math.cos(a)*len,h*s+1.1*s,z+Math.sin(a)*len,.16*s,.035*s,bark,scene,6,true);}
    }
  }

  function buildProps(){
    // ticket booth behind spawn
    const tg=new THREE.Group();scene.add(tg);tg.position.set(4.6,0,12.6);tg.rotation.y=Math.PI;
    box(0,1.2,0,3.0,2.4,2.4,M.wood,tg);box(0,1.75,1.23,2.1,1.0,.08,M.dark,tg,false);box(0,1.8,1.26,1.7,.7,.04,glowWarm,tg,false);
    box(0,2.5,0,3.5,.18,2.9,M.gold,tg,false);const troof=mesh(new THREE.ConeGeometry(2.5,1.2,4),M.red,0,3.15,0,tg,true,true);troof.rotation.y=Math.PI/4;
    makeSign('TICKETS',0,3.3,1.5,1.9,.46,'#f2c569',tg);
    // mystery chest
    const chest=new THREE.Group();scene.add(chest);chest.position.set(-8,0,8);
    box(0,.45,0,1.5,.9,1.1,M.wood,chest);box(0,.53,0,1.58,.14,1.18,M.gold,chest,false);
    box(-.28,.45,.57,.14,.7,.04,M.gold,chest,false);box(.28,.45,.57,.14,.7,.04,M.gold,chest,false);
    const lid=box(0,1.02,-.36,1.56,.16,1.14,M.wood,chest);lid.rotation.x=-.85;
    const inner=box(0,1.02,.1,1.3,.06,.7,glowWarm,chest,false);
    makeSign('MYSTERY BOX',0,2.0,0,2.1,.52,'#f2c569',chest,Math.PI);
    const cl=new THREE.PointLight(0xffbd51,32,11,2);cl.position.set(-8,1.9,8);scene.add(cl);
    // barricade / repair station
    const bg=new THREE.Group();scene.add(bg);bg.position.set(0,0,11.2);
    for(let i=0;i<4;i++){const c=box(-1.2+i*.8,.34+(i%2)*.36,0,.72,.42,.6,i%2?M.woodDark:M.wood,bg);c.rotation.y=(i-1.5)*.12;}
    box(0,.2,0,3.3,.16,.8,M.wood,bg);
    sphere(1.5,1.25,.2,.17,glowGold,bg,10,false);const lantern=cyl(1.5,.4,.2,1.5,1.25,.2,.035,.035,M.iron,bg,6,false);
    makeSign('REPAIR POINT',0,2.35,0,1.9,.48,'#e6c173',bg,Math.PI);
    // crates & barrels near stalls
    for(const [x,z,ry] of [[-18,-4.5,.4],[-17.5,-5.2,-.2],[17.8,-7,.5],[18.5,-6.2,.1],[-17.8,8.5,.2],[17.6,7.5,-.3],[11,-14,.6],[-9,-19,.1]]){
      const cg=new THREE.Group();scene.add(cg);cg.position.set(x,0,z);cg.rotation.y=ry;
      const c1=box(0,.42,0,.95,.84,.95,M.wood,cg);box(0,.72,0,.99,.1,.99,M.woodDark,cg,false);box(0,.12,0,.99,.1,.99,M.woodDark,cg,false);
      if(ry>0){const c2=box(.75,.3,.35,.62,.6,.62,M.rust,cg);c2.rotation.y=.4;}
    }
    // hay bales
    for(const [x,z,ry] of [[-17,3,.3],[16,1,.7],[-18,-19,.2]]){
      const hb=box(x,.35,z,1.5,.7,.85,M.straw,scene);hb.rotation.y=ry;
      const hb2=box(x,.95,z,1.15,.5,.75,M.straw,scene);hb2.rotation.y=ry+.25;hb2.position.x+=.2;
    }
    // pumpkins by the entrance
    for(const [x,z,s] of [[-3.2,2.4,1],[-2.4,3.1,.7],[3.4,2.6,.85]]){
      const p=sphere(x,.22*s,z,.24*s,std(0xb4561f,.75),scene,10,true);p.scale.y=.8;
      cyl(x,.4*s,z,x+.03,.5*s,z,.03,.015,std(0x33401f,.9),scene,5,false);
    }
  }

  function buildAtmosphere(){
    // drifting embers / fireflies
    const count=220;const pos=new Float32Array(count*3);const data=[];
    for(let i=0;i<count;i++){
      const a=rnd()*Math.PI*2,r=3+rnd()*28,y=.3+rnd()*8;
      const p={x:Math.cos(a)*r,y,z:Math.sin(a)*r,vy:.08+rnd()*.22,vx:(rnd()-.5)*.35,vz:(rnd()-.5)*.35,ph:rnd()*6};
      data.push(p);pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;
    }
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const embers=new THREE.Points(eg,new THREE.PointsMaterial({color:0xffb45a,size:.085,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));
    embers.frustumCulled=false;scene.add(embers);
    // low mist sprites
    const mists=[];
    for(let i=0;i<9;i++){
      const a=i*2.4,r=11+(i%4)*5;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0x9db2bd,transparent:true,opacity:.085,depthWrite:false}));
      const x=Math.cos(a)*r,z=Math.sin(a)*r;sp.position.set(x,.75,z);sp.scale.set(15,4.5,1);scene.add(sp);mists.push({sp,x,z,ph:i*1.3});
    }
    return {embers,embersPos:pos,embersData:data,eg,mists};
  }

  // lighting
  scene.add(new THREE.HemisphereLight(0x8fa7ca,0x2c2118,1.25));
  const fillLight=new THREE.PointLight(0x7f9fc4,30,36,2);fillLight.position.set(0,8,5);scene.add(fillLight);
  const moon=new THREE.DirectionalLight(0xa6c0de,2.5);moon.position.set(-22,30,14);moon.castShadow=true;
  moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-34;moon.shadow.camera.right=34;moon.shadow.camera.top=34;moon.shadow.camera.bottom=-34;moon.shadow.camera.near=1;moon.shadow.camera.far=85;moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;scene.add(moon);
  const tentLight=new THREE.PointLight(0xff6a3c,75,32,2);tentLight.position.set(0,6,-23);scene.add(tentLight);
  const ferrisLight=new THREE.PointLight(0xffb45a,55,26,2);ferrisLight.position.set(14,7,-17);scene.add(ferrisLight);
  const carouselLight=new THREE.PointLight(0xffb066,44,20,2);carouselLight.position.set(-13,4.8,-11.5);scene.add(carouselLight);

  const beams = buildSky().beams;buildGround();
  buildTent(0,-29,.92,'FREAK SHOW',0xff6a3c);
  buildTent(-25,-26,.62,'CURIOSITIES',0);
  const ferris=buildFerris();const carousel=buildCarousel();
  buildStalls();buildStreetlights();buildStrings();buildPerimeter();buildProps();
  const atmo=buildAtmosphere();

  let mistT=0;
  function update(dt,elapsed){
    ferris.wheel.rotation.z += dt*.13;
    for(const gg of ferris.gondolas) gg.rotation.z = -ferris.wheel.rotation.z;
    carousel.rot.rotation.y += dt*.24;
    for(const h of carousel.horses) h.group.position.y = h.baseY + Math.sin(elapsed*2.1+h.phase)*.22;
    // beams sweep
    for(const b of beams) b.group.rotation.z = Math.sin(elapsed*.18+b.phase)*.42;
    // embers
    const pos=atmo.embersPos,data=atmo.embersData;
    for(let i=0;i<data.length;i++){
      const p=data[i];p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
      if(p.y>9.5){p.y=.25;p.x=(Math.random()-.5)*56;p.z=(Math.random()-.5)*56;}
      pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;
    }
    atmo.eg.attributes.position.needsUpdate=true;
    mistT+=dt;
    for(const m of atmo.mists){m.sp.position.x=m.x+Math.sin(mistT*.12+m.ph)*2.4;m.sp.position.z=m.z+Math.cos(mistT*.09+m.ph)*1.6;}
  }

  return {FLASH,glowTex,glow:{glowGold,glowRed,glowCream,glowCyan,glowWarm},mats:M,update};
}
