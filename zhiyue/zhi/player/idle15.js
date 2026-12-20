// 24 s. The neutral sculpt and bone frames define the coordinates.
// Every path below is absolute. There are no sampled keys from other clips.
const Drift15=(()=>{
 const B=name=>rigBones[jointMap[name]];
 const dir=b=>b.tail.clone().sub(b.head).normalize();
 const rad=degrees,unit=(...a)=>V(...a).normalize();
 const basis=(x,y)=>makeRotation(x.clone().projectOnPlane(y).normalize(),y);
 const euler=a=>Q().setFromEuler(new T.Euler(...a.map(x=>x*rad),'XYZ'));
 const local=(b,a)=>b.rotation.clone().multiply(euler(a)).multiply(b.rotation.clone().invert());
 const angles=(b,par,world)=>{
    const q=b.rotation.clone().invert().multiply(par.clone().invert()).multiply(world).multiply(b.rotation);
    const a=new T.Euler().setFromQuaternion(q,'XYZ');return [a.x/rad,a.y/rad,a.z/rad]
 };
 const tilt=Q().setFromRotationMatrix(head.matrixWorld).invert();
 const hands=[-1,1].map(s=>{
   const suf=s<0?'.R':'.L',arm=B('UpperArm'+suf),low=B('Forearm'+suf),palm=B('Palm'+suf);
   const u=dir(arm),l=dir(low),y=dir(palm),x=u.clone().cross(l).normalize();
   const flex=Math.acos(clamp(l.dot(u),-1,1))/rad;
   const frame=basis(x,u).invert(),palmIn=handDigits[s<0?2:7].span;
   return {s,suf,arm,low,palm,flex,frame,hframe:basis(palmIn,y).invert(),inside:palmIn.clone().projectOnPlane(l).normalize(),l}
 });
 const legs=[-1,1].map(s=>{
   const suf=s<0?'.R':'.L',th=B('Thigh'+suf),sh=B('Shin'+suf),ft=B('Foot'+suf);
   // Slight lead of the right shoe. Lock both soles throughout the cycle.
   const pelvis=euler([0,-18,0]),a=th.head.clone().sub(B('Hips').head).applyQuaternion(pelvis).add(B('Hips').head);
   const ankle=V(s<0?-.224:.273,.382,s<0?.346:-.19);
   const d=ankle.clone().sub(a),length=d.length(),u=th.head.distanceTo(th.tail),l=sh.head.distanceTo(sh.tail);
   const h=(length*length+u*u-l*l)/(2*length);d.normalize();
   const knee=a.clone().addScaledVector(d,h).addScaledVector(unit(s*.083,0,1).projectOnPlane(d).normalize(),Math.sqrt(Math.max(0,u*u-h*h)));
   const shaft=(b,v)=>basis(V(1,0,-s*.07),v.normalize()).multiply(b.rotation.clone().invert());
   const thigh=shaft(th,knee.clone().sub(a)),shin=shaft(sh,ankle.clone().sub(knee));
   const t=angles(th,pelvis,thigh);t[0]*=-1;
   return {['Thigh'+suf]:t,['Shin'+suf]:angles(sh,thigh,shin),['Foot'+suf]:angles(ft,shin,Q())}
 });
 return sec=>{
  const t=(sec%24+24)%24,r=t*Math.PI/12;
  const rise=(a,b)=>smooth((t-a)/(b-a)),hold=(a,b,c,d)=>rise(a,b)-rise(c,d);
  const breath=sin(5*r+.17*sin(2*r)),ex=sin(5*r-.56+.17*sin(2*r));
  const look=hold(2.24,3.46,6.54,7.85),invite=hold(2.86,4.57,5.76,7.61);
  const fingers=hold(3.19,4.69,5.9,7.93),nod=hold(5.14,5.65,5.75,6.39);
  const down=hold(10.32,11.79,12.86,14.44),drift=hold(10.73,12.38,13.08,14.71);
  const listen=hold(16.19,17.71,19.47,21.23),hush=hold(18.26,19.47,20.46,22.92);
  const p=makePose({}),A=p.angles;
  A.Hips=[0,-18,0];Object.assign(A,legs[0],legs[1]);
  // Undo the bind's fixed turn in three increments, then distribute breathing.
  A.Spine=[-.1+.38*breath+1.6*down,18.5+1.74*look-1.3*listen,-1.28+.55*sin(r)];
  A.Chest=[-.91-.77*breath+1.7*down,23.9+3.3*look-1.91*listen,1.35+.53*sin(2*r)];
  A.UpperChest=[-1.92-.71*ex,12.8+3.5*look-2.1*listen,-6.6-.83*listen];
  let chest=euler(A.Hips);
  for(const n of ['Spine','Chest','UpperChest'])chest.multiply(local(B(n),A[n]));
  A.Neck=[1.33+3.7*down+.88*nod,-14.38+4.56*look-3*listen,-3.72+1.64*listen];
  const neck=chest.clone().multiply(local(B('Neck'),A.Neck));
  const skull=Q().setFromEuler(new T.Euler((.19+1.1*ex+5.2*nod+10.2*down-3.7*listen)*rad,(-9.22+34.6*look-9.3*down-12.44*listen+1.38*sin(2*r))*rad,(7.3+1.26*sin(2*r)-9.3*look+2.4*down+4.84*listen-2.8*hush)*rad,'YXZ'));
  A.Head=angles(B('Head'),neck,skull.multiply(tilt));
  let cloud;
  for(const {s,suf,arm,low,palm,flex,frame,hframe,inside,l} of hands){
   const left=s>0,g=left?invite:drift,f=left?fingers:drift;
   const k='Clavicle'+suf;
   A[k]=[s*(.93*ex+3*g-1.7),0,s*(-1.5-1.8*g)];
   const par=chest.clone().multiply(local(B(k),A[k]));
   // Elbow flexion is a single positive angle about the humeral hinge.
   // The bend plane is defined by a forward direction, never the camera.
   // The two hands tell different parts of the beat. One holds the
   // spirit on a supinated palm, one grazes a lock at collar level.
   const u=left?unit(.59-.11*g+.059*hush,-1,.165+.092*g+.03*ex)
               :unit(-.455-.039*g-.021*ex,-1,.54+.074*g+.045*hush);
   const aim=left?unit(.818-.23*g,.665+.192*g-.19*listen+.046*ex,.373+.117*g)
                 :unit(.022+.18*g+.074*hush,.91-.15*g,.391+.11*g+.017*ex);
   const axis=u.clone().cross(aim).normalize();
   const bend=Math.acos(clamp(aim.dot(u),-1,1))/rad;
   const lower=aim;
   const handDir=left?unit(.966-.08*f,.27+.17*f+.035*ex,.301+.114*f)
                     :unit(.55+.145*g,.831-.308*g,.217+.201*g);
   const shoulder=basis(axis,u).multiply(frame);
   if(left){
     const cl=B(k);
     const end=cl.head.clone().add(arm.head.clone().sub(cl.head).applyQuaternion(local(cl,A[k])));
     const pad=u.clone().multiplyScalar(arm.head.distanceTo(arm.tail))
      .addScaledVector(lower,low.head.distanceTo(low.tail)+.131)
      .addScaledVector(handDir,.244).add(V(0,.34+.022*ex,.018));
     cloud=end.add(pad.applyQuaternion(chest.clone().invert())).sub(V(1.606,6.016,.60));
   }
   A['UpperArm'+suf]=angles(arm,par,shoulder);
   const elbow=shoulder.clone().multiply(local(low,[bend-flex,0,0]));

   const inner=left?unit(-.18,1,.244+.14*f):unit(.62+.137*f,-.24,-.81);
   const source=inside.clone().applyQuaternion(elbow);
   const target=inner.clone().projectOnPlane(handDir).normalize().applyQuaternion(Q().setFromUnitVectors(handDir,lower));
   const roll=Math.atan2(lower.dot(source.clone().cross(target)),source.dot(target))/rad;
   const fore=[bend-flex,roll,0];
   A['Forearm'+suf]=fore;
   const wrist=shoulder.clone().multiply(local(low,fore));
   A['Palm'+suf]=angles(palm,wrist,basis(inner,handDir).multiply(hframe));
   for(let j=0;j<5;j++){
     const i=(left?5:0)+j,d=handDigits[i],soft=sin(5*r-j*.24+s);
     const relax=(left?[[12,14,9],[8,10,6],[9,12,7],[16,21,12],[24,28,16]]:[[16,22,11],[14,23,9],[36,50,20],[43,58,28],[50,64,29]])[j];
     const spread=[-5,-3,-.7,1,3.5][j]*s;
     const release=(left?.58:.42)*f;
     p.digits[i]=relax.map((v,h)=>(v*(1-release*(j?.75:.44))+1.9*soft-d.initial[h]/rad)*rad);
     p.digits[i].push(spread*(.5+.5*f)*rad)
   }
   A['Wing'+suf]=[2.7*ex+3.2*listen,s*2.87*sin(2*r),s*(1.82*ex+3*invite)]
  }
  A.TailBase=[2.6*sin(3*r),4.8*sin(2*r-.47),1.8*cos(3*r)];
  p.wave=.31*sin(4*r-.2)+.23*sin(2*r);p.whisk=.41*invite+.21*listen;
  const path=cloud.clone();
  path.y+=.102+.057*ex+.213*invite+.044*sin(7*r)+.072*hush;
  path.x+=.04*sin(4*r)-.136*invite+.076*listen;
  path.z+=.036*cos(3*r);
  p.ball=[...path.toArray(),.13*sin(4*r),-.84-.22*look,0];
  const blink=(a,d=.27)=>hold(a,a+d*.38,a+d*.48,a+d);
  const b=Math.max(blink(1.53),blink(6.7,.32),blink(10.56,.25),blink(13.28,.29),blink(17.99),blink(21.32,.31));
  p.lid=clamp(.042*down+.046*hush+b);p.lids=[p.lid,p.lid];
  Rigs.applyGaze(p,.3+.53*hold(2.04,2.3,6.32,6.73)-.49*hold(10.16,10.54,13.22,13.69)-.46*hold(15.88,16.25,19.76,20.23)+.09*sin(3*r),
    -.031-.48*hold(10.19,10.55,13.23,13.68)-.21*invite+.32*listen);
  p.eyes[4]=.106+.51*hold(4.02,5.58,7.6,9.48)+.34*hush;
  p.eyes[5]=.079*hold(3.18,3.68,3.82,4.48)+.05*listen;
  p.eyes[8]=.11+.27*look-.09*down+.34*listen;p.eyes[9]=-.03+.12*down;
  p.flush=.082+.225*p.eyes[4];return p
 }
})();
