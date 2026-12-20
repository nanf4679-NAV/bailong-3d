 // Diagnostic pass, drawn after the stage. Transforms below are the
 // rig's actual endpoints and the solver's live origin/insertion pairs.
 function draw(){
   if(!settings.inspect)return;
   if(!overlay){
      const view=new T.Scene(),grp=new T.Group();view.add(grp);
      const pack=(geometry,maxCount,opacity,order)=>{
         const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity,depthTest:false,depthWrite:false,toneMapped:false});
         const o=new T.InstancedMesh(geometry,mat,maxCount);o.frustumCulled=false;o.renderOrder=order;
         o.instanceMatrix.setUsage(T.DynamicDrawUsage);grp.add(o);return o
      };
      const rods=pack(new T.CylinderGeometry(.53,1.,1,10),74,.89,1);
      const pins=pack(new T.SphereGeometry(1,12,8),100,.99,2);
      const volume=pack(new T.SphereGeometry(1,18,15),20,.61,0);
      overlay={view,grp,rods,pins,volume,temp:new T.Object3D(),paint:new T.Color()}
   }
   const {view,grp,rods,pins,volume,temp,paint}=overlay;
   grp.position.copy(mannequin.position);grp.quaternion.copy(mannequin.quaternion);grp.scale.copy(mannequin.scale);
   const ice=0x26cbbd,warm=0xff7236;
   function place(obj,a,b,r,tint){
      temp.position.copy(a);temp.quaternion.identity();temp.scale.setScalar(r);
      if(b){
         temp.position.lerp(b,.5);temp.quaternion.setFromUnitVectors(Y,dir.copy(b).sub(a).normalize());
         temp.scale.y=a.distanceTo(b)*(obj===rods?1:.513)
      }
      temp.updateMatrix();obj.setMatrixAt(obj.count,temp.matrix);obj.setColorAt(obj.count,paint.set(tint));obj.count++
   }
   rods.count=pins.count=volume.count=0;
   for(let i=1;i<rigBones.length;i++){
      const b=rigBones[i];if(/Wing|Tail/.test(b.name))continue;
      let a=b.head.clone().applyMatrix4(poseMatrices[i]),z=b.tail.clone().applyMatrix4(poseMatrices[i]);
      const detail=i<33;
      if(/Forearm/.test(b.name))z.copy(values.wArm.value[i===45?2:6]);
      if(b.name==='Head')continue;
      place(rods,a,z,detail?.008:.028,0x103f60);
      place(pins,a,null,detail?.012:.051,detail?0x27a0b4:0xf7bb62);
      if(/Toes|DIP|_IP/.test(b.name))place(pins,z,null,.011,0x47c5dc)
   }
   for(const side of ['.R','.L']){
      place(rods,bone('Hips'),bone('Thigh'+side),.027,0x103f60);
      place(rods,bone('UpperChest',.84),bone('Clavicle'+side),.023,0x103f60)
   }
   for(const m of nodes){
      const move=m.toward.clone().multiplyScalar(m.r*.237).add(m.lag.clone().applyQuaternion(iq));
      const a=m.from.clone().add(move),b=m.to.clone().add(move);
      const color=paint.set(ice).lerp(new T.Color(warm),grad(.04,.76,m.force)).getHex();
      place(volume,a,b,m.r*(.34+.47*m.shape),color)
   }
   for(const o of [rods,pins,volume]){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
   const prev=renderer.autoClear;
   renderer.autoClear=false;renderer.render(view,camera);renderer.autoClear=prev
 }
