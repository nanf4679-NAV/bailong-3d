function arms(body,raw=false){
 if(raw){
 const hands=group(body,'Hands');
 function finger(rows){
   const r=rows[rows.length-1];
   strand(hands,skin,rows,14,5);
   ball(hands,skin,...r,.97*r[3],r[3],14)
 }
 strand(hands,skin,[
 [1.086,5.285,.411,.044,.039],[1.172,5.366,.455,.064,.061],[1.237,5.396,.469,.072,.089],[1.327,5.413,.498,.057,.113],[1.393,5.437,.5,.049,.094],[1.429,5.454,.504,.019,.058],[1.44,5.469,.5,.001,.001]],22,5);
 finger([[1.187,5.38,.47,.042],[1.239,5.455,.519,.041],[1.298,5.499,.557,.033],[1.352,5.561,.565,.026],[1.379,5.606,.563,.017]]);
 finger([[1.32,5.439,.426,.031],[1.411,5.465,.422,.027],[1.509,5.537,.417,.022],[1.573,5.585,.41,.018],[1.611,5.592,.407,.012]]);
 finger([[1.349,5.428,.469,.03],[1.449,5.453,.471,.028],[1.532,5.479,.484,.021],[1.606,5.508,.477,.017],[1.641,5.507,.476,.011]]);
 finger([[1.348,5.404,.524,.029],[1.414,5.444,.536,.027],[1.451,5.531,.544,.021],[1.451,5.58,.564,.015],[1.436,5.606,.57,.011]]);
 finger([[1.322,5.395,.568,.025],[1.385,5.416,.583,.024],[1.408,5.481,.589,.019],[1.402,5.522,.585,.014],[1.393,5.551,.585,.01]]);
 strand(hands,skin,[[-.643,5.241,.398,.07,.067],[-.63,5.327,.42,.069,.062],[-.6,5.4,.462,.085,.054],[-.544,5.48,.493,.088,.057],[-.521,5.523,.499,.067,.049],[-.495,5.546,.504,.012,.014]],24,4);
 finger([[-.592,5.38,.443,.041],[-.515,5.425,.444,.036],[-.451,5.462,.445,.032],[-.401,5.517,.448,.021]]);
 for(let i=0;i<4;i++){
    let x=-.475-i*.036,y=5.51-i*.032,z=.494+.017*i,r=.029-i*.0018;
    if(!i)finger([[x-.052,y,z,r],[x-.012,y+.038,z,r],[x+.041,y+.062,z,.024],[x+.124,y+.064,z-.006,.021],[x+.155,y+.021,z-.017,.019],[x+.204,y-.011,z-.037,.013]]);
    else finger([[x-.04,y,z,r],[x,y+.032,z,r],[x+.059,y+.006,z+.013,r*.898],[x+.095,y-.022,z+.009,r*.826],[x+.092,y-.062,z-.017,r*.714],[x+.075,y-.073,z-.041,r*.54]])
 }
 }
 for(let s of [-1,1]){
   const side=raw?body:group(body,s>0?'Silk_sleeve_R':'Silk_sleeve_L');
   const A=s>0?[.357,5.595,.006]:[-.427,5.602,-.016],
   B=s>0?[.779,4.812,.167]:[-.719,4.659,.142],
   D=s>0?[1.172,5.366,.455]:[-.63,5.291,.405];
   const f=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
   const upper=[...A];upper[1]+=.135; upper[0]-=s*.056;
   const normal=V(...B).sub(V(...A)).cross(V(...D).sub(V(...B))).normalize().toArray();
   const vec=(a,b,c,t)=>f(f(a,b,t),f(b,c,t),t);
   const joint1=f(A,B,.783),joint2=f(B,D,.282);
   let curve=[
     [...upper,.009],[...f(upper,A,.26),.109],[...f(upper,A,.61),.152],[...A,.161],
     [...f(A,B,.176),.151],[...f(A,B,.413),.135],[...f(A,B,.625),.113],[...joint1,.104]
   ];
   for(let j=1;j<=8;j++){
     const t=j/8;
     let pt=vec(joint1,B,joint2,t);
     pt[1]-=.039*sin(t*PI);
     curve.push([...pt,.102+.011*t]);
   }
   curve.push([...f(B,D,.44),.104],[...f(B,D,.598),.091],[...f(B,D,.816),.072],[...D,.058]);
   if(raw){const arm=strand(side,mat(0xffffff,.66),curve,32,4,(t,s,c)=>fade(0xffe4dd,0xf9aea4,.194*bell((t-.578)/.103)+.062*(1-c)),normal);
   arm.name='Arm';continue}
   const inset=s>0?.045:0;
   const band=strand(side,silk,[[...f(A,B,.255+inset),.159],[...f(A,B,.282+inset),.16],[...f(A,B,.416+inset),.149],[...f(A,B,.445+inset),.153]],32,5);
   for(let t of [.034,.901,.982])trim(side,t>.935?silverHi:silver,u=>band.point(u*TAU,t),.012,36,true);
   const cuff=strand(side,moon,[[...f(B,D,.596),.107],[...f(B,D,.665),.098],[...f(B,D,.809),.084],[...f(B,D,.985),.081]],32,5);
   for(let t of [.011,.084,.969])trim(side,t<.05?metalDark:silverHi,u=>cuff.point(u*TAU,t),.009,34,true);
   for(let i=0;i<6;i++)trim(side,silver,t=>cuff.point((i+.057*sin(t*TAU))*TAU/6,t),.003,18);
   let [x,y,z]=band.point(0,.548);
   drop(side,x,y,z+.005,.092,.147,opal).rotation.z=s*.42;
   let [cx,cy,cz]=cuff.point(.61*s,.048);
   if(s<0)tassel(side,cx,cy,cz+.017,.126);
   const wrist=(u,v,d)=>{const f=cuff.frame(v);return f.o.addScaledVector(f.right,(d+f.w)*sin(u)).addScaledVector(f.front,(d+f.d)*cos(u)).toArray()};
   const lace=brocade(side,wrist,'Wrist_embroidery');
   for(let j=0;j<6;j++)lace.bloom((j+.5)*TAU/6,.102,.416,.805,.441);
   lace.finish();
   const drape=group(side,s>0?'Drape_R':'Drape_L');
   if(s>0){
     tassel(drape,.959,5.249,.816,.143);
     const jewelPendant=drape.children.at(-1);
     jewelPendant.rotation.z=.207;
     jewelPendant.rotation.x=-.36;
     jewelPendant.traverse(o=>{o.foreFall=true})
   }
   const firstRing=drape.children.length;
   // Each ring follows the cloth from the armband to the scalloped opening.
   // Centre, half-width, depth and pleat height are in the new rest frame.
   const falls=s>0?[
     [.411,5.407,.661,.144,.145,.004],
     [.438,5.31,.738,.157,.159,.01],
     [.389,5.129,.837,.124,.179,.018],
     [.401,4.911,.876,.145,.184,.029],
     [.448,4.628,.836,.164,.215,.038],
     [.503,4.266,.773,.213,.227,.046],
     [.562,3.936,.698,.268,.253,.052],
     [.643,3.526,.623,.292,.28,.054],
     [.729,3.155,.519,.343,.326,.064],
     [.873,2.846,.463,.403,.369,.073],
     [1.056,2.533,.416,.469,.407,.087]
   ]:[
     [-.396,5.253,-.133,.146,.146,.003],
     [-.564,5.04,-.075,.154,.163,.016],
     [-.697,4.702,-.074,.158,.201,.023],
     [-.788,4.279,.015,.163,.219,.029],
     [-.848,3.862,.134,.182,.226,.036],
     [-.951,3.442,.202,.227,.25,.042],
     [-1.093,3.008,.224,.273,.272,.05],
     [-1.202,2.572,.256,.321,.305,.053],
     [-1.297,2.135,.307,.365,.34,.064],
     [-1.362,1.689,.34,.417,.371,.074],
     [-1.438,1.256,.321,.491,.406,.083]
   ];
   const pleat=(a,v)=>a*5+s*(.77*sin(v*5.1)+.52*v)+.48*sin(3*a-4*v)+.16*sin(7*a+5*v);
   function sleeve(u,v,d=0){
     const a=TAU*u,S=sin(a),C=cos(a);
     const [cx,cy,cz,w,h,amp]=interpolate(falls,v);
     const phase=clamp(v/.268),k=1-phase*phase*(3-2*phase),r=s>0?.441:-.615,b=s>0?.538:.418;
     const edge=pow(v,3),q=pleat(a,v);
     const gather=1.18*cos(q)-.324*cos(2*q)+.12*sin(3*a-2*v);
     const billow=sin(PI*v);
     const bias=.058*billow*sin(6.4*v+.82*s)+.046*billow*sin(9*v-2.1*S);
     const rim=.061*sin(14*v+1.3*C)*billow;
     const fluting=.039*billow*cos(3*a-6.1*v+sin(a*4+1.2*v));
     const fold=.021*billow*sin(38*v-2.8*S+1.4*C)*bell((v-.255)/.245);
     const X=(w+amp*gather+fluting+fold+d)*S,Z=(h+amp*gather+fluting+fold+d)*C;
     return [cx+X*mix(1,sqrt(1-r*r),k)-Z*b*r*k+s*(bias+rim*(.32+.68*S*S)),
        cy+k*(X*r+Z*b*sqrt(1-r*r))+edge*(.115+.277*C-.137*s*S+.101*cos(q))+.071*v*sin(3*a+9*v)-.046*billow*(1-C),
        cz+Z*mix(1,sqrt(1-b*b),k)+.063*sin(8*v-a)*billow+.081*billow*sin(3.8*v)]
   }
   surf(drape,silk,160,149,(u,v)=>{
     const q=pleat(TAU*u,v);
     const valley=pow(.5-.5*cos(q),3);
     const shade=.017+.42*valley+.107*pow(.5+.5*cos(3*TAU*u-6.1*v),4)+.17*bell((v-.139)/.07)*(.55+.45*cos(3*q));
     return [...sleeve(u,v),fade(0xfffcff,0xab99cf,shade)]
   },{loop:true,both:true,rev:true});


   for(let v of [.002,.055,.902,.932,.99,1])trim(drape,v===1||v===.932?silver:silverHi,t=>sleeve(t,v),v>.88?.009:.007,68,true);
   const rt=s>0?.108:-.092;
   const ax=V(...sleeve(rt+.003,.84)).sub(V(...sleeve(rt-.003,.84))).normalize();
   const az=ax.clone().cross(V(...sleeve(rt,.838)).sub(V(...sleeve(rt,.842)))).normalize();
   const rose=knot(drape,...V(...sleeve(rt,.84)).addScaledVector(az,.022).toArray(),.077);
   rose.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ax,az.clone().cross(ax),az));
   const edging=brocade(drape,sleeve,'Sleeve_embroidery');
   for(let j=0;j<9;j++){
     const x=(j+.5)/9;
     edging.bloom(x,.876,.06,-.113,.83);
     for(let k of [-1,1]){
       edging.line([[x,.783],[x+.01*k,.743],[x+.041*k,.718],[x+.046*k,.671],[x+.034*k,.648],[x+.023*k,.672],[x+.033*k,.687]],.0073,0xbbabcf,.006);
       edging.line([[x,.784],[x+.01*k,.723],[x,.681]],.007,0xb3a1cb,.0051)
     }
   }
   edging.finish();
   for(let j=0;j<18;j++){
     const a=j/18;
     trim(drape,silverHi,t=>sleeve(a+t/18,.9-.029*sin(PI*t)),.0045,15);
     trim(drape,silver,t=>sleeve(a+t/18,.985-.041*sin(PI*t)),.004,16);
     ball(drape,silverHi,...sleeve(a+.5/18,.949),.014,.017,.014,10)
   }
   // Retain the chart coordinates for the offline cloth solver, including
   // the cords, pearls and the embroidered strands attached to this panel.
   const sew=(start,fn,k,U,VV)=>{
     const row=drape.children.slice(start),chart={fn,k,s,U,VV,base:row[0]};
     for(const ob of row)ob.traverse(o=>{if(o.isMesh)o.pattern=chart});
   };
   sew(firstRing,sleeve,0,160,149);
   // Overlapping bias-cut leaves. Pin one to the arm band, the other to
   // the outside of the forearm. Their free edges roll toward the viewer.
   for(let i=0;i<2;i++){
     const sections=s>0?(i?[
       [.753,5.289,.804,.069,.055,.006],[.78,5.281,.977,.067,.045,.011],
       [.812,5.135,1.064,.084,.08,.026],[.857,4.89,.993,.076,.135,.041],
       [.88,4.58,.9,.114,.159,.056],[.847,4.264,.736,.141,.155,.073],
       [.868,4.015,.693,.172,.157,.081],[.937,3.632,.625,.196,.189,.088]
     ]:[
       [.405,5.401,.802,.041,.014,.004],[.439,5.309,.929,.105,.023,.02],
       [.484,5.218,1.05,.143,.055,.031],[.457,5.098,1.13,.129,.067,.034],
       [.412,4.897,1.112,.134,.092,.048],[.456,4.647,1.113,.17,.12,.063],
       [.443,4.356,1.058,.188,.131,.076],[.496,4.031,1.01,.203,.171,.094]
     ]):i?[
       [-.446,5.18,.035,.069,.041,.006],[-.575,5.002,.066,.136,.08,.017],
       [-.663,4.812,.092,.147,.101,.03],[-.695,4.551,.128,.162,.12,.041],
       [-.726,4.25,.214,.197,.123,.061],[-.826,3.906,.284,.221,.169,.087]
     ]:[
       [-.388,5.179,-.054,.062,.041,.008],[-.486,4.976,-.073,.1,.071,.018],
       [-.575,4.698,-.088,.128,.1,.044],[-.597,4.381,.013,.162,.119,.061],
       [-.664,4.054,.1,.201,.171,.073]
     ];
     const foldAngle=(u,t)=>TAU*(1.47*u+.146*sin(t*5.56)-.15*i)+.62*(1-t)-.9;
     const flap=(u,t)=>{
       const [x,y,z,w,h,b]=interpolate(sections,t);
       const k=2*u-1,q=foldAngle(u,t);
       const lift=sin(t*6*PI+.46*i+1.7*k);
       const flow=.054*sin(PI*t)*cos(t*10+1.9*k)+.017*sin(t*17-1.5*k)*sin(PI*t);
       const tuck=.045*bell((t-.31-.091*k)/.054)-.017*bell((t-.246-.086*k)/.044);
       return [x+w*k+b*1.26*lift*k*k+flow,
          y+h*k+.143*t*t*cos(q-.92)-(.032+.089*t)*sin(PI*u)+.042*sin(13*t+3*k)*sin(PI*t),
          z+tuck+.036*sin(t*10+3*k)*sin(PI*t)-.016*k*k*(1-t)+b*(1.26*cos(q)+.43*cos(2*q-.64)+.44*lift)-.029*k*k*t]
     };
     const mark=drape.children.length;
     surf(drape,silk,40,76,(u,t)=>[...flap(u,t),fade(0xfffcff,0xab98cd,.025+.58*pow(.5-.5*cos(foldAngle(u,t)),2)+.116*t*t+.24*pow(2*u-1,12))],{both:true,rev:true});
     for(let u of [0,1])trim(drape,silver,t=>flap(u,t),.0063,63);
     trim(drape,silver,t=>flap(t,1),.005,44);
     sew(mark,flap,1+i,40,76);
     if(s>0&&i)for(const o of drape.children.slice(mark))o.foreFall=true;
   }

 }
 if(raw)return; // Small floating companion
 const cloud=group(body,'Cloud_spirit',1.606,6.016,.60);
 surf(cloud,mat(0xffffff,.52),112,44,(u,v)=>{
   const a=TAU*u,b=(v-.5)*PI,h=cos(b),r=.186;
   const x=r*h*sin(a),y=r*sin(b)*.846,z=r*h*cos(a)*.893;
   const angle=atan2(y/.856,x),f=.92+.098*cos(7*angle+.89)-.024*cos(14*angle+1.78);
   const w=mix(1,f,clamp(1-pow(z/.164,2)));
   return [x*w*1.157,y*w*1.164,z,fade(0x8db3ff,0xfaffff,.38+2.94*y+.12*cos(a))]
 },{loop:true,caps:true});
 for(let s of [-1,1]){
   ball(cloud,mat(0x2047ac,.18,.12),s*.056,.014,.154,.034,.055,.016,26).rotation.y=.294*s;
   ball(cloud,white,s*.056-.008,.039,.169,.011,.014,.005,16);
   ball(cloud,white,s*.056+.009,.021,.172,.004,.004,.002,12);
 }
 cloud.rotation.z=.244;
 for(const [x,y,z,r] of [[-.279,.049,-.03,.037],[.232,-.157,.017,.025],[-.155,-.204,0,.021],[.184,.233,.045,.024]]){
    jewel(cloud,x,y,z,.264*r,r,.24*r,opal);jewel(cloud,x,y,z,.729*r,.21*r,.205*r,opal);
 }
}
