// Local relaxation in the moving garment frame. Retain only tensile
// displacement, leaving gravity, tangential swing and body motion free.
function letFall(c,p){
  if(c.sleeve||!p?.used)return;
  const a=conf.mats[c.slot];
  const time=(c.sock?.143:.229)*(.79+.42*a.damp*.01+.16*(1-a.elastic*.01));
  c.relax={p,time,t:0};
  c.memory??=c.x.map(()=>V());
  for(let i=0;i<c.n;i++){
    c.memory[i].subVectors(c.x[i],c.goal[i]);
    const old=c.old[i];
    xa.subVectors(old,c.x[i]);clampVec(xa,c.sock?.014:.029);
    old.copy(c.x[i]).addScaledVector(xa,.58)
  }
}
function recover(c,dt){
  const r=c.relax;
  if(!r)return;
  r.t+=dt;
  const s=r.t/r.time;
  if(s>9.6){c.relax=null;return}
  for(let i=c.width;i<c.n;i++){
    const d=c.memory[i],len=d.lengthSq();
    if(len<.000016||c.mass[i]<.001)continue;
    const a=c.x[i],g=c.goal[i],b=c.old[i];
    const t=s*(1+.27*(1-c.weight[i])-.089*c.uv[i][1]);
    const rem=(1+t)*exp(-t);
    const k=xa.subVectors(a,g).dot(d)/len;
    const damp=grad(.003,c.sock?.047:.144,len);
    // Yield under compression. Energy is dissipated rather than carried
    // from one projection to the next as additional Verlet velocity.
    if(k<rem){
       const amp=(rem-k)*damp*(c.sock?.915:.795);
       a.addScaledVector(d,amp);
       b.addScaledVector(d,amp*.87)
    }
    if(!c.sock&&d.y>.052){
       const y=g.y+d.y*rem;
       if(a.y>y){const delta=(a.y-y)*.071;a.y-=delta;b.y-=delta*.55}
    }
    if(c.sock){
       const n=c.normal[i],q=xa.subVectors(a,g).dot(n);
       if(q<.00065)a.addScaledVector(n,.00065-q)
    }else if(damp>.008)contact(c,i,a,0,true)
  }
}
// A moving cross section of each shin, including the stretch of a
// lifted stocking. Carry the side of the split over the fabric below it.
function clearance(){
  const gown=panels[1];
  for(let z=8;z<=9;z++){
    const c=panels[z],holding=active?.c===c||c.pin||c.relax;
    if(!conf.sock||!holding)continue;
    const {rows,width,x,centers}=c;
    for(let j=1;j<rows;j++){
       const origin=centers[j];
       let left=0,right=0,front=0,back=0;
       for(let k=j*width;k<(j+1)*width;k++){
          const v=x[k];
          left=max(left,origin.x-v.x);right=max(right,v.x-origin.x);
          front=max(front,v.z-origin.z);back=max(back,origin.z-v.z)
       }
       (c.shell??=new Float32Array((rows+1)*4))[j*4]=left;
       c.shell[j*4+1]=right;c.shell[j*4+2]=front;c.shell[j*4+3]=back
    }
    for(let i=gown.width*12;i<gown.n;i++){
       const a=gown.x[i],u=gown.uv[i][0];
       if(u>.345&&u<.715)continue;
       let best=2,near=-1;
       for(let j=1;j<rows;j++){
          const o=centers[j],dy=a.y-o.y;
          if(abs(dy)>.133)continue;
          const dd=abs(dy)+.026*abs(a.x-o.x);
          if(dd<best){near=j;best=dd}
       }
       if(near<0)continue;
       const o=centers[near],l=near*4,dx=a.x-o.x,dz=a.z-o.z;
       const side=u<.5?1:-1;
       let rx=c.shell[l+(dx>0?1:0)]+.042,rz=c.shell[l+(dz>0?2:3)]+.041;
       if(abs(dx)>=rx||abs(dz)>=rz)continue;
       const r=dx*dx/(rx*rx)+dz*dz/(rz*rz);
       if(r>=1)continue;
       const fold=1-grad(.015,.186,min(u,1-u));
       const tx=dx/rx+side*fold*.23,tz=dz/rz+.15*(1-fold);
       const w=min(.047,(1-sqrt(r))*min(rx,rz)*.68)/max(.35,sqrt(tx*tx+tz*tz));
       xa.set(tx*w,0,tz*w);a.add(xa);gown.old[i].addScaledVector(xa,.81)
    }
  }
}
// Pleats radiate from a pinch and broaden towards the free edge.
// Displace the actual rendered surface before deriving the new normals.
// Use the envelope of the stretched rows, not just the calf radius.
 // The slit must open far enough for the stretched fabric to pass through.
 function selvage(g){
   for(let z=8;z<=9;z++){
     const c=panels[z];
     if(!conf.sock||!c.shell||!(active?.c===c||c.pin||c.relax)||z===9&&gather<.1)continue;
     for(const side of [-1,1]){
       const border=side===1?0:g.cols;
       const values=g.sideSlip??=new Float32Array(g.rows+1);
       values.fill(0);
       for(let j=13;j<=g.rows;j++){
         const i=g.ix(border,j),b=g.bind[i],d=g.smooth[i],y=b.y+d.y;
         let gap=0;
         for(let n=1;n<c.rows;n++){
           const origin=c.centers[n],dy=abs(origin.y-y);
           if(dy>.56)continue;
           const ext=c.shell[n*4+(side>0?1:0)];
           const h=side*(origin.x-b.x-d.x)+ext+.071;
           const extra=ext-c.bind[n*c.width+(side===1?5:15)].distanceTo(origin);
           gap=max(gap,(h-.72*dy*dy)*grad(.004,.092,extra)*(1-grad(.24,.56,dy)))
         }
         values[j]=gap*grad(12,18,j)*(z===9?grad(.1,.75,gather):1)
       }
       for(let j=13;j<=g.rows;j++){
         const dx=.35*values[j]+.325*(values[j-1]+values[min(j+1,g.rows)]);
         if(dx<=.00001)continue;
         for(let n=0;n<22;n++){
           const a=g.smooth[g.ix(border+side*n,j)],coef=1-grad(0,22,n);
           a.x+=side*dx*coef;
           a.z+=dx*coef*(.11*sin(n*1.27)-.18)
         }
       }
     }
   }
 }
