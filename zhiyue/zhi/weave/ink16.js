// Coordinates on the sculpt and the individual locks, plus a small
// directional shadow pass which follows the live fringe simulation.
const Ink16=(()=>{
  const resolution=512;
  const worldToHead=new T.Matrix4(),toLight=new T.Matrix3(),l=V(),eyeLight=V();
  const buffer=new T.WebGLRenderTarget(resolution,resolution,{
     minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,
     stencilBuffer:false,generateMipmaps:false
  });
  buffer.texture.name='Bailong / fringe depth';
  const uniforms={
     aim17:{value:new T.Vector2()},keyHead16:{value:l},keyView16:{value:eyeLight},
     lightFrame16:{value:toLight},restSkull16:{value:worldToHead},
     strands16:{value:buffer.texture}
  };
  const scalp=new T.Matrix4(),rigQ=new T.Quaternion(),cameraQ=new T.Quaternion(),x=V(),y=V(),sun=V();
  const occluders=new T.Scene(),sunCamera=new T.OrthographicCamera(-1,1,1,-1,.01,4);
  const casterList=new Map();
  let casting=null,registered=false;
  // Build only the front fringe subset, without copying its position or
  // joint buffers. A lock's angular chart is seamless across the first rib.
  function bind(o,geo,first,region){
     const skin=o.paintIndex16!=null;
     if(!(skin||region===1||region===2||region===11))return;
     if(!registered){
       scalp.copy(head.matrixWorld);worldToHead.copy(scalp).invert();registered=true
     }
     let att=geo.attributes.inkChart16;
     if(!att){
        att=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*4),4);
        geo.setAttribute('inkChart16',att);
     }
     const p=o.geometry.attributes.position;
     if(skin){
        for(let j=0;j<p.count;j++)att.setXYZW(first+j,p.getX(j),p.getY(j),p.getZ(j),-o.paintIndex16-1);
        return
     }
     if(!o.radial||o.radial<22||!o.frames)return;
     const seed=1+((first+o.frames*127+region*9)%319)*.013;
     const count=Math.min(p.count,(o.frames+1)*o.radial);
     for(let j=0;j<count;j++){
        const a=2*Math.PI*(j%o.radial)/o.radial;
        att.setXYZW(first+j,Math.sin(a),Math.cos(a),Math.floor(j/o.radial)/o.frames,seed);
     }
     if(o.fringe&&o.lockKey!=='Ahoge'&&o.geometry.index){
       if(!casterList.has(geo))casterList.set(geo,[]);
       const ids=casterList.get(geo),index=o.geometry.index.array;
       for(let j=0;j<index.length;j++)ids.push(index[j]+first)
     }
  }
  function prepare(){
    // Reuse the visible pass's exact guide interpolation in the light pass.
    const guide=motionCode.slice(motionCode.indexOf('vec3 mapJoint('),motionCode.indexOf('attribute vec4 bodyID,bodyW;'));
    if(!guide.includes('texelFetch'))throw Error('Fringe binding shader');
    casting=new T.ShaderMaterial({
      uniforms:{restSkull16:uniforms.restSkull16,lightFrame16:uniforms.lightFrame16,boneMap:{value:bones}},
      vertexShader:'uniform mat4 restSkull16; uniform mat3 lightFrame16; uniform highp sampler2D boneMap; attribute vec2 joints;\n'+guide+'\n'+
        'void main(){vec3 p=lightFrame16*(restSkull16*vec4(mapJoint(position),1.)).xyz;gl_Position=vec4(p.xy*1.55,-p.z*1.30,1.);}',
      fragmentShader:'void main(){gl_FragColor=vec4(1.-gl_FragCoord.z,0.,0.,1.);}',
      side:T.DoubleSide,depthWrite:true,depthTest:true,toneMapped:false
    });
    for(const [src,ids] of casterList){
       const g=new T.BufferGeometry();
       for(const k of ['position','joints'])g.setAttribute(k,src.attributes[k]);
       g.setIndex(ids);
       const o=new T.Mesh(g,casting);o.frustumCulled=false;occluders.add(o)
    }
    casterList.clear();
  }
  // The moon key has a stage-fixed component, with a soft camera fill.
  // Changing camera side does not simply reverse the face in one frame.
  const black=new T.Color(0),clear=new T.Color();
  function draw(){
     if(!registered||Loom.values.clay.value>.5||Loom.values.wScope.value>0)return;
     if(!casting)prepare();
     const power=Loom.conf.side?Loom.conf.power:0;
     rigQ.setFromRotationMatrix(poseMatrices[jointMap.Head]).multiply(Q().setFromRotationMatrix(scalp));
     mannequin.getWorldQuaternion(cameraQ);rigQ.premultiply(cameraQ);
     camera.getWorldQuaternion(cameraQ);
     sun.set(-.31-.54*power,.485,.98).normalize().applyQuaternion(cameraQ);
     x.set(-.58,.45,.59).normalize();sun.lerp(x,.33).normalize();
     eyeLight.copy(sun).applyQuaternion(cameraQ.invert());
     l.copy(sun).applyQuaternion(rigQ.invert()).normalize();
     x.set(0,1,0).cross(l).normalize();y.copy(l).cross(x);
     toLight.set(x.x,x.y,x.z,y.x,y.y,y.z,l.x,l.y,l.z);
     const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
     renderer.getClearColor(clear);
     try{
       renderer.setRenderTarget(buffer);renderer.autoClear=false;renderer.setClearColor(black,0);
       renderer.clear(true,true,false);renderer.render(occluders,sunCamera)
     }finally{
       renderer.setRenderTarget(prior);renderer.setClearColor(clear,alpha);renderer.autoClear=auto
     }
  }
  return {bind,uniforms,draw,get casters(){return occluders.children.length}}
})();
