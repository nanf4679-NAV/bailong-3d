
// 白龙·潮汐 / choreography in seconds, +X is the dancer's left, +Z is forward.
const moonDance=(()=>{
 const PI=Math.PI,TAU=2*PI,deg=PI/180,{sin,cos,sqrt,abs,min,max}=Math;
 const v=(...x)=>new T.Vector3(...x),quat=()=>new T.Quaternion(),up=v(0,1,0),front=v(0,0,1),right=v(1,0,0);
 const xyz=(x=0,y=0,z=0)=>quat().setFromEuler(new T.Euler(x*deg,y*deg,z*deg,'XYZ'));
 const yawQ=a=>quat().setFromAxisAngle(up,a);
 const mix=(a,b,u)=>a+(b-a)*u,sat=x=>min(1,max(0,x)),mod=(x,p)=>x-p*Math.floor(x/p);
 const s=(x,a=0,b=1)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
 const win=(t,a,b,c,d)=>s(t,a,b)*(1-s(t,c,d)),peak=(t,a,b,c)=>win(t,a,b,b,c),bell=(t,a,w)=>Math.exp(-((t-a)**2)/(w*w));
 const actions=[
   ['dance','月潮 · 龙吟',80,1],['wave','挥手',3],['kiss','飞吻',3],['heart','比心',4],['wings','展翼',4],
   ['jump','凌空',2],['spin','旋身',3],['bow','行礼',4],['cloud','逗云',4],['point','指星',2.5],['sleep','小憩',4],
   ['walk','向前',1,1,1.2],['back','后退',1.2,1,-.9],['sideL','向左',1.2,1,1],['sideR','向右',1.2,1,-1],
   ['glide','滑翔',2,1,2],['turnL','左转',1,1],['turnR','右转',1,1]
 ].map(([id,label,duration,loop,speed=0])=>({id,label,duration,loop:!!loop,speed,turn:id==='turnL'?PI/2:id==='turnR'?-PI/2:0}));
 const defs=Object.fromEntries(actions.map(a=>[a.id,a]));
 const bone=n=>rigBones[jointMap[n]],hip=bone('Hips').head;
 const limbs=[-1,1].map((side,k)=>{
   const suffix=k?'.L':'.R',link=name=>bone(name+suffix);
   const chain=(a,b,c)=>{
    const shoulder=link(a).head,elbow=link(b).head,wrist=link(c).head,ab=elbow.clone().sub(shoulder),bc=wrist.clone().sub(elbow);
    const along=wrist.clone().sub(shoulder).normalize(),pole=ab.clone().projectOnPlane(along);
    return {shoulder,elbow,wrist,upper:a+suffix,lower:b+suffix,tip:c+suffix,ab,bc,A:ab.length(),B:bc.length(),pole,along,upperDir:ab.clone().normalize(),lowerDir:bc.clone().normalize()}
   };
   const arm=chain('UpperArm','Forearm','Palm'),leg=chain('Thigh','Shin','Foot'),digit=handDigits[5*k+2];
   arm.dir=digit.bind[0].clone().sub(arm.wrist).normalize();arm.inside=digit.span.clone().projectOnPlane(arm.dir).normalize();
   return {side,k,suffix,arm,leg,clav:link('Clavicle')};
 });
 function localQ(name,a){
   const r=bone(name).rotation;
   return r.clone().multiply(xyz(...a)).multiply(r.clone().invert())
 }
 function storeQ(p,name,q){
   const r=bone(name).rotation,
   e=new T.Euler().setFromQuaternion(r.clone().invert().multiply(q).multiply(r),'XYZ');
   let x=e.x/deg,y=e.y/deg,z=e.z/deg;
   if(abs(x)+abs(z)>186){x+=x>0?-180:180;z+=z>0?-180:180;y=(y>0?180:-180)-y}
   p.angles[name]=[name.startsWith('Thigh')?-x:x,y,z];
 }
 function aim(from,to){return quat().setFromUnitVectors(from,to)}
 function frame(a,b,c,d,amount=1){
   const q=aim(a,c),old=b.clone().applyQuaternion(q).projectOnPlane(c).normalize(),goal=d.clone().projectOnPlane(c).normalize();
   const theta=Math.atan2(c.dot(old.clone().cross(goal)),old.dot(goal));
   return q.premultiply(quat().setFromAxisAngle(c,theta*amount))
 }
 // Triangle solution uses the actual bind offsets after the three-quarter torso sculpt.
 function solve(p,link,goal,pole,tip,isArm){
   const reach=goal.clone().sub(link.shoulder),dist=reach.length(),limit=link.A+link.B-.008;
   const D=isArm?limit-.035*Math.log1p(Math.exp((limit-dist)/.035)):min(link.A+link.B-.0001,max(abs(link.A-link.B)+.008,dist));
   reach.normalize();
   const h=(link.A*link.A-link.B*link.B+D*D)/(2*D),r=sqrt(max(0,link.A*link.A-h*h));
   let side=pole.clone().projectOnPlane(reach);
   if(side.lengthSq()<.00001)side=link.pole.clone().projectOnPlane(reach);
   side.normalize();
   const upper=reach.clone().multiplyScalar(h).addScaledVector(side,r);
   const lower=reach.clone().multiplyScalar(D).sub(upper);
   upper.normalize();lower.normalize();
   const turn=isArm?frame(link.upperDir,link.lowerDir,upper,lower,1):aim(link.upperDir,upper);
   const swing=aim(link.lowerDir.clone().applyQuaternion(turn),lower).multiply(turn);
   if(isArm){
     const direction=link.dir.clone().applyQuaternion(tip);
     const bend=direction.angleTo(lower),cap=58*deg;
     if(bend>cap){
       const axis=direction.clone().cross(lower).normalize();
       const correction=bend-cap-4*deg*Math.tanh((bend-cap)/(4*deg));
       tip.premultiply(quat().setFromAxisAngle(axis,correction))
     }
   }
   storeQ(p,link.upper,turn);
   storeQ(p,link.lower,turn.clone().invert().multiply(swing));
   storeQ(p,link.tip,swing.clone().invert().multiply(tip));
 }
 const atOrigin=u=>({angles:{},digits:handDigits.map(f=>[0,0,0,0]),lid:0,lids:[0,0],flush:.11,eyes:[0,0,0,0,0,0,0,0,0,0,.11],ball:[0,0,0,0,0,0],fan:0,whisk:0,wave:0,root:[0,0,0,0],impact:0,energy:u});
 const rest=limbs.map(({leg})=>leg.wrist);
 // A phrase can be retimed without changing the contact points between steps.
 const steps=[
 [1.54,2.33,1,.265,-.095],[2.51,3.48,0,-.241,.22],
 [5.86,6.78,1,.528,-.13],[7.15,7.85,0,-.535,.089],
 [10.82,11.67,0,-.216,.231],[12.35,13.34,1,.307,-.097],
 [15.34,16,1,.802,-.08],[16.13,16.88,0,.242,.169],[17.11,17.94,1,.48,-.08],[18,18.72,0,-.152,.08],
 [21.43,22,0,-.614,.341],[22.13,22.91,1,.038,.172],[23.11,23.84,0,-.431,.101],[24.55,25.21,1,.291,-.251],
 [25.5,26.13,0,-.13,.121],[26.53,27.18,1,.608,.069],[27.56,28.45,0,-.35,.398],[28.7,29.44,1,.328,-.156],
 [29.63,30.36,0,-.237,.216],
 [33.39,33.94,1,.403,-.192],[34.05,34.62,0,-.198,.181],
 [41.41,42.03,0,-.679,.39],[42.15,42.91,1,-.015,.11],[43.1,43.79,1,.422,-.078],[43.97,44.74,0,-.38,.185],
 [45.07,45.82,1,.546,-.246],
 [48.18,48.92,0,-.168,.419],[49.13,49.85,1,.794,.234],[50.06,50.89,0,.155,.325],
 [51.13,51.82,0,-.394,.136],[52.02,52.74,1,.199,-.291],[53.07,53.83,0,-.656,.267],[54.15,54.87,1,-.054,-.216],
 [55.04,55.59,0,-.47,.225],[57.23,58,1,.306,-.089],[58.18,58.88,0,-.184,.171],
 [62.13,62.88,1,.513,-.099],[63.15,63.92,0,-.311,.317],[65.68,66.72,1,.293,-.136],
 [69,69.87,0,-.222,.226],[70.72,71.58,1,.244,-.19],[73.63,74.48,0,-.223,.619],[74.63,75.68,1,.251,-.332]
 ];
 // Travel is carried by changing the next contact, never by dragging both planted feet.
 const travel=[
   [5.86,.236,.125],[7.15,.236,.125],[10.82,-.054,.27],[12.35,-.054,.27],
   [15.34,.41,.478],[16.13,.41,.478],[17.11,.695,.552],[18,.695,.552],
   [21.43,.073,.414],[22.13,.073,.414],[23.11,-.327,.176],[24.55,-.327,.176],
   [25.5,-.349,-.062],[26.53,.023,-.248],[27.56,-.41,-.344],[28.7,-.41,-.344],[29.63,-.42,-.344],
   [33.39,.72,.12],[34.05,.72,.12],
   [41.41,-.621,.14],[42.15,-.621,.14],[43.1,-.21,-.15],[43.97,-.21,-.15],
   [45.07,.08,-.15],[48.18,.07,.034],[49.13,.621,.333],[50.06,.621,.333],
   [51.13,.057,.321],[52.02,.057,.321],[53.07,-.63,.087],[54.15,-.63,.087],
   [55.04,-.62,.04],[57.23,.18,-.33],[58.18,.18,-.33],
   [62.13,.52,-.22],[63.15,.16,.01],[65.68,.16,.01],[69,0,0]
 ];
 const leaps=[[31.97,33.04,1.26,.834,.285],[40.03,40.96,.91,-1.01,.225],[56.13,56.91,.749,.645,-.252]];
 const turns=[[19.06,21.02,1],[35.02,37.01,-1],[37.92,39.48,1],[59.56,61.76,-1]];
 const spinCues=id=>id==='dance'?turns:id==='spin'?[[.412,2.56,1]]:[];
 const rotPose=(p,name,a)=>{p.angles[name]=a;return localQ(name,a)};
 function lower(p,id,t,u,amp,phase){
   const d=defs[id],isDance=id==='dance',w=d?.loop&&!isDance,glide=id==='glide',turning=id==='turnL'||id==='turnR';
   let feet=rest.map(r=>r.clone()),foots=[quat(),quat()],heading=0,stepLean=0,drop=0,lift=0;
   let hipX=0,hipZ=0,bodyRoll=0,pelvisYaw=0,imp=0;
   if(w&&!glide){
     const h=mod(t/d.duration,1),f=d.speed*d.duration,ax=id.startsWith('side')?right:front;
     for(let j=0;j<2;j++){
       const side=j?1:-1,a=mod(h+.5*j,1),stance=.555;
       const swing=sat((a-stance)/(1-stance)),kick=sin(PI*swing)**2;
       const delta=.5*stance-a+s(swing);
       const base=v((ax===right?.376:.245)*side,.382,.054-.055*side);
       const fQ=yawQ(turning?delta*d.turn:0);
       feet[j]=base.applyQuaternion(fQ).addScaledVector(ax,delta*f);
       feet[j].y+=kick*(turning?.149:.207);
       foots[j]=fQ.multiply(xyz((ax===right?6:11)*kick*cos(swing*PI),0,0));
       stepLean+=-side*kick;
       imp=max(imp,.6*bell(a,.005,.041),.6*bell(a,1,.041))
     }
     hipX=-.083*sin(TAU*(h-.026));hipZ=.01;
     drop=.068+.033*cos(2*TAU*(h-.025));
     bodyRoll=-1.32*stepLean;pelvisYaw=(turning?2.8:3.8)*cos(TAU*h);
   }else if(glide){
     const b=sin(phase);lift=.382+.061*b;
     feet[0].add(v(-.024,lift,.096));feet[1].add(v(.128,lift+.333,-.493));
     foots[0]=xyz(11,0,0);foots[1]=xyz(32,0,0);
     hipX=.039*b;bodyRoll=3.7*b
   }else{
     if(isDance){
       let tracks=rest.map(r=>r.clone()),weight=0,driftX=0,driftZ=0,path=0;
       for(const [a,b,h,x,z] of leaps){driftX+=x*s(t,a,b);driftZ+=z*s(t,a,b)}
       for(const [start,end,j,x,z] of steps){
         if(t<=start)break;
         const q=sat((t-start)/(end-start)),h=s(q),wing=sin(PI*q)**2;
         while(path<travel.length-1&&travel[path+1][0]<=start)path++;
         const [,offsetX,offsetZ]=start<travel[0][0]?[0,0,0]:travel[path];
         let gx=x+offsetX,gz=z+offsetZ;
         for(const [a,b,ht,dx,dz] of leaps)if(start>b){gx-=dx;gz-=dz}
         const prev=tracks[j].clone();tracks[j].lerp(v(gx,.382,gz),h);
         if(q<1){
           const lift=(.129+.098*abs(gx-prev.x))*wing;tracks[j].y+=lift;
           tracks[j].x+=(j?.053:-.053)*wing;
           foots[j]=xyz(9*wing,-3*wing,0);
           weight+=(j?-.171:.171)*wing;
         }
         imp=max(imp,.72*bell(t,end,.082))
       }
       for(let j=0;j<2;j++)feet[j].copy(tracks[j]).add(v(driftX,0,driftZ));
       const pulse=win(t,11.27,15.82,46.25,46.46)+win(t,47.65,48.06,63.54,65.68);
       const center=feet[0].clone().add(feet[1]).multiplyScalar(.5);
       hipX=(center.x-.012)*u+weight*1.22+u*(.158*sin(t*PI*.5+.39)+.042*pulse*sin(PI*t*2.0-.5)+.112*pulse*sin(t*PI-.17));
       hipZ=(center.z-.045)*u+.074*amp*cos(t*PI)+.047*amp*sin(t*2.1);
       pelvisYaw=amp*(9.71*sin(t*PI-.28)+3.3*cos(PI*t*2)+4.36*sin(t*PI*.5+.46));bodyRoll=-weight*22-4.41*amp*sin(t*PI);
       drop=u*(.053+.073*pulse+.064*amp*cos(PI*t*2-.53)+pulse*.017*cos(4*PI*t-.77));
       drop+=.19*peak(t,47.37,47.98,48.42)+.146*peak(t,71.24,72.55,75.67);
       drop+=.127*peak(t,14.92,15.48,16)+.104*peak(t,25.37,25.96,26.46)+.15*peak(t,44.07,44.53,45.23);
       drop+=.114*peak(t,52.96,53.57,54.28)+.075*peak(t,58.16,58.63,59.21);
     }else{
       hipX=u*(id==='wave'?-.14:id==='kiss'?.107:id==='point'?.124:.044*sin(t*PI));
       drop=u*.055+(id==='bow'?.166*u:0);
       hipZ=u*(id==='bow'?-.082:.016);pelvisYaw=2.1*u*sin(PI*t)
     }
     for(const [a,b,height] of isDance?leaps:id==='jump'?[[.49,1.39,1.263]]:[]){
       const airborne=sat((t-a)/(b-a)),k=4*airborne*(1-airborne),compression=peak(t,max(0,a-.55),a-.21,a+.045)+1.13*peak(t,b-.041,b+.13,min(d.duration,b+.65));
       lift+=height*k;drop+=.256*compression;
       imp=max(imp,bell(t,b+.007,.087),.52*bell(t,a,.08));
       if(k>.0001){
         const f=k*k;
         feet[0].add(v(-.18*f,height*k+.191*f,.38*f));feet[1].add(v(.237*f,height*k+.493*f,-.588*f));
         foots[0]=xyz(22*f,-10*f,3*f);foots[1]=xyz(37*f,11*f,-2*f);
         bodyRoll+=3.43*f;pelvisYaw+=11.2*f
       }
     }
     for(const [a,b,dir] of spinCues(id)){
       const q=s(t,a,b),e=win(t,a-.247,a+.39,b-.36,b+.26);
       if(!e)continue;
       const pivot=dir>0?0:1,free=1-pivot;
       heading=dir*TAU*q;
       const anchor=feet[pivot].clone(),swing=feet[free].clone().sub(anchor);
       // Relevé: pitch the supporting shoe and move the ankle around a stationary forefoot.
       // Its axis and sole rise come from the lower hull of Pearl_sole at a 16° pitch.
       const toe=v(pivot?.02757:-.02457,-.30098,pivot?.47157:.47457),axis=anchor.clone().add(toe);
       const roll=win(t,a-.245,a+.208,b-.196,b+.249);
       foots[pivot]=yawQ(heading).multiply(xyz(16*roll,0,0));
       feet[pivot]=axis.clone().sub(toe.clone().applyQuaternion(foots[pivot]));
       feet[pivot].y=anchor.y+(pivot?.10299:.10382)*roll;
       const localHip=v(hipX,0,hipZ).sub(axis).multiplyScalar(1-.84*e);
       localHip.applyQuaternion(yawQ(heading)).add(axis);
       hipX=localHip.x;hipZ=localHip.z;
       feet[free]=swing.multiplyScalar(1-.341*e).add(v(dir*.164*e,.33*e,-.354*e)).applyQuaternion(yawQ(heading)).add(feet[pivot]);
       foots[free]=yawQ(heading).multiply(xyz(31*e,0,0));
       pelvisYaw+=7.3*dir*e;drop+=-.116*e+.045*peak(t,max(0,a-.58),a-.16,a+.06);
       imp=max(imp,.82*bell(t,b+.175,.152))
     }
   }
   const hQ=rotPose(p,'Hips',[.84*u*sin(phase),pelvisYaw,bodyRoll]),rotInv=yawQ(-heading);
   const rotatedHips=limbs.map(l=>l.leg.shoulder.clone().sub(hip).applyQuaternion(hQ).add(hip));
   let y=lift-drop;
   const targets=feet.map((k,j)=>{
     const goal=k.clone().sub(v(hipX,0,hipZ)).applyQuaternion(rotInv);
     const delta=rotatedHips[j].clone().sub(goal),len=limbs[j].leg.A+limbs[j].leg.B-.0005;
     y=min(y,sqrt(max(.001,len*len-delta.x*delta.x-delta.z*delta.z))-delta.y);
     return goal
   });
   for(let j=0;j<2;j++){
     const l=limbs[j],g=l.leg;
     targets[j].y-=y;
     targets[j].sub(hip).applyQuaternion(hQ.clone().invert()).add(hip);
     const blend=u,pole=g.pole.clone().normalize().lerp(v(l.side*.25,0,1),blend);
     if(j)pole.x+=.94*sin(blend*PI);
     const spin=foots[j].clone().premultiply(rotInv).premultiply(hQ.clone().invert());
     solve(p,g,targets[j],pole,spin,false);
   }
   p.root=[hipX,y,hipZ,heading];p.impact=imp
 }
 // Wrist, fingertip direction, palm interior, finger phrase.
 const handShapes={
   open:[[8,11,10,-2],[5,7,4,-4],[3,8,5,0],[6,13,9,2],[12,21,13,6]],
   petal:[[9,21,13,1],[8,9,9,-3],[14,16,7,0],[20,32,16,2],[8,15,9,5]],
   closed:[[34,26,21,0],[48,70,49,0],[53,79,53,0],[58,78,48,0],[61,76,48,0]],
   point:[[28,32,22,0],[2,5,4,-4],[42,69,31,0],[48,74,43,0],[52,73,48,0]],
   heart:[[42.84,0,0,19],[.75,63.51,35.47,8],[4,48,26,-4],[7,51,24,-1],[9,55,23,0]],
   fan:[[4,13,8,-4],[2,8,7,-7],[6,10,4,0],[7,12,4,3],[5,8,15,8]],
   kiss:[[8,15,10,0],[5,9,9,0],[6,13,8,0],[6,15,9,0],[7,15,12,0]]
 };
 const shapes={
   cup:[1.08,5.49,.68,.86,.43,.05,-.1,.93,.26,'petal'],
   side:[1.59,5.38,.58,.97,-.19,.07,.1,.95,.41,'open'],
   stream:[1.46,4.91,.47,.91,-.46,-.12,.2,.4,-.86,'petal'],
   low:[.99,4.48,.515,.29,-.89,.07,-.71,.05,.24,'petal'],
   ease:[.84,4.73,.681,.57,-.6,.46,-.43,.52,.37,'open'],
   sweep:[.663,5.03,1.081,-.48,.15,.75,.03,.91,.31,'petal'],
   reach:[.773,5.59,1.153,.41,.03,.961,0,1,0,'open'],
   cross:[.24,5.41,.992,-.842,.27,.07,.11,-.14,-.95,'petal'],
   face:[.681,5.937,.855,-.54,.793,-.083,-.91,.1,.07,'petal'],
   lip:[.231,5.958,.726,-.832,.25,-.386,-.379,.381,-.806,'kiss'],
   heart:[.25571,5.31991,1.02287,-.55071,.83225,.06382,-.64384,-.47220,.60208,'heart'],
   wave:[1.072,6.026,.854,.046,.987,.061,0,.12,.97,'fan'],
   salute:[.741,6.299,.86,-.62,.717,.03,.03,-.33,.92,'open'],
   flare:[1.471,5.968,.647,.881,.51,.01,.01,.44,.862,'fan'],
   high:[1.118,6.536,.642,.457,.888,-.084,.01,.25,.99,'fan'],
   shine:[.81,6.647,.965,.322,.961,.02,-.761,.24,.44,'point'],
   crown:[.427,6.614,.916,-.745,.338,.086,.024,-.858,.424,'petal'],
   rest:[.48,5.196,.884,-.701,.116,.191,-.11,.06,-.976,'closed'],
   still:[.44,5.249,1.044,-.32,.13,.858,.2,-.86,.23,'petal'],
   wing:[1.647,5.59,.423,.982,.23,.092,.43,.81,.21,'fan'],
   sleep:[.428,5.861,.812,-.39,.886,-.128,-.822,.076,-.43,'kiss'],
   gather:[.411,4.908,.983,-.8,-.15,.125,-.28,.924,.032,'petal'],
   halo:[.421,7.15,.383,-.826,.536,.17,-.15,-.75,-.44,'petal'],
   moon:[.693,7.118,.49,-.663,.88,.14,.036,.11,.968,'open'],
   arc:[1.264,6.655,.365,.73,.89,.15,.052,.148,.851,'petal'],
   line:[1.745,5.596,.237,.928,.037,-.08,-.08,-.85,.256,'fan'],
   trail:[1.186,4.672,.105,.61,-.854,-.19,-.058,.473,-.69,'petal'],
   chest:[-.151,5.372,1.033,-.861,.331,-.231,-.13,.21,-.92,'petal'],
   veil:[.131,5.995,.871,-.737,.257,.041,-.057,-.92,-.273,'open'],
   wrap:[.117,5.42,.926,-.84,.189,.08,-.167,-.069,-.94,'closed'],
   listen:[.726,6.111,.598,.159,.882,-.053,-.694,.029,.87,'open'],
   trace:[1.107,5.83,1.031,.6,.65,.283,-.4,.7,.594,'point']
 };
 function poseHand(l,name){
   const a=l.arm,j=l.k,k=l.side;
   if(!name||name==='0')return {pos:a.wrist.clone(),q:quat(),f:handDigits.slice(j*5,j*5+5).map(()=>[0,0,0,0])};
   const z=shapes[name],pos=v(k*z[0],z[1],z[2]);
   if(!j){
     if(z[0]>1.2)pos.z-=.175;
     if(z[1]>6.34)pos.y-=.14;
     if(name==='cross')pos.y-=.148;
     if(name==='gather')pos.y-=.143;
     if(name==='sleep')pos.x+=.672;
     if(name==='chest')pos.y-=.137;
     if(name==='wrap')pos.y-=.175;
   }
   const q=frame(a.dir,a.inside,v(k*z[3],z[4],z[5]).normalize(),v(k*z[6],z[7],z[8]));
   const f=handShapes[z[9]].map((d,i)=>d.map((n,r)=>r===3?n*deg*k:n*deg-handDigits[j*5+i].initial[r]));
   return {pos,q,f}
 }
 for(const l of limbs)l.library=Object.fromEntries(['0',...Object.keys(shapes)].map(k=>[k,poseHand(l,k)]));
 // Keyed accents on half-beats. Left and right hands have separate timings.
 const phrases={
   dance:[
    [0,'0','0'],[1.36,'cup','face'],[2.52,'sweep','cross'],[3.36,'gather','low'],[4,'flare','sweep'],[5.51,'arc','trail'],
    [6.55,'wave','low'],[7.41,'chest','ease'],[8,'trail','flare'],[9.3,'sweep','moon'],[10.5,'cup','halo'],[11.46,'cross','sweep'],
    [12.03,'line','line'],[13.12,'arc','wing'],[14.05,'salute','low'],[14.97,'cup','rest'],[15.43,'sweep','sweep'],
    [16,'arc','trail'],[16.65,'moon','line'],[17.28,'sweep','cup'],[18,'trail','arc'],[18.65,'side','halo'],
    [19.05,'wing','wing'],[19.85,'wrap','gather'],[20.37,'face','wrap'],[21.07,'trail','flare'],[21.71,'low','high'],
    [22.28,'side','sweep'],[23,'flare','low'],[23.63,'wave','cross'],[24.61,'wave','rest'],[25.22,'reach','cup'],
    [25.98,'trail','reach'],[26.51,'side','veil'],[27,'moon','sweep'],[27.7,'shine','low'],[28.34,'trace','rest'],
    [29,'sweep','cup'],[29.58,'salute','flare'],[30.13,'halo','halo'],[30.87,'face','listen'],[31.4,'rest','gather'],
    [31.78,'low','low'],[32.39,'moon','arc'],[32.82,'flare','line'],[33.36,'stream','trail'],[34,'sweep','chest'],
    [34.5,'veil','low'],[35.19,'line','line'],[35.77,'reach','face'],[36.36,'halo','wrap'],[37.06,'arc','flare'],
    [37.55,'trace','stream'],[38.05,'line','line'],[38.74,'chest','sweep'],[39.31,'sweep','low'],[39.76,'low','gather'],
    [40.43,'flare','moon'],[41.15,'trail','arc'],[41.78,'gather','halo'],[42.32,'sweep','cross'],[43,'flare','stream'],
    [43.54,'moon','trail'],[44.04,'trace','cup'],[44.5,'wrap','gather'],[45.28,'veil','listen'],[46.39,'shine','wing'],
    [47.42,'shine','wing'],[48,'trail','chest'],[48.64,'sweep','low'],[49.1,'reach','side'],[49.8,'halo','wrap'],
    [50.49,'side','trace'],[51,'gather','arc'],[51.55,'sweep','moon'],[52.06,'side','cup'],[52.65,'arc','trail'],
    [53.22,'halo','line'],[54,'wave','sweep'],[54.61,'sweep','cup'],[55.15,'low','veil'],[55.92,'gather','low'],
    [56.51,'moon','moon'],[57.1,'line','line'],[57.66,'cup','stream'],[58.05,'low','sweep'],[58.56,'trail','halo'],
    [59.18,'side','flare'],[59.97,'cross','gather'],[60.6,'veil','wrap'],[61.27,'halo','wing'],[61.99,'flare','side'],
    [62.64,'wave','low'],[63.52,'cup','sweep'],[64.5,'sweep','cross'],[65.13,'cup','cross'],[65.89,'trace','low'],
    [66.67,'gather','gather'],[67.68,'heart','heart'],[68.75,'heart','heart'],[69.44,'reach','reach'],[70.37,'line','line'],
    [71.41,'low','gather'],[72.2,'gather','cross'],[73.12,'gather','cross'],[74.45,'stream','stream'],[75.72,'cup','low'],
    [77.59,'cup','rest'],[79.71,'0','0'],[80,'0','0']
   ],
   wave:[[0,'0','0'],[.41,'sweep','rest'],[.84,'wave','cross'],[2.12,'wave','cross'],[2.62,'cup','rest'],[3,'0','0']],
   kiss:[[0,'0','0'],[.38,'face','rest'],[.96,'lip','low'],[1.33,'lip','low'],[1.88,'reach','side'],[2.41,'cup','ease'],[3,'0','0']],
   heart:[[0,'0','0'],[.65,'reach','sweep'],[1.19,'heart','heart'],[2.65,'heart','heart'],[3.35,'reach','reach'],[4,'0','0']],
   wings:[[0,'0','0'],[.728,'gather','gather'],[1.49,'flare','flare'],[2.17,'high','flare'],[2.92,'wing','side'],[3.51,'stream','sweep'],[4,'0','0']],
   jump:[[0,'0','0'],[.34,'low','low'],[.98,'high','flare'],[1.49,'stream','stream'],[2,'0','0']],
   spin:[[0,'0','0'],[.51,'side','side'],[1.2,'gather','cross'],[1.87,'crown','face'],[2.5,'flare','wing'],[3,'0','0']],
   bow:[[0,'0','0'],[.83,'sweep','cup'],[1.74,'gather','cross'],[2.57,'gather','cross'],[3.51,'cup','stream'],[4,'0','0']],
   cloud:[[0,'0','0'],[.74,'sweep','face'],[1.11,'gather','rest'],[1.62,'trace','low'],[2.29,'flare','side'],[2.9,'sweep','rest'],[3.52,'cup','face'],[4,'0','0']],
   point:[[0,'0','0'],[.4,'sweep','face'],[1.06,'shine','rest'],[1.58,'shine','rest'],[2.09,'flare','low'],[2.5,'0','0']],
   sleep:[[0,'0','0'],[.9,'sweep','rest'],[1.57,'sleep','cross'],[2.79,'sleep','cross'],[3.51,'cup','rest'],[4,'0','0']]
 };
 function upper(p,l,id,t,u,amp,phase){
   const a=l.arm;let k=l.side,j=l.k;const lib=l.library,rest=lib['0'],seq=phrases[id];
   let pos,q,f,settle,weight=1;
   if(seq){
     let x=t-(j?0:.091)*win(t,.01,.34,defs[id].duration-.4,defs[id].duration);
     if(id==='heart')x=t;
     if(id==='dance')x=mix(x,t,win(t,66.52,67.42,68.75,69.43));
     let n=0;while(n<seq.length-2&&x>seq[n+1][0])n++;
     const b=seq[n],c=seq[n+1],l0=lib[b[j?1:2]],l1=lib[c[j?1:2]],step=s(x,b[0],c[0]),flourish=sin(PI*step);
     const g=s(x-.045*flourish,b[0],c[0]);
     pos=l0.pos.clone().lerp(l1.pos,step);q=l0.q.clone().slerp(l1.q,g);
     f=l0.f.map((line,i)=>line.map((v,k)=>mix(v,l1.f[i][k],s(x-flourish*(.021*i+.014*k),b[0],c[0]))));
     weight=mix(b[j?1:2]==='0'?0:1,c[j?1:2]==='0'?0:1,step);
     const arc=flourish*min(1,l0.pos.distanceTo(l1.pos));
     // At take-off the arms describe an outside arc. A spherical Bézier guide lets the palms
     // turn from down to up without folding back through the forearm.
     if(id==='dance'&&(j&&b[0]===31.78||!j&&b[0]===55.92)){
       const guide=j?lib.wave.q:lib.listen.q;
       q=l0.q.clone().slerp(guide,g).slerp(guide.clone().slerp(l1.q,g),g);
       pos.x+=k*.42*arc;pos.z+=.12*arc
     }
     pos.z+=.117*arc;pos.x+=k*.047*arc;pos.y+=.055*arc*(n%2?1:-1);
     settle=.043*amp*sin(phase+.45*j)*weight;
     let sw=(id==='wave'?win(t,.6,.87,2.04,2.41)*sin((t-.857)*TAU*1.94):id==='dance'?win(t,23.36,23.71,24.55,24.79)*sin((t-23.58)*TAU*1.9):0)*j;
     q.premultiply(xyz(2.6*sw,0,25.1*sw));pos.x-=.124*sw;pos.y+=settle+.028*sw;
     pos.y-=settle*(id==='heart'?1:id==='dance'?win(t,66.52,67.42,68.75,69.43):0);
     if(id==='cloud'&&j)pos.y+=.114*peak(t,1.24,1.59,1.91);
   }else{
     const swing=sin(phase)*k;
     const base=lib[id==='glide'?'stream':'low'];
     pos=base.pos.clone();q=base.q.clone();f=base.f.map(a=>[...a]);
     if(id==='glide'){pos.x+=k*.21;pos.y+=.135*sin(phase+.23*j);pos.z-=.22}
     else{pos.x+=k*.046*cos(phase);pos.z+=.28*swing;pos.y+=.072*cos(phase*2+.3*k);q.premultiply(xyz(-9*swing,0,3*k*cos(phase)))}
   }
   const residual=weight*.041;
   pos.z+=residual*(1-amp)*sin(seq?t*2.2:phase);
   pos.z+=weight*.035*s(pos.y,5.56,5.817)*(1-s(abs(pos.x),.55,.809));
   const clavR=rotPose(p,'Clavicle'+l.suffix,[k*1.32*weight*(pos.y-5.33),.91*weight*sin(phase),-.52*k*weight]);
   const delta=a.shoulder.clone().sub(l.clav.head).applyQuaternion(clavR).add(l.clav.head).sub(a.shoulder);
   pos.sub(delta);
   const span=pos.clone().sub(a.shoulder).normalize();
   const opening=.67+.19*(1-s(pos.y,4.62,5.48))-.31*s(Math.abs(pos.x),1.06,1.45);
   const pole=v(k*opening,-1,0).normalize().applyQuaternion(aim(front,span));
   const bindPole=a.pole.clone().normalize().applyQuaternion(aim(a.along,span));
   pole.lerp(bindPole,1-weight);
   const ic=clavR.clone().invert();
   pos.sub(a.shoulder).applyQuaternion(ic).add(a.shoulder);
   solve(p,a,pos,pole.applyQuaternion(ic),q.premultiply(ic),true);
   f.forEach((line,i)=>{p.digits[j*5+i]=line})
 }
 // Phrasing for the rib cage. Values are offsets around the stage axes, not local joint axes:
 // the bust, neck and waist on this sculpt have different bind rotations.
 const inflections=[
   [0,0,0,0],[1.24,3,1,-3],[2.27,-3,3,1],[3.28,8,-5,-6],[4.18,-4,8,6],[5.5,-1,6,8],
   [6.52,4,-6,1],[7.34,8,-14,-10],[8.03,-5,-9,-11],[9.35,1,5,-8],[10.41,-5,-6,7],
   [11.46,13,8,6],[12.22,-7,4,-3],[13.17,-6,-7,12],[14.08,3,7,4],[15.42,16,-13,-9],
   [16.13,-7,8,15],[16.69,-3,12,8],[17.37,8,-4,2],[18.08,-5,-11,-14],[18.83,-3,8,-6],
   [19.29,1,14,5],[20.17,8,-8,-1],[21.09,-8,-10,-11],[21.82,-4,-3,-6],[22.51,10,9,9],
   [23.56,1,2,5],[24.56,2,0,1],[25.31,-4,8,5],[25.98,12,-17,-17],[26.64,1,-4,-8],
   [27.41,-7,13,12],[28.38,2,-2,3],[29.31,7,-6,-7],[30.17,-10,1,0],[30.87,3,0,2],
   [31.65,22,-4,-8],[32.43,-12,9,10],[33.24,12,-5,-6],[34,8,-13,-12],[34.49,-2,5,4],
   [35.28,-5,-13,8],[36.06,5,4,0],[36.81,-2,8,-6],[37.27,-6,1,8],[37.84,-5,9,5],
   [38.68,4,-7,-6],[39.21,4,8,4],[39.77,19,9,9],[40.52,-11,-11,-15],[41.18,10,-4,-5],
   [41.79,-1,-10,11],[42.44,7,13,2],[43.04,-4,3,-11],[43.61,-9,-12,15],[44.51,14,-3,10],
   [45.27,4,7,-7],[46.34,-2,1,4],[47.45,-2,1,4],[48.06,20,-16,-16],[48.67,6,12,5],
   [49.22,-8,-1,1],[49.88,-4,10,16],[50.48,9,-9,1],[51.12,-8,-14,-16],[51.68,5,10,8],
   [52.19,0,5,0],[52.71,-5,-12,13],[53.37,11,6,15],[54.19,0,-8,-6],[54.82,-6,8,-8],
   [55.31,5,5,8],[55.87,18,-5,4],[56.55,-14,1,-4],[57.11,11,11,5],[57.73,0,18,8],
   [58.54,-5,-16,-16],[59.2,1,-4,-7],[60.08,9,8,5],[61.09,-8,8,7],[61.78,-4,-12,13],
   [62.52,2,-4,-3],[63.49,4,5,6],[64.48,8,11,-7],[65.27,-7,6,5],[66.21,0,2,-3],
   [66.78,7,-6,3],[67.62,0,0,0],[68.75,0,0,0],[69.51,4,4,-5],[70.31,-6,2,1],
   [71.21,0,0,2],[72.53,7,0,-3],[73.54,6,0,-1],[74.94,0,-1,1],[76,-3,1,4],[78.2,1,-2,-1],[80,0,0,0]
 ];
 function ribs(p,t){
   let i=0;
   while(i<inflections.length-2&&t>inflections[i+1][0])i++;
   const a=inflections[max(0,i-1)],b=inflections[i],c=inflections[i+1],d=inflections[min(i+2,inflections.length-1)];
   const w=c[0]-b[0],q=sat((t-b[0])/w),r=1-q;
   const e=[1,2,3].map(j=>mix(b[j],c[j],s(q))+.77*w*r*q*(r*(c[j]-a[j])/(c[0]-a[0])-q*(d[j]-b[j])/(d[0]-b[0])));
   const parent=localQ('Hips',p.angles.Hips);
   for(const [n,l,y] of [['Spine',.42,.28],['Chest',.345,.44],['UpperChest',.235,.28],['Neck',-.216,-.147],['Head',-.176,-.22]]){
      const q=xyz(e[0]*l,e[1]*y,e[2]*l);
      const turn=parent.clone().invert().multiply(q).multiply(parent).multiply(localQ(n,p.angles[n]));
      storeQ(p,n,turn);parent.multiply(turn)
   }
 }
 function sample(id,sec){
   if(!Object.prototype.hasOwnProperty.call(defs,id))return atOrigin(0);
   const a=defs[id],duration=a.duration,t=a.loop?mod(sec,duration):min(duration,max(0,sec));
   const dance=id==='dance',moving=a.loop&&!dance,glide=id==='glide';
   const u=moving?1:dance?win(t,0,1.84,76.66,79.83):win(t,0,duration*.28,duration*.73,duration);
   const phase=moving?t*TAU/duration:t*PI;
   const energy=dance?u*(.36+.37*win(t,7,16,62,68)+.27*win(t,29,32,44,46.44)-.61*win(t,46.26,46.7,47.4,47.94)):moving?.6:u*.83;
   const p=atOrigin(energy);
   if(!moving&&(t<.00001||t>duration-.00001))return p;
   lower(p,id,t,u,energy,phase);
   const emph=dance?win(t,7,16,46,46.48)+win(t,47.55,48.2,63,66):u;
   const bow=id==='bow'?win(t,.68,1.84,2.55,3.67):dance?win(t,70.98,72.52,73.44,75.83):0;
   let wing=glide?1:id==='wings'?win(t,.64,1.53,2.76,3.86):id==='jump'?win(t,.31,.79,1.22,1.8):id==='spin'?win(t,.41,.9,1.74,2.53):0;
   if(dance)wing=.72*win(t,10.96,12.07,13.11,15.01)+.57*win(t,19.24,20.42,21.4,22.53)+win(t,31.56,32.42,45.99,47.86)+.94*win(t,55.62,56.38,62.24,64.66)+.53*win(t,69.19,70.04,70.78,71.86);
   const rest=id==='sleep'?u:dance?win(t,.1,.49,1.28,2.06):0;
   const cue=id==='point'?u:dance?max(peak(t,3.33,4.34,5.88),peak(t,26.54,27.62,28.98),win(t,44.89,46.32,47.55,48.16)):0;
   const heart=id==='heart'?win(t,.71,1.19,2.51,3.25):dance?win(t,66.6,67.68,68.85,69.39):0;
   const playing=id==='cloud'?u:dance?win(t,2.19,3.13,5.13,6.77)+win(t,63.09,64.09,65.5,66.49):0;
   const kiss=id==='kiss'?win(t,.24,.94,1.37,1.99):0,lookDown=bow+.56*rest+.33*heart;
   const beat=sin(phase+.34),bounce=sin(phase*2-.61);
   const spin=dance?(peak(t,18.58,19.83,21.42)-peak(t,34.57,35.86,37.31)+peak(t,37.27,38.63,39.94)-peak(t,59.02,60.45,62.14)):id==='spin'?u:0;
   // Spot the audience as the shoulders turn and let the companion spiral above the horns.
   let spot=0,rise=0;
   for(const [a,b,dir] of spinCues(id)){
     spot+=dir*sin(TAU*s(t,a,b));
     rise+=win(t,a+.064,a+.63,b-.27,b+.154)
   }
   const sway=(dance?sin(t*1.67):moving?sin(phase):sin(t*2.3))*energy;
   const burst=win(t,14.08,16.12,46.27,46.56)+win(t,47.61,47.93,63.23,64.54);
   const oscillate=dance?energy*(.87*sin(phase*.5+.78)+.39*sin(phase+.6)+.157*sin(phase*2-.22)):0;
   const counter=dance?burst*7.4*sin(phase+.3):0;
   const pivot=dance?u*13.33+14.86*oscillate-4.4*spin:7.3*u+5.58*sway;
   p.angles.Spine=[8.08*bow+1.36*energy*bounce+1.07*rest+2.59*oscillate+(glide?3.88:0),pivot*.31-2.27*spin,-1.47*sway+1.2*heart-2.47*oscillate];
   p.angles.Chest=[8.52*bow-2.67*wing+1.87*kiss+1.19*rest+2.51*energy*beat,pivot*.49+3.44*heart-3.1*spin-.23*counter,1.68*energy*beat-2.92*heart+counter*.54];
   p.angles.UpperChest=[3.44*bow-1.22*wing+.74*energy*beat,pivot*.2+1.52*heart+1.19*playing,1.28*sway-1.03*bow];
   p.angles.Neck=[1.01*energy*beat+3.72*lookDown-2.32*cue,3.45*playing+2.77*cue+2.21*sway-.21*pivot-1.47*spin-2.72*oscillate-5.2*spot,-1.23*sway-2*rest-1.42*heart-.18*counter];
   p.angles.Head=[6.91*lookDown-6.97*cue-2.43*wing+2.56*energy*bounce+1.2*kiss-.81*counter,7.4*playing+5.9*cue+4.44*sway-.38*pivot-4.55*spin-.32*counter-11.5*spot,-5.28*sway-6.73*rest-4.81*heart+1.84*energy*beat+.36*counter];
   for(const l of limbs){
      upper(p,l,id,t,u,energy,phase);
      const k=l.side;const stroke=sin(phase*(glide?1:2)+.15*k);
      p.angles['Wing'+l.suffix]=[k*(21.84*wing+4.82*energy*beat+9.17*wing*stroke),k*(-5.29*wing+4.1*energy*bounce),-5.82*wing+2.65*wing*stroke];
   }
   p.angles.TailBase=[-2.24*energy*beat+2*wing,3.83*sway+4.22*spin,1.73*energy*bounce];
   const smile=max(.22*u,.83*heart,.72*kiss,.88*bow,id==='wave'?u:0,playing*.81);
   const riseLook=sat(.8*cue+.37*wing);
   const flick=dance?win(t,46.39,46.75,47.32,47.86):0;
   const wink=dance?max(win(t,46.91,47.061,47.24,47.46),win(t,23.86,24.04,24.15,24.36)):id==='wave'?win(t,1.18,1.33,1.51,1.716):id==='heart'?win(t,1.67,1.834,1.957,2.18):0;
   let blink=0;
   for(const h of dance?[2.78,5.1,8.16,10.14,14.48,16.92,19.21,21.96,24.76,28.78,31.39,33.2,36.95,40.03,42.44,45.57,48.14,51,54.51,56.93,60.38,62.56,66.03,69.337,71.1,76.31,78.07]:moving?[]:[.313,duration-.398])blink=max(blink,win(t,h-.113,h,h+.027,h+.187));
   // The cloud settles over the palm in chest coordinates. During free flight its own
   // height is a parabola; the release and catch blend into the actual knuckle attached in idleBones.
   const held=id==='cloud'?win(t,.21,.77,1.48,1.67)+win(t,2.62,2.898,3.37,3.84):dance?win(t,1.79,2.51,3.77,3.99)+win(t,63.44,64.11,65.02,65.42):0;
   const evade=dance?max(peak(t,10.91,12.57,14.22),win(t,21.61,22.63,23.03,23.75),peak(t,25.55,26.67,27.73),win(t,49.39,50.14,52.63,53.7)):id==='point'?win(t,1.47,2.05,2.22,2.5):id==='spin'?peak(t,2.22,2.65,3):id==='wings'?peak(t,.87,1.5,2.32):0;
   const ballX=.435*wing+energy*.117*sin(phase)+.18*heart+.583*evade;
   let dx=ballX,dy=wing*.27+.118*energy*cos(phase*2)+.14*bow+1.21*rise,dz=.076*energy*cos(phase),arc=0;
   const lob=id==='cloud'?[1.535,2.959,-.347,.34,.55,-.922,-.54,.71,1.283]:dance&&t<8?[3.79,5.71,-.128,.412,.44,.31,.33,.15,1.18]:dance&&t>62?[65.12,67.223,-.27,.014,.25,.15,.15,.11,.93]:null;
   if(lob){
     const [l,r,x0,y0,z0,x1,y1,z1,h]=lob;
     const q=sat((t-l)/(r-l)),g=win(t,l-.094,l+.067,r-.361,r+.184);arc=q*(1-q)*4;
     dx=mix(dx,mix(x0,x1,q)+.551*arc,g);dy=mix(dy,mix(y0,y1,q)+h*arc,g);dz=mix(dz,mix(z0,z1,q)+.115*arc,g);
   }
   p.ball=[mix(dx,-.282,held),mix(dy,-.123,held),mix(dz,.072,held),-.32*energy*beat+.56*arc,.29*energy*bounce-.57*held,held];
   const puffBlink=id==='cloud'?max(win(t,1.02,1.12,1.23,1.37),win(t,2.808,2.919,3.02,3.19)):dance?max(win(t,3.15,3.31,3.49,3.68),win(t,64.28,64.46,64.72,64.9),win(t,68.07,68.19,68.25,68.47),win(t,72.28,72.62,73.58,74.39)):0;
   const leap=id==='jump'?win(t,.52,.78,1.05,1.44):dance?max(peak(t,31.74,32.4,33.02),peak(t,39.92,40.51,40.95),peak(t,56.04,56.43,56.95)):0;
   const sigh=dance?max(.7*peak(t,1.54,2.06,2.57),peak(t,29.63,30.19,30.76),.69*peak(t,45.99,46.41,47.08),peak(t,74.37,75.25,76.09)):id==='kiss'?peak(t,1.33,1.69,2.06):0;
   const mouth=.34*leap+.205*sigh+.13*arc+.13*wink;
   const beam=max(smile,.72*flick,.94*wink,.73*leap,.57*wing,.82*arc);
   const glance=(.27*u+.494*playing-.405*sway-.37*spot+.07*energy*sin(phase*(moving?2:1.7)))* (1-.9*heart)*(1-.94*flick);
   p.lid=max(blink,.07*beam,rest,.987*bow,.991*kiss);p.lids=[p.lid,max(wink,p.lid)];
   p.flush=.11+.31*heart+.23*kiss+.23*wink+.074*smile;
   p.eyes=[sat(glance),sat(-glance),sat(.66*lookDown+.51*held),sat((1-flick)*riseLook+.86*arc),beam,
     mouth,max(.85*kiss,.24*sigh),puffBlink,sat(.43*arc+.42*cue+.4*wink+.24*leap+.24*beam),.22*wing-.21*lookDown-.36*wink,p.flush];
   p.angles.Head[0]+=4.47*held-4.17*arc+2.85*flick;
   p.angles.Head[1]+=-5.46*flick+3.8*arc;
   p.angles.Head[2]+=-4.11*wink;
   if(dance)ribs(p,t);
   p.fan=wing;p.whisk=wing+.29*energy;p.wave=energy*(.72*beat+.24*bounce);
   return p
 }
 return {actions,sample};
})();