function crease(c){
   const uniform=values.wPleat.value[c.train?0:c.zone-7];
   uniform.z=0;
   const p=active?.c===c?active:c.pin||c.relax?.p;
   if(!p||!p.used)return;
   const {main,aim}=p;
   const t=c.relax?c.relax.t/c.relax.time:0;
   const amplitude=(1+t*.76)*exp(-.84*t)*min(1,aim.length()/(c.sock?.38:.79));
   if(amplitude<.005)return;
   const {cols,rows,ix,smooth,bind}=c;
   const axis=xa0.subVectors(bind[ix(main%c.width+1,Math.floor(main/c.width))],bind[ix(main%c.width-1,Math.floor(main/c.width))]).normalize();
   const tilt=clamp(aim.dot(axis)*.67,-.63,.63);
   const fabric=conf.mats[c.slot];
   uniform.set(p.u,p.v,amplitude,tilt);
   // A free edge cannot support a compression wave across the slit.
   const cuts=c.sock&&c.hasTear?faults.filter(f=>f.zone===c.zone):[];
   const height=amplitude*(1.15-.004*fabric.den)*(c.sock?.019:.074);
   for(let j=1;j<=rows;j++){
     const v=(j/rows-p.v)*c.span;
     if(abs(v)>(c.sock?.78:1.96))continue;
     const w=(c.sock?.098:.245)+abs(v)*(c.sock?.252:.47);
     for(let k=0;k<c.width;k++){
       const i=j*c.width+k,u=wrap(k/cols-p.u,c)*p.co;
       const s=(u+v*tilt*(v>0?.54:-.34))/w;
       if(abs(s)>2.55||c.mass[i]<.1)continue;
       const d=v/(c.sock?.39:v>0?1.29:.919);
       const curve=s*5.9+.52*sin(v*4.7)+.31*sin(2.65*s+tilt);
       const crest=sin(curve)+.214*sin(2*curve+.77);
       let integrity=1-.67*c.torn[i];
       for(const f of cuts){
          const x=wrap(k/cols-f.u,c)*f.co,y=(j/rows-f.v)*f.span;
          const along=y*cos(f.tilt)-x*sin(f.tilt);
          const past=abs(along-f.h*f.skew)-f.h;
          if(past>.062||abs(x)>f.h*1.61+.15)continue;
          const across=x*cos(f.tilt)+y*sin(f.tilt)-sampleRoute(f,along)[0];
          const radius=f.w*f.open*sqrt(max(0,1-((along/f.h-f.skew)**2)));
          const gap=Math.hypot(max(0,abs(across)-radius),max(0,past));
          integrity*=grad(.003,.056,gap);
       }
       const h=height*exp(-.691*s*s-d*d)*grad(.0,c.sock?.113:.248,abs(v)+abs(u))*integrity;
       const b=bind[i],q=smooth[i];
       if(c.sock){
          const n=c.normal[i];
          q.addScaledVector(n,max(-q.dot(n)+.0005,h*(.74+.887*crest)));
       }else{
          const a=xa.subVectors(bind[ix(k+1,j)],bind[ix(k-1,j)]);
          const r=xb.subVectors(bind[ix(k,j+1)],bind[ix(k,j-1)]);
          xc.crossVectors(r,a).normalize();
          const raise=max(0,min(1.25,aim.y)),below=max(0,v);
          const bow=raise*amplitude*exp(-.89*s*s)*grad(0,.215,-v)*(1-grad(.24,.98,-v));
          // The compressed cloth above the fingers rolls over itself.
          const turn=bow*(.13+.062*cos(8.3*v+1.04*s));
          q.addScaledVector(xc,h*crest+turn);
          q.y+=.042*bow-.023*raise*amplitude*grad(0,.53,below)*exp(-s*s-d*d);
          q.y=max(q.y,.049-silkLift.value.w-b.y)
       }
     }
   }
}
// Follow the sliding contact along the posed centreline; the old ring
// radius is invalid when yarn moves from the ankle to the calf.
function supportCalf(c){
   const {width,rows,centers,bind,smooth}=c;
   for(let i=width;i<width*rows;i++){
     const d=smooth[i];if(d.lengthSq()<.00002)continue;
     const j=Math.floor(i/width),k=i-j*width,pt=xa0.copy(bind[i]).add(d);
     let best=Infinity,closest=j,t=0;
     for(let r=max(0,j-10);r<=min(rows-1,j+10);r++){
       const a=centers[r],b=centers[r+1];
       const axis=xa.subVectors(b,a);
       const u=clamp(xb.subVectors(pt,a).dot(axis)/max(1e-9,axis.lengthSq()));
       const dist=xb.addScaledVector(axis,-u).lengthSq();
       if(dist<best){best=dist;closest=r;t=u}
     }
     const center=xc.copy(centers[closest]).lerp(centers[closest+1],t);
     const radial=xd.subVectors(pt,center),radius=radial.length();
     if(radius<1e-6)continue;
     radial.multiplyScalar(1/radius);
     let bound=0;
     for(let b=0;b<width;b++){
        const at=closest*width+b;
        const plane=xb.copy(bind[at]).lerp(bind[at+width],t).sub(center);
        bound=max(bound,plane.dot(radial))
     }
     const safety=.004*grad(.006,.052,d.length());
     if(radius<bound+safety)d.addScaledVector(radial,bound+safety-radius);
   }
}
