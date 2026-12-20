// Rotation-minimising skin frame. The clavicle brings the shoulder socket
// around the chest. The upper arm carries the swing but its axial spin
// must not turn the top of the deltoid inside out.
function shoulderFrame17(sides){
  const rot=m=>Q().setFromRotationMatrix(m);
  const swing=values.wSwing17={value:[new T.Matrix4(),new T.Matrix4()]};
  const lateral=values.wLateral17={value:[V(),V()]};
  let ready=false;
  const neutral=sides.map(({s,a,A,up,cross})=>{
    const cl=jointMap[s>0?'Clavicle.L':'Clavicle.R'];
    return {cl,s,a,A,up,cross,neutralQ:Q(),inv:Q(),basis:V(),point:V(),forward:V(),turn:Q(),q:Q(),aim:V()}
  });
  function bind(){
    for(const m of neutral){
      m.inv.copy(rot(poseMatrices[m.cl])).invert();
      m.neutralQ.copy(rot(poseMatrices[m.a]));
      m.basis.copy(m.up).applyQuaternion(m.neutralQ);
      m.root=m.A.clone().applyMatrix4(poseMatrices[m.a]);
      m.side=m.cross.clone().applyQuaternion(m.neutralQ);
      m.front=V().crossVectors(m.basis,m.side).multiplyScalar(m.s);
      m.len=rigBones[m.a].head.distanceTo(rigBones[m.a].tail);
    }
    ready=true;
  }
  function pose(){
    if(!ready)return;
    for(let i=0;i<2;i++){
      const m=neutral[i],p=poseMatrices[m.a],dst=swing.value[i];
      const frame=m.q.setFromRotationMatrix(poseMatrices[m.cl]).multiply(m.inv);
      m.forward.copy(m.basis).applyQuaternion(frame);
      m.aim.copy(m.up).transformDirection(p);
      m.turn.setFromUnitVectors(m.forward,m.aim).multiply(frame).multiply(m.neutralQ);
      lateral.value[i].copy(m.cross).applyQuaternion(m.turn);
      dst.makeRotationFromQuaternion(m.turn);
      m.point.copy(m.A).applyMatrix4(p).sub(m.forward.copy(m.A).applyQuaternion(m.turn));
      dst.setPosition(m.point)
    }
  }
  return {pose,bind,neutral};
}
