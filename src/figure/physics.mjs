// Update only the actual lid buffers. The rest of the face and its reflections stay stationary.
const blinkBuffers=[],expressionBuffers=[];
const companionFrame={value:new T.Matrix4()};
const lastLook=[0,0,0,0,0];
function bindLook(geo,obj,first){
 if(!obj.idleShapes)return;
 const m3=new T.Matrix3().getNormalMatrix(obj.matrixWorld);
 const targets=obj.idleShapes();
 for(const name of ['position','normal']){
   const out=geo.attributes[name],offset=first*3,n=obj.geometry.attributes[name].array.length;
   const rest=out.array.slice(offset,offset+n);
   const keys=targets.map(target=>{
     const a=target[name].clone();
     if(name==='position')a.applyMatrix4(obj.matrixWorld);else a.applyNormalMatrix(m3);
     for(let j=0;j<n;j++)a.array[j]-=rest[j];
     return {key:target.index,delta:a.array}
   });
   expressionBuffers.push({out,offset,rest,keys,obj,name})
 }
}
function setLook(values){
 if(values.every((a,i)=>a===lastLook[i]))return;
 for(const {out,offset,rest,keys} of expressionBuffers){
   if(keys.every(({key})=>values[key]===lastLook[key]))continue;
   const dst=out.array;dst.set(rest,offset);
   for(const {key,delta} of keys){
     const w=values[key];if(w===0)continue;
     for(let j=0;j<rest.length;j++)dst[offset+j]+=w*delta[j]
   }
   out.needsUpdate=true
 }
 for(let k=0;k<5;k++)lastLook[k]=values[k]
}
let lastClosure=-1;
function closeLids(t){
 t=clamp(t);if(t===lastClosure)return;
 lastClosure=t;
 for(const {out,offset,samples} of blinkBuffers){
   const i=t<.5?0:1,u=2*t-i,A=samples[i],B=samples[i+1],dst=out.array;
   for(let j=0;j<A.length;j++)dst[offset+j]=A[j]+(B[j]-A[j])*u;
   out.needsUpdate=true
 }
}
function naturalBlink(t){
 const phase=t%11.45;
 const d=min(abs(phase-3.25),abs(phase-8.777));
 if(d>.248)return 0;
 const time=phase-(phase<6?3.25:8.777);
 return time<0?remap(-.114,-.013,time):1-remap(.018,.198,time)
}
function bindLids(geo,obj,first){
 if(!obj.geometry.morphAttributes.position)return;
 const mat3=new T.Matrix3().getNormalMatrix(obj.matrixWorld);
 for(const key of ['position','normal']){
   const attr=geo.attributes[key],offset=first*3;
   const shapes=obj.geometry.morphAttributes[key],n=shapes[0].array.length;
   const samples=shapes.map(raw=>{
     const target=raw.clone();
     if(key==='position')target.applyMatrix4(obj.matrixWorld);else target.applyNormalMatrix(mat3);
     return target.array
   });
   blinkBuffers.push({out:attr,offset,samples:[attr.array.slice(offset,offset+n),...samples]})
 }
}

