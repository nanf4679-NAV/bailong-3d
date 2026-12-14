function tucked(f){
 // sweep the thumb over the flexed index, then settle the tip against it
 return [31-f.initial[0]/degrees,40-f.initial[1]/degrees,50-f.initial[2]/degrees,f.side?6:-6].map(v=>v*degrees)
}
function salute(f){
 if(!f.fi)return tucked(f);
 const bend=[[0,0,0],[61,84,56],[1,2,1],[66,89,57],[67,88,57]][f.fi];
 return [...bend.map((d,k)=>d*degrees-f.initial[k]),0]
}
function handMotion(f,from,dest,t){
 const v=from.map((x,i)=>mix(x,dest[i],t));
 if(!f.fi){
    const g=Math.sin(t*PI)*min(1,Math.abs(dest[0]-from[0])/(20*degrees));
    v[3]=clamp(v[3]+(f.side?1:-1)*g*12*degrees,-f.splay,f.splay)
 }
 return v
}


const openHandPose=()=>[0,0,0,0];
function restoreDigits(side=-1){
  for(const f of handDigits)if((side<0||side===f.side)&&f.angles.some(a=>a!==0))moveFinger(f,openHandPose())
}
// Distances between the axes of two finite capsules. The web where two digits meet is excluded.
const ca=V(),cb=V(),cc=V(),cd=V();
function boneDistance(a,b,c,d){
 const u=ca.subVectors(b,a),v=cb.subVectors(d,c),r=cc.subVectors(a,c);
 const U=u.dot(u),M=u.dot(v),V2=v.dot(v),A=u.dot(r),B=v.dot(r),den=U*V2-M*M;
 let s=den>1e-13?clamp((M*B-V2*A)/den):0,t=(M*s+B)/V2;
 if(t<0){t=0;s=clamp(-A/U)}else if(t>1){t=1;s=clamp((M-A)/U)}
 return r.addScaledVector(u,s).addScaledVector(v,-t).length()
}
const handWork=[V(),V(),V(),V()],handQ=[Q(),Q(),Q()];
function clearance(f,p){
 let room=1;
 for(let id=5*f.side;id<5*f.side+5;id++){
   if(id===f.id)continue;
   const g=handDigits[id];
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     if(i+j===0)continue;
     const dist=boneDistance(p[i],p[i+1],g.current[j],g.current[j+1]);
     const gap=dist-(f.radius[i]+g.radius[j])*.927;
     room=min(gap,room)
   }
 }
 const b=handHints[f.side].basis;
 const pt=V(),wrist=rigBones[f.wrist].head;
 const axis=b.map(a=>V(...a));
 if(f.fi!==0)for(let k=0;k<5;k++){
   pt.lerpVectors(p[2],p[3],k*.25).sub(wrist);
   const x=pt.dot(axis[0]),y=pt.dot(axis[1]),z=pt.dot(axis[2]);
   // Keep the ball of the distal phalanx clear of the central palm and heel.
   const u=Math.hypot(x/.092,(y-.11)/.108,(z+.004)/.043);
   room=min(room,(u-1)*.043-f.radius[2]*.89);
 }
 return room;
}
function safeMove(f,desired){
 // With no independent DIP handle the terminal phalanx follows the middle
 // hinge. As the knuckles flex, collateral ligaments reduce lateral play.
 if(f.fi){
   const mcp=desired[0]+f.initial[0],pip=desired[1]+f.initial[1];
   desired=desired.slice();
   desired[2]=clamp(desired[2]+f.initial[2],max(0,.33*pip-6*degrees),min(f.initial[2]+f.high[2],.84*pip+10*degrees))-f.initial[2];
   const lateral=f.splay*(1-.67*satEase(mcp/(78*degrees)));
   desired[3]=clamp(desired[3],-lateral,lateral);
 }
 const prev=f.angles;
 const maxChange=Math.max(...desired.map((v,i)=>abs(v-prev[i])));
 const n=Math.ceil(maxChange/.067);
 if(!n)return;
 const limit=min(f.fi?-.0002:-.0035,clearance(f,f.current)-.00001);
 let good=0,bad=1;
 for(let i=1;i<=n;i++){
   const a=desired.map((v,j)=>mix(prev[j],v,i/n));
   fingerFK(f,a,handWork,handQ);
   if(clearance(f,handWork)<limit){bad=i/n;break}
   good=i/n
 }
 if(good<1){
   for(let k=0;k<7;k++){
     const m=(good+bad)*.5;
     fingerFK(f,desired.map((v,j)=>mix(prev[j],v,m)),handWork,handQ);
     if(clearance(f,handWork)<limit)bad=m;else good=m
   }
 }
 if(good>1e-4)moveFinger(f,desired.map((v,j)=>mix(prev[j],v,good)))
}
function curlAt(f,t){
 if(!f.fi&&t>0)return handMotion(f,openHandPose(),tucked(f),t);
 const bends=t>=0?f.high:f.low,k=abs(t);
 // Fingers flex mostly at the middle joint, with a coupled distal joint.
 return [bends[0]*k,bends[1]*k*(1.07-.07*k),bends[2]*k*(.79+.21*k),0]
}
function adjustCurl(f,t){
 if(f.fi){safeMove(f,curlAt(f,t));return}
 // Sweep through the same opposition path even on a single jump of the slider.
 const start=curlLevel(f),n=max(1,Math.ceil(abs(t-start)*40));
 for(let j=1;j<=n;j++)safeMove(f,curlAt(f,mix(start,t,j/n)))
}
function curlLevel(f){
 const a=f.angles;
 if(!f.fi&&a[0]+a[1]+a[2]>0)return clamp((a[0]+a[1]+a[2])/tucked(f).slice(0,3).reduce((a,b)=>a+b,0));
 return clamp((a[0]+a[1]+a[2])/max(.01,(a[0]+a[1]+a[2]>=0?f.high:f.low).reduce((n,v)=>n+abs(v),0)),-1,1)
}
function handToScreen(p,side=p.x>0?1:0){
 if(inspect)p.y-=.039;
 else{
   const s=state[6].pos,w=breeze.value,t=rhythm.value;
   p.x-=.061;p.y-=4.264;
   p.applyAxisAngle(V(0,0,1),-.41*s.x);
   p.applyAxisAngle(V(1,0,0),.42*s.z+.41*s.y-.006*w*cos(1.38*t));
   p.applyAxisAngle(Y,.22*s.x-.004*w*sin(1.38*t));
   p.x+=.061;p.y+=4.264+.008*w*sin(t*1.38);
 }
 p.applyMatrix4(poseMatrices[side?17:1]);p.project(camera);
 return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}
}
// Project the actual picked material point through the entire kinematic chain.
function armCursor(f,j,u,point){
 const local=point.clone().sub(f.current[j]).applyQuaternion(f.rot[j].clone().invert());
 const offset=f.angles.slice();
 function screen(a){
   fingerFK(f,a,handWork,handQ);
   return handToScreen(local.clone().applyQuaternion(handQ[j]).add(handWork[j]))
 }
 return {f,j,u,offset,screen,origin:screen(offset),dx:0,dy:0}
}
function solveCursor(grip,dx,dy){
 const {f,j,offset,screen,origin}=grip;
 const th=f.fi===0;
 const range=[...f.low,-f.splay],high=[...f.high,f.splay];
 // Damped screen-space inverse kinematics with the base joint as the sole splay axis.
 const gains=th?[.78,.82,.77,.51]:[.75,1.04,.62,.28];
 for(let k=j+1;k<3;k++)gains[k]=0;
 const tx=origin.x+dx,ty=origin.y+dy;
 // Continue on the previous IK branch. A new solve from the bind pose can jump
 // to an opposite local minimum near an edge-on or straight joint.
 const a=f.angles.slice();
 const travel=Math.hypot(dx-grip.dx,dy-grip.dy);
 grip.dx=dx;grip.dy=dy;
 if(travel<.0001)return;
 const scale=innerHeight/(2*camera.position.distanceTo(f.current[0])*Math.tan(camera.fov*PI/360));
 const reg=(scale*(th?.023:.031))**2+1;
 const reach=Math.hypot(dx,dy)/scale;
 const softness=.045+.21*max(0,1-reach/.051);
 for(let pass=0;pass<11;pass++){
   const h=screen(a),ex=tx-h.x,ey=ty-h.y;
   if(ex*ex+ey*ey<.16)break;
   let residualX=ex,residualY=ey;
   let A=reg,B=0,C=reg;
   const jac=[];
   for(let k=0;k<4;k++){
     if(!gains[k])continue;
     let v=a.slice();v[k]+=.005;
     const s=screen(v),x=(s.x-h.x)*200,y=(s.y-h.y)*200;
     if((a[k]<=range[k]+.000001&&x*ex+y*ey<0)||(a[k]>=high[k]-.000001&&x*ex+y*ey>0))continue;
     const g=gains[k]**2;
     const bias=softness*(offset[k]-a[k]);
     residualX-=bias*x;residualY-=bias*y;
     A+=g*x*x;B+=g*x*y;C+=g*y*y;jac.push({k,x,y,g,bias});
   }
   const det=A*C-B*B,ix=(C*residualX-B*residualY)/det,iy=(A*residualY-B*residualX)/det;
   const step=[0,0,0,0];
   for(let {k,x,y,g,bias} of jac)step[k]=bias+g*(ix*x+iy*y);
   // Keep the distal and middle hinges moving together, even if the tip is foreshortened.
   if(j===2){
     const main=step[1],end=step[2];
     step[2]=mix(end,main*(th?.82:.63),.54);step[1]=mix(main,end*.84,.137);
   }
   const g=.83*min(1,.207/max(.00001,...step.map(Math.abs)));
   for(let i=0;i<4;i++)a[i]=clamp(a[i]+g*step[i],range[i],high[i]);
   if(j<2){
     if(j===0)a[1]=clamp(offset[1]+(a[0]-offset[0])*.36,range[1],high[1]);
     a[2]=clamp(offset[2]+(a[1]-offset[1])*.63,range[2],high[2]);
   }
 }
 // Limiting angular change by distance travelled prevents singularities from
 // producing a large swing in response to only a pixel of input.
 const near=min(1,reach*17/max(.00001,...a.map((v,i)=>abs(v-offset[i]))));
 for(let k=0;k<4;k++)a[k]=mix(offset[k],a[k],near);
 // Capture a thumb-tip drag aimed at the opposite side of the palm.
 if(th&&j>=1){
   const dest=screen(tucked(f)),vx=dest.x-origin.x,vy=dest.y-origin.y;
   const len=Math.hypot(vx,vy);
   const progress=clamp(1.22*(vx*dx+vy*dy)/max(1,len*len));
   if(len>scale*.043&&progress>.01&&Math.abs(vx*dy-vy*dx)<.36*len*Math.hypot(dx,dy)){
     const curve=handMotion(f,offset,tucked(f),progress);
     const goal=curve.map((v,i)=>mix(f.angles[i],v,min(1,travel*25/scale/max(.0001,...curve.map((v,i)=>abs(v-f.angles[i]))))));
     safeMove(f,goal);return
   }
 }
 const step=a.map((v,i)=>v-f.angles[i]);
 const maxAngle=max(.00001,...step.map(Math.abs));
 let fraction=min(1,travel*(th?24:19)/(maxAngle*scale));
 fingerFK(f,a,handWork,handQ);
 let swing=.000001;
 for(let k=1;k<=3;k++)swing=max(swing,handWork[k].distanceTo(f.current[k]));
 fraction=min(fraction,(j===0?3.5:2.65)*travel/(swing*scale));
 safeMove(f,a.map((v,i)=>mix(f.angles[i],v,fraction)))
}
