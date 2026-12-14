const canvas=document.querySelector('canvas');
const fixed=location.search.includes('fixed');
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:true,alpha:true,preserveDrawingBuffer:fixed});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(23,1,.14,140);
const mannequin=assemble(figure);scene.add(mannequin);
for(const f of handDigits)moveFinger(f,openHandPose());
for(const display of mannequin.children)inkMaterial(display);
let inkOn=true;
function setInk(on){
  inkOn=on;celStyle.value=on&&!inspect?1:0;
  const opt=document.getElementById('toneSwitch');
  if(opt)opt.textContent=(on?'切换到柔光':'切换到三渲二')+'　T'
}
let inspect=false;
function inspectForm(on){
  inspect=on;setInk(inkOn);inspection.value=on?1:0;
  for(const o of mannequin.children){
    const {region,layer}=o.userData;
    o.visible=!on||layer>0||!region;
    if(layer===1){
      o.material.vertexColors=!on;
      o.material.color.setHex(on?0xc8d6e4:0xffffff);
      o.material.needsUpdate=true
    }
    if(layer)o.position.y=on?-.039:0;
  }
}
window.inspectForm=inspectForm;
if(location.search.includes('form'))inspectForm(true);
const bg=mesh(scene,new T.SphereGeometry(72,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 uniforms:{res:{value:new T.Vector2(1,1)}},
 fragmentShader:`uniform vec2 res;void main(){
   vec2 uv=gl_FragCoord.xy/res;
   vec2 q=(uv-vec2(.5,.563))*vec2(res.x/res.y,1.);
   float d=length(q),angle=atan(q.y,q.x);
   float r=1.-smoothstep(.02,.86,d);
   vec3 c0=mix(vec3(.015,.016,.055),vec3(.099,.112,.237),uv.y);
   vec3 col=mix(c0,vec3(.296,.297,.495),r*r);
   col+=vec3(.117,.085,.118)*exp(-dot(q+vec2(.29,.14),q+vec2(.29,.14))/.182);
   col+=vec3(.027,.052,.099)*exp(-dot(q-vec2(.31,.17),q-vec2(.31,.17))/.123);
   col+=vec3(.044,.028,.065)*exp(-pow(abs(q.y+.419)*9.,2.));
   col*=1.-.61*exp(-pow(abs(q.y+.439)*30.,2.)-q.x*q.x*14.);
   float circle=length(q-vec2(0.,.079));
   float ang=atan(q.y-.079,q.x);
   float stroke=exp(-abs(circle-.291)*1380.)+.5*exp(-abs(circle-.298)*1400.);
   stroke+=.688*exp(-abs(circle-.303)*630.)*pow(max(0.,cos(ang*128.)),8.);
   float marks=exp(-abs(circle-.297)*193.)*pow(max(0.,cos(ang*12.)),2500.);
   col+=vec3(.27,.251,.38)*(.56*stroke+marks)*smoothstep(-.265,.143,q.y);
   col+=vec3(.039,.043,.069)*(1.-smoothstep(.289,.291,circle));
   for(int i=0;i<2;i++){
      vec2 P=q*(float(i)*10.+10.)+vec2(1.12,1.47);
      vec2 uv0=floor(P);
      vec3 seed=fract(vec3(uv0.xyx)*vec3(.1234,.2979,.3272));
      seed+=dot(seed,seed.yzx+24.826);
      vec3 rr=fract((seed.xxy+seed.yzz)*seed.zyx);
      vec2 xy=fract(P)-.12-.76*rr.xy;
      float radius=.006+.015*rr.z;
      float grain=(1.-smoothstep(.0,radius,length(xy)))*smoothstep(.53,.93,rr.z);
      float a=.058*exp(-length(xy)*12.)+grain;
      if(rr.z>.949&&i==0){
        a+=.51*exp(-60.*sqrt(abs(xy.x*xy.y))-length(xy)*15.);
      }
      col+=vec3(.652,.64,.88)*a*(i==1?.5:1.);
   }
   gl_FragColor=vec4(col,1.);
 }`}));
bg.castShadow=bg.receiveShadow=false;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
function light(c,k,x,y,z){const o=new T.DirectionalLight(c,k);o.position.set(x,y,z);scene.add(o);o.target.position.set(0,4,0);scene.add(o.target);return o}
const key=light(0xfff5ef,1.56,-4,10,6);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-3.9,right:3.9,top:5,bottom:-5,near:.5,far:24});key.shadow.camera.updateProjectionMatrix();
key.shadow.radius=6;key.shadow.normalBias=.006;key.shadow.bias=-.00014;
light(0xe1edff,.84,5,7,3);light(0xcddfff,2.33,4,6,-5);light(0xfff0e8,1.44,-4,5,-5);
scene.add(new T.HemisphereLight(0xf3f6ff,0xf3efff,1.285));
function lightBox(){
 let w=96,h=48,data=new Float32Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let u=TAU*(i/w-.5),v=PI*(j/h-.5);
   let x=cos(u)*cos(v),z=sin(u)*cos(v),y=sin(v);
   let c=C(y>0?0xf8faff:0xd1d6e8).multiplyScalar(y>0?.19:.103);
   if(y>.39&&x<-.34&&z>-.24)c.setRGB(2.34,2.32,2.67);
   if(x>.818&&y<.126&&y>-.132)c.setRGB(1.62,1.82,2.3);
   if(y>.18&&z<-.68)c.setRGB(1.541,1.35,2.8);
   data.set([...c.toArray(),1],(j*w+i)*4)
 }
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;scene.environment=tex;scene.environmentIntensity=.35
}
lightBox();
const film=makeFilm(renderer);
let scaleQuality=1;function resize(){
  const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setPixelRatio(fixed?1:min(2,devicePixelRatio,2100/max(w,h))*scaleQuality);renderer.setSize(w,h,false);
  film.resize();renderer.getDrawingBufferSize(bg.material.uniforms.res.value)
}
function draw(yaw=0,pitch=.065,h=8.47,y=3.43,x=0,z=0){
  // Maintain a long portrait lens near the face. The rest of the scene
  // keeps the original framing and picking projection.
  const fov=23-11*remap(5.52,6.04,y)*(1-remap(2.22,4.3,h));
  if(abs(camera.fov-fov)>.0001){camera.fov=fov;camera.updateProjectionMatrix()}
  const dist=h/(2*Math.tan(camera.fov*PI/360));
  const focus=V(x,y,z);
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(dist).add(focus);
  camera.lookAt(focus);camera.updateMatrixWorld();film.render(scene,camera,dist)
}
resize();draw();window.draw=draw;window.ready=true;document.getElementById('loading').hidden=true;if(fixed)window.addEventListener('resize',resize);if(fixed)window.windAt=(t)=>{const dt=clamp(t-rhythm.value,0,.066);rhythm.value=t;breeze.value=1;if(dt>0)motionStep(dt);closeLids(naturalBlink(t))};
if(fixed)window.demo=(kind,frame)=>{
  if(!frame){
    resetChains();rhythm.value=0;breeze.value=0;
    if(kind==='lock')grabChain(2,V(-.448,5.565,.435),26);
    if(kind==='tail')grabChain(8,V(-1.74,.36,.26),20+strands.find(c=>c.tail).uid)
  }
  if(frame<39){
    const s=remap(9,33,frame);
    if(kind==='lock')dragged.delta.set(-.53*s,.271*s,.04*s);
    if(kind==='tail')dragged.delta.set(-.25*s,.515*s,0)
  }
  if(frame===39)releaseChain(false);
  simulate(1/30)
};
