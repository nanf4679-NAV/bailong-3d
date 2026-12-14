import * as T from 'three';
const {sin,cos,PI,sqrt,atan2,acos}=Math, TAU=2*PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const matCache=new Map();
function mat(c,rough=.52,metal=0){
  if(c.isMaterial)return c;
  let id=[c,rough,metal].join('-');
  if(!matCache.has(id))matCache.set(id,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}));
  return matCache.get(id)
}
function group(parent,name,x=0,y=0,z=0){
  let g=new T.Group();g.name=name;parent?.add(g);g.position.set(x,y,z);return g
}
function mesh(p,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat(m));p.add(o);o.position.set(x,y,z);
  o.receiveShadow=o.castShadow=true;return o
}
const primitives={};
function ball(p,m,x,y,z,a,b=a,c=a,n=28){
  let geo=primitives['s'+n]??=new T.SphereGeometry(1,n,Math.ceil(n*.7));
  const o=mesh(p,geo,m,x,y,z);o.scale.set(a,b,c);return o
}
function block(p,m,x,y,z,w,h,d,r=.01){
  const k=[w,h,d,r].join(',');
  if(!primitives[k]){
    const N=r?5:1, geo=new T.BoxGeometry(w,h,d,N,N,N);
    if(r){
      const pos=geo.attributes.position,nor=geo.attributes.normal;
      for(let i=0;i<pos.count;i++){
        const v=V().fromBufferAttribute(pos,i),n=V().fromBufferAttribute(nor,i), b=V();
        for(const [key,a] of [['x',w],['y',h],['z',d]]){
          b[key]=Math.sign(v[key])*(a/2-r);
          if(!n[key])n[key]=(v[key]/a*2-Math.sign(v[key])/N)/(1-1/N);
        }
        n.normalize();nor.setXYZ(i,...n.toArray());b.addScaledVector(n,r);pos.setXYZ(i,...b.toArray())
      }
    }
    primitives[k]=geo
  }
  return mesh(p,primitives[k],m,x,y,z)
}
const Y=V(0,1,0);
function align(obj,a,b){
  const dir=V(...b).sub(V(...a));obj.position.copy(V(...a)).addScaledVector(dir,.5);
  obj.quaternion.setFromUnitVectors(Y,dir.normalize());return obj
}
function rod(p,m,a,b,r,R=r,N=18){
  const k=['c',N,R/r].join(',');
  const geo=primitives[k]??=new T.CylinderGeometry(R/r,1,1,N);
  const o=mesh(p,geo,m);o.scale.set(r,V(...a).distanceTo(V(...b)),r);return align(o,a,b)
}
function stick(p,m,a,b,r,d=r,N=24){
  return align(ball(p,m,0,0,0,r,V(...a).distanceTo(V(...b))*.56,d,N),a,b)
}
function path(p,m,pts,r,N=10,k=0,closed=false){
  const spline=new T.CatmullRomCurve3(pts.map(a=>V(...a)),closed);
  return mesh(p,new T.TubeGeometry(spline,k||Math.max(12,pts.length*3),r,N,closed),m);
}
function ring(p,m,x,y,z,r,t,n=64,s=12){
  const k=['t',r,t,n,s].join(',');return mesh(p,primitives[k]??=new T.TorusGeometry(r,t,s,n),m,x,y,z)
}
