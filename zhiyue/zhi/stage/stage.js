// 镜海潮生 · moon observatory. All assets are generated in memory.
const moonStage=(()=>{
 const root=new T.Group();root.name='Mirror Sea';scene.add(root);
 const PI=Math.PI,TWO=PI*2,s=Math.sin,c=Math.cos,cl=x=>Math.max(0,Math.min(1,x));
 const ramp=(a,b,x)=>{let u=cl((x-a)/(b-a));return u*u*(3-2*u)};
 let seed=15349;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const rv=(a,b)=>a+(b-a)*rnd();
 const fm=(x,n)=>x-n*Math.floor(x/n);
 const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const un=v=>({value:v});
 const U={uClock:un(new T.Vector4()),uMode:un(new T.Vector4()),uHero:un(v3()),uOpts:un(new T.Vector4()),uLens:un(new T.Vector4()),uStepA:un(new T.Vector4()),uStepB:un(new T.Vector4())};
 U.uCue=un(new T.Vector4());
 const MAP=512;
 const raw=new Uint8Array(MAP*MAP*4);
 for(let i=0;i<raw.length;i++)raw[i]=rnd()*256;
 const tx=new T.DataTexture(raw,MAP,MAP,T.RGBAFormat,T.UnsignedByteType);
 tx.magFilter=tx.minFilter=T.LinearFilter;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.needsUpdate=true;U.uNoise=un(tx);
 // Three-channel panoramic silhouettes. R = ridge, G = floating structures, B = window light.
 function panorama(){
   const W=8192,H=896;
   const canvas=document.createElement('canvas');
   const mobile=Math.min(innerWidth,innerHeight)<582&&devicePixelRatio>1.5;
   const scale=Math.min(1,renderer.capabilities.maxTextureSize/W,mobile?.5:1);
   canvas.width=W*scale;canvas.height=H*scale;
   const g=canvas.getContext('2d',{alpha:false});g.scale(scale,scale);
   g.fillStyle='black';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';
   const xx=a=>(.5+a/TWO)*W, yy=y=>H*(.69-y/.67);
   const poly=(f,...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.closePath();g.fillStyle=f;g.fill()};
   const line=(f,w,...p)=>{g.lineWidth=w;g.strokeStyle=f;g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.stroke()};
   const circle=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TWO);g.fill()};
   const stone='#005700',dark='#008900',edge='#002123',lamp='#0000b5';
   // A painted range with individually ridged peaks and chisel-shaped rock faces.
   for(let layer=0;layer<3;layer++){
     const n=layer*26+78;
     for(let i=0;i<n;i++){
       const X=i*W/n+rv(-35,35),A=(X/W-.5)*TWO;
       const Y=yy((.08-.023*layer+rv(.005,.041)+.035*c(12*A)+.017*c(32*A))*(1-.48*Math.exp(-((A/.19)**2))));
       const w=rv(65,163),raw=[];
       let base=Y+rv(67,144);
       for(let j=-55;j<=55;j++){
         let f=j/55;
         let a=c(f*3.89+.3)*.11+.07*s(6*f)+.041*c(15*f+.47*i);
         let y=Y+(base-Y)*(1+a-Math.pow(1-Math.abs(f),.35+.5*rnd()*.04)*(.87+.055*s(29*f)+.018*s(61*f)+rv(-.019,.019)));
         raw.push(w*f+rv(-1.1,1.1)+1.7*s(.71*f),y);
       }
       for(const off of (X<w?[X,X+W]:X>W-w?[X,X-W]:[X])){
         g.save();g.translate(off,0);
         const h=layer===0?22:layer===1?34:53;
         poly('rgb('+h+',0,0)',...raw,w,H,-w,H);g.restore()
       }
     }
   }
   function pine(x,y,h,tilt){
     line(dark,.041*h,x,y,x+tilt*.4,y-h*.66,x+tilt,y-h);
     for(let i=1;i<=9;i++){
       const a=i/11,b=h*a*.28*rv(.68,1.14),X=x+(1-a)*tilt,Y=y-(1-a)*h;
       poly(stone,X-b,Y,X-.65*b,Y-h*.029,X-.44*b,Y-.03*h,X,Y-h*.236,X+.43*b,Y-h*.04,X+b,Y-.013*h,X+.2*b,Y+.015*h);
     }
   }
   function hall(x,y,w,floors){
     let m=w,Z=y;
     for(let floor=0;floor<floors;floor++){
       const h=m*(floor?.31:.385),e=.86*m;
       poly(stone,x-.52*m,Z,x+.52*m,Z,x+.48*m,Z-h,x-.48*m,Z-h);
       line(dark,m*.038,x-.54*m,Z-h*.04,x+.54*m,Z-h*.04);
       for(let j=-3;j<=3;j++){
         line(edge,.024*m,x+j*.171*m,Z,x+j*.165*m,Z-h*.93);
         if(rnd()>.24){
           const r=m*.064;
           g.fillStyle=lamp;g.fillRect(x+(j-.38)*m*.15-r*.5,Z-h*.823,r,h*rv(.324,.608));
         }
       }
       const r=Z-h*.93;
       // Long eave, lifted corners, upturned ridge and luminous cornice.
       g.beginPath();g.moveTo(x-e,r-m*.145);g.quadraticCurveTo(x-e*.5,r+.015*m,x,r-.338*m);
       g.quadraticCurveTo(x+e*.53,r+.012*m,x+e,r-.145*m);
       g.quadraticCurveTo(x+.64*m,r+.03*m,x,r+.02*m);
       g.quadraticCurveTo(x-.65*m,r+.03*m,x-e,r-.145*m);
       g.fillStyle=dark;g.fill();g.strokeStyle=edge;g.lineWidth=m*.009;g.stroke();
       for(const k of [-1,1]){
         line(stone,.024*m,x+k*.53*m,r-.031*m,x+k*.88*m,r-.139*m,x+k*.907*m,r-.187*m);
         line(dark,.018*m,x+k*e*.88,r-.09*m,x+k*e*.88,r+.015*m);
         circle(x+k*e*.88,r+.027*m,m*.027,lamp);
       }
       for(let j=-5;j<=5;j++)line('#001000',.009*m,x,r-m*.31,x+j*.109*m,r-.048*m*(j*j/29));
       m*=.876;Z=r-.179*m;
     }
     line(dark,.035*m,x,Z,x,Z-.513*m);
     for(let j=0;j<4;j++)circle(x,Z-(.18+j*.09)*m,m*(.054-j*.009),j===3?lamp:dark);
   }
   function coast(a,elev,w,h,n=0){
      const x=xx(a),y=yy(elev),b=w*.51;
      for(let j=0;j<26;j++){
        const s=rv(-1,1),dx=x+s*b,dy=(.4+.6*c(2*s))*h*rv(.56,1.24),r=w*rv(.021,.076),top=y+Math.abs(s)*h*.17;
        poly('#003000',dx-r,top+6,dx+r,top-1,dx+.32*r,top+.73*dy,dx+.08*r,top+.8*dy,dx-.31*r,top+dy);
        if(rnd()>.63)line('#000028',.77,dx-r,top,dx+.3*r,top+.97*dy);
      }
      poly(stone,x-b*1.08,y+19,x-b*.73,y+1,x-b*.37,y-3,x+b*.59,y+2,x+b,y+8,x+b*.62,y+25,x,y+53,x-b*.84,y+29);
      for(let j=0;j<24;j++){
        let t=rv(-1,1);
        const px=x+b*t;
        if(Math.abs(t)>.27||!n)pine(px,y+11*Math.abs(t),rv(10,34)*(n?1:.76),rv(-6,6));
        if(rnd()<.2)circle(px,y+3,rv(.52,1.3),lamp);
      }
      if(n>0){
        const u=w*.193;
        hall(x,y,u,n);
        for(let k of [-1,1])hall(x+k*w*.262,y+3,u*rv(.58,.79),Math.max(1,n-3));
      }
   }
   coast(-.261,.056,169,110,5);coast(-.383,.11,132,59,3);coast(-.486,.072,108,55,0);
   coast(.272,.007,159,72,3);coast(.386,.072,214,96,5);coast(.57,.112,96,61,2);
   for(let i=0;i<23;i++){
      let a=.72+i*.21;if(a>PI-.11)a-=TWO-.12;
      coast(a,rv(.006,.149),rv(95,227),rv(67,142),i%4===1?0:2+i%5)
   }
   for(let j=0;j<90;j++){
     const x=j*W/90,y=yy(rv(-.045,.009));
     if(rnd()<.81)hall(x,y,rv(11,26),j%4?1:3);
     for(let i=0;i<8;i++)circle(x+rv(-54,54),y+rv(-6,21),rv(.57,1.85),lamp);
   }
   const tex=new T.CanvasTexture(canvas);
   tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
   return tex
 }
 U.uRidge=un(panorama());
 const common=`
 uniform vec4 uClock,uMode,uOpts,uLens,uCue;
 uniform vec3 uHero;
 uniform sampler2D uNoise;
 const float PI=3.14159265359;
 const float TAU=6.28318530718;
 float ss(float a,float b,float x){float r=clamp((x-a)/(b-a),0.,1.);return r*r*(3.-2.*r);}
 float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.0817,.1486));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float noise(vec2 p){vec2 f=fract(p);return texture2D(uNoise,(floor(p)+.5+f*f*(3.-2.*f))/512.).r;}
 float octave(vec2 p){
   mat2 k=mat2(1.741,.989,-.989,1.741);
   float n=.5*noise(p);
   p=k*p+9.3;n+=.255*noise(p);
   p=k*p+3.1;n+=.137*noise(p);
   p=k*p-17.2;n+=.067*noise(p);
   return n;
 }
 vec3 tint(vec3 sky,vec3 turquoise,vec3 pink,vec3 sun){return sky*uMode.x+turquoise*uMode.y+pink*uMode.z+sun*uMode.w;}
 vec3 flash(){return tint(vec3(.21,.61,1.),vec3(.17,1.,.822),vec3(1.,.396,.525),vec3(1.,.723,.362));}
 vec3 gold(){return vec3(1.,.562,.172);}
 `;
 const horizon=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:U,depthWrite:false,depthTest:true,
   vertexShader:`
    varying vec3 vDir;
    void main(){
      vec2 xy=position.xy+projectionMatrix[2].xy;
      vDir=vec3(xy.x/projectionMatrix[0][0],xy.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,.999999,1.);
    }`,
   fragmentShader:common+`
    varying vec3 vDir;
    uniform sampler2D uRidge,uMirror;
    uniform float uRefl;
    uniform vec4 uStepA,uStepB;
    float wave(vec2 p,vec4 foot){
       float d=length(p-foot.xy),r=foot.z;
       float q=(d-r*2.5);
       return exp(-24.*abs(q))*(.4+.6*cos(19.*q))*ss(1.,.19,r)*ss(.0,.068,r)*foot.w;
    }
    vec3 sky(vec3 d,float time,float lateral){
      float up=d.y;
      float u=atan(d.x+.0000001,-d.z);
      float a=u+.002*lateral;
      float alt=clamp(up+.048,-.2,1.);
      vec3 zenith=tint(vec3(.002,.006,.041),vec3(.002,.027,.087),vec3(.043,.009,.082),vec3(.042,.077,.23));
      vec3 mid=tint(vec3(.024,.072,.245),vec3(.008,.163,.212),vec3(.171,.048,.227),vec3(.331,.17,.26));
      vec3 rim=tint(vec3(.259,.334,.76),vec3(.22,.614,.609),vec3(.777,.232,.42),vec3(.96,.527,.294));
      vec3 col=mix(zenith,mid,exp(-7.*max(0.,alt-.03)));
      col=mix(col,rim,.86*exp(-21.*abs(alt-.055)));
      vec2 tangent=vec2(d.x*.75-d.z*.446+up*.08,d.z*.73+d.x*.56);
      vec2 p=tangent*vec2(5.65,9.5)/(.252+abs(up-.041)*.48);
      p.y+=up*16.;
      float cloud=octave(p+vec2(-time*.076,time*.019));
      float cirrus=octave(p*vec2(.61,2.19)+cloud*.89-time*.029);
      float medium=.58*cloud+.42*cirrus;
      vec3 streak=mix(mid,rim,ss(.45,.73,medium));
      col=mix(col,streak,ss(.33,.745,medium)*(.53+.12*sin(.52*time)));
      // Diaphanous ribbons of boreal light.
      float aurora=0.;
      for(int j=0;j<2;j++){
        float z=float(j),x=u*6.+time*.087+z*.924;
        float h=up-(.156+.064*sin(x)+.027*sin(x*(16./6.)-.85*time*.19)+z*.073);
        float width=.093+.033*sin(6.*x+.3*time);
        float n=noise(vec2((2560./(6.*TAU))*x+time,z+time*.11));
        aurora+=ss(-.024,.017,h)*exp(-abs(h)/width)*(.25+.38*n+.43*cloud);
      }
      col+=flash()*aurora*( .093+.089*uClock.w+.103*uMode.y)*ss(.945,.6,up);
      // Sparse constellations with a few distinct glinting crosses.
      vec3 stars=vec3(0.);
      for(int j=0;j<2;j++){
        float n=j==0?308.:862.;
        vec2 p=vec2(a,asin(clamp(up,-1.,1.)))*(n/TAU);
        vec2 tile=vec2(mod(floor(p.x),n),floor(p.y)),u=fract(p);
        float m=hash(tile);
        vec2 q=u-.13-.74*vec2(hash(tile+36.1),hash(tile+.852));
        float rad=length(q);
        float amp=.48+.28*cos(time*(1.7+3.*m)+m*2346.);
        float shine=(.4+3.*m)*ss(.55,.997,m)*amp;
        float f=exp(-rad*52.)+.098*exp(-rad*14.);
        if(j==0 && m>.961) f+=exp(-sqrt(abs(q.x*q.y))*66.-rad*11.)*.76;
        stars+=f*shine*mix(vec3(.36,.573,1.),vec3(1.,.748,.456),hash(tile+9.38));
      }
      col+=stars*ss(-.01,.13,up)*(1.-uMode.w*.77);
      // Off-axis full moon, chased with a brass astronomical dial.
      // Reserve space for the moon on tall screens as well as in the theatrical cut.
      float portrait=ss(1.29,.65,uLens.w);
      float placement=clamp(.108*uLens.w-.0275,.018,.151);
      vec3 lunar=normalize(vec3(placement,.094+portrait*.021+.009*sin(.07854*time),-1.));
      vec2 m=vec2(dot(d,normalize(cross(lunar,vec3(0.,1.,0.)))),dot(d,normalize(cross(normalize(cross(lunar,vec3(0.,1.,0.))),lunar))));
      float D=length(d-lunar);
      float r=D/clamp(.038*uLens.w,.018,.051);
      float ang=atan(m.y,m.x);
      float glow=exp(-2.08*max(r-.91,0.));
      vec3 shine=mix(vec3(.413,.551,1.),vec3(1.,.595,.193),uMode.w);
      col+=shine*(.32*glow+.21*exp(-.734*r));
      float tick=pow(max(.0,cos((ang+time*.021)*48.)),13.);
      float dial=(exp(-112.*abs(r-1.257))+.51*exp(-127.*abs(r-1.32))+.32*exp(-142.*abs(r-1.612)));
      dial+=ss(.051,0.,abs(r-1.2))*tick;
      col+=vec3(.933,.57,.244)*dial*(.61+.17*cos(ang*4.+time*.312));
      float moon=ss(1.009,.994,r);
      if(moon>.0){
       float maria=octave(m*95.+36.);
       vec3 disc=mix(vec3(.655,.761,1.),vec3(1.,.895,.707),.43+.51*uMode.w);
       disc*=.84+.16*ss(.28,.48,maria)+.19*(1.-min(r,1.));
       col=mix(col,disc*1.26,moon);
      }
      float strand=ss(.533,.725,cirrus)*ss(.4,.64,cloud);
      col=mix(col,rim,strand*(.38+.21*moon));
      // Luminous valley. The nearest ridge shifts laterally as the camera orbits.
      vec2 uv=vec2((u+lateral*.015)/TAU+.5,.31+up/.67);
      vec3 P=texture2D(uRidge,uv).rgb;
      float coast=ss(.319,.119,up)*ss(-.073,-.028,up);
      float fog=octave(vec2(d.x*12.+time*.083-d.z*7.,up*36.-.095*time)+.17*cloud);
      float coverage=ss(.51,.67,fog);
      vec3 away=mix(zenith*1.47,mid,.226+.63*exp(-abs(up)*17.));
      col=mix(col,away,clamp(P.r*1.73,.0,.82)*coast);
      col=mix(col,mix(mid*1.31,rim,.455),coverage*coast*ss(.163,.074,up)*.64);
      float palace=clamp(P.g*2.58,0.,1.)*coast;
      vec3 roof=mix(zenith*.66,mid*.81,.19+.44*ss(.15,-.012,up));
      col=mix(col,roof,palace);
      float lum=textureLod(uRidge,uv,3.).b+.56*textureLod(uRidge,uv,4.2).b;
      col+=vec3(1.,.36,.081)*lum*coast*.83;
      col+=gold()*P.b*2.64*coast*(.89+.11*cos(time*1.92+u*11.));
      float curtain=ss(.078,-.021,abs(up-.018+.042*(fog-.46)))*(.53+.65*ss(.23,.74,fog));
      col=mix(col,mix(mid,rim,.494+coverage*.31),curtain*.727);
      return col*vec3(.828,.887,1.006);
    }
    float band(float d,float k){
      float aa=max(.002,fwidth(d)*.8);
      return ss(k+aa,max(0.,k-aa),abs(d));
    }
    void main(){
      vec3 ray=normalize(vDir);
      float t=uClock.x;
      vec3 d=ray;
      float eye=max(.02,cameraPosition.y+.042);
      float dist=eye/max(.0002,-ray.y);
      vec3 wp=cameraPosition+dist*ray;
      float water=ss(.0005,.015,-ray.y)*ss(487.,102.,dist);
      vec2 p=wp.xz,randomDu=vec2(0.);
      if(water>.0){
         vec2 q=p*vec2(.81,2.18)+vec2(-.158,.091)*t;
         vec3 rn=texture2D(uNoise,fract((floor(q)+.5+smoothstep(.0,1.,fract(q)))/512.)).rgb-.5;
         vec3 rp=texture2D(uNoise,fract((p*vec2(.989,4.75)+vec2(.18,.161)*t)/512.)).rgb-.5;
         randomDu=rn.rg+.219*rp.gb;
         d=normalize(vec3(ray.x+randomDu.x*.012*water,mix(ray.y,abs(ray.y)+randomDu.y*.028,water),ray.z));
      }
      float side=dot(cameraPosition.xz,normalize(vec2(-d.z,d.x+.0000001)))*.185;
      vec3 col=sky(d,t,side);
      float seaMist=exp(-abs(ray.y+.027)*32.);
      col+=flash()*.06*seaMist;
      if(water>.001){
        float r=length(p),a=atan(p.y,p.x);
        float breath=.5+.5*cos(uClock.y*TAU);
        vec3 self=vec3(.003,.018,.067)+flash()*.026;
        vec3 floorC=mix(self,col,clamp(.68-.7*abs(ray.y),.18,.68));
        float R=6.22;
        float g=abs(r-R);
        float design=1.38*band(g,.022)+.41*band(g-.126,.008);
        design+=band(r-5.73,.011)*.43;
        float hz=sin(12.*a+.06*t);
        design+=band(r-5.886-.13*hz,.013)*.43*ss(.89,.576,abs(hz));
        float petals=abs(cos(6.*a+.06*t));
        float progress=ss(3.32,5.9,r);
        design+=.45*band(r-3.41-1.847*pow(petals,.39),.01)*progress;
        design+=.25*band(r-3.63-1.48*pow(petals,.39),.009)*progress;
        float pulse=fract(t*.253+.17);
        float rip=exp(-7.*abs(r-7.*pulse))*sin(pulse*PI);
        float goldMark=ss(.029,.0,abs(cos(48.*a+.13*t)))*ss(.075,.035,abs(r-6.017));
        floorC+=mix(flash(),gold(),.37)*(design*.47+exp(-g*6.41)*.104+rip*.087+goldMark*.91);
        if(uRefl>.01){
          vec2 rp=gl_FragCoord.xy/uLens.xy;
          rp.y=1.-rp.y;
          vec2 p1=rp+vec2(.005,.012)*randomDu;
          float acc=ss(.0,.023,min(p1.x,1.-p1.x))*ss(.0,.023,min(p1.y,1.-p1.y));
          vec4 refl=texture2D(uMirror,p1)*.57+texture2D(uMirror,p1+vec2(.0007,.0015))*.27+texture2D(uMirror,p1-vec2(.001,.0019))*.16;
          float blend=uRefl*acc*ss(6.4,1.37,length(p-uHero.xz))*(.76-.4*abs(ray.y));
          floorC*=1.-blend*refl.a;
          floorC+=refl.rgb*(flash()*.34+vec3(.32,.34,.42))*blend;
        }
        float heart=fract(uClock.y*.25);
        float ring=abs(length(p-uHero.xz)-6.88*pow(heart,.75));
        floorC+=flash()*(.081*exp(-12.*ring)+.049*exp(-39.*abs(ring-.22)))*sin(heart*PI)*uOpts.z;
        floorC+=flash()*(wave(p,uStepA)+wave(p,uStepB))*.95;
        float ankle=length(p-uHero.xz);
        floorC*=1.-.435*exp(-2.8*ankle*ankle);
        floorC+=flash()*(.09+.02*breath)*exp(-.29*ankle*ankle)*ss(.25,1.,ankle);
        floorC+=gold()*exp(-g*44.)*(.31+.146*breath);
        floorC+=.013*(randomDu.x+.3)*vec3(.13,.37,.87);
        float shine=noise(vec2(p.x*2.8+t*.725,p.y*5.82+t*.49)+randomDu*3.);
        float scint=ss(.693,.95,shine)*ss(24.,7.,r)*(.383+.617*ss(.95,.47,abs(ray.y)));
        floorC+=flash()*(scint*.075+.093*seaMist);
        floorC+=gold()*scint*.142*ss(.8,.16,abs(p.x-4.)/11.);
        col=mix(col,floorC,water);
      }
      float k=uOpts.w;
      vec2 uv=gl_FragCoord.xy/max(uLens.xy,vec2(1.));
      // The rest before the final water dance is the one deliberately quiet sky.
      float quiet=uCue.x;
      vec3 mist=mix(vec3(.025,.09,.272),vec3(.484,.76,1.),ss(-.06,.093,ray.y));
      col=mix(col,mist,.622*quiet);
      col+=uCue.y*(.074+.086*seaMist)*mix(flash(),vec3(1.,.89,.63),.484);
      col*=1.-.336*dot(uv-.5,uv-.5);
      if(k>.0)col=mix(col,vec3(.009,.013,.035)+flash()*(.033+.051*exp(-4.*dot(uv-.5,uv-.5))),k);
      gl_FragColor=vec4(col+vec3((hash(gl_FragCoord.xy)-.5)*.0015),1.);
    }`
 }));
 horizon.name='Moon vault';horizon.frustumCulled=false;horizon.renderOrder=-10000;root.add(horizon);
 const sz=new T.Vector2();
 const pal={moon:[1,0,0,0],tide:[0,1,0,0],bloom:[0,0,1,0],dawn:[0,0,0,1],void:[1,0,0,0]};
 let on=true;
 function enable(x){on=!!x;root.visible=on;bg.visible=!on}
 enable(true);
 function tick(opt={}){
   if(!on)return;
   let {time=0,beat=time*2,phase='auto',quality=1,energy=.58,root:r,hands,feet,burst=0,trails=.4,motion=1}=opt;
   if(Array.isArray(r))U.uHero.value.set(r[0],r[1],r[2]);else U.uHero.value.copy(mannequin.position);
   const modes=['moon','tide','bloom','tide','dawn'];
   renderer.getDrawingBufferSize(sz);U.uLens.value.set(sz.x,sz.y,camera.fov,camera.aspect);
   let q=fm(time,80)/16,i=Math.floor(q),m=pal[phase];
   if(m)U.uMode.value.set(...m);else{
     let a=pal[modes[i]],b=pal[modes[(i+1)%5]],w=ramp(.82,1,q-i);
     const bridge=(i===1||i===2?.431:i===3?.277:0)*Math.sin(w*PI);
     U.uMode.value.set(...a.map((v,j)=>(v+(b[j]-v)*w)*(1-bridge)+(j===0?bridge:0)));
   }
   const u=fm(time,80),auto=phase==='auto'?motion:0;
   const pause=auto*ramp(45.91,46.78,u)*(1-ramp(47.33,48.026,u));
   const light=k=>ramp(k-.15,k+.053,u)*(1-ramp(k+.085,k+.615,u));
   const swell=auto*Math.max(.62*light(16),light(32),light(48),.77*light(64),.54*light(76));
   U.uCue.value.set(pause,swell,0,0);
   U.uClock.value.set(time,beat,quality,energy);U.uOpts.value.set(burst,trails,motion,phase==='void'?1:0);
   for(let j=0;j<2;j++){
     let f=feet?.[j]||[(r?.[0]||0)+(j?-.26:.26),.02,r?.[2]||0];
     const dest=j?U.uStepB.value:U.uStepA.value;
     dest.set(f[0]??f.x,f[2]??f.z,fm(beat*.5+j*.5,1),cl(1.14-(f[1]??f.y)*2.34));
   }
   extraTick(opt)
 }
  // Amber lanterns, floating blossoms and little fragments of starlight occupy real depth.
 // All billboards share a single dynamic shader and batch.
 const fieldMaterial=new T.ShaderMaterial({uniforms:U,depthTest:true,depthWrite:false,transparent:true,
   vertexShader:`
     attribute vec4 params;
     attribute vec4 phase;
     uniform vec4 uClock,uMode,uOpts,uCue;
     uniform vec3 uHero;
     varying vec2 co;
     varying vec4 marker;
     varying float amber;
     varying float dust;
     void main(){
       float k=phase.x,r=phase.y,a=phase.z,frame=uClock.x;
       float t=frame*(.55+.45*uOpts.z);
       float id=params.w;
       vec3 pos=params.xyz;
       float alpha=1.;
       float mode=phase.w;
       float tilt=0.;
       float turn=1.;
       float yFlip=step(2.5,mode);
       mode-=3.*yFlip;
       if(mode<.5){
         float f=fract(pos.y+t*(.00625+.00625*floor(r*3.)));
         float arc=pos.x+.032*sin(t*.31+k*23.)+.028*cos(f*6.283);
         float rad=pos.z+.76*sin(t*.39+29.*r);
         pos=vec3(rad*cos(arc),.066+17.*f*f,rad*sin(arc));
         alpha=smoothstep(.04,.15,f)*(1.-smoothstep(.85,.996,f));
         tilt=.11*cos(t*.76+16.*r);
       }else if(mode<1.5){
         pos.x+=1.63*sin(t*.312+pos.z+4.*r);
         pos.y=mod(pos.y-t*(.38+.24*a)+.26*sin(t+pos.x),10.);
         pos.z+=.83*sin(t*.47+9.*k)+.52*sin(pos.y*.46+pos.x);
         alpha=.885*smoothstep(.146,.62,pos.y)*(1.-smoothstep(9.,9.9,pos.y));
         tilt=pos.x*.48+t*(1.89+1.48*a)+r*24.;
         turn=.18+.82*abs(sin(t*2.22+14.*a));
       }else{
         pos.x+=.8*sin(.86*t+pos.y)+1.67*cos(.52*t+pos.z);
         pos.y=mod(pos.y+.35*t+.39*sin(pos.x+t),12.);
         pos.z+=1.77*sin(.37*t+pos.x);
         alpha=.54*(1.+cos((1.9+a)*t+r*151.))*smoothstep(.0,.15,pos.y);
       }
       float nearY=pos.y;
       if(yFlip>.5)pos.y=-pos.y-.084;
       vec3 view=(viewMatrix*vec4(pos,1.)).xyz;
       vec3 root=(viewMatrix*vec4(uHero+vec3(0.,4.8,0.),1.)).xyz;
       float dist=-view.z;
       float inFront=smoothstep(-.12,.43,view.z-root.z);
       // Keep foreground petals out of close facial portraits.
       vec3 brow=(viewMatrix*vec4(uHero+vec3(0.,6.32,.13),1.)).xyz;
       vec2 df=view.xy*max(.2,-brow.z)/max(.2,dist)-brow.xy;
       alpha*=mix(1.,smoothstep(.71,1.19,length(df*vec2(1.,.89))),smoothstep(-.56,-.24,view.z-brow.z));
       float safety=length((view.xy/max(.2,dist)-root.xy/max(.2,-root.z))*vec2(.96,.79));
       alpha*=1.-inFront*(1.-smoothstep(.067,.178,safety));
       alpha*=smoothstep(1.9,7.82,dist)*(1.-uOpts.w)*(1.-.888*uCue.x); if(mode<.5)alpha*=1.-smoothstep(-.08,3.14,view.z-root.z);
       alpha*=1.-smoothstep(30.,68.,dist)*.803;
       alpha*=mix(1.,.36-.17*smoothstep(1.,9.,nearY),yFlip);
       vec2 q=position.xy*2.;
       vec2 axis=q;
       axis.y*=turn;
       float spread=1.;
       if(mode<.5){
         spread=6.;
         axis.y*=1.24;
       } else if(mode>1.5){spread=12.;}
       if(yFlip>.5)axis.y*=-1.;
       vec2 orient=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*axis;
       view.xy+=orient*id*spread;
       co=q;marker=vec4(mode,k,alpha,yFlip);
       amber=a;dust=r;
       gl_Position=projectionMatrix*vec4(view,1.);
     }`,
   fragmentShader:common+`
     varying vec2 co;
     varying vec4 marker;
     varying float amber;
     varying float dust;
     void main(){
        float mode=marker.x,k=marker.y;
        float turn=marker.w;
        vec2 p=co;
        if(turn>.5)p.x+=.158*texture2D(uNoise,gl_FragCoord.xy*vec2(.0056,.182)+uClock.x*.037).r-.079;
        float d=length(p);
        float power=marker.z;
        if(power<.008||d>1.04)discard;
        float a=0.;vec3 col=vec3(0.);
        if(mode<.5){
           vec2 v=p*6.;
           float body=ss(.81,.733,abs(v.x)+.17*v.y*v.y)*ss(1.,.84,abs(v.y));
           float wood=ss(.71,.633,abs(v.x))*ss(.117,.03,abs(abs(v.y)-.852));
           float light=1.-ss(.33,.835,length(v-vec2(0.,-.13)));
           float ring=ss(.72,.619,abs(v.x))*ss(.075,.0,abs(v.y-.854));
           float line=ss(.043,.025,abs(v.x))*ss(1.92,1.63,-v.y)*ss(.988,.819,v.y);
           float bead=ss(.158,.079,length(v-vec2(0.,-1.43)));
           vec3 hot=vec3(1.,.197,.033);
           vec3 yellow=vec3(1.,.87,.404);
           vec3 paper=mix(hot,yellow,light);
           float rad=.46*exp(-4.68*d)+.61*exp(-10.*d);
           a=max(rad,max(max(body,wood),max(line*.62,bead)));
           col=mix(vec3(1.,.22,.033),paper,body);
           col=mix(col,vec3(.158,.035,.014),wood*.76);
           col+=gold()*ring*.34;
           col+=vec3(1.,.84,.42)*(rad*.34+bead);
           col*=.639+.14*cos(uClock.x*3.+k*31.)+.239*uClock.w;
        }else if(mode<1.5){
           float v=dot(p,p*vec2(1.,2.4));
           float edge=ss(1.,.83,v);
           float dent=ss(.133,.041,abs(p.y-.024))*ss(.595,.856,p.x);
           a=edge*(1.-dent);
           vec3 shell=mix(vec3(1.,.846,.736),vec3(.774,.778,1.),k);
           shell=mix(shell,vec3(1.,.29,.511),.38*uMode.z);
           col=shell*(.863+.177*ss(.412,-.19,p.y))+.31*ss(.035,.0,abs(p.y-.13*p.x));
           col*=.68+uClock.w*.28;
        }else{
           float fl=ss(.803,.307,d);
           a=(exp(-d*7.81)*.54+exp(-d*26.)*1.76+exp(-sqrt(abs(p.x*p.y))*39.)*fl*1.18);
           col=mix(vec3(.38,.907,1.),vec3(1.,.587,.184),ss(.36,.92,k));
           col+=vec3(.46,.47,.452)*ss(.104,.0,d);
        }
        if(a<.003)discard;
        gl_FragColor=vec4(col,clamp(a*power,0.,1.));
     }`
 });
 const ig=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 const field0=[],field1=[];
 function speck(x,y,z,w,k,r,a,i){
   field0.push(x,y,z,w);field1.push(k,r,a,i)
 }
 for(let j=0;j<3;j++){
  // Group in tiers so draw count can drop on compact devices.
  for(let i=0;i<94;i++){
    const a=rv(0,TWO),r=rv(10.13,43.),u=rnd(),y=rnd(),n=rv(.047,.14),f=rnd(),g=rnd();
    speck(a,y,r,n,u,f,g,0);speck(a,y,r,n,u,f,g,3)
  }
  for(let i=0;i<127;i++)speck(rv(-13.5,13.5),rv(0,10),rv(-13.5,13.5),rv(.016,.063),rnd(),rnd(),rnd(),1);
  for(let i=0;i<327;i++)speck(rv(-22.,22.),rv(0,12),rv(-22.,22.),rv(.006,.033),rnd(),rnd(),rnd(),2);
 }
 ig.setAttribute('params',new T.InstancedBufferAttribute(new Float32Array(field0),4));
 ig.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(field1),4));
 ig.instanceCount=field0.length/4;
 const field=new T.Mesh(ig,fieldMaterial);field.frustumCulled=false;field.renderOrder=12;field.name='Festival lanterns and petals';root.add(field);

 // Water: the actor's real pose reflected by a mirrored frustum. This draw never contains
 // sky, floor, postprocessing, or the UI. Cull entirely when no reflected part is on screen.
 const mirrorRt=new T.WebGLRenderTarget(288,164,{depthBuffer:true,stencilBuffer:false});
 const mirrorCam=new T.PerspectiveCamera();
 const mirLoc=v3(),mirAspect=new T.Vector2();
 const layer=27,crown=26,hair=25,wings=24;
 // Conservative spheres for the small hair ornaments, fringe and wing groups.
 // The front view always keeps them. In a knee-high reflection none of their
 // vertices reach the water, so the rig can omit a million skinned triangles.
 const mirrorFrustum=new T.Frustum(),clipMx=new T.Matrix4(),envelope=new T.Sphere();
 const switches=[];
 mannequin.traverse(m=>{
   if(!m.isMesh)return;
   const r=m.userData.region,g=m.geometry;
   let target=layer;
   if(r===6&&!g.boundingBox)g.computeBoundingBox();
   if(r===1||(r===6&&g.boundingBox.min.y>5.16))target=crown;
   if(r===2)target=hair;
   if(r===7)target=wings;
   m.layers.enable(target);
   const flag=m.material?.uniforms?.mirrorActor;
   if(flag&&!switches.includes(flag))switches.push(flag);
 });
 mirrorCam.layers.set(layer);
 for(const light of scene.children)if(light.isLight)light.layers.enable(layer);
 U.uMirror=un(mirrorRt.texture);U.uRefl=un(0);
 const oldRender=film.render.bind(film);
 function captureMirror(){
    U.uRefl.value=0;
    const quality=U.uClock.value.z;
    if(!on||U.uOpts.value.w>.5||quality<.5||camera.position.y<.05)return;
    camera.updateMatrixWorld();
    mirLoc.copy(U.uHero.value);mirLoc.y=-.084;
    mirLoc.project(camera);
    if(mirLoc.y<-1.302||mirLoc.y>2.485||Math.abs(mirLoc.x)>1.39)return;
    const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),bkg=scene.background;
    renderer.getDrawingBufferSize(mirAspect);
    const f=quality>1?.41:.289;
    const H=Math.max(92,Math.min(636,Math.ceil(mirAspect.y*f)));
    const W=Math.ceil(H*camera.aspect);
    if(mirrorRt.width!==W||mirrorRt.height!==H)mirrorRt.setSize(W,H);
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCam.projectionMatrix.elements[9]*=-1;
    mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
    mirrorCam.position.copy(camera.position);
    mirrorCam.position.y=-.084-camera.position.y;
    mirrorCam.quaternion.copy(camera.quaternion);
    mirrorCam.quaternion.x*=-1;mirrorCam.quaternion.z*=-1;
    mirrorCam.updateMatrixWorld();
    mirrorCam.layers.set(layer);
    if(typeof Rigs!=='undefined'&&Rigs.center){
      mirrorFrustum.setFromProjectionMatrix(clipMx.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse));
      const contains=(group,pt,r)=>{
         envelope.center.copy(pt);envelope.radius=r;
         if(mirrorFrustum.intersectsSphere(envelope))mirrorCam.layers.enable(group)
      };
      const head=Rigs.center('face');
      contains(crown,head,2.218);contains(hair,head,4.331);contains(wings,Rigs.center('bust'),3.375)
    }else{
      mirrorCam.layers.enable(crown);mirrorCam.layers.enable(hair);mirrorCam.layers.enable(wings)
    }
    scene.background=null;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(mirrorRt);
    for(const flag of switches)flag.value=true;
    try{renderer.render(scene,mirrorCam)}finally{
      for(const flag of switches)flag.value=false;
      renderer.setRenderTarget(prior);renderer.setClearAlpha(alpha);scene.background=bkg;
    }
    U.uRefl.value=.86;
 }
 film.render=(...args)=>{captureMirror();return oldRender(...args)};

 // Moon fish. Tail, dorsal fin and pelvic veils each follow their own
 // arc-length lag behind the dorsal spine.
 const finMesh=(()=>{
   const X=[],Y=[],A=[],B=[],idx=[];
   function patch(animal,part,m,n){
     let o=X.length/3;
     for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
       X.push(0,0,0);
       Y.push(i/m,j/n);
       A.push(part);B.push(animal);
       if(i<m&&j<n){
          const a=o+j*(m+1)+i,b=a+m+1;
          idx.push(a,b,b+1,a,b+1,a+1)
       }
     }
   }
   for(let k=0;k<5;k++){
     patch(k,0,31,18);
     patch(k,1,14,18);patch(k,2,14,18);
     patch(k,3,17,8);patch(k,4,17,8);
     patch(k,5,10,7);patch(k,6,10,7);
     patch(k,7,18,5);
     patch(k,8,5,10);patch(k,9,5,10);
     patch(k,10,57,4);patch(k,11,57,4);patch(k,12,44,10);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(X,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(Y,2));
   g.setAttribute('part',new T.Float32BufferAttribute(A,1));
   g.setAttribute('fish',new T.Float32BufferAttribute(B,1));
   g.setIndex(idx);
   const material=new T.ShaderMaterial({
     uniforms:U,side:T.DoubleSide,depthWrite:false,transparent:true,depthTest:true,blending:T.AdditiveBlending,
     vertexShader:common+`
     attribute float fish,part;
     varying float kind,colour,shade,fade;
     varying vec2 surface;
     vec3 orbit(float x,float lag,float ft,float flip,float d,float r,float bank){
       float y=sin(1.6*ft+1.2*d-x*1.52);
       return vec3(r*sin(d),.115+.131*y+.023*sin(1.7*x-2.4*ft),r*cos(d));
     }
     void main(){
       float k=fish,time=uClock.x,t=time;
       float signDir=k<2.?1.:-1.;
       float s=uv.x,v=uv.y;
       float mass=k<1.?.983:k<2.?.658:k<3.?.742:k<4.?.483:.648;
       float side=mod(part,2.)>.5?1.:-1.;
       float x=s,ay=0.,az=0.;
       float sf=1.;
       float finTerm=1.;
       float beat=t*3.8+k*12.4;
       if(part<.5){
          float radius=.19*pow(max(.00001,sin(PI*pow(s,.663))),.678)*(1.-.183*s)+.036*s;
          az=radius*sin(TAU*v);ay=radius*1.21*cos(TAU*v);
          sf=.57+.48*cos(v*TAU+.412);
       }else if(part<2.5){
          x=.936+.046*v+s*(.526+.468*v);
          float f=pow(s,.58);
          az=side*(.397*v*f+.048+.086*sin(s*3.+v*.34)*sin(beat-2.*s));
          ay=.065*sin(4.42*v+side*beat*.43)*f+.04*sin(v*64.)*f;
          az+=.113*sin(beat-3.859*s)*f;
          finTerm=sin(PI*pow(s,.74));
       }else if(part<6.5){
          float first=1.-step(4.5,part);
          float L=.56+.44*first;
          x=mix(.62,.285,first)+.127*v+(.224+.352*v)*s*L;
          az=side*(.126+.39*L*pow(s,.68)*(.42+.8*v));
          ay=-.022+.067*sin(beat+x*4.+v*2.2)*s-.047*s*first;
          finTerm=sin(PI*s);
       }else if(part<7.5){
          x=.31+.43*s+.28*v;
          az=.014*v;
          ay=.148+.173*pow(max(.0,sin(PI*s)),.67)*v-.07*s+.022*cos(s*42.)*v;
          finTerm=1.-v*.74;
       }else if(part<9.5){
          x=.143+(s-.5)*.071;
          az=(-side)*(.123+.038*cos(v*TAU));
          ay=.065+.038*sin(v*TAU);
       }else if(part<11.5){
          x=1.+2.85*s;
          az=side*(.141+.168*s)+(v-.5)*(.064+.039*s);
          ay=-.028+.041*sin(beat-5.*s);
          finTerm=(1.-s)*(1.-abs(v-.5)*2.);
       }else{
          x=-.41+2.883*s;
          az=(v-.5)*1.65;
          ay=-.19;
          finTerm=sin(PI*s)*sin(PI*v);
       }
       float slip=.032+.156*pow(max(0.,x),1.719);
       if(part>=9.5)slip=.194*(1.-s);
       az+=slip*sin(beat-3.341*x);
       float radius=k<2.?4.49:k<3.?5.47:k<4.?4.93:3.98;
       float p=k<1.?1.53:k<2.?1.058:k<3.?-2.575:k<4.?-2.079:-1.646;
       float a=p+signDir*(t*TAU*(k<2.?.0625:.075)+.118*sin(t*TAU*.0375));
       float rad=radius+.626*sin(2.*a+1.47*k+.25)+.26*cos(3.*a+.7*k);
       float angle=a-signDir*x*mass/rad;
       vec3 wp=orbit(x,s,t,signDir,angle,rad+az*mass,.0);
       wp.y+=ay*mass;
       float d=length(wp.xz-uHero.xz);
       float lf=1.-ss(.033,.364,abs(normalize(cameraPosition-wp).y));
       vec4 v4=viewMatrix*vec4(wp,1.);
       // A swimmer near the lens fades before crossing the dancer.
       vec4 eye=viewMatrix*vec4(uHero+vec3(0.,1.06,0.),1.);
       float h=length(v4.xy/max(.01,-v4.z)-eye.xy/max(.01,-eye.z));
       float front=ss(0.,3.,v4.z-eye.z);
       float visK=ss(2.23,3.2,d)*(1.-front*(1.-ss(.014,.129,h)));
       float b=(.21+.321*uMode.y+.142*uMode.w+.125*uOpts.x)*(.65+.35*uOpts.z);
       fade=visK*b*finTerm*ss(2.,8.,-v4.z)*(1.-lf*.64)*(1.-uOpts.w);
       shade=sf;kind=part;colour=k;surface=uv;
       gl_Position=projectionMatrix*v4;
     }`,
     fragmentShader:common+`
     varying float kind,colour,shade,fade;
     varying vec2 surface;
     void main(){
        if(fade<.002)discard;
        vec2 p=surface;
        float s=p.x,v=p.y;
        float t=uClock.x;
        float k=colour;
        vec3 pearl=mix(flash(),vec3(1.,.862,.516),ss(-.18,.58,cos(k*2.69)));
        float f=0.;
        vec3 tone=pearl;
        if(kind<.5){
           float q=(p.x*12.+.57*cos(v*19.*TAU));
           float scales=pow(.5+.5*cos(TAU*q),8.);
           float ink=ss(.53,.581,noise(vec2(s*5.5,v*9.6)+k*29.+.174));
           tone=mix(vec3(.252,.587,.934),pearl,ink*.948+.05);
           f=.32+.56*shade+.331*scales-.087*ink;
           tone+=vec3(.242,.218,.247)*pow(abs(cos(v*TAU)),4.);
           tone+=.46*ss(.012,.0,abs(s-.276-.027*sin(v*TAU)));
        }else if(kind<7.5){
           float rays=pow(.5+.5*cos(TAU*(v*7.+.223*sin(s*6.+2.*v))),8.);
           float striation=.26+.54*rays+.56*ss(.074,.0,1.-v)+.58*ss(.074,.0,v);
           f=striation;
           tone=mix(pearl,vec3(.367,.795,1.),.49*s);
        }else if(kind<9.5){
           tone=vec3(.445,.16,.042);
           f=.72;
        }else if(kind<11.5){
           f=.81*(.24+.76*ss(.56,.0,abs(v-.5)));
           tone=mix(vec3(.97,.844,.638),flash(),s);
        }else{
           f=.205*ss(.57,.0,abs(v-.5));
        }
        gl_FragColor=vec4(tone,clamp(f*fade,0.,1.));
     }`
   });
   const m=new T.Mesh(g,material);m.name='Celestial koi';m.frustumCulled=false;m.renderOrder=3;root.add(m);return m;
 })();
 // A folding ritual flower, gilt orbital rings and long-exposure scratches
 // projected behind the dancer on the main chorus and the final bow.
 const cue=un(new T.Vector4());U.uSeal=cue;
 const seal=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:U,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
   vertexShader:`
     varying vec2 p;
     void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:common+`
     varying vec2 p;
     uniform vec4 uSeal;
     float pen(float d,float width){
       float f=min(.0136,.83*fwidth(d));
       return .62*(1.-smoothstep(max(0.,width-f),width+f,abs(d)))+.29*exp(-58.*abs(d));
     }
     float rule(float g,float radius,float freq,float twist,float a){
       float dt=abs(g-radius);
       float theta=a+twist;
       float tick=max(0.,cos(freq*theta));
       return pen(g-radius,.0011)+ss(.037,.023,dt)*pow(tick,45.)*.72;
     }
     void main(){
        float r=length(p);
        if(r>1.||r<.061)discard;
        float t=uClock.x;
        float y=uSeal.y;
        float pulse=uSeal.z;
        float a=atan(p.y,p.x);
        float open=ss(.01,.892,y);
        float p1=cos(8.*a+.64*t);
        float cutout=ss(.224,.517,r);
        float q=ss(-.75,.2,sin(8.*a-.15*t));
        float arch=pow(abs(cos(4.*a+.32*t)),.632);
        float he=pow(abs(cos(4.*a-.154*t)),.665);
        float star=pow(abs(cos(4.*a-.154*t)),3.);
        float qx=.382+.342*arch*open;
        float qy=.372+.294*he*open;
        float halo=rule(r,.651,72.,-.1*t,a)*.88+rule(r,.766,24.,.061*t,a)*.51;
        halo+=.55*pen(r-.807,.0017)*ss(.145,.5,abs(p1));
        halo+=.34*pen(r-.722,.0015);
        float sigil=pen(r-qx,.0025)+pen(r-qy,.0029)*.79;
        sigil+=.57*pen(r-qy+.038,.00165);
        sigil+=.79*pen(r-.657-star*.216,.00148)*ss(.17,.37,star);
        float jewel=ss(.025,.0,length(vec2(r-.737,.178*(1.-he))));
        float ray=pow(max(0.,cos(a*116.+t*.46)),8.)*.186+pow(max(0.,cos(a*23.+2.06*t)),38.)*.26;
        float f=abs(r-.482-.36*pulse);
        float flares=exp(-74.*f)*ss(.95,.38,pulse);
        float haze=.223*exp(-13.*abs(r-.624))+.56*flares;
        vec3 col=mix(flash(),gold(),.25+.68*q)*(.74*halo+sigil*.56)+gold()*jewel*.99;
        col+=flash()*(haze+ray*ss(.41,.92,r)*ss(1.,.74,r));
        gl_FragColor=vec4(col,cutout*uSeal.x);
     }`
 }));
 seal.name='Tide peony';seal.frustumCulled=false;seal.renderOrder=2;root.add(seal);
 const backwards=v3();
 function timedFlowers(o){
   const {time=0,quality=1,phase='moon',energy=.42,burst=0,motion=1}=o;
   const t=fm(time,80),show=phase==='auto'&&motion>.009,play=phase!=='void'&&motion>.009;
   finMesh.visible=play&&(quality>0||phase==='tide');
   const b=(t,a,d)=>ramp(a,a+.968,t)*(1-ramp(d-1.58,d,t));
   const high=b(t,29.76,46.57),flick=b(t,62.31,66.61),last=b(t,73.53,79.6);
   const power=show?Math.max(high, .54*flick,.686*last):play&&phase==='bloom'?.273:0;
   const f1=ramp(29.75,32.21,t),f2=ramp(62.31,64.091,t),f3=ramp(73.52,76.08,t);
   const open=show?(t<50?f1:t<71?f2:f3):1;
   const drum=fm(time+.262,2.)-.262;
   const contact=Math.exp(-Math.pow(drum/(drum<0?.102:.62),2.));
   let amp=.47*power*(.678+.48*energy+.286*burst);
   const center=U.uHero.value;
   const distance=camera.position.distanceTo(center);
   const fr=2.*Math.tan(camera.fov*PI/360.)*distance;
   amp*=ramp(2.53,5.11,fr);
   seal.visible=amp>.003&&quality>0;
   if(seal.visible){
     cue.value.set(amp,open,fm(time,2.)*.5,burst);
     backwards.set(0,0,-1.).applyQuaternion(camera.quaternion);
     seal.quaternion.copy(camera.quaternion);
     const z=4.6+center.y;
     seal.position.copy(center);seal.position.y=z;
     seal.position.addScaledVector(backwards,5.94);
     const dist=camera.position.distanceTo(seal.position);
     const radius=dist/(Math.max(1.2,dist-5.94))*Math.min(4.78,fr*.51)*(.71+.32*open+.112*contact);
     seal.scale.setScalar(radius);
   }
 }
 // Curved translucent silk light trails. History is timestamped to preserve
 // the same length on 30, 60 and 144 Hz displays; a camera cut is harmless.
 const trails=(()=>{
   const LEN=24,BANDS=3;
   const pts=new Float32Array(2*BANDS*LEN*6),colors=[],indices=[];
   for(let s=0;s<2;s++)for(let b=0;b<BANDS;b++)for(let j=0;j<LEN;j++){
      const x=j/(LEN-1),off=((s*BANDS+b)*LEN+j)*2;
      for(let k=0;k<2;k++)colors.push(x,b,k,s);
      if(j<LEN-1)indices.push(off,off+1,off+2,off+2,off+1,off+3)
   }
   const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage);
   geo.setAttribute('position',attr);
   geo.setAttribute('silk',new T.Float32BufferAttribute(colors,4));
   geo.setIndex(indices);
   const mat=new T.ShaderMaterial({
     uniforms:U,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending,
     vertexShader:`
       attribute vec4 silk;
       varying vec4 uvV;
       void main(){
         uvV=silk;
         gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       }`,
     fragmentShader:common+`
       varying vec4 uvV;
       void main(){
         float x=clamp(uvV.x,0.,1.);
         float band=uvV.y;
         float edge=clamp(abs(uvV.z-.5)*2.,0.,1.);
         float f=1.-x;
         float light=band<.5?pow(1.-edge,1.7):.84-.59*edge;
         if(band<.5)light*=.61;
         float alpha=light*f*ss(0.,.081,x)*uOpts.y*(1.-uOpts.w)*(1.-.974*uCue.x);
         vec3 tone=mix(flash(),vec3(1.,.596,.197),uvV.w)*1.19;
         gl_FragColor=vec4(tone*(1.2+light),alpha);
       }`
   });
   const mesh=new T.Mesh(geo,mat);
   mesh.frustumCulled=false;mesh.name='Silken gestures';mesh.renderOrder=4;root.add(mesh);
   const memories=[[],[]];
   const point=v3(),lateral=v3(),toward=v3(),at=v3(),before=v3(),tmp=v3();
   function update(o,hard){
     const {time:t=0,hands=[],trails=0,phase='moon',motion=1,quality=1}=o;
     mesh.visible=motion>.01&&trails>.031&&phase!=='void'&&hands.length===2&&quality>.1;
     if(!mesh.visible){memories[0].length=0;memories[1].length=0;return}
     let any=false;
     for(let side=0;side<2;side++){
       const hand=hands[side],H=memories[side];
       if(hand.isVector3)point.copy(hand);
       else point.set(hand[0],hand[1],hand[2]);
       if(hard||H.length&&point.distanceTo(H[0].v)>1.8)H.length=0;
       if(H.length&&t-H[0].t<.004){H[0].t=t;H[0].v.copy(point)}
       else H.unshift({v:point.clone(),t});
       while(H.length>2&&t-H.at(-2).t>.47)H.pop();
       while(H.length>83)H.pop();
       let idx=0,cumulative=0;
       for(let j=0;j<LEN;j++){
         let x=j/(LEN-1),time=t-.395*x;
         while(idx<H.length-2&&H[idx+1].t>time)idx++;
         const a=H[idx],b=H[idx+1]||a;
         let l=cl((a.t-time)/Math.max(.00001,a.t-b.t));
         at.copy(a.v).lerp(b.v,l);
         toward.copy(at).sub(camera.position).normalize();
         lateral.copy(a.v).sub(b.v).cross(toward).normalize();
         if(j===0)before.copy(at);
         const ds=at.distanceTo(before);
         cumulative+=ds;
         const speed=cl(.64*lateral.length()*Math.min(1.,ds*27.));
         const visible=(.1+speed*.9)*ramp(.015,.11,cumulative);
         any ||= cumulative>.12;
         for(let band=0;band<BANDS;band++){
           const offset=((side*BANDS+band)*LEN+j)*6;
           const rot=band===0?0.:.76*(band===1?-1:1)*Math.cos(x*3.+t*3.4+side*.942);
           const span=(band===0?.118:band===1?.019:.012)*visible;
           const ortho=.126*rot*visible;
           tmp.copy(at).addScaledVector(lateral,ortho);
           tmp.y+=.146*x*x;
           tmp.addScaledVector(lateral,-span);tmp.toArray(pts,offset);
           tmp.addScaledVector(lateral,span*2.);tmp.toArray(pts,offset+3)
         }
         before.copy(at)
       }
     }
     attr.needsUpdate=true;
     mesh.visible=any
   }
   return {update}
 })();
 // Eight nozzles carved into the base of the observatory. Each stream shares
 // its arc with falling droplets, its reflected twin and a wave of gold light.
 const tideControl=un(new T.Vector4());U.uJets=tideControl;
 const sprays=(()=>{
   const paths=[],data=[],tri=[];
   const steps=82;
   const triangle=j=>tri.push(j,j+1,j+2,j+2,j+1,j+3);
   for(let i=0;i<steps;i++){
     const s=i/(steps-1),j=paths.length/3;
     for(let k=-1;k<=1;k+=2){
       paths.push(s,k,0);
       data.push(0,0,0,0)
     }
     if(i<steps-1)triangle(j)
   }
   for(let i=0;i<55;i++){
     const a=rnd(),b=rv(-1.,1.),c=rv(-1.,1.),d=rnd();
     const j=paths.length/3;
     for(let k=0;k<4;k++){
       paths.push(k%2?1:-1,k<2?-1:1,1);
       data.push(a,b,c,d)
     }
     triangle(j)
   }
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(paths,3));
   g.setAttribute('droplet',new T.Float32BufferAttribute(data,4));
   const nozzles=[];
   for(let k=0;k<=1;k++)for(let i=0;i<8;i++)nozzles.push(i,k);
   g.setAttribute('nozzle',new T.InstancedBufferAttribute(new Float32Array(nozzles),2));
   g.setIndex(tri);
   g.instanceCount=16;
   const m=new T.Mesh(g,new T.ShaderMaterial({
     uniforms:U,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,
     depthTest:true,depthWrite:false,
     vertexShader:common+`
     attribute vec4 droplet;
     attribute vec2 nozzle;
     uniform vec4 uJets;
     varying vec4 ink;
     varying vec3 fx;
     vec3 spout(float u,float angle,float curl,float rise,float width){
       float line=ss(0.,1.,u);
       float r=4.992+3.94*u+.66*sin(PI*u)+width*.509;
       float a=angle+curl*(.91*u+.19*line-.078*sin(TAU*u))+width*.029;
       return vec3(r*cos(a),(rise+width*.4)*4.*u*(1.-u)-.032,r*sin(a));
     }
     void main(){
        float t=uClock.x;
        float i=nozzle.x,reflect=nozzle.y;
        float dir=2.*mod(i,2.)-1.;
        float phi=mod(i*3.,4.)*.731;
        float delta=.127*cos(t*.76+i*TAU/4.);
        float a=i*PI*.25+sin(.29*t)*.27+.13+delta;
        float height=(.72+.28*cos(phi+1.548*t))*uJets.y*(1.+uJets.w*cos(a));
        float type=position.z;
        float u=type<.5?position.x:fract(t*(.546+.178*droplet.w)+i*.25+droplet.x);
        float fold=sin(PI*u);
        float width=type<.5?0.:droplet.y*(.06+.64*fold)*(.71+1.8*droplet.w);
        vec3 p=spout(u,a,dir,height,width);
        if(type>.5)p.y+=droplet.z*.661*fold*(1.+droplet.w);
        if(reflect>.5)p.y=-abs(p.y)-.085;
        vec4 eye=viewMatrix*vec4(p,1.);
        vec4 hero=viewMatrix*vec4(uHero+vec3(0.,3.1,0.),1.);
        float depth=hero.z-eye.z;
        float side=abs((eye.x/max(1.,-eye.z)-hero.x/max(1.,-hero.z))*(-hero.z));
        float clear=ss(-3.87,2.97,depth)*(.31+.69*ss(1.,3.57,side));
        clear+=.56*ss(-2.6,-5.,depth)*ss(3.42,7.03,side);
        float bow=.36+.646*ss(.28,.92,.5+.5*sin(PI*t-TAU*u*.69+phi));
        float alpha=clear*uJets.x*ss(1.6,7.3,-eye.z)*ss(.0,.076,u)*ss(1.,.78,u);
        if(reflect>.5){
           alpha*=.355*ss(-3.,-.12,p.y);
           eye.x+=.036*sin(71.*p.y-7.5*t);
        }
        if(type<.5){
           vec3 after=spout(u+.002,a,dir,height,width);
           if(reflect>.5)after.y=-abs(after.y)-.085;
           vec2 tangent=(viewMatrix*vec4(after-p,0.)).xy;
           alpha*=ss(.00188,.0116,length(tangent));
           vec2 axis=normalize(vec2(-tangent.y,tangent.x)+vec2(.000001));
           float span=(.108+.336*fold)*(.894+.167*sin(u*18.3+phi-2.51*t));
           eye.xy+=position.y*axis*span;
           ink=vec4(position.xy,alpha*bow,reflect);
        }else{
           float glitter=.839+.41*cos(11.*t+droplet.x*10.+i);
           float span=(.020+.118*pow(droplet.w,2.31))*glitter;
           eye.xy+=position.xy*span;
           ink=vec4(position.xy,alpha*glitter,reflect);
        }
        fx=vec3(type,dir,phi);
        gl_Position=projectionMatrix*eye;
     }`,
     fragmentShader:common+`
     varying vec4 ink;
     varying vec3 fx;
     uniform vec4 uJets;
     void main(){
       if(ink.z<.001)discard;
       float t=uClock.x,u=ink.x,v=ink.y;
       float phase=fx.z;
       vec3 pearl=mix(vec3(.441,1.,.963),flash(),.531);
       vec3 silk=mix(pearl,vec3(1.,.636,.19),ss(-.48,.491,fx.y)*.863);
       vec3 col;
       if(fx.x>.5){
          float d=length(ink.xy);
          float light=exp(-d*6.45)+ss(.232,.0,d)*1.52;
          float glint=exp(-24.*sqrt(abs(u*v)))*ss(.943,.0,d);
          col=(silk+.214)*(light+glint*.91);
       }else{
          float w=v-.22*sin(11.*u-3.9*t+phase)-.066*sin(26.*u-6.28*t+phase);
          float f=abs(w);
          float flow=ss(.247,.821,noise(vec2(16.*u-5.19*t+phase,8.*w)));
          float line=ss(.121,.0,f);
          float side=ss(.091,.0,abs(w-.52+.138*sin(17.*u-4.2*t)));
          float fan=ss(.068,.0,abs(w+.321+.061*cos(18.*u+1.2*t)));
          float cloud=ss(1.,.13,abs(v))*(.12+.21*flow);
          float strong=(.556+.37*flow+.28*uJets.z);
          float rays=pow(max(.0,.5+.5*cos(57.*w+2.2*cos(8.*u-5.23*t))),12.);
          float core=.27*exp(-6.*f)+.916*line+.51*side+.42*fan;
          col=(silk*(cloud+core*strong)+pearl*cloud*rays*.75)*ss(1.,.791,abs(v));
          col+=pearl*(.107*ss(.23,.0,u)+.062)*ss(.86,.0,f);
       }
       gl_FragColor=vec4(col,ink.z);
     }`
   }));
   m.name='Tidal fountains';m.renderOrder=5;m.frustumCulled=false;root.add(m);
   return m
 })();
 function jets(o){
   const {time=0,quality=1,phase='moon',energy=.42,burst=0,motion=1,hands=[]}=o;
   sprays.visible=false;
   if(motion<.01||phase==='void'||quality<.5)return;
   const auto=phase==='auto',t=fm(time,80);
   const arch=(k,h)=>ramp(k-.21,k+.388,t)*(1-ramp(k+.953,k+h,t));
   const wave=auto?ramp(47.8,48.38,t)*(1-ramp(61.59,63.8,t)):0;
   const crest=auto?Math.max(.402*arch(4.,2.27),.282*arch(8.,1.81),.71*arch(16.,3.36),.75*arch(24.,2.86),.782*arch(32.,3.82),.52*arch(40.,2.66),arch(48.,3.95),.667*arch(52.,3.19),arch(56.,3.76),.726*arch(60.,2.67),.66*arch(64.,3.28),.98*arch(76.,2.86)):burst*.912;
   const power=Math.max(crest,wave*.439);
   if(power<.002)return;
   const M=U.uHero.value;
   const vision=2.*Math.tan(camera.fov*PI/360.)*camera.position.distanceTo(M);
   const openness=ramp(3.17,7.39,vision);
   const amplitude=power*openness*motion*(.639+.362*energy);
   const height=.947+2.263*power+1.489*crest+.123*energy;
   const handsY=j=>hands[j]?.[1]??hands[j]?.y??5;
   const tilt=(cl((handsY(0)-handsY(1))*.17+.5)-.5)*.481;
   tideControl.value.set(amplitude,height,burst,tilt);
   sprays.visible=amplitude>.001
 }
 // Tangible footfall rings detect landings, including jumps and directional locomotion.
 const contacts=[{t:-12,x:0,y:0,z:0,weight:0},{t:-12,x:0,y:0,z:0,weight:0}];
 let old=-99;
 function extraTick(o){
   const {time:t=0,beat=t*2,feet=[],motion=1,quality=1,seek=false}=o;
   field.visible=motion>.01&&o.phase!=='void';
   ig.instanceCount=642*(quality>1?3:quality>.5?2:1);
   let hard=seek||old>t||t-old>.5;
   for(let j=0;j<2;j++){
     const f=feet[j],C=contacts[j],W=j?U.uStepB.value:U.uStepA.value;
     const x=f?.[0]??f?.x??W.x,y=f?.[1]??f?.y??.151,z=f?.[2]??f?.z??W.y;
     if(hard){
       C.x=x;C.z=z;C.y=y;C.t=t-fm(beat*.5+.5*j,1);C.weight=.23;
     }
     const landed=C.y>.281&&y<=.281;
     if((landed&&t-C.t>.21)||(t-C.t>.986&&y<.589)){
       C.x=x;C.z=z;C.t=t;
       C.weight=cl((landed?.76:.27)+Math.abs(C.y-y)*2.85);
     }
     C.y=y;
     W.set(C.x,C.z,cl(t-C.t),motion*C.weight)
   }
   timedFlowers(o);jets(o);trails.update(o,hard);old=t;
 }



 return {tick,enable,root,uniforms:U};
})();
