import {Scene,Group,PerspectiveCamera,WebGLRenderer,Mesh,MeshStandardMaterial,BufferGeometry,BufferAttribute,TextureLoader,SRGBColorSpace,DoubleSide,HemisphereLight,DirectionalLight,Points,ShaderMaterial,Vector2,Vector3,Box3,AdditiveBlending} from 'three';

const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const mobile=matchMedia('(max-width:720px)');
const load=new Map();
window.charosAsset=(name,parts)=>load.get(name)?.resolve(parts);
function asset(name){
 if(!load.has(name)){
  let resolve,reject;
  const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail});
  load.set(name,{resolve,promise});
  const script=document.createElement('script');
  script.src='three/'+name+'.js';script.onerror=reject;document.head.append(script);
 }
 return load.get(name).promise;
}
function array(encoded,Type){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));return new Type(bytes.buffer)
}
function surfaceDots(geometry,uniforms){
 const positions=geometry.attributes.position,indices=geometry.index.array;
 const total=Math.min(2000,Math.ceil(indices.length/4));
 const dots=new Float32Array(total*3),seeds=new Float32Array(total);
 for(let i=0;i<total;i++){
  const face=Math.floor(Math.random()*indices.length/3)*3;
  const a=indices[face],b=indices[face+1],c=indices[face+2];
  const u=Math.sqrt(Math.random()),v=Math.random();
  for(let axis=0;axis<3;axis++)dots[i*3+axis]=positions.array[a*3+axis]*(1-u)+positions.array[b*3+axis]*u*(1-v)+positions.array[c*3+axis]*u*v;
  seeds[i]=Math.random()
 }
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(dots,3));g.setAttribute('seed',new BufferAttribute(seeds,1));
 return new Points(g,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms,
 vertexShader:`attribute float seed;uniform vec2 cursor;uniform float energy,time,pixel,aspect,pass;varying float strength;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 nd=p.xy/p.w;vec2 d=(nd-cursor)*vec2(aspect,1.);float hit=(1.-smoothstep(.01,.44,length(d)))*energy;float glint=(1.-smoothstep(0.,.16,abs(nd.y-pass)))*.42;strength=max(hit,glint)*(.45+.55*seed);vec2 dir=normalize(d+vec2(.001));float wave=.68+.32*sin(time*2.+seed*12.);p.xy+=p.w*hit*(dir/vec2(aspect,1.)*.13+vec2(sin(seed*37.),cos(seed*37.))*.045)*wave;p.z-=.0004*p.w;gl_Position=p;gl_PointSize=pixel*(1.3+2.4*strength);}`,
 fragmentShader:`varying float strength;void main(){float r=length(gl_PointCoord-.5);if(r>.5||strength<.025)discard;gl_FragColor=vec4(1.,.87,.95,(1.-smoothstep(.15,.5,r))*strength);}`}));
}
async function model(name,uniforms){
 const parts=await asset(name),group=new Group();
 await Promise.all(parts.map(async p=>{
  const encoded=array(p.p,Uint16Array),pos=new Float32Array(encoded.length);
  for(let j=0;j<pos.length;j++)pos[j]=p.lo[j%3]+encoded[j]*p.span[j%3]/65535;
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setAttribute('uv',new BufferAttribute(array(p.uv,Float32Array),2));g.setIndex(new BufferAttribute(array(p.idx,Uint32Array),1));g.computeVertexNormals();
  const texture=await new TextureLoader().loadAsync(p.tex);texture.flipY=false;texture.colorSpace=SRGBColorSpace;
  const mat=new MeshStandardMaterial({map:texture,side:DoubleSide,roughness:.83,metalness:0,alphaTest:.35});
  group.add(new Mesh(g,mat),surfaceDots(g,uniforms))
 }));
 const box=new Box3().setFromObject(group),size=box.getSize(new Vector3()),center=box.getCenter(new Vector3());
 const pivot=new Group();pivot.add(group);
 if(name==='blue'){group.position.set(0,.72,0);pivot.scale.setScalar(.55)}
 else{group.position.copy(center).multiplyScalar(-1);pivot.scale.setScalar((name==='pink'?2.25:3.4)/Math.max(size.x,size.y,size.z))}
 return pivot
}
function loadScene(host,names){
 let visible=false,ready=false,raf=0,last=0,lastScroll=scrollY,yaw=0,tilt=0,aimYaw=0,aimTilt=0,engaged=false,down=null,scrollPhase=0;
 let renderer,resize;
 const scene=new Scene(),garden=new Group(),camera=new PerspectiveCamera(33,1,.1,100);
 camera.position.z=6;scene.add(garden);
 const uniforms={cursor:{value:new Vector2(5,5)},energy:{value:0},time:{value:0},pixel:{value:1},aspect:{value:1},pass:{value:-3}};
 const damp=(a,b,k)=>a+(b-a)*k;
 function refresh(){if(ready&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(draw)}
 function draw(now){
  raf=0;if(!visible||document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;const k=1-Math.exp(-dt*9);
  yaw=damp(yaw,aimYaw,k);tilt=damp(tilt,aimTilt,k);
  uniforms.energy.value=damp(uniforms.energy.value,engaged?1:0,k);
  const box=host.getBoundingClientRect();scrollPhase=Math.max(-1,Math.min(1,(innerHeight*.5-box.top-box.height*.5)/innerHeight));
  const t=reduced.matches?0:now*.001;
  garden.rotation.y=yaw+(reduced.matches?0:Math.sin(t*.32)*.085+scrollPhase*.42);
  garden.rotation.x=tilt+(reduced.matches?0:Math.sin(t*.41)*.025);
  uniforms.time.value=t;
  if(scrollY!==lastScroll&&!reduced.matches){uniforms.pass.value=scrollPhase*2.2;lastScroll=scrollY}else{uniforms.pass.value=damp(uniforms.pass.value,-3,k*.45)}
  renderer.render(scene,camera);
  if(!reduced.matches||Math.abs(aimYaw-yaw)+Math.abs(aimTilt-tilt)>.001||Math.abs(uniforms.energy.value-Number(engaged))>.01)refresh()
 }
 function pointer(e){const b=host.getBoundingClientRect();uniforms.cursor.value.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);engaged=true;refresh()}
 host.addEventListener('pointerdown',e=>{pointer(e);down={x:e.clientX,y:e.clientY,yaw:aimYaw,tilt:aimTilt};host.setPointerCapture(e.pointerId)});
 host.addEventListener('pointermove',e=>{pointer(e);if(down){aimYaw=down.yaw+(e.clientX-down.x)*.013;aimTilt=Math.max(-.7,Math.min(.7,down.tilt+(e.clientY-down.y)*.005))}});
 function release(){down=null;engaged=false;refresh()}
 for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])host.addEventListener(event,release);
 host.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();aimYaw+=e.key==='ArrowRight'?.4:-.4;refresh()}});
 async function start(){
  try{
   renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0,0);
   const models=await Promise.all(names.map(n=>model(n,uniforms)));
   if(models.length===2){models[0].position.set(-.72,.42,-.16);models[0].rotation.set(.48,.35,-.25);models[1].position.set(.73,-.18,.25);models[1].rotation.set(.57,-.13,-.19)}else models[0].rotation.x=.12;
   garden.add(...models);scene.add(new HemisphereLight(0xfff9f4,0xd6cee2,1.65));const light=new DirectionalLight(0xffede8,1.6);light.position.set(-3,5,5);scene.add(light);
   resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const ratio=Math.min(devicePixelRatio||1,mobile.matches?1.35:1.7);renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(5.5,6.4/camera.aspect);camera.updateProjectionMatrix();uniforms.aspect.value=w/h;uniforms.pixel.value=ratio;refresh()};
   host.append(renderer.domElement);host.closest('section').classList.add('live');ready=true;resize();new ResizeObserver(resize).observe(host);refresh()
   renderer.domElement.addEventListener('webglcontextlost',()=>{ready=false;cancelAnimationFrame(raf);host.closest('section').classList.remove('live');renderer.domElement.style.display='none'})
  }catch(err){renderer?.dispose();host.closest('section').classList.remove('live');console.warn('Gul tasviri ko‘rsatilmoqda.',err)}
 }
 let launched=false;
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!launched){launched=true;start()}refresh()},{rootMargin:'70px'}).observe(host);
 document.addEventListener('visibilitychange',refresh);addEventListener('scroll',refresh,{passive:true});
}
loadScene(document.querySelector('.bouquet-view'),['blue','pink']);loadScene(document.querySelector('.fairy-view'),['fairy']);