function assemble(source){
  const tags={Silvery_hair:1,Cascades:2,Drape_L:3,Drape_R:4,Skirt:5,Lining:10,Hair_base:11,Moonwing_L:7,Moonwing_R:7,Pearl_dragon_tail:8,Cloud_spirit:9,Moonstone_stand:0};
  const groups=new Map(),root=group(null,'Bailong_display');
  source.updateMatrixWorld(true);
  function tag(o){
    for(let p=o;p;p=p.parent)if(Object.hasOwn(tags,p.name))return tags[p.name];
    return 6
  }
  source.traverse(o=>{
    if(!o.isMesh)return;
    let layer=0;
    for(let n=o;n;n=n.parent)if(n.name==='Foundation'||n.name==='Porcelain'){
      layer=n.name==='Foundation'||o===n.children[0]||o.material===skin||['Lid_fold','Lid_margin','Inner_ear','Ear_fold'].includes(o.name)?1:2;break
    }
    const region=tag(o),m=o.material,key=[region,layer,!!o.geometry.morphAttributes.position,o.name==='Sculpted_face',m.side,round(m.metalness*8),round(m.roughness*8)].join(',');
    let a=groups.get(key);
    if(!a){a={region,layer,objs:[],vc:0,ic:0,mat:m};groups.set(key,a)}
    a.vc+=o.geometry.attributes.position.count;a.ic+=o.geometry.index?.count??o.geometry.attributes.position.count;a.objs.push(o)
  });
  for(let {region,layer,objs,vc,ic,mat} of groups.values()){
    const geo=new T.BufferGeometry(),vertices=new Float32Array(vc*3),normals=new Float32Array(vc*3),rgb=new Float32Array(vc*3),idx=new Uint32Array(ic),joints=new Float32Array(vc*2);
    const partID=new Float32Array(vc*4),partW=new Float32Array(vc*4);let vi=0,ii=0;const links=[],lids=[];
    for(let o of objs){
      const {position:p,normal:n,color:color}=o.geometry.attributes,indices=o.geometry.index;
      if(o.geometry.morphAttributes.position||o.idleShapes)lids.push([o,vi]);
      const chain=makeGuide(o,region),binding=fingerWeights(o);
      if(binding)links.push({offset:vi,...binding});
      const w=jointSkin(o),cloth=o.pattern?makeFabric(o.pattern,w.ids[0]):null;partID.set(w.ids,vi*4);partW.set(w.weights,vi*4);const mv=o.matrixWorld,mat3=new T.Matrix3().getNormalMatrix(mv),tmp=V(),c=new T.Color();
      for(let j=0;j<p.count;j++){
        tmp.fromBufferAttribute(p,j).applyMatrix4(mv).toArray(vertices,3*(vi+j));
        joints[2*(vi+j)]=chain?chain.first+ringLink(chain,o,j,tmp):-1;
        joints[2*(vi+j)+1]=chain?chain.uid+20:region;
        if(cloth)cloth.bindPoint(o,j,tmp,joints,2*(vi+j));
        tmp.fromBufferAttribute(n,j).applyMatrix3(mat3).normalize().toArray(normals,3*(vi+j));
        c.copy(o.material.color);
        if(color){c.r*=color.getX(j);c.g*=color.getY(j);c.b*=color.getZ(j)}
        c.toArray(rgb,3*(vi+j))
      }
      for(let j=0;j<(indices?.count??p.count);j++)idx[ii++]=vi+(indices?indices.getX(j):j);
      vi+=p.count
    }
    for(let [id,b] of [['position',vertices],['normal',normals],['color',rgb]])geo.setAttribute(id,new T.BufferAttribute(b,3));
    geo.setAttribute('joints',new T.BufferAttribute(joints,2));
    geo.setAttribute('bodyID',new T.BufferAttribute(partID,4));geo.setAttribute('bodyW',new T.BufferAttribute(partW,4));geo.setIndex(new T.BufferAttribute(idx,1));
    for(const [o,first] of lids){bindLids(geo,o,first);bindLook(geo,o,first)}
    geo.computeBoundingBox();geo.computeBoundingSphere();
    const m=mat.clone();m.color.setHex(0xffffff);m.vertexColors=true;
    const display=mesh(root,geo,m);// Use the sculpted per-vertex shadow under the fringe on facial skin and eyes.
    // Large scene shadow texels form visible bands at portrait magnification.
    if(layer===2||layer===1&&objs.some(o=>o.name==='Sculpted_face'||o.name==='Lid_fold'||o.name==='Lid_margin'))display.receiveShadow=false;
    display.userData.region=region;display.userData.layer=layer;display.frustumCulled=false;
    bindDisplay(display,links);if(region!==0)applyMotion(display,region)
  }
  fabricStart();
  return root
}
const state=Array.from({length:12},(_,i)=>({pos:V(),speed:V(),goal:V(),trail:V(),origin:V(),i}));
const inspection={value:0},rhythm={value:0},breeze={value:0};
const motionCode=`
  uniform vec3 grasp,pull,follow,lean,lag;
  uniform mat4 cloudModel;
  uniform float timeMotion,wind,inspecting;
  attribute vec2 joints;
  uniform highp sampler2D boneMap;
  #if PART==3 || PART==4
    uniform highp sampler2D fabricMap;
    vec4 silkSample(int row){
      ivec2 i=ivec2(joints)+ivec2(0,row);
      vec2 f=fract(joints);
      return mix(mix(texelFetch(fabricMap,i,0),texelFetch(fabricMap,i+ivec2(1,0),0),f.x),
                 mix(texelFetch(fabricMap,i+ivec2(0,1),0),texelFetch(fabricMap,i+ivec2(1,1),0),f.x),f.y);
    }
  #endif
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  float easeW(float l,float h,float x){return smoothstep(l,h,x);}
  vec3 mapJoint(vec3 p){
    if(joints.x<0.)return p;
    int a=int(joints.x);
    float h=fract(joints.x);
    vec3 from=mix(texelFetch(boneMap,ivec2(0,a),0).xyz,texelFetch(boneMap,ivec2(0,a+1),0).xyz,h);
    vec3 to=mix(texelFetch(boneMap,ivec2(1,a),0).xyz,texelFetch(boneMap,ivec2(1,a+1),0).xyz,h);
    vec4 q=normalize(mix(texelFetch(boneMap,ivec2(2,a),0),texelFetch(boneMap,ivec2(2,a+1),0),h));
    vec3 v=p-from;
    return to+v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
  }
  attribute vec4 bodyID,bodyW;
  uniform mat4 posture[${poseMatrices.length}];
  vec3 poseLocal(vec3 p){
    if(inspecting>.5)return p;
    vec3 k=p;float t=timeMotion;
    float skeleton=easeW(4.17,4.81,k.y);
    vec3 pivot=vec3(.061,4.264,0.);
    float carry=0.;
    #if PART==1 || PART==2
      p=mapJoint(p);
      float loose=1.-easeW(3.48,6.27,k.y);
      // Wind and head acceleration are integrated per guide before skinning.
      carry=.47*loose;
      skeleton=1.;
    #elif PART==11
      skeleton=1.;carry=.41*(1.-easeW(3.46,6.02,k.y));
    #elif PART==3 || PART==4
      // The hem is displaced by the cloth lattice in posed space below.
      skeleton=1.;
    #elif PART==5 || PART==10
      vec3 a=vec3(.065,3.782,.008);
      float u=1.-easeW(1.23,3.702,k.y);
      vec3 s=mix(pull,follow,.66*easeW(-.15,1.57,grasp.y-k.y));
      float theta=atan(k.x-a.x,k.z-a.z);
      float phi=atan(grasp.x-a.x+.0001,grasp.z-a.z);
      float diff=atan(sin(theta-phi),cos(theta-phi));
      float sector=exp(-1.76*diff*diff);
      float leverage=max(1.45,a.y-grasp.y);
      float weight=sector*u;
      float raising=max(0.,s.y);
      p-=a;
      p.xy=turn(weight*(s.x+raising*.28*sin(phi))/leverage)*p.xy;
      p.zy=turn(weight*(s.z+raising*.54*cos(phi))/leverage)*p.zy;
      p+=a;
      p.y+=weight*(.446*raising+.045*min(0.,s.y));
      float ripple=sin(15.*theta+2.*k.y+1.31*t);
      float air=.017*wind*u*easeW(.16,.93,k.y);
      p.x+=air*ripple;
      p.z+=air*sin(7.*theta-1.42*t)+.058*weight*length(s)*sin(12.*theta+1.63*k.y);
      // Front slit clears the shin and thigh, including the metallic trim.
      float guard=easeW(.025,.29,k.z)*(1.-easeW(2.62,3.59,k.y));
      float shank=-.23-.064*sin(k.y*.735);
      float side=p.x-shank;
      float radius=.155+.067*easeW(1.73,2.95,k.y);
      float zleg=.574-.176*easeW(2.25,3.05,k.y);
      float push=max(0.,zleg+sqrt(max(0.,radius*radius-side*side))+.038-p.z);
      p.z+=push*guard*(1.-easeW(radius-.013,radius+.052,abs(side)))*easeW(.003,.091,weight*length(s));
      p.y=max(p.y,.067);
      skeleton=0.;
    #elif PART==7
      float side=sign(k.x);
      vec3 root=side<0.?vec3(-.258,4.916,-.255):vec3(.156,4.962,.088);
      vec3 v=grasp-root;
      float same=side==sign(grasp.x)?1.:0.;
      float angle=clamp((v.x*pull.y-v.y*pull.x)/max(dot(v.xy,v.xy),1.54),-.364,.364)*same;
      float flap=clamp((pull.z+.42*side*pull.x)/max(1.27,abs(v.x)),-.33,.33)*same;
      p-=root;
      p.xy=turn(angle+.018*side*wind*sin(1.6*t+.63))*p.xy;
      p.xz=turn(side*(flap+.028*wind*sin(1.6*t)))*p.xz;
      p+=root;
      skeleton=1.;
    #elif PART==8
      p=mapJoint(p);
      float freeEnd=1.-easeW(.42,3.72,k.y);
      p.x+=freeEnd*.028*wind*sin(t*1.33+k.x*.88+k.z);
      p.y+=freeEnd*.034*wind*cos(t*1.13+k.x*1.23-k.z);
      skeleton=0.;
    #elif PART==9
      p=(cloudModel*vec4(p,1.)).xyz+pull;
      p.y+=.051*wind*cos(1.97*t);
      p.x+=.033*wind*sin(1.29*t+.38);
      skeleton=1.;
    #endif
    vec3 sway=mix(lean,lag,carry);
    // One rigid upper frame. Only the short waist transition blends into the hips.
    p-=pivot;
    p.xy=turn(-.41*sway.x*skeleton)*p.xy;
    p.zy=turn((-.42*sway.z-.41*sway.y+.006*wind*cos(1.38*t))*skeleton)*p.zy;
    p.xz=turn((-.22*sway.x+.004*wind*sin(t*1.38))*skeleton)*p.xz;
    p+=pivot;
    p.y+=.008*wind*sin(t*1.38)*skeleton;
    return p;
  }

  vec3 posePoint(vec3 p){
    ivec4 b=ivec4(bodyID);
    mat4 m=posture[b.x]*bodyW.x+posture[b.y]*bodyW.y+posture[b.z]*bodyW.z+posture[b.w]*bodyW.w;
    vec3 point=(m*vec4(poseLocal(p),1.)).xyz;
    #if PART==3 || PART==4
      if(joints.x>=0.){
        vec4 q=normalize(silkSample(192));
        vec3 v=mat3(m)*(p-position);
        point+=silkSample(0).xyz+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
      }
    #endif
    return point;
  }
`;
function applyMotion(o,id){
  const st=state[id===1?2:id];
  const hook=shader=>{
    Object.assign(shader.uniforms,{
      cloudModel:companionFrame,posture:{value:poseMatrices},inspecting:inspection,boneMap:{value:bones},fabricMap:{value:fabricMap},grasp:{value:st.origin},pull:{value:st.pos},follow:{value:st.trail},
      lean:{value:state[6].pos},lag:{value:state[6].trail},timeMotion:rhythm,wind:breeze
    });
    shader.vertexShader='#define PART '+id+'\n'+motionCode+'\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=posePoint(position);');
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 nn=normalize(normal+vec3(.000001));
      vec3 tu=normalize(cross(nn,abs(nn.z)<.94?vec3(0.,0.,1.):vec3(0.,1.,0.)));
      vec3 tv=cross(nn,tu);
      vec3 src=posePoint(position);
      vec3 newN=cross(posePoint(position+tu*.002)-src,posePoint(position+tv*.002)-src);
      objectNormal=normalize(newN+normal*.000000006);
    `);
  };
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:o.material.side});
  for(const m of [o.material,depth]){
    m.onBeforeCompile=hook;m.customProgramCacheKey=()=>('pose_'+id)
  }
  o.customDepthMaterial=depth
}
function motionStep(dt){
  const n=Math.ceil(dt/.008);
  for(let j=0;j<n;j++){
    const h=dt/n;
    for(let s of state){
      if(!s.i||s.i===1||s.i===2||s.i===8||s.i===3||s.i===4)continue;
      const drive=s.goal.lengthSq()>.00000001;

      const rate=drive?32:s.i===5?6.17:s.i===6?6.79:s.i===7?5.02:7.4;
      const damping=drive?.93:s.i===5?.899:s.i===9?.69:.997;
      s.speed.addScaledVector(s.goal,h*rate*rate).addScaledVector(s.pos,-h*rate*rate);
      s.speed.multiplyScalar(Math.exp(-h*2*rate*damping));
      s.pos.addScaledVector(s.speed,h);
      s.trail.lerp(s.pos,1-Math.exp(-h*(s.i===6?6.7:11.2)));
      if(!drive&&s.speed.lengthSq()<1e-9&&s.pos.lengthSq()+s.trail.lengthSq()<1e-9){s.pos.setScalar(0);s.speed.setScalar(0);s.trail.setScalar(0)}
    }
  }
  simulate(dt);advanceFabric(dt);
}
