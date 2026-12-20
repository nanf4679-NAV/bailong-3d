// A gathered back half-bell on the armlet. Cut in hanging space, with
// two shorter bias leaves. The embroidered hem uses this same chart.
function bellCut19(s,k,u,v,d=0){
  const a=TAU*u,C=cos(a),S=sin(a),edge=v*v*v;
  const len=s<0?3.92:3.27;
  const origin=s<0?-.58:.72,base=s<0?5.19:5.245;
  const w=.086+.147*sqrt(v+.006)+.209*v*v;
  const depth=.039+.136*sqrt(v+.006)+.169*v*v;
  const flow=sin(PI*v),swag=.048*sin(7.7*v+.31*s)*flow;
  const x=origin+s*(.142+.248*v+.18*v*v+swag);
  const z=-.127+.061*sin(v*7-.6)*flow+.214*v;
  if(k){
     const side=k===1?-1:1,t=u*2-1,h=v*(k===1?.51:.72);
     const sweep=s*sin(9*h+.9)*.075*sin(PI*v),edge=sin(PI*u);
     const q=8.98*u+.86*sin(h*9)+.62*side;
     const flare=.21+.254*v;
     const b=.02+.058*v;
     return [x+s*(side*(.046+.102*v)+t*flare*(.37+.29*v))+sweep,
       base-h*len+.06*side*t*v-.085*edge*sqrt(v)+(.133*cos(q)+.07*t)*v*v,
       z+.016+.164*v+.082*sin(PI*v)+b*(sin(q)+.21*sin(q*2))-.038*t*t*v]
  }
  const q=5*a+s*(.68*sin(v*5.4)+.45*v)+.35*sin(3*a-4*v);
  const ridge=(.005+.075*v+.013*flow)*(cos(q)-.24*cos(2*q));
  const flutter=.032*flow*sin(3*a+9*v);
  return [x+(w+ridge+d)*S+s*flutter,
    base-v*len+edge*(.21*C-.137*s*S+.104*cos(q)+.047*sin(a*3))+.076*v*sin(3*a+9*v)-.055*flow*(1-C),
    z+(depth+ridge+d)*C+flutter];
}
// Construct a fan around a short arc of the lower braid. Continue
// the drape past the back of the elbow toward the floor. Inertia,
// grabbing, wind and contact are integrated afterwards by Loom.
function sleeveFrame19(c){
  const {s,k,rows,width,rest,goal,bind,m}=c;
  const arm=rigBones[jointMap[s<0?'UpperArm.R':'UpperArm.L']];
  const A=wA.copy(arm.head).applyMatrix4(m),B=wB.copy(arm.tail).applyMatrix4(m);
  const U=wC.subVectors(B,A).normalize();
  const outer=wD.set(s*.79,0,-.79).projectOnPlane(U);
  if(outer.lengthSq()<.025)outer.set(0,-1,0).projectOnPlane(U);
  outer.normalize();
  const around=c.base.crossVectors(U,outer).multiplyScalar(s);
  const f=s<0?.43:.475;
  A.lerp(B,f);
  const origin=s<0?-.58:.72,base=s<0?5.19:5.245;
  for(let j=0;j<=rows;j++){
    const v=j/rows,h=k?v*(k===1?.51:.72):v;
    const follow=remap(0,.20,h)*(1-.68*remap(.24,.91,h));
    const flare=remap(0,.161,h);
    const dx=A.x-origin+(B.x-A.x)*.79*follow;
    const dz=A.z+.075+(B.z-A.z)*.64*follow-.174*follow;
    for(let i=j*width;i<(j+1)*width;i++){
      const u=c.uv[i][0],p=rest[i],q=goal[i];
      bind[i].copy(p).applyMatrix4(m);
      const angle=k?(k===1?-.52:.52)+(u-.5)*.87:.88*sin(TAU*u)+.12*cos(TAU*u);
      const r=.168+.005*cos(TAU*u);
      const along=(k?-.008:.011*sin(2*TAU*u));
      const a=r*cos(angle),b=r*sin(angle);
      const x=A.x+a*outer.x+b*around.x+along*U.x;
      const y=A.y+a*outer.y+b*around.y+along*U.y;
      const z=A.z+a*outer.z+b*around.z+along*U.z;
      q.set(mix(x,p.x+dx,flare),p.y-base+mix(y,A.y,flare),mix(z,p.z+dz,flare))
    }
  }
}
