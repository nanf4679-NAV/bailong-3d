// The idle take is an additive, joint-local layer. jointAngles and f.angles
// are always the user's pose. All timing functions take seconds.
const idleLength=36;
const quietPose={angles:{},digits:[],eyes:[0,0,0,0,0],lid:0,ball:[0,0,0,0,0,0],fan:0,whisk:0,wave:0};
function idleSample(time){
  const t=((time%idleLength)+idleLength)%idleLength;
  const ease=(a,b,x=t)=>{const u=clamp((x-a)/(b-a));return u*u*u*(10+u*(-15+6*u))};
  const reach=(a,b,c,d,x=t)=>ease(a,b,x)*(1-ease(c,d,x));
  const beat=(a,b,c,x=t)=>reach(a,b,b,c,x);
  const blink=(x,width=1,hold=0)=>reach(x-.121*width,x-.008*width,x+.018*width+hold,x+.206*width+hold);
  // Low-frequency torso motion, with the clavicles and the head out of phase.
  const breath=(lag=0)=>{
    const u=(t-lag)*TAU/36;
    return .76*sin(8*u+.31*sin(3*u))+.16*sin(16*u-.2)+.08*sin(5*u);
  };
  const inh=breath(),shoulder=breath(.19),exhale=breath(.44);
  const lean=sin(t*TAU/12+.13*sin(t*TAU/9))*.74+sin(t*TAU/18)*.26;
  const flutter=sin(TAU*t/9);
  // 1. The eyes find the cloud first. Catch its fall, then toss it up.
  const glance=reach(.54,1.94,5.56,7.69);
  const toward=reach(.86,2.41,5.74,8.03);
  const track=reach(.37,.66,5.49,5.8);
  const wait=reach(1.05,1.98,2.4,3.04);
  const catchIt=beat(2.26,2.81,3.36);
  const flick=reach(2.79,3.47,3.59,4.87);
  const arc=beat(3.02,3.917,5.08);
  const dip=beat(4.29,5.04,5.79);
  const settle=beat(4.96,5.61,6.87);
  const arm=reach(.98,2.37,5.27,7.34)-.56*catchIt+.75*flick-.31*dip;
  const note=reach(2.32,3.44,5.81,7.48);
  // 2. Unfold both wings, pause, soften the tips in two staggered beats.
  const wingBeat=x=>-.24*beat(9.57,10.32,10.98,x)+reach(10.23,11.68,12.32,14.54,x)
            -.34*beat(12.17,12.94,13.49,x)+.18*beat(12.95,13.55,14.46,x)
            -.205*beat(13.92,14.79,15.65,x)+.073*beat(14.79,15.65,16.69,x);
  const wL=wingBeat(t),wR=wingBeat(t-.176);
  const stretch=reach(9.73,11.45,12.61,15.52);
  const liftChin=reach(10.22,11.97,12.33,14.37);
  const wingLook=reach(9.52,10.66,13.04,15.37);
  // 3. A small listening tilt and the hand beside her cheek loosens.
  const hear=reach(18.66,19.95,22.35,25.16);
  const listen=reach(18.43,19.68,22.79,24.92);
  const listenEye=reach(18.19,18.47,21.29,21.65);
  const hand=reach(19.29,20.72,22.72,24.85);
  const turnBack=beat(21.54,22.93,24.78);
  const nod=beat(22.28,22.96,23.74);
  const follow=reach(20.49,21.14,22.27,23.86);
  // 4. A measured courtesy bow. Pelvis and both feet stay planted.
  const lift=beat(27.16,28.19,29.04);
  const bow=reach(28.08,29.82,30.68,32.81);
  const bowHead=reach(28.37,29.78,30.43,32.47);
  const recover=beat(31.93,32.89,34.33);
  const tailBeat=beat(11.19,13.45,16.33)+.51*beat(3.36,5.05,7.85)+.35*beat(29.36,30.93,34.42);
  const smile=max(note*.75,reach(12.85,13.81,14.28,15.94)*.5,reach(21.62,22.63,23.83,25.47),reach(27.49,28.83,32.91,34.81)*.83);
  const down=clamp(.64*wait+.76*catchIt+.43*dip+.49*nod+.56*bowHead);
  const raised=clamp(.72*arc+.79*liftChin+.3*lift);
  const lid=max(blink(.655,.88),blink(5.636),blink(8.302,.95),blink(10.83,1.48,.479),
    blink(14.45),blink(18.573,.89),blink(21.522,.97),blink(22.95,1.08,.072),
    blink(25.92,.95),blink(28.94,2.05,1.78),blink(33.628),
    .116*wait,.12*hear,.088*smile,.123*down);
  const angles={};
  const set=(key,x,y=0,z=0)=>angles[key]=[x,y,z];
  set('Spine',-.32*inh+.17*lean+.69*toward-.85*stretch+2.73*bow,.49*lean+.97*toward-.92*wingLook,-.29*lean-.96*toward+.52*listen);
  set('Chest',-.43*inh-.59*stretch+2.75*bow-.65*lift, .34*lean+2.29*toward-1.95*wingLook-1.53*listen+.92*turnBack,-.35*lean-.42*glance+.45*hear);
  set('UpperChest',-.22*shoulder+.32*lean-1.27*stretch+1.27*bow,.22*lean+1.57*toward-1.27*wingLook-1.29*listen,.28*shoulder-.59*glance+.31*hear);
  set('Neck',.21*exhale+.91*catchIt+.55*wait-.93*arc-1.83*liftChin+1.23*nod+2.87*bowHead-.51*recover,
     .61*lean+5.28*glance-3.19*wingLook-3.38*listen+1.91*turnBack,-.52*glance+.81*wingLook-2.4*hear-.47*bowHead);
  set('Head',.52*exhale+.34*flutter+3.24*catchIt+2.18*wait-3.82*arc+1.51*dip-1.14*settle-2.99*liftChin+1.69*hear+3.44*nod+5.2*bowHead-1.32*recover,
     .77*lean+12.04*glance-6.41*wingLook-6.66*listen+6.17*turnBack+1.29*lift+1.01*bowHead,
     -.48*exhale-4.33*glance+.98*arc+.99*wingLook-6.52*hear+1.85*turnBack-2.64*bowHead+.73*recover);
  set('Clavicle.L', .57*shoulder+.68*arm+.73*stretch+.48*lift-.76*bow,.28*glance,.51*glance-.57*stretch);
  set('UpperArm.L', -.7*arm+.65*liftChin-.79*bow,.33*shoulder+.89*arm-.67*stretch,-2.63*arm-1.82*stretch+1.92*bow+.4*lean);
  set('Forearm.L', 2.83*arm+.91*wait+2.81*flick-.81*catchIt-.52*stretch+1.31*bow,-3.14*glance+.86*flick+1.65*bow);
  set('Palm.L', 1.4*inh+2.81*wait-7.83*catchIt+11.62*flick-3.52*dip+2.21*settle-4.96*stretch+3.01*hear-4.59*bow,
     1.33*inh+3.81*glance-2.95*flick-2.81*stretch+2.62*bow,.6*lean+2.99*glance+3.65*flick-2.7*dip-2.29*stretch);
  set('Clavicle.R',-.43*shoulder-.48*stretch,.41*shoulder+.76*hand-.63*toward,-.6*listen+.38*toward);
  set('UpperArm.R',.63*inh-3.27*hand+1.14*bow,-.48*lean+.78*hand+.81*glance, .27*lean+2.84*hand-1.62*stretch+.8*bow);
  set('Forearm.R',-1.5*hand-1.49*follow-.89*glance-1.17*bow,.72*exhale+2.32*hand+.49*stretch);
  set('Palm.R',1.44*inh+7.51*hand-2.38*follow+.8*glance-2.45*bow,.51*lean-3.66*hand+.51*bow,-.74*inh-3.41*hand+2.62*follow);
  for(const side of [-1,1]){
    const w=side<0?wR:wL;
    set('Wing'+(side<0?'.R':'.L'),side*(.74*shoulder+9.79*w+1.73*flick-2.57*bow+.62*lift),
     side*(.59*inh-4.33*w-1.07*flick+2.26*bow),.64*exhale-6.15*w-.66*glance+1.88*bow);
  }
  const digits=[];
  for(let digit=0;digit<10;digit++){
    const i=digit%5,L=digit>=5;
    const delay=.046*(4-i),drag=beat(2.12,2.77,3.38,t-delay),uncurl=reach(2.89,3.41,3.68,4.7,t-delay);
    const bend=L?(.63*inh+(i===0?2.5:5.4)*drag-(i===2?1.8:i===0?2.5:5)*uncurl+
       (i===0?1.33:2.96)*dip+1.77*glance+2.04*bow-1.27*stretch):
       (.45*inh+(i===1?-7.33:-3.23)*hand+(i===1?3.79:2.04)*follow+.61*bow);
    digits.push([bend*.84,bend*1.04,bend*.61,0].map(v=>v*degrees))
  }
  // The cloud tracks the palm's displacement, with its own ballistic arc.
  const scoop=reach(.83,2.12,5.74,7.79);
  const buffer=beat(1.82,2.67,3.51);
  const hop=reach(2.984,3.874,4.015,5.14);
  const ball=[
    -.184*scoop+.115*hop-.043*settle+.058*stretch-.069*hear-.077*bow+.016*lean,
    -.09*scoop-.056*buffer+.296*hop-.034*dip+.06*settle+.069*stretch+.068*follow-.166*bow+.066*recover+.019*flutter,
    .026*scoop+.061*hop-.043*bow, -.32*scoop+.47*hop-.19*settle-.29*hear+.21*lift-.33*bow+.035*lean,
    -.39*toward-.27*hear+.092*lift, .88*scoop+.58*stretch+.49*bow
  ];
  return {angles,digits,ball,lid,eyes:[track,listenEye+.56*reach(9.24,9.5,12.82,13.13),down,raised,smile],
    fan:stretch,whisk:tailBeat,wave:sin(TAU*t/9)*.54+sin(TAU*t/6)*.46};
}


