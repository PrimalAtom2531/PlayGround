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
  const coarseEnv=matchMedia('(pointer: coarse)').matches||(navigator.maxTouchPoints||0)>0;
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

  function makeSmokeTexture(seed){
    const size=256,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');const rr=mulberry32(seed);
    g.clearRect(0,0,size,size);
    for(let i=0;i<46;i++){
      const ang=rr()*Math.PI*2,rad=Math.pow(rr(),.64)*size*.27;
      const x=size/2+Math.cos(ang)*rad*1.34,y=size/2+Math.sin(ang)*rad*.74;
      const r=size*(.075+rr()*.18),a=.028+rr()*.06;
      const gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,`rgba(255,255,255,${a})`);
      gr.addColorStop(.46,`rgba(255,255,255,${a*.46})`);
      gr.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<10;i++){
      const ang=rr()*Math.PI*2,rad=size*(.06+rr()*.14),x=size/2+Math.cos(ang)*rad*1.25,y=size/2+Math.sin(ang)*rad*.7;
      const rx=size*(.12+rr()*.16),ry=size*(.035+rr()*.05);
      g.save();g.translate(x,y);g.rotate(rr()*Math.PI);g.scale(1,ry/rx);
      const gr=g.createRadialGradient(0,0,0,0,0,rx);
      gr.addColorStop(0,`rgba(255,255,255,${.035+rr()*.04})`);gr.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;
  }

  const asphaltTex = canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#272b25';g.fillRect(0,0,w,h);
    // weathered mottling & damp stains
    for(let i=0;i<72;i++){
      const x=rnd()*w,y=rnd()*h,r=12+rnd()*68,dark=rnd()>.52;
      const gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,dark?`rgba(0,0,0,${.12+rnd()*.16})`:`rgba(136,119,90,${.04+rnd()*.07})`);
      gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*(.45+rnd()*.55),rnd()*Math.PI,0,Math.PI*2);g.fill();
    }
    // fine aggregate grit
    for(let i=0;i<5200;i++){
      const x=rnd()*w,y=rnd()*h,s=.5+rnd()*1.8;
      g.fillStyle=rnd()>.55?`rgba(196,178,146,${.025+rnd()*.075})`:`rgba(0,0,0,${.12+rnd()*.25})`;
      g.fillRect(x,y,s,s);
    }
    // wind-blown dust drifts
    for(let i=0;i<28;i++){
      const x=rnd()*w,y=rnd()*h,rx=26+rnd()*76,ry=6+rnd()*18;
      g.save();g.translate(x,y);g.rotate((rnd()-.5)*1.3);
      const gr=g.createRadialGradient(0,0,0,0,0,rx);
      gr.addColorStop(0,`rgba(166,143,106,${.07+rnd()*.1})`);gr.addColorStop(.58,`rgba(140,121,92,${.03+rnd()*.055})`);gr.addColorStop(1,'rgba(0,0,0,0)');
      g.scale(1,ry/rx);g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
    }
    // branching cracks with dusty fissure edges
    g.lineCap='round';g.lineJoin='round';
    const crack=(x,y,ang,len,width,depth)=>{
      let px=x,py=y,a=ang;const pts=[[px,py]];
      const steps=Math.max(3,Math.round(len/10));
      for(let i=0;i<steps;i++){a+=(rnd()-.5)*.95;px+=Math.cos(a)*(len/steps);py+=Math.sin(a)*(len/steps);pts.push([px,py]);}
      g.strokeStyle=`rgba(222,202,164,${.08+depth*.03})`;g.lineWidth=width+2.2;
      g.beginPath();pts.forEach(([xx,yy],i)=>i?g.lineTo(xx,yy):g.moveTo(xx,yy));g.stroke();
      g.strokeStyle=`rgba(0,0,0,${.68+depth*.09})`;g.lineWidth=width;
      g.beginPath();pts.forEach(([xx,yy],i)=>i?g.lineTo(xx,yy):g.moveTo(xx,yy));g.stroke();
      if(depth>0){
        const k=1+Math.floor(rnd()*2);
        for(let b=0;b<k;b++){
          const q=pts[1+Math.floor(rnd()*(pts.length-2))];
          crack(q[0],q[1],a+(rnd()>.5?1:-1)*(.45+rnd()*.8),len*(.25+rnd()*.3),Math.max(.55,width*.6),depth-1);
        }
      }
    };
    for(let i=0;i<13;i++) crack(rnd()*w,rnd()*h,rnd()*Math.PI*2,72+rnd()*104,1.5+rnd()*1.2,2);
    // shallow potholes & chipped asphalt
    for(let i=0;i<5;i++){
      const x=36+rnd()*(w-72),y=36+rnd()*(h-72),rx=7+rnd()*16,ry=5+rnd()*11;
      g.save();g.translate(x,y);g.rotate(rnd()*Math.PI);
      const gr=g.createRadialGradient(0,0,0,0,0,rx);
      gr.addColorStop(0,'rgba(0,0,0,.58)');gr.addColorStop(.7,'rgba(0,0,0,.34)');gr.addColorStop(.86,'rgba(178,156,122,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.scale(1,ry/rx);g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
    }
  },[16,16]);

  const dustTex = canvasTex(128,128,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    for(let i=0;i<22;i++){
      const x=w/2+(rnd()-.5)*w*.58,y=h/2+(rnd()-.5)*h*.5,r=w*(.12+rnd()*.26);
      const gr=g.createRadialGradient(x,y,0,x,y,r);
      const a=.09+rnd()*.15;
      gr.addColorStop(0,`rgba(255,255,255,${a})`);gr.addColorStop(.55,`rgba(255,255,255,${a*.45})`);gr.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
  });
  dustTex.wrapS=dustTex.wrapT=THREE.ClampToEdgeWrapping;

  const ashTex = canvasTex(32,32,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.47);
    gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.45,'rgba(255,255,255,.56)');gr.addColorStop(.8,'rgba(255,255,255,.13)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.beginPath();
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2,r=w*(i%2?.3:.44),x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y);}
    g.closePath();g.fill();
  });
  ashTex.wrapS=ashTex.wrapT=THREE.ClampToEdgeWrapping;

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
    dark:std(0x0d0f10,.88,{metalness:.15}), iron:std(0x1e2324,.58,{metalness:.62}), rust:std(0x48271e,.9,{metalness:.2}),
    wood:new THREE.MeshStandardMaterial({map:woodTex,color:0x947757,roughness:.86,metalness:.02}),
    woodDark:new THREE.MeshStandardMaterial({map:woodTex,color:0x574634,roughness:.9}),
    fadedWood:std(0x4a3929,.92), cream:std(0x938568,.9), red:std(0x621f1a,.86), crimson:std(0x431210,.9),
    gold:std(0x94702c,.48,{metalness:.72}), teal:std(0x283d3a,.88), straw:std(0x6b562c,.96), stone:std(0x282a26,.96),
    cloth:std(0x421e19,.92), glass:std(0x284239,.24,{metalness:.28}), brick:std(0x4a2b22,.94)
  };
  M.tent=new THREE.MeshStandardMaterial({map:stripeTex('#78201b','#a89470',3),roughness:.92,side:THREE.DoubleSide,color:0xa79c8e});
  M.tentRoof=new THREE.MeshStandardMaterial({map:stripeTex('#611714','#8d7856',3),roughness:.92,side:THREE.DoubleSide,color:0xb9b0a1});
  M.redAwning=new THREE.MeshStandardMaterial({map:stripeTex('#86211c','#b39e78',2),roughness:.9,color:0xb5aa9b});
  M.tealAwning=new THREE.MeshStandardMaterial({map:stripeTex('#24524f','#ab9b78',2),roughness:.9,color:0xa8a395});
  M.grayAwning=new THREE.MeshStandardMaterial({map:stripeTex('#302f2d','#5c5546',2),roughness:.92,color:0x9a9488});
  M.ground=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xb3a790,roughness:.97,metalness:.03});
  M.plaza=new THREE.MeshStandardMaterial({map:cloneTex(asphaltTex,11,11),color:0xbeb199,roughness:.94,metalness:.04});
  M.puddle=new THREE.MeshStandardMaterial({color:0x0b151a,roughness:.1,metalness:.52,transparent:true,opacity:.58,emissive:0x0a1a20,emissiveIntensity:.35});
  M.dust=new THREE.MeshStandardMaterial({map:dustTex,color:0xa5906d,transparent:true,opacity:.44,depthWrite:false,roughness:1,metalness:0});

  const glowGold=new THREE.MeshBasicMaterial({color:0xffb35c});
  const glowRed=new THREE.MeshBasicMaterial({color:0xff3b28});
  const glowCream=new THREE.MeshBasicMaterial({color:0xffd18a});
  const glowCyan=new THREE.MeshBasicMaterial({color:0x58bfbc});
  const glowWarm=new THREE.MeshStandardMaterial({color:0x231207,emissive:0xff7a30,emissiveIntensity:1.15,roughness:.65});
  const glowBase={gold:new THREE.Color(0xffb35c),red:new THREE.Color(0xff3b28),cream:new THREE.Color(0xffd18a),warm:1.15};
  const flickerLights=[];
  function flickerLight(light,depth=.3,speed=7,phase=rnd()*20){
    flickerLights.push({light,base:light.intensity,depth,speed,phase});return light;
  }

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
    const mat=new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.3,roughness:.78,color:0xc9c1b2});
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);p.position.set(x,y,z);p.rotation.y=rotY;parent.add(p);return p;
  }

  function buildSky(){
    const skyMat=new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,fog:false,
      uniforms:{top:{value:new THREE.Color(0x010204)},mid:{value:new THREE.Color(0x050c11)},bottom:{value:new THREE.Color(0x150f0b)}},
      vertexShader:'varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec3 vP;uniform vec3 top;uniform vec3 mid;uniform vec3 bottom;void main(){float h=normalize(vP).y;vec3 c=mix(bottom,mid,smoothstep(-0.06,0.13,h));c=mix(c,top,smoothstep(0.11,0.62,h));gl_FragColor=vec4(c,1.0);}'
    });
    const sky=new THREE.Mesh(new THREE.SphereGeometry(95,32,16),skyMat);scene.add(sky);
    const pos=[];for(let i=0;i<190;i++){const a=Math.random()*Math.PI*2,y=10+Math.random()*44,r=62+Math.random()*22;pos.push(Math.cos(a)*r,y,Math.sin(a)*r-12);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0x849399,size:.11,transparent:true,opacity:.48,fog:false,sizeAttenuation:true})));
    const moon=sphere(-30,27,-58,4.1,new THREE.MeshBasicMaterial({color:0xa1aa9d,fog:false}),scene,20,false);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0x8fa5b8,transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
    glow.position.set(-30,27,-60);glow.scale.set(25,25,1);scene.add(glow);
    // sweeping searchlights
    const beams=[];
    for(const [x,z,ry,mat] of [[-26,-30,0,new THREE.MeshBasicMaterial({color:0x86b0d6,transparent:true,opacity:.014,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false})],[27,-32,2.2,new THREE.MeshBasicMaterial({color:0xd6a878,transparent:true,opacity:.011,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false})]]){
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
    // soft wind-blown dust patches across the plaza
    const dustGeo=new THREE.PlaneGeometry(1,1);dustGeo.rotateX(-Math.PI/2);
    for(let i=0;i<28;i++){
      const a=rnd()*Math.PI*2,r=3+rnd()*21;
      const d=new THREE.Mesh(dustGeo,M.dust);
      d.position.set(Math.cos(a)*r,-.002,Math.sin(a)*r);
      d.rotation.y=rnd()*Math.PI;
      d.scale.set(1.6+rnd()*4.4,1,1+rnd()*2.5);
      d.renderOrder=0;d.receiveShadow=false;scene.add(d);
    }
    // puddles with a wet sheen
    for(const [x,z,rx,rz] of [[-5.5,2.2,2.6,1.2],[6.8,-3.5,2.2,1.5],[-1.5,-9,3.2,1.4],[10,3,1.8,1.0],[-10.5,-4.5,2.1,1.1],[4.5,-15,2.6,1.3],[0,7.5,2.3,1.0]]){
      const p=mesh(new THREE.CircleGeometry(1,24),M.puddle,x,.012,z,scene,false,true);p.rotation.x=-Math.PI/2;p.scale.set(rx,rz,1);
    }
    // scattered tickets, paper scraps, splintered planks and rubble across the midway
    for(let i=0;i<62;i++){
      const a=rnd()*Math.PI*2,r=4+rnd()*23,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const kind=i%5;
      if(kind===0||kind===1){
        const t=box(x,.02,z,.12+rnd()*.12,.008,.08+rnd()*.09,rnd()>.45?M.cream:rnd()>.5?M.crimson:M.fadedWood,scene,false);
        t.rotation.y=rnd()*Math.PI;t.rotation.z=(rnd()-.5)*.2;t.receiveShadow=true;
      } else if(kind===2){
        const p=box(x,.028,z,.24+rnd()*.62,.04+rnd()*.02,.07+rnd()*.08,rnd()>.5?M.woodDark:M.wood,scene,false);
        p.rotation.y=rnd()*Math.PI;p.rotation.z=(rnd()-.5)*.12;p.receiveShadow=true;
      } else if(kind===3){
        const s=mesh(new THREE.DodecahedronGeometry(.08+rnd()*.13,0),rnd()>.5?M.stone:M.brick,x,.04+rnd()*.02,z,scene,false);s.rotation.set(rnd()*3,rnd()*3,rnd()*3);s.receiveShadow=true;
      } else {
        const b=box(x,.016,z,.16+rnd()*.08,.014,.11+rnd()*.06,M.woodDark,scene,false);b.rotation.y=rnd()*Math.PI;
      }
    }
    // debris clustering near the booths: splintered boards, glass, bricks, straw
    for(let i=0;i<26;i++){
      const side=i%2?-1:1,x=side*(17.2+rnd()*4.2),z=-17+rnd()*27;
      if(i%4===0){
        const shard=box(x,.03,z,.25+rnd()*.55,.035,.09+rnd()*.08,rnd()>.5?M.woodDark:M.fadedWood,scene,false);
        shard.rotation.y=rnd()*Math.PI;shard.rotation.z=(rnd()-.5)*.3;shard.receiveShadow=true;
      } else if(i%4===1){
        const shard=mesh(new THREE.DodecahedronGeometry(.07+rnd()*.1,0),M.brick,x,.04,z,scene,false);shard.rotation.set(rnd()*3,rnd()*3,rnd()*3);
      } else if(i%4===2){
        const shard=box(x,.026,z,.12,.02,.16,M.glass,scene,false);shard.rotation.y=rnd()*Math.PI;shard.rotation.z=(rnd()-.5)*.25;
      } else {
        const tuft=box(x,.05,z,.34,.025,.035,M.straw,scene,false);tuft.rotation.y=rnd()*Math.PI;tuft.rotation.z=(rnd()-.5)*.3;
      }
    }
    // discarded bottles
    for(const [x,z,ang] of [[-19.6,-6.8,.4],[-18.9,-12.4,1.2],[19.6,-12.2,.7],[18.6,-5.7,2.3],[-19.2,4.6,1.1],[19.0,2.8,2.7],[7.4,10.2,.3],[13,-14.7,1.8],[-11,-19.4,2.1]]){
      const dx=Math.cos(ang)*.14,dz=Math.sin(ang)*.14;
      cyl(x-dx,.055,z-dz,x+dx,.055,z+dz,.052,.048,M.glass,scene,7,false);
      cyl(x+dx,.055,z+dz,x+dx*1.8,.055,z+dz*1.8,.026,.022,M.glass,scene,6,false);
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
    // tattered drapes framing the lit doorway
    for(const [dx,w,mat] of [[-1.02,.28,M.crimson],[-.76,.2,M.cloth],[.76,.2,M.cloth],[1.02,.28,M.crimson]]) box(dx,1.5,5.64,w,2.42,.08,mat,g,false);
    box(0,2.48,5.66,1.95,.34,.09,M.crimson,g,false);
    box(-.56,2.63,5.67,.17,.52,.08,M.crimson,g,false);box(.56,2.63,5.67,.17,.52,.08,M.crimson,g,false);
    box(-1.48,1.42,5.62,.46,2.7,.08,M.crimson,g,false);
    box(1.48,1.42,5.62,.46,2.7,.08,M.crimson,g,false);
    box(0,2.98,5.64,3.6,.36,.12,M.crimson,g,false);
    box(-1.6,1.4,5.6,.11,2.9,.18,M.gold,g,false);box(1.6,1.4,5.6,.11,2.9,.18,M.gold,g,false);
    makeSign(label,0,5.25,5.95,4.4,.9,'#f1c861',g);
    for(let i=0;i<18;i++){const a=i*Math.PI/9;sphere(Math.cos(a)*5.94,4.28,Math.sin(a)*5.94,.115,i%2?glowGold:glowRed,g,8,false);}
    // side pennants
    for(const sx of [-1,1]){for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.13,.34,3),M.gold);f.position.set(sx*5.9,3.6-i*.45,1.2+i*.8);f.rotation.z=sx>.5?Math.PI:0;g.add(f);}}
    if(interiorLight){const l=new THREE.PointLight(interiorLight,31,26,2);l.position.set(x,5,z+5.5);scene.add(l);flickerLight(l,.42,5.6+rnd()*1.8,rnd()*20);}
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
      if(lightCol){const l=new THREE.PointLight(lightCol,15.5,12,2);const v=new THREE.Vector3(0,2.2,1.9).applyAxisAngle(new THREE.Vector3(0,1,0),rotY);l.position.set(x+v.x,2.2,z+v.z);scene.add(l);flickerLight(l,lightCol===0x7fc8d8?.2:.32,6.6+rnd()*2.4,rnd()*20);}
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
      if(lit){const l=new THREE.PointLight(0xffa24e,19.5,14,2);l.position.set(x+.8,4.95,z);scene.add(l);flickerLight(l,.26,5.2+rnd()*2.8,rnd()*20);}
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
    // warm amber/red pools cast by the strung bulbs, each with its own flicker rhythm
    const stringGlow=[
      [-9.5,6.35,3.2,0xff8a34,17.5,11.5],
      [10.5,6.25,-4.6,0xff5528,15.5,11.5],
      [1.2,6.0,-15.8,0xff9a40,17,12.5]
    ];
    if(coarseEnv) stringGlow.length=2;
    for(const [x,y,z,col,inten,dist] of stringGlow){
      const l=new THREE.PointLight(col,inten,dist,2);l.position.set(x,y,z);scene.add(l);
      flickerLight(l,.46,6.2+rnd()*2.6,rnd()*20);
    }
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
    const cl=new THREE.PointLight(0xffb248,27,10,2);cl.position.set(-8,1.9,8);scene.add(cl);flickerLight(cl,.4,7.4,rnd()*20);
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

  function buildBarricades(){
    // weathered wooden sawhorse barricades flanking the booths
    function barricade(x,z,ry,width=2.6,broken=false){
      const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=ry;
      for(const sx of [-width*.36,width*.36]){
        for(const sz of [-.32,.32]){
          cyl(sx,0,sz,sx,1.04,sz*.1,.055,.048,M.woodDark,g,6,true);
        }
        box(sx,.045,0,.15,.09,.78,M.woodDark,g,true);
      }
      const planks=broken?2:3;
      for(let i=0;i<planks;i++){
        const yy=.34+i*.32;
        const last=broken&&i===planks-1;
        const pw=width*(last?.72:.95),px=last?width*.11:0;
        const p=box(px,yy,0,pw,.19,.075,i===1?M.woodDark:M.wood,g,true);
        p.rotation.z=(rnd()-.5)*.04;
        if(!last){for(const nx of [-pw*.42,pw*.42]) sphere(px+nx,yy,.052,.026,M.iron,g,6,false);}
      }
      const brace=box(0,.58,.095,width*.8,.095,.06,M.fadedWood,g,true);brace.rotation.z=.27;
      const warn=box(0,.79,-.062,width*.42,.15,.028,M.cream,g,false);warn.rotation.z=-.02;
      if(broken){
        const fallen=box(.42,.055,.34,1.1,.065,.16,M.woodDark,g,true);fallen.rotation.y=.42;
      }
      return g;
    }
    barricade(-18.6,-11.4,1.56,2.6);
    barricade(-18.5,-5.0,1.48,2.2,true);
    barricade(18.8,-13.2,1.55,2.6);
    barricade(19.0,-8.8,1.5,2.25);
    barricade(-19.0,2.5,1.58,2.4);
    barricade(-19.1,7.7,1.46,2.25,true);
    barricade(19.0,1.1,1.54,2.5);
    barricade(19.2,6.6,1.45,2.2);
    barricade(7.9,11.4,1.02,2.2);
  }

  function buildAtmosphere(){
    const coarse=coarseEnv;
    const smokeTex=[makeSmokeTexture(17),makeSmokeTexture(41),makeSmokeTexture(83)];

    // Layered, ground-hugging volumetric fog with drifting noise and dense pools around the landmarks.
    const fogVert=`varying vec3 vWorld;
      void main(){
        vec4 wp=modelMatrix*vec4(position,1.0);
        vWorld=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`;
    const fogFrag=`precision highp float;
      varying vec3 vWorld;
      uniform float uTime,uOpacity,uFreq,uPhase;
      uniform vec2 uDrift;
      uniform vec3 uColor,uWarm,uPoolA,uPoolB;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
      }
      float fbm(vec2 p){
        float v=0.0,a=0.56;mat2 m=mat2(1.62,1.18,-1.18,1.62);
        for(int i=0;i<${coarse?2:3};i++){v+=a*noise(p);p=m*p+vec2(4.7,2.3);a*=0.5;}
        return v;
      }
      void main(){
        vec2 p=vWorld.xz;
        vec2 q=p*uFreq+uDrift*uTime+vec2(uPhase*13.1,uPhase*7.7);
        float warp=noise(q*0.72+vec2(uTime*0.018,-uTime*0.011));
        float n=fbm(q+vec2(warp*0.9,-warp*0.55));
        float fine=noise(q*2.35-uDrift*uTime*2.4);
        float dens=smoothstep(0.39,0.65,n*0.82+fine*0.18+uPhase*0.025);
        float edge=1.0-smoothstep(40.0,60.0,length(p));
        vec2 da=p-uPoolA.xy;vec2 db=p-uPoolB.xy;
        float pool=0.5+1.24*exp(-dot(da,da)/uPoolA.z)+1.4*exp(-dot(db,db)/uPoolB.z);
        float warm=clamp(exp(-dot(da,da)/(uPoolA.z*0.62))*0.82+exp(-dot(db,db)/(uPoolB.z*0.78))*1.12,0.0,0.88);
        vec3 col=mix(uColor,uWarm,warm);
        gl_FragColor=vec4(col,clamp(dens*edge*pool*uOpacity,0.0,0.62));
      }`;
    const fogLayers=[
      {y:.15,opacity:.43,freq:.036,drift:[.030,.014],color:0x7b908f,phase:0.0,order:1},
      {y:.52,opacity:.30,freq:.052,drift:[-.023,.019],color:0x708688,phase:0.37,order:2},
      {y:.98,opacity:.17,freq:.072,drift:[.017,-.025],color:0x62787d,phase:0.71,order:3}
    ].slice(0,coarse?2:3);
    const fogMats=[];
    for(const layer of fogLayers){
      const mat=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,side:THREE.DoubleSide,
        uniforms:{
          uTime:{value:0},uOpacity:{value:layer.opacity},uFreq:{value:layer.freq},uPhase:{value:layer.phase},
          uDrift:{value:new THREE.Vector2(layer.drift[0],layer.drift[1])},
          uColor:{value:new THREE.Color(layer.color)},uWarm:{value:new THREE.Color(0xc29064)},
          uPoolA:{value:new THREE.Vector3(-13,-15,88)},uPoolB:{value:new THREE.Vector3(0,-25,158)}
        },
        vertexShader:fogVert,fragmentShader:fogFrag
      });
      const plane=new THREE.Mesh(new THREE.PlaneGeometry(124,124,1,1),mat);
      plane.rotation.x=-Math.PI/2;plane.position.y=layer.y;plane.renderOrder=layer.order;plane.frustumCulled=false;
      scene.add(plane);fogMats.push(mat);
    }

    // Soft billowing smoke sprites: open midway, carousel bowl, and Freak Show entrance.
    const puffs=[];
    function addPuff(o){
      const mat=new THREE.SpriteMaterial({map:smokeTex[o.tex??0],color:o.color??0x72878c,transparent:true,opacity:o.op,depthWrite:false,rotation:o.rot??0});
      const sp=new THREE.Sprite(mat);sp.position.set(o.x,o.y,o.z);sp.scale.set(o.sx,o.sy,1);sp.renderOrder=4;scene.add(sp);
      puffs.push({sp,mat,x:o.x,y:o.y,z:o.z,sx:o.sx,sy:o.sy,op:o.op,phase:o.phase??rnd()*6.28,speed:o.speed??.12,dx:o.dx??0,dz:o.dz??0,dy:o.dy??0,spin:o.spin??0,rot:o.rot??((rnd()-.5)*.7),rise:o.rise??0,yRange:o.yRange??1,orbit:o.orbit??null});
    }

    const ambient=coarse?15:23;
    for(let i=0;i<ambient;i++){
      const a=rnd()*Math.PI*2,r=6+Math.sqrt(rnd())*26;
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.9-4;
      if(Math.hypot(x,z-5.5)<5.5) continue;
      const cool=[0x9bb1b5,0xaac0c3,0x91a9af][i%3];
      addPuff({x,y:.45+rnd()*1.35,z,sx:10+rnd()*13,sy:3.2+rnd()*4.2,op:.19+rnd()*.15,color:cool,tex:i%3,phase:rnd()*6.28,speed:.07+rnd()*.08,dx:1.4+rnd()*2.6,dz:1.1+rnd()*2.2,dy:.12+rnd()*.2,spin:(rnd()-.5)*.045,rot:(rnd()-.5)*1.2});
    }
    // guaranteed rolling smoke in the open midway ahead of the player
    for(const [x,z,sx,sy,op,color] of [[2.2,-1.5,9,3,.19,0x9fb4b7],[-2.3,-2.5,10,3.1,.2,0xa9b8b3],[2.7,-5.5,11,3.2,.2,0x97adb2],[-2.5,-7.5,11,3.2,.18,0xa3917c],[0.4,-10.5,11,3,.17,0x92a8ad]]){
      addPuff({x,y:.55,z,sx,sy,op,color,tex:(puffs.length)%3,phase:rnd()*6.28,speed:.08+rnd()*.05,dx:1.6+rnd()*1.2,dz:1.2+rnd()*1.1,dy:.18,spin:(rnd()-.5)*.05,rot:(rnd()-.5)*1.1});
    }

    // Carousel: slow eddying ground fog and warm wisps curling up around the canopy.
    const cx=-13,cz=-15;
    const carouselPuffs=coarse?6:8;
    for(let i=0;i<carouselPuffs;i++){
      const ang=i*Math.PI*2/carouselPuffs+rnd()*.5,rad=4.1+rnd()*2.8;
      addPuff({x:cx+Math.cos(ang)*rad,y:.5+rnd()*.9,z:cz+Math.sin(ang)*rad,sx:5.5+rnd()*4.4,sy:2.5+rnd()*2.4,op:.31+rnd()*.18,color:i%3===0?0xb5946b:0xa5bcc0,tex:i%3,phase:rnd()*6.28,speed:.06+rnd()*.04,dy:.15,spin:(rnd()-.5)*.08,rot:(rnd()-.5)*1.3,orbit:{cx,cz,ang,rad,spd:(.038+rnd()*.045)*(i%2?1:-1)}});
    }
    for(let i=0;i<(coarse?3:4);i++){
      const ang=rnd()*Math.PI*2,rad=2+rnd()*4;
      addPuff({x:cx+Math.cos(ang)*rad,y:2.4+rnd()*1.9,z:cz+Math.sin(ang)*rad,sx:5.4+rnd()*3.2,sy:3.1+rnd()*2,op:.2+rnd()*.11,color:0xc79a6d,tex:(i+1)%3,phase:rnd()*6.28,speed:.05+rnd()*.04,dy:.25,spin:(rnd()-.5)*.06,rot:(rnd()-.5)*1.1,orbit:{cx,cz,ang,rad,spd:(.025+rnd()*.03)*(i%2?-1:1)}});
    }

    // Freak Show tent: dense banks at the base, side wisps, and lit smoke rising from the doorway.
    const tx=0,tz=-28;
    const tentPuffs=coarse?9:11;
    for(let i=0;i<tentPuffs;i++){
      const ang=-.35+i*Math.PI*2/tentPuffs+rnd()*.4,rad=5+rnd()*2.8;
      addPuff({x:tx+Math.cos(ang)*rad,y:.45+rnd()*1.5,z:tz+Math.sin(ang)*rad,sx:5.6+rnd()*5.2,sy:2.7+rnd()*3,op:.29+rnd()*.17,color:i%4===0?0xbd996f:0x9fb7bb,tex:i%3,phase:rnd()*6.28,speed:.07+rnd()*.07,dx:1.5+rnd()*2.2,dz:1.1+rnd()*1.9,dy:.18+rnd()*.22,spin:(rnd()-.5)*.055,rot:(rnd()-.5)*1.3});
    }
    for(let i=0;i<(coarse?4:5);i++){
      addPuff({x:-1.8+rnd()*3.6,y:.35+rnd()*.35,z:-24.9+rnd()*1.2,sx:3.3+rnd()*2.4,sy:2.5+rnd()*1.5,op:.34+rnd()*.16,color:i%2?0xd89b68:0xbb8259,tex:i%3,phase:i/(coarse?4:5)+rnd()*.12,speed:.06,dy:0,spin:(rnd()-.5)*.1,rot:(rnd()-.5)*.8,rise:.045+rnd()*.03,yRange:3.3+rnd()*.8});
    }
    // thicker shoulder clouds hugging the tent roof
    for(const [x,y,z,sx,sy,op,color] of [[-4.4,2.1,-24.6,8.2,5.6,.22,0x84999c],[4.3,2.5,-25.1,8.6,6.2,.2,0x9a8268],[.6,3.4,-29.4,10,5.8,.18,0x788d92]]){
      addPuff({x,y,z,sx,sy,op,color,tex:(puffs.length)%3,phase:rnd()*6.28,speed:.06+rnd()*.03,dx:1+rnd()*.8,dz:.8+rnd()*.8,dy:.25,spin:(rnd()-.5)*.045,rot:(rnd()-.5)*1.2});
    }
    for(let i=0;i<(coarse?3:4);i++){
      const a=rnd()*Math.PI*2,r=3.5+rnd()*4.5;
      addPuff({x:-25+Math.cos(a)*r,y:.5+rnd()*1.2,z:-26+Math.sin(a)*r,sx:6+rnd()*4,sy:2.6+rnd()*2,op:.25+rnd()*.14,color:0xa3b8ba,tex:i%3,phase:rnd()*6.28,speed:.06+rnd()*.05,dx:1.1+rnd()*1.4,dz:1+rnd()*1.4,dy:.15,spin:(rnd()-.5)*.05,rot:(rnd()-.5)*1.1});
    }

    // slow-drifting embers: warm, rising specks with gentle sway and twinkle
    const emberCount=coarse?70:120;
    const epos=new Float32Array(emberCount*3),ecol=new Float32Array(emberCount*3);
    const edata=[];
    const emberPalette=[[1,.46,.16],[1,.62,.27],[1,.32,.12],[1,.78,.42]];
    for(let i=0;i<emberCount;i++){
      const a=rnd()*Math.PI*2,r=3+Math.sqrt(rnd())*29;
      const base=emberPalette[Math.floor(rnd()*emberPalette.length)];
      const p={x:Math.cos(a)*r,y:.25+rnd()*7.4,z:Math.sin(a)*r-4,
        vx:(rnd()-.5)*.18+.05,vz:(rnd()-.5)*.18,vy:.04+rnd()*.12,
        sway:.16+rnd()*.32,swaySp:.35+rnd()*.55,phase:rnd()*6.28,tw:.6+rnd()*1.5,
        r:base[0],g:base[1],b:base[2]};
      edata.push(p);epos[i*3]=p.x;epos[i*3+1]=p.y;epos[i*3+2]=p.z;
      ecol[i*3]=p.r;ecol[i*3+1]=p.g;ecol[i*3+2]=p.b;
    }
    const eg=new THREE.BufferGeometry();
    eg.setAttribute('position',new THREE.BufferAttribute(epos,3));
    eg.setAttribute('color',new THREE.BufferAttribute(ecol,3));
    const embers=new THREE.Points(eg,new THREE.PointsMaterial({map:glowTex,color:0xffffff,vertexColors:true,size:coarse?.048:.042,transparent:true,opacity:.68,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,alphaTest:.015}));
    embers.frustumCulled=false;embers.renderOrder=5;scene.add(embers);

    // floating grey ash flakes drifting slowly sideways and down through the night air
    const ashCount=coarse?48:86;
    const apos=new Float32Array(ashCount*3),acol=new Float32Array(ashCount*3);
    const adata=[];
    const ashPalette=[[.58,.57,.54],[.72,.69,.64],[.44,.43,.41],[.62,.58,.5]];
    for(let i=0;i<ashCount;i++){
      const a=rnd()*Math.PI*2,r=3+Math.sqrt(rnd())*27;
      const base=ashPalette[Math.floor(rnd()*ashPalette.length)];
      const p={x:Math.cos(a)*r,y:.3+rnd()*8.8,z:Math.sin(a)*r-4,
        vx:.06+rnd()*.09,vz:(rnd()-.5)*.08,vy:-(.035+rnd()*.085),
        sway:.22+rnd()*.48,swaySp:.22+rnd()*.34,phase:rnd()*6.28,
        r:base[0],g:base[1],b:base[2]};
      adata.push(p);apos[i*3]=p.x;apos[i*3+1]=p.y;apos[i*3+2]=p.z;
      acol[i*3]=p.r;acol[i*3+1]=p.g;acol[i*3+2]=p.b;
    }
    const ag=new THREE.BufferGeometry();
    ag.setAttribute('position',new THREE.BufferAttribute(apos,3));
    ag.setAttribute('color',new THREE.BufferAttribute(acol,3));
    const ash=new THREE.Points(ag,new THREE.PointsMaterial({map:ashTex,color:0xffffff,vertexColors:true,size:coarse?.085:.095,transparent:true,opacity:.56,depthWrite:false,sizeAttenuation:true,alphaTest:.02}));
    ash.frustumCulled=false;ash.renderOrder=4;scene.add(ash);

    return {embers,embersPos:epos,embersData:edata,embersColor:ecol,embersGeo:eg,
            ash,ashPos:apos,ashData:adata,ashGeo:ag,fogMats,puffs};
  }

  // lighting — dark, cold ambient with high-contrast moon shadows and hot localized carnival light
  scene.add(new THREE.HemisphereLight(0x3f536c,0x0b0705,.32));
  const fillLight=new THREE.PointLight(0x5f7c9c,4.4,34,2);fillLight.position.set(0,8,5);scene.add(fillLight);
  const moon=new THREE.DirectionalLight(0x9bb6d4,1.38);moon.position.set(-22,30,14);moon.castShadow=true;
  const shadowSize=coarseEnv?1024:2048;
  moon.shadow.mapSize.set(shadowSize,shadowSize);moon.shadow.camera.left=-34;moon.shadow.camera.right=34;moon.shadow.camera.top=34;moon.shadow.camera.bottom=-34;moon.shadow.camera.near=1;moon.shadow.camera.far=85;moon.shadow.bias=-.0006;moon.shadow.normalBias=.025;scene.add(moon);
  const tentLight=new THREE.PointLight(0xff5228,55,31,2);tentLight.position.set(0,6,-23);scene.add(tentLight);flickerLight(tentLight,.46,5.8,.7);
  const ferrisLight=new THREE.PointLight(0xffa452,40,25,2);ferrisLight.position.set(14,7,-17);scene.add(ferrisLight);flickerLight(ferrisLight,.24,6.4,3.2);
  const carouselLight=new THREE.PointLight(0xff9a50,35,19,2);carouselLight.position.set(-13,4.8,-11.5);scene.add(carouselLight);flickerLight(carouselLight,.24,7.1,8.4);

  const beams = buildSky().beams;buildGround();
  buildTent(0,-29,.92,'FREAK SHOW',0xff6a3c);
  buildTent(-25,-26,.62,'CURIOSITIES',0);
  const ferris=buildFerris();const carousel=buildCarousel();
  buildStalls();buildStreetlights();buildStrings();buildPerimeter();buildProps();buildBarricades();
  const atmo=buildAtmosphere();

  function update(dt,elapsed){
    ferris.wheel.rotation.z += dt*.13;
    for(const gg of ferris.gondolas) gg.rotation.z = -ferris.wheel.rotation.z;
    carousel.rot.rotation.y += dt*.24;
    for(const h of carousel.horses) h.group.position.y = h.baseY + Math.sin(elapsed*2.1+h.phase)*.22;
    // beams sweep
    for(const b of beams) b.group.rotation.z = Math.sin(elapsed*.18+b.phase)*.42;
    // warm irregular flicker: tent, string lights, stalls, streetlamps
    for(const f of flickerLights){
      const t=elapsed*f.speed+f.phase;
      let n=.8+.13*Math.sin(t)+.055*Math.sin(t*2.17+1.3)+.03*Math.sin(t*4.31+.5);
      const dip=Math.sin(elapsed*f.speed*.37+f.phase*1.9);
      if(dip>.95) n*=.7; else if(dip<-.985) n*=.58;
      f.light.intensity=f.base*(1-f.depth+f.depth*Math.max(.25,n));
    }
    const gt=elapsed;
    const goldFl=Math.max(.58,.98+.1*Math.sin(gt*7.3)+.045*Math.sin(gt*12.9+1.1)+.022*Math.sin(gt*23.7+.4));
    const redFl=Math.max(.54,.95+.15*Math.sin(gt*5.7+2.2)+.055*Math.sin(gt*11.3+.7));
    const creamFl=Math.max(.62,.97+.08*Math.sin(gt*8.6+3.4)+.035*Math.sin(gt*19.1+1.2));
    glowGold.color.copy(glowBase.gold).multiplyScalar(goldFl);
    glowRed.color.copy(glowBase.red).multiplyScalar(redFl);
    glowCream.color.copy(glowBase.cream).multiplyScalar(creamFl);
    glowWarm.emissiveIntensity=Math.max(.55,glowBase.warm*(.95+.2*Math.sin(gt*10.4)+.08*Math.sin(gt*21.7+1.4)));
    // embers: rising warm specks with gentle sway and twinkle
    const epos=atmo.embersPos,edata=atmo.embersData,ecol=atmo.embersColor;
    for(let i=0;i<edata.length;i++){
      const p=edata[i];
      p.x+=(p.vx+Math.sin(elapsed*p.swaySp+p.phase)*.05)*dt;
      p.z+=(p.vz+Math.cos(elapsed*p.swaySp*.77+p.phase)*.045)*dt;
      p.y+=p.vy*dt;
      if(p.y>9.7||Math.abs(p.x)>35||Math.abs(p.z+4)>35){
        p.y=.2+rnd()*.8;const a=rnd()*Math.PI*2,r=3+Math.sqrt(rnd())*29;
        p.x=Math.cos(a)*r;p.z=Math.sin(a)*r-4;
      }
      const sw=Math.sin(elapsed*p.swaySp+p.phase),cw=Math.cos(elapsed*p.swaySp*.71+p.phase*1.3);
      epos[i*3]=p.x+sw*p.sway;epos[i*3+1]=p.y+Math.sin(elapsed*p.swaySp*.83+p.phase*1.9)*.1;epos[i*3+2]=p.z+cw*p.sway*.8;
      const tw=.42+.58*Math.pow(.5+.5*Math.sin(elapsed*p.tw+p.phase*2.1),1.8);
      ecol[i*3]=p.r*tw;ecol[i*3+1]=p.g*tw;ecol[i*3+2]=p.b*tw;
    }
    atmo.embersGeo.attributes.position.needsUpdate=true;
    atmo.embersGeo.attributes.color.needsUpdate=true;
    // ash: slow drifting flakes sinking through the air
    const apos=atmo.ashPos,adata=atmo.ashData;
    for(let i=0;i<adata.length;i++){
      const p=adata[i];
      p.x+=(p.vx+Math.sin(elapsed*p.swaySp+p.phase)*.09)*dt;
      p.z+=(p.vz+Math.cos(elapsed*p.swaySp*.8+p.phase*1.4)*.07)*dt;
      p.y+=p.vy*dt;
      if(p.y<.12){p.y=8.4+rnd()*1.8;const a=rnd()*Math.PI*2,r=4+Math.sqrt(rnd())*26;p.x=Math.cos(a)*r;p.z=Math.sin(a)*r-4;}
      if(p.x>34)p.x-=68;else if(p.x<-34)p.x+=68;
      if(p.z+4>34)p.z-=68;else if(p.z+4<-34)p.z+=68;
      const sw=Math.sin(elapsed*p.swaySp+p.phase);
      apos[i*3]=p.x+sw*p.sway;apos[i*3+1]=p.y+Math.sin(elapsed*p.swaySp*.64+p.phase*1.7)*.14;apos[i*3+2]=p.z+Math.cos(elapsed*p.swaySp*.77+p.phase)*p.sway*.72;
    }
    atmo.ashGeo.attributes.position.needsUpdate=true;
    // animated fog planes
    for(const m of atmo.fogMats) m.uniforms.uTime.value=elapsed;
    // drifting smoke volumes
    for(const p of atmo.puffs){
      let x=p.x,z=p.z,y=p.y,sc=1;
      if(p.orbit){
        const a=p.orbit.ang+elapsed*p.orbit.spd;
        x=p.orbit.cx+Math.cos(a)*p.orbit.rad;z=p.orbit.cz+Math.sin(a)*p.orbit.rad;
        y+=Math.sin(elapsed*p.speed+p.phase)*p.dy;
      } else {
        x+=Math.sin(elapsed*p.speed+p.phase)*p.dx;
        z+=Math.cos(elapsed*p.speed*.83+p.phase*.7)*p.dz;
        y+=Math.sin(elapsed*p.speed*.7+p.phase*1.7)*p.dy;
      }
      if(p.rise>0){
        const k=(elapsed*p.rise+p.phase)%1;
        y=p.y+k*p.yRange;
        sc=.72+k*.55;
        p.mat.opacity=p.op*Math.sin(Math.PI*k);
      } else {
        const wave=Math.sin(elapsed*p.speed*1.1+p.phase);
        sc=1+wave*.07;
        p.mat.opacity=p.op*(.82+.18*Math.sin(elapsed*p.speed*.9+p.phase*1.3));
      }
      p.sp.position.set(x,y,z);
      p.sp.scale.set(p.sx*sc,p.sy*(2-sc),1);
      p.mat.rotation=p.rot+elapsed*p.spin;
    }
  }

  return {FLASH,glowTex,glow:{glowGold,glowRed,glowCream,glowCyan,glowWarm},mats:M,update};
}
