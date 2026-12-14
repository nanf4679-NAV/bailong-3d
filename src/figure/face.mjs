function makeFace(p){
 const face=group(p,'Porcelain');
 // Cross sections in a local head frame. More samples around the chin, lips and orbital rim.
 const profile=[
 [-.468,.0005,.247,.001,.001],[-.466,.022,.246,.028,.035],
 [-.457,.052,.223,.075,.078],[-.434,.11,.171,.146,.136],
 [-.405,.169,.094,.232,.206],[-.372,.215,.052,.282,.27],
 [-.339,.247,.036,.308,.319],[-.301,.28,.022,.329,.345],
 [-.257,.317,.011,.346,.371],[-.206,.35,.002,.359,.393],
 [-.149,.373,-.004,.371,.403],
 [-.087,.385,-.009,.383,.411],[-.02,.392,-.012,.392,.408],
 [.061,.394,-.019,.393,.403],[.153,.385,-.025,.390,.392],
 [.249,.354,-.033,.356,.358],[.357,.277,-.034,.289,.297],
 [.44,.154,-.036,.167,.175],[.478,.003,-.035,.004,.004]];
 // Invert the same spline for the rims, eyelids and features without rounding heights to rows.
 const slices=Array.from({length:1201},(_,i)=>{
    const y=-.5+i/1200;let lo=0,hi=1;
    for(let j=0;j<21;j++){
      const t=(lo+hi)*.5;if(interpolate(profile,t)[0]<y)lo=t;else hi=t
    }
    return interpolate(profile,(lo+hi)*.5)
 });
 // All facial landmarks use the sagittal plane as their origin. The head
 // joint carries the entire expression, including the ink between the lips.
 const lipRadius=.0214;
 function mouthLine(x){
   const u=x/lipRadius,t=u*u;
   return -.3455-.0038*t/(.88+.29*t)+.00045*bell((abs(u)-.40)/.31)-.00016*bell(u/.16)
 }
 function relief(x,y){
   const X=abs(x),d=y-mouthLine(x);
   const socket=-.015*bell((X-.161)/.104,(y+.147)/.072)
               +.0031*bell((X-.23)/.11,(y+.075)/.04)
               +.0024*bell((X-.178)/.11,(y+.207)/.035);
   const cheek=.0104*bell((X-.186)/.119,(y+.242)/.084)
              -.0021*bell((X-.136)/.097,(y+.333)/.053);
   const bridge=.014*bell(x/.074,(y+.156)/.089)+.0165*bell(x/.05,(y+.222)/.063);
   const nose=.0247*bell(x/.038,(y+.248)/.027)+.0041*bell((X-.026)/.018,(y+.26)/.016)
             -.0011*bell((X-.019)/.009,(y+.269)/.0058)-.0012*bell(x/.03,(y+.29)/.01);
   const muzzle=.0068*bell(x/.083,(y+.334)/.033)+.0055*bell(x/.033,(d-.0057)/.008)
              +.0053*bell(x/.033,(d+.0073)/.0087)-.0032*bell(x/.029,d/.0043)
              -.0016*bell((X-.035)/.014,(y+.35)/.012)-.0011*bell(x/.048,(y+.372)/.012);
   return socket+cheek+bridge+nose+muzzle+.0039*bell(x/.073,(y+.4)/.026)
 }
 // A continuous tangent across brow, orbital wall and cheek.
 function sectionZ(c,y){
   const plane=.071*bell((y+.147)/.164)+.116*bell((y+.32)/.099);
   return c*(1+plane*(1-c*c))
 }
 function faceZ(x,y){
   const a=clamp(y+.5)*1200,k=min(1199,Math.floor(a)),S=slices[k],D=slices[k+1];
   const w=mix(S[1],D[1],a-k),z=mix(S[2],D[2],a-k),f=mix(S[3],D[3],a-k);
   const c=sqrt(max(0,1-x*x/(w*w)));
   return z+f*sectionZ(c,y)+relief(x,y)*clamp(c*3.5)
 }
 // Sample the same facial profile that defines the head. Cache it once,
 // mirrored about the nose, so combing can query it without ray casting.
 const stride=110,ny=197,field=new Float32Array(stride*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<stride;i++){
   const x=i*.004,y=j*.004-.49;
   const width=slices[round((y+.5)*1200)][1];
   const eye=bell((x-.182)/.099,(y+.142)/.068);
   const outer=bell((x-.258)/.058,(y+.103)/.066);
   field[j*stride+i]=x<width&&y>-.464?faceZ(x,y)+.008+.029*eye+.009*outer:-.07;
 }
 p.fringeSurface=(x,y)=>{
   const u=abs(x)*250,v=(y+.49)*250;
   if(u>=stride-1||v<0||v>=ny-1)return -.1;
   const i=Math.floor(u),j=Math.floor(v),k=i+j*stride,a=u-i;
   return mix(mix(field[k],field[k+1],a),mix(field[k+stride],field[k+stride+1],a),v-j)
 };


 function skinTone(x,y,front=1){
   const X=abs(x),U=X/.023,lip=mouthLine(x),d=y-lip;
   const haze=bell((X-.201)/.104,(y+.242)/.055);
   const apricot=bell((X-.238)/.081,(y+.214)/.032);
   const col=C(0xffebe6);
   if(front<=0)return col;
   col.lerp(C(0xf0b0ac),front*(.103*bell((X-.302)/.062,(y+.259)/.109)+.057*bell(x/.1,(y+.346)/.059)));
   col.lerp(C(0xf99797),front*(.312*haze+.089*apricot+.136*bell(x/.043,(y+.256)/.026)));
   col.lerp(C(0xfff1db),.38*front*bell((X-.178)/.056,(y+.219)/.008));
   // Blended watercolour shadows at the temple and beneath the fringe.
   col.lerp(C(0xb78194),front*(.245*bell((X-.182)/.119,(y+.093)/.04)+.168*bell((X-.29)/.058,(y+.142)/.075)));
   col.lerp(C(0xd6a7b2),front*(.221*bell((X-.098)/.141,(y+.027)/.103)+.11*bell((X-.318)/.047,(y+.151)/.166)));
   col.lerp(C(0xd87379),front*(.054*bell((X-.015)/.008,(y+.264)/.004)+.035*bell(x/.02,(y+.282)/.007)));
   col.lerp(C(0xfffdf5),front*.995*exp(-pow(abs(x+.008)/.018,3.1)-pow(abs(y+.229)/.018,3.2)));
   col.lerp(C(0xfff6e9),front*.24*bell(x/.013,(y+.214)/.043));
   col.lerp(C(0xe1858b),front*.09*bell(x/.034,(y+.349)/.016));
   const lipstick=exp(-pow(U,3.6)-pow(d/(d>=0?.0081:.0114),2));
   col.lerp(C(d>0?0xc56478:0xf08292),front*.142*lipstick);
   col.lerp(C(0xfcd9d0),front*.231*bell((x+.004)/.012,(d+.007)/.0038));
   return col
 }
 const headShell=surf(face,mat(0xffffff,.718),356,264,(u,v)=>{
   // Cosine bias increases the number of rings used by the mid-face without adding a pole.
   const t=v-.057*sin(TAU*v),[y,w,z,f,b]=interpolate(profile,t);
   const A=TAU*u,a=A-.511*sin(A)-.149*sin(2*A),c=cos(a),x=sin(a)*w,front=clamp(c*3.5);
   return [x,y,z+(c>=0?f*sectionZ(c,y):b*c)+front*relief(x,y),skinTone(x,y,front)]
 },{loop:true,caps:true});
 headShell.name='Sculpted_face';
 const G=(x,y,d=.001)=>[x,y,faceZ(x,y)+d];
 const named=(name,o)=>{o.name=name;return o};
 // Re-evaluate the same curved cornea at different gaze targets. Each
 // sample clips against the real eyelids and retains stable vertex order.
 let softSmile=0;
 function expressive(keys,setter){
   return (p,m,U,W,fn,options={})=>{
     const object=surf(p,m,U,W,fn,options);
     const perRow=options.loop?U:U+1;
     object.idleShapes=()=>{
       const base=object.geometry;
       const result=keys.map((index,k)=>{
         setter(k+1);
         const pos=base.attributes.position.clone();
         for(let y=0;y<=W;y++)for(let x=0;x<perRow;x++){
           const a=fn(x/U,y/W);
           pos.setXYZ(y*perRow+x,a[0],a[1],a[2])
         }
         const g=new T.BufferGeometry();g.setIndex(base.index);g.setAttribute('position',pos);g.computeVertexNormals();
         return {index,position:pos,normal:g.attributes.normal}
       });
       setter(0);return result
     };
     return object
   }
 }
 const smiling=expressive([4],n=>softSmile=n);
 const lipAt=(x,q)=>mouthLine(x)+softSmile*(.0094*q*q-.00048+.0009*abs(q));


 // Lips share their volume with the cheek mesh. Feathered edges stay flush to the face.
 for(const s of [-1,1]){
   named(s===1?'Upper_lip':'Lower_lip',smiling(face,mat(0xffffff,.493),84,20,(u,v)=>{
     const q=u*2-1,x=q*lipRadius*(1+.26*softSmile),k=pow(max(.0001,1-q*q),.83),y0=lipAt(x,q);
     const tall=s===1?.0047+.0007*bell((abs(q)-.4)/.28):.0062;
     const y=y0+s*tall*k*v;
     const c=skinTone(x,y);
     c.lerp(C(s===1?0xab5669:0xe87587),(.257*(1-v)+.038*sin(PI*v))*k);
     if(s===-1){
       c.lerp(C(0xffedde),.74*bell((q+.09)/.22,(v-.583)/.145));
       c.lerp(C(0xfff1df),.71*bell((q-.213)/.076,(v-.586)/.12))
     }
     return [...G(x,y,.00005+.00024*softSmile+(.00046+.00053*sin(v*PI))*k*(1-v*v)),c]
   },{rev:s<0}))
 }
 named('Lip_seam',smiling(face,mat(0xffffff,.745),88,7,(u,v)=>{
   const q=u*2-1,x=q*lipRadius*(1+.26*softSmile),k=pow(max(.001,1-q*q),.65),y=lipAt(x,q);
   const half=k*(.00162+.00026*bell(x/.014)+.00168*bell((abs(q)-.815)/.19));
   const col=fade(0x381627,0x83364d,.16+.57*pow(abs(v-.5)*2,2)+.22*q*q);
   return [...G(x,y+(v*2-1)*half,.00156+.00022*k+.00041*softSmile),col]
 }));
 for(const s of [-1,1]){
   named('Nostril_fold',surf(face,mat(0xffffff,.743),24,6,(u,v)=>{
     const x=s*(.012+.0095*u),y=-.265+.0028*u+.0012*sin(u*PI);
     const k=pow(sin(PI*u),.77);
     return [...G(x,y+(v-.5)*.0024*k,.00067),fade(0xffe0d5,0x884559,.76*pow(k,.43)*pow(max(0,sin(PI*v)),.28))]
   },{rev:s<0,both:true}));
   const eye=group(face,s===1?'Iris_R':'Iris_L');

   const eyeRamp=(lo,hi,f)=>{const t=clamp((f-lo)/(hi-lo));return t*t*(3-2*t)};
   // Evaluate the eyelid border and the curved cornea in the same space.
   // X is always measured from the inner corner towards the temple.
   // Both eyelids are built around the same orbital surface. Gaze is specified
   // independently of the opening so it can point slightly past the camera.
   const inner=.086,width=.202,rx=.0546,ry=.0552;
   let centre=.174+s*.0145,cy=-.1507,irisLimits;
   const inkMat=mat(0xffffff,.683,.018),linen=mat(0xffffff,.58);
   // Shared eye opening. Only the direction of gaze moves the iris.
   const topProfile=[-.145,-.133,-.122,-.115,-.112,-.111,-.111,-.112,-.114,-.116,-.121];
   const lowProfile=[-.145,-.165,-.182,-.193,-.199,-.201,-.2,-.193,-.181,-.157,-.121];
   const lidAt=(data,u)=>{
     const t=clamp(u)*10,i=min(9,Math.floor(t)),v=t-i;
     const a=data[max(0,i-1)],b=data[i],c=data[i+1],d=data[min(10,i+2)];
     const lo=i===0?c-b:.5*(c-a),hi=i===9?c-b:.5*(d-b);
     return b+v*(lo+v*(3*(c-b)-2*lo-hi+v*(lo+hi-2*(c-b))));
   };
   const topAt=u=>lidAt(topProfile,u),lowerAt=u=>lidAt(lowProfile,u);


   const X=u=>inner+width*u;
   const arc=(u,v,d=0)=>{
      const y=mix(lowerAt(u),topAt(u),v),x=X(u);
      // A smooth dome terminating at the two canthi, with distinct lid margins.
      const h=pow(max(0,sin(PI*u)),.91);
      const z=.00087+h*(.0046+.0072*(4*v*(1-v))+.0012*v);
      return G(s*x,y,z+d)
   };
   const sclera=named('Sclera',surf(eye,mat(0xffffff,.362),100,38,(u,v)=>{
      const c=fade(0xfffcff,0xb3a2c4,.12*pow(1-v,3)+.12*abs(u-.5));
      const penumbra=.594-.18*u-.084*cos(3.3*u+.3);
      c.lerp(C(0xac99c0),.364*eyeRamp(penumbra-.03,penumbra+.026,v)+.361*v**3);
      c.lerp(C(0xd88791),.68*exp(-u*22)+.48*exp(-(1-u)*23));
      return [...arc(u,v),c]
   },{rev:s<0}));
   function dome(x,y,z=0){
      const u=(centre+rx*x-inner)/width,lo=lowerAt(u),hi=topAt(u);
      const v=(cy+ry*y-lo)/(hi-lo);
      return arc(u,v,.00068+.0028*max(0,1-x*x-y*y)+z)
   }
   const glass=mat(0xffffff,.262,.049);
   // Clip the iris column by column at the lids. No folded surface at the upper edge.
   // Find both visible ends before tessellation. A narrow crescent at a
   // canthus cannot wrap through the corner or reverse its triangles.
   const bounds=()=>[-1,1].map(dir=>{
      let a=0,b=1;
      for(let n=0;n<25;n++){
        const x=(a+b)/2, u=(centre+dir*x*rx-inner)/width;
        const R=sqrt(1-x*x);
        if(u>.001&&u<.999&&max(-R,(lowerAt(u)-cy+.00044)/ry)<min(R,(topAt(u)-cy-.00016)/ry))a=x;
        else b=x
      }
      return dir*a*.999998
   });
   const glanceTo=n=>{
     centre=.174+s*.0145+s*[0,.0147,-.0139,0,0][n];
     cy=-.1507+[0,-.0006,0,-.008,.005][n];
     irisLimits=bounds()
   };
   glanceTo(0);
   const looking=expressive([0,1,2,3],glanceTo);
   named('Iris_prism',looking(eye,glass,160,114,(i,j)=>{
      const x=mix(irisLimits[0],irisLimits[1],.5+.5*sin((i-.5)*PI)),t=(centre+x*rx-inner)/width;
      const R=sqrt(max(0,1-x*x));
      const lo=max(-R,(lowerAt(t)-cy+.00044)/ry),hi=min(R,(topAt(t)-cy-.00016)/ry);
      // One lavender shadow band, a cool lower crescent and tapered ink at the sides.
      const y=mix(min(lo,hi),hi,j),r=sqrt(x*x+y*y);
      const cut=.025-.282*(x+.045*s)**2;
      let c=fade(0x9585bf,0x584578,clamp((y+.16)*1.06));
      c.lerp(C(0xbaabd7),.65*(1-eyeRamp(-.062,.501,y)));
      c.lerp(fade(0xe4dbf4,0xccbce6,clamp(y+1.01)),1-eyeRamp(cut-.055,cut+.006,y));
      c.lerp(C(0xf5eefe),.32*bell((y+.641)/.17,(x+.038*s)/.601));
      c.lerp(C(0x301a43),.776*clamp(1-(hi-y)/.243));
      c.lerp(C(0x261632),eyeRamp(.913,.963,r)*(.31+.69*eyeRamp(-.936,-.735,y)));
      c.lerp(C(0xece3fa),.18*bell((x+.633*s)/.154,(y+.096)/.22));
      return [...dome(x,y),c]

   },{rev:s<0}));
   named('Dragon_pupil',looking(eye,mat(0xffffff,.326),56,14,(a,r)=>{
     const h=r*cos(TAU*a),x=r*sin(TAU*a)*(1-.091*h*h),y=.215*h-.007;
     return [...dome(x*.109,y,.00046),fade(0x160e2f,0x7662a7,.136-.11*h+.126*r)]
   },{loop:true,rev:s<0}));
   const reflected=mat(0xffffff,.207,.01);
   function glint(x,y,w,h,slant=0,tone=0xfffcff,star=0){
     const glow=looking(eye,reflected,star?36:22,4,(a,r)=>{
       const q=a*TAU,k=r*(1-star*.5*(1-cos(4*q)));
       const u=w*k*sin(q),v=h*k*cos(q);
       return [...dome(s*(x+u+slant*v),y+v,.00089+.00032*(1-r*r)),fade(tone,0xddd6ff,.17*r*r)]
     },{loop:true,rev:false});
     glow.name='Catchlight'
   }
   glint(.445,.559,.118,.079,-.17,0xe3d5f3);
   glint(.548,.49,.036,.026,0,0xecdef7);
   glint(-.318,-.593,.023,.018,-.16,0xf8eeff);
   // Two successive poses keep the lid outside the cornea throughout a blink.
   // Neither the iris nor the sclera changes shape.
   let blink=0;
   const border=(u,upper)=>upper?1-.914*blink:.135*blink;
   const edgePoint=(u,upper,extra=0)=>{
     const k=pow(max(0,sin(PI*u)),.733),v=border(u,upper);
     const p=arc(u,v,extra+k*(upper?.0015+.0105*min(1,blink*2):.00165+.007*blink));
     // The upper lid closes in a shallow bow. Both margins share the mobile
     // canthus, with a slight overlap to keep the sclera covered at closure.
     const seam=mix(-.144,-.137,u)-.049*sin(PI*u);
     const end=mix(lowerAt(u),topAt(u),upper?.086:.135);
     const shift=(seam-end+(upper?-.001:.001)*k)*blink;
     p[2]+=faceZ(p[0],p[1]+shift)-faceZ(p[0],p[1]);
     p[1]+=shift;
     if(blink>0){
       const f=clamp((p[1]-lowerAt(u))/max(.00001,topAt(u)-lowerAt(u)));
       const domeDepth=.00087+pow(max(.00001,sin(PI*u)),.91)*(.0046+.0072*4*f*(1-f)+.0012*f);
       p[2]=max(p[2],faceZ(p[0],p[1])+domeDepth+k*(upper?.012:.009)+extra)
     }
     return p
   };
   function animatedLid(parent,m,U,VV,fn,options){
     const o=surf(parent,m,U,VV,fn,options),g=o.geometry;
     const samples=[];
     for(const stage of [.5,1]){
       blink=stage;
       const h=new T.BufferGeometry(),a=g.attributes.position.clone();
       for(let i=0;i<=VV;i++)for(let j=0;j<=U;j++){
         const q=fn(j/U,i/VV);a.setXYZ(i*(U+1)+j,q[0],q[1],q[2])
       }
       h.setIndex(g.index);h.setAttribute('position',a);h.computeVertexNormals();
       const suffix=s===1?'.L':'.R';
       a.name=(stage===.5?'BlinkHalf':'Blink')+suffix;
       h.attributes.normal.name=a.name;
       samples.push(h.attributes)
     }
     blink=0;
     g.morphAttributes.position=samples.map(o=>o.position);
     g.morphAttributes.normal=samples.map(o=>o.normal);
     g.morphTargetsRelative=false;o.updateMorphTargets();
     return o
   }
   for(const upper of [false,true]){
     const sign=upper?1:-1;
     const rim=animatedLid(eye,linen,105,upper?31:15,(u,v)=>{
       const x=s*X(u),k=pow(max(.00001,sin(PI*u)),.667);
       const limit=(upper?topAt(u):lowerAt(u))+sign*(upper?.03:.021)*k;
       const q=edgePoint(u,upper);
       const y=mix(q[1],limit,v);
       const gap=q[2]-faceZ(x,q[1]);
       const h=pow(max(.00001,sin(PI*u)),.884);
       const opened=gap*(1-v)**2+.00093*sin(PI*v)*k;
       let depth=opened;
       if(!upper){
         // Hermite falloff from the mobile edge to a tangent meeting the cheek.
         depth=gap*(1-v)**1.58;
       }
       if(blink>0){
         // Fanned surface from the mobile lash roots up to the orbital rim.
         const f=clamp((y-lowerAt(u))/max(.00001,topAt(u)-lowerAt(u)));
         const shell=.00087+h*(.0046+.0072*4*f*(1-f)+.0012*f)+k*(upper?.012:.009);
         const upperEdge=clamp(sign*(limit-y)/((upper?.03:.021)*k));
         depth=shell*upperEdge*upperEdge*(3-2*upperEdge);
       }
       const c=skinTone(x,(upper?topAt(u):lowerAt(u))+sign*.021*k*v);
       c.lerp(C(upper?0xab6a78:0xec9a98),k*.48*(1-v)**2);
       c.lerp(C(0xffdfd8),.427*bell((v-.423)/.27)*k);
       return [...G(x,y,depth-.00022*v**5),c]
     },{rev:s*sign<0,both:true});
     rim.name=upper?'Lid_fold':'Lid_margin'
   }
   function lineAt(t,v){
     // The inner sweep and the outer flick meet at the same lid tangent.
     const u=clamp(t),wing=clamp((t-1)/.194),h=sin(PI*u);
     const q=edgePoint(u,true),k=pow(u,18)*(1-blink);
     const outer=.031;
     const top=q[1]+(.00021+.021*pow(u,.766)+.0107*h-.003*u**4)*(1-.37*blink);
     const bottom=q[1]-(.0032+.0033*blink)*h-outer*k;
     const tip=topAt(1)+.003-.014*blink;
     const height=mix(mix(bottom,top,v),tip,wing)+.004*sin(PI*wing)*(1-v)*(1-blink);
     const root=q[2]-faceZ(q[0],q[1]);
     const d=root+.0018+.0018*sin(v*PI)+.0035*h+.005*pow(u,6);
     const extension=-.011*k*pow(1-v,1.3)*(1-wing);
     const x=s*(X(u)+extension+wing*.042*(1-.28*blink));
     // Continue around the temple at grazing angles rather than projecting
     // the eyeliner sideways from a single fixed depth.
     return G(x,height,d+.014*wing+.007*wing*wing)
   }
   named('Velvet_liner',animatedLid(eye,inkMat,119,12,(i,v)=>{
     const t=i*1.194;
     const c=fade(0x1f0a1a,0x633749,.20+.394*v+.091*sin(t*21)*v);
     c.lerp(C(0x613e54),.92*eyeRamp(.913,1.007,t));
     c.lerp(C(0x9c6b86),.33*bell((v-.62+.11*cos(t*28))/.086,(t-.57)/.26));
     c.lerp(C(0x986577),.22*bell((v-.72)/.129,(t-.537)/.31));
     return [...lineAt(t,v),c]
   },{rev:s<0,both:true}));
   // Fine calligraphic lash blades grow in small staggered fans at the outer lid.
   function lash(start,len,rise,depth,base,upper){
     
     const tilt=upper?1:-1;
     const part=animatedLid(eye,inkMat,7,16,(i,t)=>{
       const a=upper?lineAt(start,.37):edgePoint(start,false,.0012);
       const w=base*(.91+.19*sin(PI*t))*pow(1.001-t,.958);
       const side=(i-.5)*w;
       const x=a[0]+s*(len*(t+.167*sin(t*PI))-side*.56);
       const y=a[1]+tilt*(rise*(.38*t+.62*t*t)*(upper?1-1.92*blink:1)+side);
       const z=a[2]+depth*(1-(1-t)**2)+.0017*sin(PI*i)-.13*abs(x-a[0])*t;
       const c=fade(upper?0x261126:0x64293e,0x80465b,.391*t+.063*sin(PI*i));
       return [x,y,z,c]
     },{both:true,rev:s*tilt>0});
     part.name='Lash'
   }
   for(const args of [[.929,.028,.014,.009,.006],[.95,.02,.011,.007,.006],[.899,.02,.013,.01,.004],[.856,.017,.011,.008,.003],[.767,.016,.009,.008,.0035],[.657,.012,.009,.007,.0028],[.537,.009,.008,.007,.0019]])
     lash(...args,true);
   const tissue=(start,end,yOff,w,depth,hex,name)=>{
     named(name,animatedLid(eye,linen,74,6,(u,v)=>{
       const t=mix(start,end,u),amp=pow(max(.00001,sin(u*PI)),.66);
       const [x,y,z]=edgePoint(t,false,depth*.741);
       return [x,y+yOff+(v-.5)*w*amp,z+.00076*sin(v*PI),fade(hex,0xf6b8aa,.19*pow(abs(2*v-1),2))]
     },{rev:s<0,both:true}))
   };
   tissue(.006,.999,-.0003,.00105,.00093,0xf8d2cc,'Waterline');
   tissue(.816,.999,.0013,.0037,.00181,0x42243a,'Lower_liner');
   tissue(.292,.716,.0001,.0033,.00155,0x352035,'Tear_light');
   for(let j=0;j<5;j++)lash(.831+.034*j,.002+.00072*j,.0012+.00051*sin(j),.003,.0009+.00016*j,false);
   // The crease and brow fade into the surrounding skin at the inner ends.
   named('Crease',animatedLid(eye,linen,80,5,(u,v)=>{
      const t=.016+.976*u,h=pow(max(.0001,sin(PI*u)),.61);
      const y=topAt(t)+.0099+.0241*h+.0025*t+(v-.5)*.00212*h*(1-.71*blink)-.009*blink*h;
      return [...G(X(t)*s,y,.0013+blink*.006*h),fade(0x975263,0xe6a29e,.7-.514*h+.223*v)]
   },{rev:s<0}));
   named('Brow',smiling(face,linen,76,9,(u,v)=>{
      const x=s*(.079+.208*u),w=.0047*pow(max(.0001,sin(PI*u)),.43)*(1.36-.89*u);
      const y=-.022+softSmile*.0072*(1-.82*u)+.003*u+.022*sin(PI*u)-.0032*u**2+w*(v-.5);
      const c=fade(0x715466,0xc99da6,.222+.17*v+.137*cos(u*22)+.17*cos(u*13));
      return [...G(x,y,.0018+.0015*sin(PI*v)),c]
   },{rev:s<0}));

   // The front of the pinna rolls into a recessed bowl and a branching antihelix.
   // The back and front share a continuously tapered rim all the way to the tip.
   const contours=[
     [.296,-.18,-.013,.032,.035,.029],
     [.36,-.179,-.011,.086,.076,.046],
     [.417,-.162,-.005,.081,.074,.041],
     [.502,-.142,-.012,.064,.053,.038],
     [.58,-.122,-.018,.043,.03,.027],
     [.645,-.108,-.028,.021,.011,.013],
     [.688,-.092,-.038,.001,.0006,.0008]
   ];
   function earPoint(t,h,side=1,d=0){
     const [x,y,z,high,low,w]=interpolate(contours,t);
     const shell=sqrt(max(0,1-h*h));
     const concha=bell((h+.03)/.56,(t-.476)/.47);
     const helix=.216*bell((h-.715)/.17)+.15*bell((h+.731)/.17);
     const depth=side>0?1.096+helix-.655*concha:1;
     return [x*s,y+(h>0?high:low)*h,z+side*shell*w*depth+d]
   }
   const shell=named('Pinna',surf(face,skin,56,51,(u,t)=>earPoint(t,sin(u*TAU),cos(u*TAU)>0?1:-1),{loop:true,caps:true,rev:s>0}));
   named('Inner_ear',surf(face,mat(0xffffff,.72),38,52,(u,v)=>{
     const t=.117+.829*u,h=(v-.5)*1.35*pow(max(.0001,sin(u*PI)),.49);
     const c=fade(0xffe2da,0xba5468,pow(sin(PI*v),.573)*(.85-.461*u)*pow(sin(PI*u),.49));
     return [...earPoint(t,h,1,.00076),c]
   },{rev:s<0}));
   for(const path of [[[.19,-.41],[.33,-.19],[.47,-.077],[.633,.061],[.81,.138]],
                      [[.241,.315],[.308,.184],[.351,-.059],[.43,-.115]]]){
     const rows=Array.from({length:21},(_,i)=>{
       const q=i/20,[t,h]=interpolate(path,q);
       return [...earPoint(t,h,1,.00076),.0001+.007*pow(sin(PI*q),.674)*(1-.39*q),.0001+.0061*sin(PI*q)]
     });
     named('Ear_fold',strand(face,mat(0xffc9be,.74),rows,11,2))
   }


 }
 // Broadly painted animation normals leave the profile intact while softening
 // the small cast-like shadows below the nose, lower lid and cupid's bow.
 const n=V(),target=V();
 face.traverse(o=>{
   if(!o.isMesh)return;
   const rim=['Lid_fold','Lid_margin'].includes(o.name);
   const lip=['Upper_lip','Lower_lip','Nostril_fold'].includes(o.name);
   if(o!==headShell&&!rim&&!lip)return;
   for(let stage=-1;stage<(o.geometry.morphAttributes.position?.length??0);stage++){
   const pos=stage<0?o.geometry.attributes.position:o.geometry.morphAttributes.position[stage];
   const norm=stage<0?o.geometry.attributes.normal:o.geometry.morphAttributes.normal[stage];
   for(let i=0;i<pos.count;i++){
     let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     if(z<.124||y<-.442||y>.02)continue;
     n.fromBufferAttribute(norm,i);
     const nose=bell(x/.064,(y+.273)/.05);
     const pout=bell(x/.063,(y+.35)/.032);
     const k=rim?.817:clamp(.802*nose+.627*pout+.136*bell(x/.094,(y+.203)/.115),0,.854);
     if(k<.001)continue;
     target.set(2.27*x,-clamp(-(y+.18),0,.26)*1.39,1).normalize();
     n.lerp(target,k).normalize();norm.setXYZ(i,n.x,n.y,n.z)
   }
   }
 });

}
function makeHorns(p){
 for(const s of [-1,1]){
  const part=group(p,s===1?'Pearl_horn_R':'Pearl_horn_L');
  const rows=[[.347,.121,-.077,.128],[.434,.207,-.089,.139],[.498,.331,-.081,.114],[.486,.448,-.071,.085],[.446,.571,-.08,.059],[.445,.681,-.105,.034],[.478,.768,-.143,.013],[.502,.799,-.169,.0002]].map(([x,y,z,r])=>[x*s,y,z,r]);
  // Contiguous keratin. Each scute flares over the preceding one and narrows to a fluted point.
  const core=strand(part,0xbab0cf,rows.map(([x,y,z,r])=>[x,y,z,r*.895]),24,7);
  const enamel=mat(0xffffff,.384,.127);
  const cuts=[0,.122,.226,.325,.421,.515,.612,.702,.794,.889,1];
  function edge(t,a){
    const taper=sin(t*PI)**.57;
    const p=a*5+s*t*1.24+.44;
    return t+.58*taper*(.014*cos(p)-.009*pow(max(0,-cos(p)),7)+.006*sin(a*2+.51))
  }
  for(let j=0;j<cuts.length-1;j++){
    const t0=cuts[j],t1=cuts[j+1];
    const scute=surf(part,enamel,80,14,(u,v)=>{
      const a=TAU*u,phase=a*5+s*t0*1.24+.44;
      const t=clamp(mix(edge(t0,a)-.004,edge(t1,a)+.004,v)),{o,right,front,w}=core.frame(t);
      const crest=pow(max(0,-cos(phase)),9);
      const hook=pow(clamp((-s*sin(a)+.15)/1.15),19);
      const flare=bell((v-.185)/.219);
      let r=w*(1.104+.029*cos(phase)+.068*flare+.023*sin(v*PI)+.087*crest*flare+.15*hook*flare);
      r-=w*(.074*pow(1-v,10)+.052*pow(v,9));
      let col=fade(0xbeafd2,0xfffaf9,.58+.165*cos(phase)+.087*cos(a)+.125*sin(PI*v)+.089*t);
      col.lerp(C(0x806c99),.78*pow(1-v,7)+.62*pow(v,7));
      col.lerp(C(0xfffaff),.55*bell((v-.221)/.075));
      return [...o.addScaledVector(right,sin(a)*r).addScaledVector(front,cos(a)*r*.977).toArray(),col]
    },{loop:true,rev:true,both:true});
    scute.name='Pearl_scute_'+(j+1)
  }
 }
}
