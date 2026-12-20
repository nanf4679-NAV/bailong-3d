// Patches the compiled, local rig. No write into the existing character source.
module.exports=function(s,{sub,snip,read,flag}){
  // Lip envelope and puffy companion blink from the short's actor rig.
  s=require('../../figure/short/pantomime.js')(s);
  const r=(a,b)=>{s=sub(s,a,b)};
  const swap=(a,b,withText)=>{s=snip(s,a,b,withText)};
  r('let lastClosure=-1;', 'let lastClosure=-1;');
  swap('let lastClosure=-1;', 'function naturalBlink',`
const lastLids=[-1,-1];let lastJoy=-1;
function closeLids(t,other=t,smile=0){
 const joy=clamp(smile);
 const a=clamp(t),b=clamp(other);
 if(a===lastLids[0]&&b===lastLids[1]&&joy===lastJoy)return;
 const lr=[a,b];
 for(const {out,offset,samples,side} of blinkBuffers){
   const z=lr[side]; if(z===lastLids[side]&&joy===lastJoy)continue;
   const i=z<.5?0:1,u=z*2-i,A=samples[i],B=samples[i+1],dst=out.array;
   if(joy===0||samples.length<6){
     for(let j=0;j<A.length;j++)dst[offset+j]=A[j]+(B[j]-A[j])*u;
   }else{
     const C=samples[i+3],D=samples[i+4];
     for(let j=0;j<A.length;j++){
       const base=A[j]+(B[j]-A[j])*u;
       dst[offset+j]=base+(C[j]+(D[j]-C[j])*u-base)*joy
     }
   }
   out.addUpdateRange(offset,A.length);out.needsUpdate=true
 }
 lastLids[0]=a;lastLids[1]=b;lastJoy=joy
}
`);
  r('blinkBuffers.push({out:attr,offset,samples:',"blinkBuffers.push({side:shapes[0].name.endsWith('.L')?0:1,out:attr,offset,samples:");
  r('const lastLook=[0,0,0,0,0,0,0,0];','const lastLook=new Array(11).fill(0);');
  r('for(let k=0;k<8;k++)lastLook[k]=values[k]||0','for(let k=0;k<lastLook.length;k++)lastLook[k]=values[k]||0');
  r('out.needsUpdate=true\n }\n for(let k=0;k<lastLook.length;k++)','out.addUpdateRange(offset,rest.length);out.needsUpdate=true\n }\n for(let k=0;k<lastLook.length;k++)');
  r('const smiling=expressive([4],n=>softSmile=n);',`let browLift=0,browArc=0;
 const smiling=expressive([4,8,9],n=>{softSmile=+(n===1);browLift=+(n===2);browArc=+(n===3)});
`);
  r('y=-.022+softSmile','y=-.022+browLift*.017+browArc*(.043*u-.03)+softSmile');
  r('const lipRadius=.0214;', 'const lipRadius=.022;');
  r('const lipAt=(x,q)=>mouthLine(x)+softSmile*(.0094*q*q-.00048+.0009*abs(q));','const lipAt=(x,q)=>mouthLine(x)+softSmile*(.0119*q*q-.0013+.0012*abs(q));');
  r('const col=fade(0x381627,0x83364d,.16+.57*pow(abs(v-.5)*2,2)+.22*q*q);',`const col=fade(0x311226,0x863350,.16+.42*pow(abs(v-.5)*2,2)+.22*q*q);
   col.lerp(C(0xff93ac),.77*bell((q-.05)/.68,(v-.176)/.2));`);
  r('const talk=expressive([4,5,6]', 'const talk=expressive([4,5,6]');
  r('const h=r*cos(TAU*a),x=r*sin(TAU*a)*(1-.091*h*h),y=.215*h-.007;', 'const h=r*cos(TAU*a),x=r*sin(TAU*a)*(1-.16*h*h),y=.224*h-.005;');
  r('dome(x*.109,y,.00046)','dome(x*.102,y,.00096)');
  // A relaxed blink and a smiling eye have different closure lines.
  // Sample both on the actual cornea so the lid margins never detach.
  r('let blink=0;','let blink=0,lidJoy=0;');
  r('for(const stage of [.5,1]){', 'for(const [stage,joy] of [[.5,0],[1,0],[0,1],[.5,1],[1,1]]){lidJoy=joy;');
  r('a.name=(stage===.5?', "a.name=(lidJoy?'SmileEye'+stage:'')+(stage===.5?");
  r('blink=0;\n     g.morphAttributes.position','blink=0;lidJoy=0;\n     g.morphAttributes.position');
  r('upper?1-.914*blink:.135*blink;', 'upper?1-.914*blink:.135*blink+.118*lidJoy*(1-blink)*sin(PI*u);');
  r('.00165+.007*blink', '.00165+.007*blink+.0034*lidJoy');
  r('-.049*sin(PI*u);','+(-.045+.069*lidJoy)*sin(PI*u);');
  // Shared lid and iris coordinates, with smaller exposed crescents.
  r('const inner=.086,width=.202,rx=.0546,ry=.0552;','const inner=.086,width=.208,rx=.053,ry=.0524;');
  r('let centre=.174+s*.0145,cy=-.1507','let centre=.174+s*.008,cy=-.1516');
  r('centre=.174+s*.0145+s*[0,.0147,-.0139,0,0][n];','centre=.174+s*.008+s*[0,.024,-.024,0,0][n];');
  r('cy=-.1507+[0,-.0006,0,-.008,.005][n];','cy=-.1516+[0,-.0005,0,-.0102,.0082][n];');
  r('const topProfile=[-.145,-.133,-.122,-.115,-.112,-.111,-.111,-.112,-.114,-.116,-.121];',
    'const topProfile=[-.15,-.139,-.128,-.122,-.118,-.116,-.116,-.118,-.121,-.125,-.13];');
  r('const lowProfile=[-.145,-.165,-.182,-.193,-.199,-.201,-.2,-.193,-.181,-.157,-.121];',
    'const lowProfile=[-.15,-.17,-.18,-.187,-.193,-.197,-.198,-.19,-.177,-.159,-.13];');
  // Both eyes share a pointed outer corner. Yaw and gaze determine
  // the visible wedge of sclera on the far cheek.
  r('const seam=mix(-.144,-.137,u)', 'const seam=mix(-.151,-.132,u)');
  r('const outer=.031;','const outer=.0345;');
  // Curve the flared brush stroke back to the lash root. Reparameterise
  // the lower edge before the wing, so its last quad never folds inward.
  r('const extension=-.011*k*pow(1-v,1.3)*(1-wing);','const extension=-.026*pow(u,4)*(1-blink)*pow(1-v,1.46)*(1-wing);');
  r('k=pow(u,18)*(1-blink)','k=pow(u,12)*(1-blink)');
  r('const tip=topAt(1)+.003-.014*blink;', 'const tip=topAt(1)+.005-.014*blink;');
  r('return G(x,height,d+.014*wing+.007*wing*wing)', 'return G(x,height,d+.052*wing+.03*wing*wing)');
  swap('   for(const args of [[.929,','   const tissue=(start',`
   for(const args of [[.953,.022,.009,.007,.0034],[.865,.014,.01,.008,.0028]])
     lash(...args,true);
`);
  r("tissue(.816,.999,.0013,.0037,.00181,0x42243a,'Lower_liner');",`
   tissue(.6,.999,.0007,.0065,.0022,0x522033,'Lower_liner');
  `);
  r('wing*.042*(1-.28*blink)','wing*.0475*(1-.28*blink)');
  r('.021*pow(u,.766)+.0107*h','.0205*pow(u,.73)+.011*h');
  r('0x613e54),.92*eyeRamp(.913,1.007,t)','0x664055),.86*eyeRamp(.958,1.075,t)*(.34+.66*eyeRamp(.022,.736,v))');
  r('0x1f0a1a,0x633749,.20+.394*v','0x200b1c,0x6c3c51,.094+.413*v');
  r('0xd88791),.68*exp','0xe29c9a),.55*exp');
  r('0xac99c0),.364*eyeRamp(penumbra-.03,penumbra+.026,v)+.361*v**3','0xb59cb6),.405*eyeRamp(penumbra-.015,penumbra+.035,v)+.35*v**3');
  // Paint a continuous lilac iris, a deep shadow tucked beneath the lashes
  // and a translucent lower crescent. Highlights share the corneal surface.
  swap('      const cut=.025-.282*', '      return [...dome(x,y),c]',`
      const cut=-.022-.404*(x+.048*s)**2;
      let c=fade(0x9484bd,0x463566,eyeRamp(-.09,.82,y));
      c.lerp(fade(0xd8cced,0xafa0d8,eyeRamp(-1,-.05,y)),.97*(1-eyeRamp(cut-.032,cut+.006,y)));
      c.lerp(C(0xf6e9ff),.21*bell((y+.623)/.232,(x+.065*s)/.72));
      c.lerp(C(0xffddf1),.132*bell((r-.722)/.092)*eyeRamp(.07,.57,-y));
      c.lerp(C(0x513570),.061*bell((r-.323)/.12)*eyeRamp(-.57,.15,y));
      c.lerp(C(0x28122e),.552*(1-eyeRamp(0,.23,hi-y)));
      c.lerp(C(0x241231),eyeRamp(.891,.956,r)*(.31+.671*eyeRamp(-.987,-.791,y)));
      c.lerp(C(0xf7eeff),.21*bell((x+.64*s)/.142,(y+.095)/.24));
`);
  r('y+v,.00089+.00032*(1-r*r)','y+v,.00169+.00057*(1-r*r)');
  swap('   glint(.445,.559,','   // Two successive poses',`
   glint(.476,.49,.093,.067,-.21,0xe7dffb);
   glint(.316,.453,.048,.034,-.16,0xe9e0f6);
   glint(-.452,-.48,.035,.03,.14,0xf3e7ff);
`);
  r('-.3455-.0038*t/(.88+.29*t)','-.342-.00545*t/(.91+.31*t)');
  r("tissue(.292,.716,.0001,.0033,.00155,0x352035", "tissue(.277,.77,.0001,.0024,.00155,0x936a77");
  r('0xffdfd8),.427*bell','0xffdfd8),.138*bell');
  r('k*.48*(1-v)**2','k*(upper?.43:.25)*(1-v)**2');
  r('0x884559,.76*pow','0x9a535c,.4*pow');
  r('0xb78194),front*(.245*bell','0xb78194),front*(.183*bell');
  r('0xfff6e9),front*.24*bell(x/.013,(y+.214)/.043));',`0xfff6e9),front*.24*bell(x/.013,(y+.214)/.043));
   col.lerp(C(0x793b46),front*.88*bell((x+.004+(y+.254)*.028)/.0028,(y+.254)/.0057));`);
  // A fine central break and darker corners keep the small mouth legible.
  r('.00162+.00026*bell(x/.014)+.00168*bell((abs(q)-.815)/.19)', '.00089+.0001*bell(x/.014)+.0048*bell((abs(q)-.798)/.211)');
  // Ink laid on a turned skin fold. The head of the second stroke starts
  // just inside the canthus and tracks the lid independently of the brow.
  swap("   named('Crease',animatedLid", '   // The front of the pinna', `
   const foldPath=(t,u)=>{
      const k=pow(max(.00001,sin(PI*u)),.655);
      const gap=.032+.007*k-.008*eyeRamp(.15,.91,u);
      return topAt(t)+gap-blink*(.009+.007*k)+lidJoy*.002*k;
   };
   named('Crease',animatedLid(eye,linen,91,9,(u,v)=>{
      const t=-.016+.944*u,arc=sin(PI*u),k=pow(max(.00001,arc),.567);
      const y=foldPath(t,u);
      const w=(.0022+.0079*(1-u))*k*(1-.51*blink);
      const edge=bell((v-.45)/.34);
      const c=fade(0xf4d4cc,0x8b555b,clamp(.095+.637*edge+.10*(1-u)));
      return [...G(s*(X(t)-.0027*(1-u)),y+(v-.5)*w,.0022+.001*k+blink*.008*k),c]
   },{rev:s<0,both:true}));
   named('Inner_sweep',animatedLid(eye,inkMat,56,7,(u,v)=>{
      const t=-.014+.399*u,k=pow(max(.00001,sin(PI*u)),.64);
      const h=mix(.016,.017,u)+.0033*k-.007*blink;
      const y=topAt(t)+h+(v-.5)*k*.008*(1-.57*blink);
      const c=fade(0xe2acaa,0x70404b,.81*k+.16*(1-v));
      return [...G(s*X(t),y,.0042+.003*k+.008*blink*k),c]
   },{rev:s<0,both:true}));
   // Slender brows slightly fuller toward the nose, tapering at both ends.
   named('Brow',smiling(face,linen,92,11,(u,v)=>{
      const x=s*(.069+.249*u),k=pow(max(.00001,sin(PI*u)),.562);
      const arch=.019*sin(PI*(u+.015))+.006*u-.0185*u*u;
      const mood=browLift*(.014-.004*u)+browArc*(.029*u-.018)+softSmile*.005*(1-.78*u);
      const w=.0062*k*(1.34-.84*u);
      const y=-.0225+arch+mood+w*(v-.5);
      const c=fade(0x503645,0xa57e8a,.18+.44*pow(abs(2*v-1),2)+.19*u);
      return [...G(x,y,.00188+.0018*sin(PI*v)),c]
   },{rev:s<0,both:true}));

`);
  r('.257*(1-v)+.038*sin(PI*v)', '.345*(1-v)+.062*sin(PI*v)');
  r('s===1?.0047+.0007*bell((abs(q)-.4)/.28):.0062','s===1?.0054+.001*bell((abs(q)-.4)/.28):.0077');
  r('0x311226,0x863350','0x582137,0xa64b5c');
  r('0xff93ac),.77*bell','0xffb5bb),.63*bell');
  // Preserve a little gold in the hair and glints on the knotwork.
  r("let a=groups.get(key);","let a=groups.get(key);");
  r('new Float32Array(vc*2);\n    const partID','new Float32Array(vc*2),detail=new Uint8Array(vc);\n    const partID');
  r('const chain=makeGuide(o,region),binding=fingerWeights(o);',`const chain=makeGuide(o,region),binding=fingerWeights(o);
      const tagD=o.name==='Iris_prism'?1:o.name==='Catchlight'?2:o.name==='Lip_seam'?3:(o.name==='Sculpted_face'||o.name==='Lid_fold'||o.name==='Lid_margin')?4:o.material.metalness>.23?5:o.name==='Dragon_pupil'?6:0;
      if(tagD)detail.fill(tagD,vi,vi+p.count);`);
  r("geo.setAttribute('joints',new T.BufferAttribute(joints,2));","geo.setAttribute('joints',new T.BufferAttribute(joints,2));geo.setAttribute('dye',new T.BufferAttribute(detail,1));");
  r("const celStyle={value:1};",`const celStyle={value:1};
const actorParams={value:new T.Vector4(0,0,0,0)},actorPalette={value:new T.Color(.48,.7,1.)};`);
  r('shader.uniforms.uCel=celStyle;',`shader.uniforms.uCel=celStyle;
    shader.uniforms.actorParams=actorParams;shader.uniforms.actorPalette=actorPalette;
    shader.vertexShader='attribute float dye; varying float aDye; varying vec3 texPoint;\\n'+shader.vertexShader.replace('void main() {','void main() { aDye=dye; texPoint=position;');
    shader.fragmentShader='#define PART '+region+'\\nvarying float aDye; varying vec3 texPoint; uniform vec4 actorParams; uniform vec3 actorPalette;\\n'+shader.fragmentShader;`);
  r('outgoingLight=painted;',read('player/pearl.glsl'));
  // Eliminate the original idle shader's global lean for precise rig control.
  r('vec3 sway=mix(lean,lag,carry);','skeleton=0.;vec3 sway=mix(lean,lag,carry);');
  r("p.x+=.033*wind*sin(1.29*t+.38);","p.x+=.013*wind*sin(1.29*t+.38);");
  r("p.y+=.051*wind*cos(1.97*t);","p.y+=.021*wind*cos(1.97*t);");
  r('p.applyMatrix4(poseMatrices[side?17:1]);p.project(camera);','p.applyMatrix4(poseMatrices[side?17:1]).applyMatrix4(mannequin.matrixWorld);p.project(camera);');
  r('const s=state[6].pos,w=breeze.value,t=rhythm.value;', 'const s=V(),w=0,t=rhythm.value;');
  r('const fixed=location.search.', 'const fixed=location.search.');
  r('renderer.shadowMap.enabled=true;', 'renderer.shadowMap.enabled=false;');
  r('const film=makeFilm(renderer);',`const film=makeFilm(renderer);
for(const child of mannequin.children)if(child.userData.region===0)child.visible=false;`);
  if(!flag('--original-fabric')&&require('node:fs').existsSync('player/fabric.cjs'))s=require('./fabric.cjs')(s,{sub,snip,read});
  return s;
}
