function makeHair(p,body){
 const hair=group(p,'Silvery_hair'),long=group(body,'Cascades');
 function lock(parent,rows,kind=0,edge=true,painted=false){
   const start=parent.children.length;
   const seed=2.345*rows[1][0]+6.41*rows.at(-1)[0]+3.44*rows.at(-1)[1];
   const backLock=parent.name==='Silver_fall',fringe=parent===hair&&edge&&rows.length<=7;
   const accent=fringe||backLock||kind<.4&&edge;
   const N=accent?60:kind<.57?38:30;
   const channels=(a,t)=>{
     const g=a+.098*sin(5*t+seed)+.039*cos(9*t+seed)*sin(a);
     return .53*pow(.5+.5*cos(7*g+seed),6)+.43*pow(.5+.5*cos(11*g-seed+.64*t),5)
   };
   const side0=backLock?-1:1;
   const temple=parent===hair&&rows[0][1]>.46&&rows.at(-1)[1]<-.87&&rows[0][2]>.1;
   const rear=parent===long||backLock;
   const obj=strand(parent,mat(0xffffff,.51,.021),rows,N,accent?8:7,(t,s,c,q,a)=>{
     const stripe=channels(a,t)*(painted?.19:temple?.44:.78);
     const k=.525+.13*c*side0+.216*bell((t-.367)/.313)-.046*s+.054*cos(s*8+t*1.2)+.036*cos(16*s+.64*t)
       -.12*pow(abs(s),4)-.115*kind-.38*stripe;
     const color=fade(0xb9add5,0xfffcff,k+.046);
     if(rear)color.lerp(C(0xd7ccf0),.21*bell((t-.73)/.19));
     if(temple)color.lerp(C(0xfffcff),.12+.32*bell((t-.477)/.09));
     if(parent===long&&q[2]<-.067)color.lerp(C(0x85779f),.69*bell((q[1]-5.861)/.471,q[0]/.45));
     if(painted){
       const taper=pow(abs(s),6.1);
       color.lerp(C(0xa293bc),.375*taper);
       const nib=.53+.11*cos(seed+13*s)+.21*sin(seed+24*s);
       const glint=bell((q[1]-.094-.106*taper+.024*sin(seed+6*s))/(.051*nib));
       color.lerp(C(0xffffff),.981*glint*bell((s-.035)/.616))
     }
     color.lerp(C(0xe4eaff),.14+.067*sin(a*8));
     const mirror=bell((t-.358+.022*cos(16*s)+.035*s-.047*cos(seed))/.048)*(.55+.43*cos(s*10+seed));
     color.lerp(C(0xffffff),.83*mirror);
     if(temple){
       const light=.54*bell((s+.27+.164*sin(9*t))/.39,(t-.6)/.24)+.37*bell((s-.46)/.123,(t-.69)/.255);
       color.lerp(C(0xfffcff),light);
       color.lerp(C(0xbcb0d5),.245*bell((s-.702)/.182,(t-.691)/.19))
     }
     return color
   });
   // Vary the strand section through the twist. Carry the sculpted profile through to each inlay.
   const pos=obj.geometry.attributes.position;
   function section(a,t,f){
     const {o,right,front,w,d}=f;
     const amp=pow(max(.001,sin(t*PI)),.41);
     const q=1-amp*(accent?.063:.048)*channels(a,t);
     return o.clone().addScaledVector(right,w*sin(a)*q).addScaledVector(front,d*cos(a)*q).toArray()
   }
   obj.point=(a,t)=>section(a,t,obj.frame(t));
   for(let i=0;i<=obj.frames;i++){
     let t=i/obj.frames,f=obj.frame(t);
     for(let j=0;j<N;j++)pos.setXYZ(i*N+j,...section(TAU*j/N,t,f))
   }
   obj.geometry.computeVertexNormals();
   if(edge){
     for(const a of [-1.37,1.345]){
       const ps=Array.from({length:24},(_,i)=>obj.point(a,.06+i*.04));
       stroke(parent,painted?0x71617c:kind?0xa897bd:0xb6aacf,ps,painted?.00105:temple?.00088:kind?.00138:.00118,5).binding=[.06,.98]
     }
   }
   if(accent&&!painted){
     const n=backLock?4:3;
     for(let j=0;j<n;j++){
       const t0=.082+.09*(1+cos(j*4+seed)),t1=.979-.048*(1+sin(seed+j*5));
       const pts=Array.from({length:35},(_,i)=>{
         const t=mix(t0,t1,i/34);
         const a=(backLock?PI:0)+mix(-.996,.998,(j+.174)/(n-.63))+.182*sin(t*5+seed+j*.83)+.046*sin(3*seed);
         return obj.point(a,t)
       });
       strand(parent,j===1?0xfffaff:0xe1d9f1,pts.map((q,k)=>[...q,.00009+.00165*sin(PI*k/34)]),6,1).binding=[t0,t1]
     }
   }
   // Slim blade-shaped secondary locks with separate, lifted tips.
   if(accent&&rows.length>=5&&!painted){
     const side=sin(seed*5)>0?1:-1;
     for(const j of backLock||fringe?[0,1]:[0]){
       const s=j?-side:side;
       const t0=j?.35:.18,t1=temple?.923:.995;
       const sideLock=Array.from({length:30},(_,i)=>{
         const a=i/29,t=mix(t0,t1,a),f=obj.frame(t);
         const {o,right,front,w,d}=f,g=pow(max(.0003,sin(PI*a)),.72);
         const turn=s*(.8+.261*sin(a*4+seed)+.44*(j-.5));
         const size=(temple?.241:j?.071:.136)*g*mix(w,fringe?.07:.128,.4);
         const delta=fringe?.009:backLock?.074:temple?.041:.035;
         const spread=temple?.068*bell((a-.81)/.173)+.025*a*a:delta*(sin(PI*a)*(.43+.37*cos(seed+5*a))+a*a);
         o.addScaledVector(right,w*sin(turn)+s*spread).addScaledVector(front,side0*(d*cos(turn)+size*.142-.005*(1-g)));
         o.y-=(temple?.043:j?.028:.01)*a*a; o.z+=side0*delta*.5*a*a;
         return [...o.toArray(),size+.00018,size*.496+.00011,turn*side0*.52]
       });
       const layer=strand(parent,mat(0xffffff,.51,.021),sideLock,10,1,(t,s,c)=>fade(0xbcafd7,0xfffdff,.64+.25*c*side0+.074*cos(17*t)));
       layer.binding=[t0,t1];
     }
   }
   // Tapered flyaways share the same rest-arc coordinates as the parent lock.
   if(!painted&&edge&&kind<.65&&rows.length>4&&!(rows.at(-1)[1]<0&&rows.at(-1)[1]>-.24)){
     const end=rows.at(-1),side=end[0]>0?1:-1,len=rows.length;
     const longLock=len>=8,top=end[1]>.55&&end[1]<1;
     for(const side2 of longLock?[-1,1]:[side]){
       let r=temple?.0021:longLock?.004:.003;
       const cable=Array.from({length:23},(_,j)=>{
         const u=j/22,t=.18+(temple?(side2<0?.708:.761):.817)*u;
         const {o,right,front,w,d}=obj.frame(t);
         const amp=sin(PI*u);
         const gap=(temple?.021:longLock?.048:.021)*pow(max(0,amp),.76)*(.69+.31*sin(9*u+end[0]*5+side2));
         const a=side2*(1.189+.343*sin(4.09*u+end[0]*5.4));
         o.addScaledVector(right,w*sin(a)+side2*(gap-.012*(1-u))).addScaledVector(front,(d*cos(a)+.004*amp)*(parent.name==='Silver_fall'?-1:1));
         o.x+=side2*u*u*(top?.021:longLock?(end[1]<0?.006:.038):.021);
         o.y-=.016*u*u;
         return [...o.toArray(),r*pow(max(.0001,sin(PI*u)),.76),.53*r*max(.0001,sin(PI*u))]
       });
       const ribbon=strand(parent,mat(0xfdf8ff,.57),cable,8,2);
       ribbon.binding=[.18,temple?(side2<0?.888:.941):.997]
     }
   }

   obj.temple=temple;obj.rear=rear;obj.fringe=painted;for(const o of parent.children.slice(start))o.guide=obj;
   return obj
 }
 // Shoulder falls. The large planes, crossing locks and flyaways have
 // distinct silhouettes. The fine strokes are bound by arc length to the
 // corresponding strand so they stay on its surface in a drag.
 function shoulderFall(side,key,points,depth=0,details=1){
   const rows=points.map(([x,y,z,w,d,tw=0])=>[side*x,y,z,w,d,side*tw]);
   const phase=key.length*1.07+side*.62+depth*1.32;
   const res=details===2?92:details?60:28;
   const ribs=(a,t)=>{
     const u=a+.114*sin(7*t+phase)+.071*sin(11*t);
     return .66*pow(.5+.5*cos(6*u+phase),8)+.34*pow(.5+.5*cos(11*u-1.4*t),7)
   };
   const outer=strand(long,mat(0xffffff,.51,.021),rows,res,10,(t,s,c,q,a)=>{
     const edge=abs(s),strandShade=ribs(a,t);
     const cut=pow(edge,5),band=s+.13*sin(7*t+phase);
     const high=bell((band-.335)/.236)+.7*bell((band+.521)/.1);
     const streak=.5+.5*cos(a*19+.72*cos(t*7+phase)+phase);
     let lift=.46+.13*c-.245*depth+.095*cos(7*t+phase)+.04*streak-.41*cut-.346*strandShade;
     const col=fade(0xa295c3,0xfffaff,lift);
     col.lerp(C(0xffffff),clamp(.46*high+.13*bell((band+.03)/.061)));
     col.lerp(C(0x8975b6),.54*bell((band+.26)/.078)+.15*pow(streak,9));
     // Tapered pools of reflected light and cooler facets inside the bend.
     const split=clamp((band-.11-.148*cos(12*t+phase))/.062);
     const mid=bell((t-.543)/.169,(band-.48)/.326);
     col.lerp(C(0x9281b3),clamp(split*mid*(.44+.26*depth)+.30*bell((q[1]-4.304)/.097,(band+.63)/.22)));
     const flash=clamp(1-(abs(q[1]-4.766-.068*side*s-.07*cos(8*a+phase)-.173*depth)-.016)/.028);
     col.lerp(C(0xffffff),flash*(1-cut)*(.41+.58*streak));
     const shine=bell((q[1]-4.708-.122*side*s-.045*cos(13*a+phase)-.164*depth)/(.075+.053*streak));
     col.lerp(C(0xfffdff),.9*shine*(1-cut)*(.46+.49*streak));
     col.lerp(C(0x85789f),.58*bell((q[1]-5.93)/.495,q[0]/.55));
     return col
   });
   outer.name='Cascade_'+key+(side<0?'_R':'_L');
   outer.guide=outer;outer.rear=true;outer.sleeveSide=side<0?0:1;
   const surface=(a,t,f=outer.frame(t))=>{
     const {o,right,front,w,d}=f;
     const k=1-.126*ribs(a,t)*sin(PI*t);
     return o.clone().addScaledVector(right,sin(a)*w*k).addScaledVector(front,cos(a)*d*k)
   };
   const pos=outer.geometry.attributes.position;
   for(let i=0;i<=outer.frames;i++){
     const t=i/outer.frames,f=outer.frame(t);
     for(let k=0;k<res;k++)pos.setXYZ(i*res+k,...surface(TAU*k/res,t,f).toArray())
   }
   outer.geometry.computeVertexNormals();
   // Long intermittent glints and lavender separations follow both faces.
   const strokeSet=details===2?[
     [-.91,.213,.936,.00136,0x84719f],[-.512,.259,.649,.00232,0xfffeff],
     [-.338,.411,.832,.00106,0xb5a8d1],[.181,.251,.743,.00188,0xfffeff],
     [.738,.321,.897,.00132,0x9786b4],[2.44,.183,.783,.00121,0xc4b4dd],
     [3.52,.219,.87,.00249,0xfffdff]
   ]:details?[[.655,.195,.908,.0011,0xa18ab9],[-.152,.324,.861,.00175,0xfffcff]]:[];
   for(const [angle,start,end,w,col] of strokeSet){
     const rows=Array.from({length:76},(_,i)=>{
       const u=i/75,t=mix(start,end,u),f=outer.frame(t);
       const a=side*(angle+.11*sin(7*t+phase)+.07*sin(10*t+angle));
       const p=surface(a,t,f);
       const r=.00004+w*pow(max(0,sin(PI*u)),.84)*(.89+.11*sin(28*t+angle));
       return [...p.toArray(),r,r*.74]
     });
     const streak=strand(long,mat(col,.58),rows,6,1);
     streak.name=outer.name+'_silk';streak.guide=outer;streak.binding=[start,end]
   }
   // A pointed secondary blade lifts away through the bend. It shares the
   // guide, including the interval from the split to the tapered end.
   if(key==='wave'||key==='curl'){
     const sweep=key==='wave',a=sweep?.335:.273,b=sweep?.883:.793;
     const bladeRows=Array.from({length:58},(_,i)=>{
       const f=i/57,t=mix(a,b,f),{o,right,front,w,d}=outer.frame(t);
       const amp=sin(PI*f),width=(sweep?.012:.007)*pow(max(0,amp),.68)*(1.25-.79*f);
       const gap=sweep?.042*bell((f-.68)/.194):.029*bell((f-.424)/.188);
       const along=sweep?.635+.30*cos(7*f+2.3):-.618-.13*sin(f*4.2);
       o.addScaledVector(right,side*(w*along+(sweep?gap:-gap)*amp))
        .addScaledVector(front,d*(.642+.481*amp)+.009*amp);
       o.y-=(sweep?.051:.049)*f*f; o.x+=side*(sweep?.117:-.042)*f**5;
       return [...o.toArray(),width+.0001,width*.48+.00008,side*.61*cos(f*5)]
     });
     const blade=strand(long,mat(0xffffff,.51,.021),bladeRows,16,1,(t,s,c)=>fade(0xaba0c4,0xfffbff,.54+.38*c-.15*abs(s)));
     blade.name=outer.name+'_split';blade.guide=outer;blade.binding=[a,b]
   }
   return outer
 }
 function outerLocks(s){
   const fall=(key,points,depth,detail)=>shoulderFall(s,key,points.map(([x,y,z,w,d,a])=>{
     const k=s>0?clamp((5.81-y)/1.62):0;
     return [x+k*(.045*sin(6*y)-.066),y-.261*k,z-.068*k,w,d,a]
   }),depth,detail);
   fall('inner',[
     [.185,6.37,-.123,.028,.023],[.347,6.11,-.208,.12,.075],[.427,5.83,-.239,.141,.079],
     [.534,5.52,-.321,.13,.077,.18],[.635,5.235,-.331,.103,.065,.35],
     [.677,4.965,-.316,.084,.052,.24],[.762,4.72,-.298,.076,.046,-.09],
     [.864,4.482,-.274,.069,.038,-.29],[.881,4.31,-.246,.052,.03,-.13],
     [.806,4.107,-.227,.039,.024,.24],[.717,3.966,-.264,.023,.014,.43],
     [.694,3.84,-.318,.012,.008,.26],[.753,3.751,-.345,.00025,.00018,.21]
   ],.65,1);
   fall('wave',[
     [.239,6.314,-.092,.032,.025],[.431,6.103,-.133,.129,.082],[.506,5.797,-.163,.136,.083],
     [.582,5.537,-.192,.116,.069,.06],[.687,5.301,-.194,.109,.058,.33],
     [.733,5.056,-.178,.099,.053,.59],[.843,4.858,-.163,.092,.045,.085],
     [1.017,4.683,-.161,.077,.04,-.25],[1.105,4.495,-.182,.067,.035,-.61],
     [1.076,4.311,-.208,.046,.028,-.16],[.944,4.149,-.239,.026,.019,.22],
     [.856,4.087,-.235,.019,.013,.51],[.817,3.982,-.245,.01,.006,.91],[.87,3.914,-.226,.00013,.00016,.68]
   ],.03,2);
   fall('outer',[
     [.329,6.18,-.122,.019,.013],[.476,5.912,-.194,.073,.036],[.535,5.66,-.193,.067,.041],
     [.619,5.389,-.204,.057,.033,.15],[.77,5.164,-.206,.047,.024,.46],
     [.935,5.042,-.235,.047,.023,.16],[1.093,4.93,-.244,.035,.018,-.49],
     [1.198,4.791,-.251,.03,.017,-.88],[1.212,4.656,-.259,.027,.014,-.55],
     [1.156,4.511,-.27,.018,.009,.03],[1.076,4.402,-.225,.013,.007,.32],
     [1.004,4.286,-.163,.007,.003,.14],[1.028,4.19,-.137,.00011,.0001,.3]
   ],.49,1);
   fall('curl',[
     [.481,5.825,-.17,.016,.011],[.574,5.552,-.167,.055,.028],
     [.68,5.308,-.136,.051,.024,.31],[.776,5.102,-.116,.048,.022,.52],
     [.899,4.963,-.106,.046,.022,.02],[.976,4.824,-.092,.044,.018,-.42],
     [.992,4.699,-.1,.038,.019,-.63],[.983,4.565,-.117,.03,.018,.1],
     [.979,4.439,-.11,.021,.012,.34],[.995,4.331,-.078,.015,.009,.5],
     [1.079,4.26,-.065,.008,.005,.31],[1.167,4.316,-.07,.00015,.00018,.21]
   ],.09,1);
   fall('wisp',[
     [.562,5.614,-.214,.005,.003],[.673,5.359,-.178,.015,.008],
     [.817,5.123,-.149,.013,.006],[1.061,4.882,-.163,.01,.005],
     [1.255,4.704,-.167,.007,.004],[1.294,4.546,-.191,.005,.003],
     [1.241,4.42,-.21,.004,.002],[1.137,4.374,-.235,.003,.0015],
     [1.087,4.406,-.225,.00015,.00013]
   ],.26,0)
 }

 lathe(group(hair,'Hair_base'),0xd2c8e6,[[-.5,0,-.26,.304,.092],[-.295,0,-.216,.382,.194],[-.038,0,-.094,.427,.311,.365],[.167,0,-.034,.435,.342,.427],[.343,0,-.027,.376,.328,.368],[.43,0,-.023,.306,.285,.296],[.499,0,-.018,.209,.189,.22],[.535,0,-.031,.11,.122,.14],[.545,0,-.047,.007,.01,.013]],64,6);
 for(let s of [-1,1]){
   const sym=a=>a.map(([x,...r])=>[s*x,...r]);
   for(let j=0;j<6;j++){
     let u=j/5,a=.137+u*1.638;
     let x=sin(a),z=-cos(a);
     lock(hair,[
     [s*.019*x,.517,-.046+.018*z,.032,.025],
     [s*.268*x,.435,-.033+.289*z,.116,.047],
     [s*.424*x,.224,-.027+.433*z,.121,.054],
     [s*.447*x,-.094,-.043+.447*z,.13,.068],
     [s*.438*x,-.354,-.082+.439*z,.129,.091],
     [s*.48*x,-.55,-.116+.448*z,.113,.084],
     [s*.542*x,-.869,-.089+.439*z,.09,.064],
     [s*.615*x,-1.106,-.109+.39*z,.044,.039],
     [s*.647*x,-1.22,-.083+.329*z,.0005,.001]
     ].map(([x,y,z,w,d])=>[x,y,z,w,d,a*s]),.55,false)
   }
   lock(hair,sym([[.024,.467,.135,.042,.019],[.172,.391,.221,.117,.039],[.319,.227,.219,.122,.047],[.375,.009,.191,.096,.051],[.406,-.216,.166,.096,.062],[s>0?.362:.417,-.465,s>0?.191:.193,.071,.043],[s>0?.236:.409,-.661,s>0?.434:.291,.043,.028],[s>0?.101:.458,-.844,s>0?.529:.392,.03,.017],[s>0?.088:.453,s>0?-.982:-.956,s>0?.567:.424,.014,.01],[s>0?.163:.358,s>0?-1.069:-1.009,s>0?.579:.439,.0002,.00016]]));
   lock(hair,sym([[.253,.337,.228,.044,.021],[.36,.165,.247,.056,.022],[.39,-.052,.237,.052,.022],[.351,-.207,.256,.046,.02],[.278,s>0?-.29:-.304,.301,.024,.013],[s>0?.155:.22,s>0?-.315:-.334,.322,.00014,.00024]]),.22,true,true);
   lock(hair,sym([[.292,.203,.245,.036,.016],[.381,.039,.245,.047,.026],[.419,-.191,.173,.038,.027],[.497,-.31,.094,.019,.016],[.575,-.259,.059,.001,.002]]),.42,false);
   lock(hair,sym([[.263,.334,.096,.043,.033],[.423,.146,.106,.036,.024],[.541,.013,.082,.018,.018],[.644,-.018,.04,.013,.009],[.701,.017,.038,.0007,.0006]]),.26,false);
   for(let i=0;i<3;i++){
     const k=i/4,n=1-k,h=.016;
     const x=.104+i*.097;
     const pts=[[x*.47,6.506-.24*k,-.092-.098*n,.032,.025],[x*.876,6.106,-.128-.237*n,.134,.096],
       [x+.028,5.762,-.177-.18*n,.16,.118],
       [x+.068+.086*sin(i+s*.65),5.412,-.259-.311*n,.158,.122],
       [x+.336*k,5.03,-.186-.505*n,.178,.112],
       [x+.513*k+.121*cos(i+s),4.594+h,-.168-.456*n,.152,.113],
       [x+.452*k-.147*cos(i+.65*s),4.114+h,-.285-.398*n,.114,.077],
       [x+.293*k+.07*sin(i+s),3.568+i*.076+.048*s,-.323-.435*n,.074,.053],
       [x+.214*k+.135*cos(i+s),3.194+i*.099+.125*sin(i+2*s),-.376-.4*n,.034,.018],[x+.302*k+.184*cos(i+s),3.093+i*.112+.132*sin(i+2*s),-.352-.375*n,.001,.002]];
     if(i===1){
       pts[1]=[.219,6.106,-.164,.109,.079];
       pts[2]=[.227,5.926,-.125,.084,.084];
       pts[3]=[.255,5.481,-.266,.11,.086];
     }
     lock(long,sym(pts),.79+.111*cos(i*3),false)
   }
   outerLocks(s);
   lock(long,sym([[.366,6.185,-.253,.044,.041],[.456,5.85,-.153,.142,.107],[.525,5.544,-.144,.102,.105],[.734,5.201,-.103,.089,.081],[.912,5.077,-.07,.064,.053],[1.048,5.127,-.114,.017,.023],[1.091,5.216,-.154,.001,.001]]),.31);
   lock(long,sym([[.452,6.043,-.101,.02,.021],[.616,5.791,-.084,.036,.039],[.876,5.557,-.054,.034,.034],[.947,5.346,-.077,.016,.016],[.819,5.236,-.087,.001,.001]]),.29,false);
   lock(long,sym([[.446,6.344,-.224,.017,.025],[.589,6.046,-.19,.062,.057],[.721,5.82,-.157,.053,.042],[.905,5.75,-.071,.027,.02],[.993,5.808,-.094,.0007,.0005]]),.39);
   lock(long,sym([[.479,5.69,-.195,.041],[.513,5.366,-.203,.134,.096],[.666,4.984,-.058,.111,.084],[.704,4.582,-.072,.092,.066],[.617,4.304,.002,.053,.052],[.616,4.14,.019,.034,.03],[.716,4.068,.032,.0002,.0002]]),.16);
   lock(long,sym([[.722,5.091,-.186,.032],[.879,4.866,-.183,.026],[.89,4.563,-.227,.014],[.811,4.415,-.215,.027],[.837,4.229,-.182,.008],[.91,4.179,-.153,.001]]),.37,false)
 }
 // Large swept locks tuck into the crown in staggered layers.
 const back=group(long,'Silver_fall');
 lathe(group(back,'Hair_base'),0xb6afce,[
  [3.91,.015,-.48,.196,.138],[4.42,.023,-.402,.422,.231],[4.96,.022,-.396,.515,.241],
  [5.516,-.019,-.371,.534,.237],[5.931,-.047,-.292,.491,.203],[6.186,-.06,-.13,.41,.221],[6.432,-.073,-.089,.336,.159]
 ],48,4);
 const curls=[
 [[-.09,6.789,-.067,.057,.027],[-.156,6.61,-.313,.161,.07],[-.237,6.35,-.438,.144,.079],[-.342,6.037,-.489,.186,.096],[-.386,5.72,-.551,.185,.083],[-.205,5.321,-.626,.184,.077],[-.048,5.009,-.694,.151,.091],[-.117,4.76,-.708,.12,.061],[-.297,4.533,-.706,.054,.034],[-.398,4.331,-.704,.001]],
 [[-.027,6.791,-.055,.024,.028],[.109,6.579,-.353,.159,.058],[.247,6.317,-.415,.15,.081],[.331,5.89,-.504,.185,.083],[.276,5.501,-.616,.213,.092],[.088,5.225,-.619,.169,.093],[-.003,4.895,-.629,.142,.087],[.143,4.608,-.704,.116,.05],[.345,4.41,-.704,.063,.039],[.36,4.241,-.737,.003]],
 [[-.057,6.864,-.043,.016,.023],[-.032,6.732,-.26,.123,.046],[.014,6.571,-.412,.145,.069],[.048,6.266,-.482,.161,.074],[-.016,5.908,-.589,.151,.083],[-.13,5.643,-.66,.157,.073],[-.117,5.355,-.706,.122,.054],[.018,5.145,-.748,.072,.038],[.115,4.918,-.775,.032,.018],[.064,4.791,-.773,.001]],
 [[-.113,6.442,-.286,.081],[-.146,5.968,-.532,.158,.114],[-.321,5.491,-.586,.12,.094],[-.485,5.191,-.58,.119,.072],[-.52,4.762,-.616,.114,.071],[-.337,4.394,-.652,.116,.064],[-.274,4.15,-.706,.093,.07],[-.312,3.838,-.719,.062,.052],[-.448,3.618,-.703,.03,.032],[-.423,3.521,-.674,.001]]
 ];
 curls.forEach((rows,k)=>{
   const o=lock(back,rows,.12+k*.048,true);
   for(let j=-1;j<2;j++){
     const pts=Array.from({length:19},(_,i)=>{
       const t=.097+.88*i/18;
       return o.point(PI+.35*j+.123*sin(TAU*t+j)*j,t)
     });
     const fibre=stroke(back,j===0?0xf6f0ff:0xe0d5f0,pts,j===0?.003:.0019,5);fibre.binding=[.097,.977];fibre.guide=o;
   }
 });
 for(const s of [-1,1]){
  let sym=rows=>rows.map(([x,...a])=>[x*s,...a]);
  lock(back,sym([[.294,6.424,-.21,.035],[.375,6.194,-.28,.118,.091],[.546,5.88,-.372,.121,.071],[.652,5.523,-.416,.106,.074],[.612,5.121,-.516,.098,.074],[.506,4.799,-.571,.079,.053],[.541,4.519,-.556,.037,.031],[.647,4.406,-.563,.001]]),.31);
  lock(back,sym([[.419,6.127,-.294,.017],[.488,5.702,-.498,.027,.03],[.55,5.372,-.59,.021],[.482,5.11,-.694,.014],[.315,4.956,-.702,.008],[.262,4.792,-.727,.001]]),.17,false);
  // wisps escaping the longer curls
  lock(long,sym([[.4,6.226,-.11,.007],[.54,5.978,-.155,.022,.015],[.623,5.721,-.058,.031,.019],[.772,5.585,.021,.019,.014],[.854,5.582,.052,.015,.012],[.9,5.667,.066,.001]]),.17,false);
  lock(long,sym([[.408,6.143,.159,.004],[.431,5.948,.225,.038,.022],[.422,5.792,.253,.046,.028],[.463,5.642,.31,.039,.022],[.544,5.486,.316,.024,.014],[.658,5.419,.307,.012,.007],[.759,5.467,.244,.0002]]),.14,false);
  lock(long,sym([[.488,5.651,-.128,.012],[.758,5.355,-.07,.036,.023],[.907,5.245,-.036,.031,.025],[1.048,5.259,-.063,.013],[1.074,5.353,-.151,.001]]),.15,false);
 }

 // Curved sections follow the skull. The outer and inner faces share both
 // contours so that the silhouette stays closed when the piece is lifted.
 function forelock(key,rows,layer=0,style=0){
   const start=hair.children.length, count=rows.length-1, ribs=72, rings=count*(/^(Brow|Fan|Petal|Crescent|Silk_return|Split)/.test(key)?18:11);
   const seed=key.split('').reduce((a,v)=>a+v.charCodeAt(0),0)*.73;
   const control=rows.map(([x,y,z,w,d,roll=0])=>[.001*x,.001*y,.001*z,.001*w,.001*d,roll*PI/180]);
   const mirror=(a,b)=>a.map((v,i)=>2*v-b[i]);
   const cp=[mirror(control[0],control[1]),...control,mirror(control.at(-1),control.at(-2))];
   function spline(t){
     const at=clamp(t)*count,idx=min(count-1,Math.floor(at)),s=at-idx;
     const b=s*s,cc=s*b;
     const A=(1-s)**3/6,B=(4-6*b+3*cc)/6,C=(1+3*s+3*b-3*cc)/6,D=cc/6;
     const a=cp[idx],e=cp[idx+1],c=cp[idx+2],d=cp[idx+3];
     return a.map((v,k)=>A*v+B*e[k]+C*c[k]+D*d[k])
   }
   function at(t){
     const [x,y,z,w,d,roll]=spline(t);
     const dir=V(...spline(t+.0002).slice(0,3)).sub(V(...spline(t-.0002).slice(0,3))).normalize();
     const normal=style===5?V(0,0,1):V(1.09*x,max(0,y-.014)*.85,z+.018).normalize();
     const right=normal.cross(dir).normalize().applyAxisAngle(dir,roll);
     const front=dir.clone().cross(right).normalize();
     return {o:V(x,y,z),dir,right,front,w:max(.00006,w),d:max(.00005,d)}
   }
   function sample(f,t,a){
     const s=sin(a),c=cos(a);
     const {o,right,front,w,d}=f;
     const groove=.72*bell((s-.46+.071*sin(4.3*t+seed))/.087)+.53*bell((s+.56+.04*cos(5.7*t+seed))/.115);
     const height=d*c*(1-.055*groove)-w*w*1.038*s*s;
     return o.clone().addScaledVector(right,w*s).addScaledVector(front,height)
   }
   function colour(q,t,s,c){
     const side=abs(s),y=q.y,Q=s+.085*sin(t*4.8+seed),tip=pow(t,4.8);
     const seam=.78*pow(side,7)+.165*pow(side,2);
     const fillet=.45*bell((Q-.52)/.088)+.37*bell((Q+.54)/.126);
     const root=bell((t-.066)/.116);
     const tone=.806-.26*layer-.42*seam-.122*fillet-.39*root+.054*cos(9.6*Q+.76*cos(4*t+seed))-.115*tip;
     const col=fade(0xb2a3d0,0xfffaff,tone);
     col.lerp(C(0x9a88b9),.41*pow(side,14)+.12*max(0,-c));
     // Fine broken highlight following a common band across neighbouring locks.
     const ly=y-.099-.18*q.x*q.x-.025*side**3-.019*sin(q.x*16+1.1);
     const inside=key.endsWith('_L')?s:-s;
     const crescent=bell((inside-.64)/.43,(t-.175)/.114);
     if(/^(Fan|Brow)/.test(key))col.lerp(C(0x9381b5),.74*crescent);
     const b=bell((Q+.2)/.39,(t-.513)/.47);
     col.lerp(C(0xffffff),clamp(.28*b));
     const flake=bell((Q-.5)/.153,(t-.71)/.22);
     col.lerp(C(0xb8aed7),.30*flake);
     const soft=bell(ly/.101,Q/.91);
     col.lerp(C(0xe8dff4),.42*soft);
     for(const [k,span,hi,raise] of [[-.42,.148,.055,.01],[-.088,.207,.044,0],[.19,.087,.031,.013],[.53,.061,.016,-.014]]){
       const line=ly-raise, delta=Q+.081*sin(seed*2)-k+line*1.8;
       const r=(delta/span)**2+abs(line/hi)**1.7;
       const l=clamp((1.61-r)*2);
       col.lerp(C(0xffffff),l*max(0,c)*.965);
     }
     const fine=bell((Q+.656-.027*sin(8*t))/.044,(t-.51)/.32);
     col.lerp(C(0xd6cce9),.51*fine);
     col.lerp(C(0x9d90c1),.43*pow(side,21));
     // Hair parts in two arches. The inlay follows surface coordinates in
     // the rest mesh, so the colour shifts and occludes with the locks.
     if(y>.12&&q.z>.163&&style!==5){
       const da=q.x-.021,side=da<0?-1:1,u=abs(da)-.008;
       const arc=.403+.036*(1-exp(-max(0,u)*37))-3.57*u*u;
       const dist=(y-arc-(q.z-.283)*.085)/sqrt(1+57*u*u);
       const glow=clamp((q.z-.163)/.048)*clamp((.265-u)/.12)*clamp(u/.017);
       const w=(.004+.024*bell((u-.068)/.076))*clamp(u/.043);
       const core=clamp(1.25-abs(dist+.51*w)/(.0048+.695*w));
       col.lerp(C(0x9a85b2),glow*.71*core);
       col.lerp(C(0x5f4c79),glow*.773*bell(dist/.0054));
       const r=bell((dist-.009)/.013)*glow;
       col.lerp(C(0xffffff),.81*r);
       const second=bell((y-.444-.042*(1-exp(-max(0,u)*15))+1.92*u*u)/.0067);
       col.lerp(C(0x9e8bb5),.38*second*glow);
     }
     return col
   }
   let prev=-1,f;
   const main=surf(hair,mat(0xffffff,.535,.018),ribs,rings,(u,v)=>{
     if(prev!==v){f=at(v);prev=v}
     const a=u*TAU,q=sample(f,v,a);
     return [...q.toArray(),colour(q,v,sin(a),cos(a))]
   },{loop:true,caps:true,rev:true});
   main.name='Forelock_'+key;
   main.frame=at;main.frames=rings;main.radial=ribs;main.fringe=true;
   main.point=(a,t)=>sample(at(t),t,a).toArray();
   main.lockKey=key;
   // Hairline ink follows the actual turn of the sheet. Short, tapering
   // strokes lose contrast next to the scalp and stay attached in a pose.
   for(const sign of [-1,1]){
     const away=style===1&&sign===1||style===2&&sign===-1;
     const first=away?.185:.028+.042*abs(sin(seed+sign)),last=away?.839:.993;
     const width=style===3?.00066:away?.00074:style===4?.00123:.00109;
     const points=Array.from({length:58},(_,i)=>{
       const u=i/57,t=mix(first,last,u),g=at(t);
       const a=sign*(away?.806+.129*cos(5*u):1.293+.108*sin(seed+4*t));
       const point=sample(g,t,a);
       const w=width*pow(max(.0001,sin(PI*u)),.47)*clamp(g.w/.013,.09,1);
       point.addScaledVector(g.front,.000065+.24*w);
       return [...point.toArray(),w,w*.78]
     });
     const stroke=strand(hair,away?0xbfb1d4:style===3?0x827296:0x5b4a6a,points,6,1);
     stroke.binding=[first,last];stroke.name=main.name+(sign<0?'_Left':'_Right');
   }
   for(const obj of hair.children.slice(start))obj.guide=main;
   return main
 }


 // The two broad fans and the short lock over each brow do not mirror
 // one another. Leave a narrow window above the eye beside the flower.
 forelock('Fan_L',[
 [18,462,199,16,11],[-79,469,187,65,20],[-192,415,208,97,27],
 [-276,318,242,102,28],[-331,174,249,94,26],[-369,7,235,73,24],
 [-376,-134,218,58,21],[-344,-251,236,39,16],[-289,-318,262,19,9],[-227,-340,281,.15,.15]
 ],.08,1);
 forelock('Brow_L',[
 [16,428,268,5,4],[-50,417,286,42,12],[-131,356,326,65,16],
 [-184,265,364,74,17],[-218,133,368,75,14],[-234,39,354,35,10],
 [-227,-44,351,11,5],[-209,-103,351,.11,.098]
 ],.012,2);
 forelock('Fan_R',[
 [23,461,204,12,9],[106,477,177,55,21],[207,415,210,84,22],
 [274,312,243,88,21],[322,198,256,85,21],[341,61,265,70,19],
 [346,-67,274,41,15],[322,-160,277,24,10],[285,-215,288,9,4],[247,-232,298,.14,.15]
 ],.07,1);
 forelock('Brow_R',[
 [28,426,263,5,4],[84,425,275,46,14],[148,384,305,71,15],
 [208,297,333,82,17],[248,173,342,86,14],[273,57,332,66,14],
 [282,-20,322,36,11],[292,-65,303,16,6],[303,-99,289,.123,.12]
 ],.015,1);
 // Low layer and angled opening over the bridge of the nose.
 forelock('Veil',[
 [10,416,244,17,8],[4,352,327,75,14],[8,238,381,107,14],
 [15,111,402,96,12],[22,17,402,62,15],[21,-75,408,40,10],
 [-3,-136,401,17,5],[-24,-165,397,8,4],[-51,-181,393,.09,.08]
 ],.26,3);
 forelock('Petal',[
 [29,427,264,7,4],[44,386,330,53,14],[62,281,392,72,14],
 [86,148,413,81,16],[89,42,414,57,14],[58,-51,411,29,9],
 [16,-119,412,15,7],[-25,-157,404,.11,.105]
 ],.092,1);
 forelock('Split_L',[
 [18,424,269,5,4],[-38,401,308,31,12],[-81,332,361,56,12],
 [-115,223,396,65,17],[-131,111,411,58,14],[-127,22,414,43,12],
 [-107,-63,399,22,7],[-71,-137,395,.14,.11]
 ],.095,2);
 // Framing pieces tuck under the heavy locks at each temple.
 forelock('Temple_L',[
 [-227,327,229,8,7],[-302,226,281,39,19],[-327,121,302,51,17],
 [-335,-39,288,46,15],[-332,-132,265,28,13],[-299,-222,270,17,9],[-242,-274,277,.09,.09]
 ],.2,2);
 forelock('Wing_L',[
 [-294,314,179,12,6],[-372,140,221,37,14],[-406,-43,223,48,15],
 [-399,-215,213,46,16],[-365,-341,237,36,15],[-321,-392,244,29,12],[-246,-429,257,21,9],[-201,-447,264,9,4],[-153,-411,262,.12,.12]
 ],.04,1);
 forelock('Temple_R',[
 [205,316,258,11,6],[299,193,270,46,17],[339,46,275,45,14],
 [346,-86,278,35,12],[314,-161,294,23,10],[269,-219,306,12,6],[210,-253,321,.09,.1]
 ],.035,1);
 forelock('Wing_R',[
 [305,242,216,11,7],[376,134,236,42,16],[394,-36,239,37,16],
 [375,-211,234,38,15],[303,-332,240,24,11],[264,-394,261,12,6],[247,-455,289,.13,.1]
 ],.12,2);
 // Tapered blade follows the right side of the parting.
 forelock('Whisker_R',[
 [32,425,263,4,3],[81,365,324,34,8],[125,267,380,51,14],
 [153,151,397,42,11],[168,45,388,21,7],[191,-36,369,8,4],[223,-94,343,.1,.1]
 ],.03,1);
 forelock('Whisker_L',[
 [-50,386,332,4,2],[-91,292,387,12,5],[-134,156,414,17,7],
 [-149,54,411,14,6],[-143,-43,397,8,4],[-100,-109,393,.098,.081]
 ],.08,3);
 // Main stroke sweeps across the nose. One tip continues beyond the split.
 forelock('Crescent',[
 [17,425,273,3,2],[-19,369,342,19,9],[-45,282,396,34,13],
 [-69,175,428,51,16],[-77,68,439,59,17],[-72,-12,437,53,15],
 [-49,-84,429,37,12],[-19,-127,415,23,9],[18,-156,404,12,6],[78,-169,400,.087,.087]
 ],0,4);


 forelock('Silk_return',[
 [18,424,268,4,2],[-2,368,340,12,7],[-16,272,399,23,10],[-19,178,425,36,13],
 [-11,98,432,35,11],[7,36,432,29,10],[36,-13,427,13,6],[76,-41,412,.085,.07]
 ],.012,1);
 forelock('Filament',[
 [45,397,280,2,1],[88,366,321,9,5],[130,261,384,14,5],
 [147,148,398,10,4],[137,42,401,12,4],[109,-54,399,7,3],[50,-135,394,.081,.07]
 ],.04,3);
 forelock('Ahoge',[
 [17,432,267,3,2],[-6,472,258,15,8],[-17,547,238,26,13],
 [-14,608,205,27,15],[23,665,165,23,12],[92,699,138,18,9],
 [138,691,119,11,6],[165,651,106,.138,.13]
 ],.01,5);

 const flower=knot(hair,.418,.046,.28,.104,.704);
 const pin=group(hair,'Hairpin',.418,.046,.274);pin.rotation.y=.704;
 for(let s of [-1,1]){
   stroke(pin,silverHi,[[.018,.022,0],[.054,.092,.003],[.078,.126,-.006],[.074+.028*s,.174,-.009]],.005);
   const bud=ball(pin,s===1?opal:moon,.074+.028*s,.174,-.009,.011,.023,.009,14);
   bud.rotation.z=-s*.49
 }
 trim(hair,silverHi,t=>[.454+.012*sin((.337*t-.051)/.041*.66),-.035-.337*t,.247+.042*pow(1-t,7)],.0041,17);
 for(let i=0;i<5;i++)ball(hair,i%2?silverHi:amethyst,.454+.012*sin(i*.66),-.087-i*.041,.249+.018*pow(1-i/4,8),.016,.02,.017,16);
 drop(hair,.453,-.309,.247,.061,.094);
 tassel(hair,.453,-.355,.247,.119);
}