// Compose without touching the editable FK angles, point constraints or saved
// digit pose. Every idle finger bends around the true metacarpal and phalanges.
const idleHands=handDigits.map(f=>({p:[V(),V(),V(),V()],q:[Q(),Q(),Q()]}));
const puffOrigin=V(1.606,6.016,.60);
function idleBones(data){
  updateRig(data.angles);
  for(const f of handDigits){
    const {p,q}=idleHands[f.id];
    const active=data.digits[f.id];
    if(!active||f.angles.some(v=>abs(v)>1e-6)){
      for(let j=0;j<4;j++)p[j].copy(f.current[j]);
      continue
    }
    fingerFK(f,active,p,q);
    for(let k=0;k<3;k++){
      const delta=q[k].clone().multiply(f.rot[k].clone().invert());
      const off=p[k].clone().sub(f.current[k].clone().applyQuaternion(delta));
      poseMatrices[f.first+k].makeRotationFromQuaternion(delta).setPosition(off).premultiply(poseMatrices[f.wrist])
    }
  }
  const [dx,dy,dz,roll,yaw,follow]=data.ball;
  const wrist=poseMatrices[jointMap['Palm.L']],upper=poseMatrices[jointMap.UpperChest];
  // In chest space so parent motion is inherited exactly once.
  const base=handDigits[7].current[0],delta=base.clone().applyMatrix4(wrist).applyMatrix4(upper.clone().invert()).sub(base);
  const q=Q().setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
  const center=puffOrigin.clone().add(V(dx,dy,dz)).addScaledVector(delta,follow);
  if(follow>0){
    // Leave room for the little cloud's own wind bob, even during the catch.
    // A soft unilateral limit avoids snapping on contact.
    const palmToChest=upper.clone().invert().multiply(wrist);
    let floor=-Infinity;
    for(let i=5;i<10;i++)floor=max(floor,idleHands[i].p[3].clone().applyMatrix4(palmToChest).y+.287);
    const inter=floor-center.y;
    center.y+=.5*(inter+Math.hypot(inter,.014))*clamp(follow*3.2)
  }
  const off=center.sub(puffOrigin.clone().applyQuaternion(q));
  companionFrame.value.makeRotationFromQuaternion(q).setPosition(off);
  tailIntent.pulse=data.whisk;tailIntent.wave=data.wave;
}
function idleApply(d){
  idleBones(d);setLook(d.eyes);closeLids(d.lid)
}
function idleMix(a,b,w){
  if(w<=0)return a;
  if(w>=1)return b;
  const zero=[0,0,0],list=(v,u)=>v.map((x,k)=>mix(x,u[k]??0,w));
  const angles={};
  for(const {key} of joints3){
    if(a.angles[key]||b.angles[key])angles[key]=list(a.angles[key]||zero,b.angles[key]||zero)
  }
  const digits=handDigits.map(f=>list(a.digits[f.id]||[0,0,0,0],b.digits[f.id]||zero));
  return {angles,digits,eyes:list(a.eyes,b.eyes),ball:list(a.ball,b.ball),lid:mix(a.lid,b.lid,w),
    fan:mix(a.fan,b.fan,w),whisk:mix(a.whisk,b.whisk,w),wave:mix(a.wave,b.wave,w)}
}
