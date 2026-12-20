// Bind cut sleeves to the actual shoulders, elbows and wrists of this pose.
// One continuous cloth tube per long sleeve, carried by the live arm frame.
function daySleeves(root){
  for(const side of ['.R','.L']){
    const upper=jointMap['UpperArm'+side],lower=jointMap['Forearm'+side];
    const A=rigBones[upper].head,B=rigBones[lower].head,D=rigBones[lower].tail.clone();
    D.addScaledVector(D.clone().sub(B).normalize(),side==='.L'?.131:.163);
    const axis=B.clone().sub(A).normalize(),fore=D.clone().sub(B).normalize();
    function piece(tag,bone,a,b,rows,rib=0){
       const dir=b.clone().sub(a).normalize(),r=dir.clone().cross(V(0,0,1)).normalize(),f=r.clone().cross(dir);
       const o=surf(root,silk,38,rows.length*5,(u,v)=>{
          const [t,w]=interpolate(rows,v),k=TAU*u;
          const width=w*(1+rib*cos(k*4+v*11)+.012*sin(7*k-v*5));
          return a.clone().lerp(b,t).addScaledVector(r,cos(k)*width).addScaledVector(f,sin(k)*width).toArray()
       },{loop:true,both:true});
       const n=o.geometry.attributes.position.count,ids=new Uint16Array(n*4),weights=new Float32Array(n*4);
       for(let i=0;i<n;i++){ids[4*i]=bone;weights[4*i]=1}
       o.name='Sleeve_'+tag+side;o.robe=tag;o.restBinding={ids,weights}
    }
    function longSleeve(tag,rows){
       const chart=[],ids=[],weights=[];
       const o=surf(root,silk,56,132,(u,v)=>{
          const [h,radius]=interpolate(rows,v),a=TAU*u;
          const pivot=h<1?A.clone().lerp(B,h):B.clone().lerp(D,h-1);
          const r=V(0,0,1).cross(axis).normalize(),f=axis.clone().cross(r);
          const dir=side==='.L'?1:-1;
          chart.push(dir*(u+1),h,-10-radius);
          const e=grad(.74,1.26,h);
          ids.push(upper,lower,0,0);weights.push(1-e,e,0,0);
          return pivot.addScaledVector(r,cos(a)*radius).addScaledVector(f,sin(a)*radius).toArray()
       },{loop:true,both:true});
       if(chart.length!==o.geometry.attributes.position.count*3)throw Error('sleeve UV mismatch');
       o.name='SetIn_'+tag+side;o.robe=tag;
       o.neutralChart=new Float32Array(chart);
       o.restBinding={ids:new Uint16Array(ids),weights:new Float32Array(weights)}
    }
    // Fitted sleeves only belong to the modern wardrobe.
    for(let K of [50,60,70]){
       const w=K===70?.047:0;
       const cap=[[-.197,.002],[-.185,.115],[-.109,.191+w],[.018,.21+w],[.153,.184+w],[.27,.176+w]];
       if(K===60){
          piece(62,upper,A,B,[...cap,[.355,.186],[.438,.184],[.445,.15],[.436,.126]],.019);
          piece(63,upper,A,B,[[.342,.188],[.418,.193]],.018);
          piece(62,upper,A,B,[[.369,.193],[.389,.197]],.018);
       }else{
          longSleeve(K+1,[...cap,[.39,.171+w],[.62,.158+w],[.802,.15+w],[.944,.155+w],[1,.158+w],
             [1.062,.152+w],[1.14,.157+w],[1.226,.16+w],[1.431,.143+w],[1.613,.134+w],[1.796,.12+w],[1.844,.125+w],[1.863,.092]]);
          piece(K+3,lower,B,D,[[.831,.138+w],[.919,.113+w*.44],[.933,.082]],.003);
          piece(K+2,lower,B,D,[[.92,.115+w*.44],[.96,.109],[.963,.071]],.003);
          if(K===70)for(const t of [.79,.833,.876])piece(72,lower,B,D,[[t,.185-(t-.787)*.397],[t+.019,.18-(t-.787)*.397]])
       }
    }
  }
}
// A single trouser surface keeps all four weights from the original skin,
// including at the knee. Ease is added normal to each moving leg section.
function denim(root,item){
   const g=item.geometry.clone(),p=g.attributes.position;
   const idx=g.index.array,keep=[];
   for(let i=0;i<idx.length;i+=3)if(Math.max(p.getY(idx[i]),p.getY(idx[i+1]),p.getY(idx[i+2]))>.387)keep.push(idx[i],idx[i+1],idx[i+2]);
   g.setIndex(keep);
   for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
      const t=grad(3.84,4.59,y),join=grad(2.62,3.279,y);
      const u=item.chart[i*3],v=item.chart[i*3+1],a=TAU*u;
      const side=item.chart[i*3+2]-8;
      const c=skins[side].centers[clamp(round(v*skins[side].N),0,skins[side].N)];
      const distance=Math.hypot(x-c.x,z-c.z);
      let d=.026+.038*grad(.04,.56,v)+.009*sin(71*v+1.32*cos(a))*grad(.25,.71,v);
      d+=.035*grad(.74,.94,v)+.006*cos(6*a+5*v)+.022*grad(.77,.92,v)*sin(v*106+a*2);
      d*=1-.32*grad(.923,.951,v);
      d+=.028*grad(1.51,1.87,y)*(1-grad(2.07,2.47,y));
      d+=.006*exp(-((cos(a)/.081)**2));
      d*=grad(.053,.157,distance);
      const belt=grad(4.225,4.264,y)*(1-grad(4.424,4.487,y));
      const seam=.008*belt+.004*exp(-(((y-4.26)/.014)**2));
      p.setXYZ(i,x+mix(d*sin(a),(x-.06)*(.071-.044*t+seam),join),y,z+mix(d*cos(a),z*(.096-.053*t+seam*2),join))
   }
   g.computeVertexNormals();
   // Turned cuffs cover the bias cut at the last irregular row of the jeans.
   for(const leg of [0,1]){
      const s=skins[leg],rig=s.o.restBinding;
      for(const seam of [false,true]){
         const ids=[],weights=[];
         const o=surf(root,silk,80,12,(u,v)=>{
            const y=seam?.417+.009*v:.368+.175*v;
            const row=clamp(round(s.N*(2.86-y)/2.5),0,s.N);
            const center=s.centers[row],i=s.U*row+round(s.U*u);
            for(let k=0;k<4;k++){ids.push(rig.ids[4*i+k]);weights.push(rig.weights[4*i+k])}
            const r=seam?.213:.205+.009*sin(PI*v);
            return [center.x+r*sin(TAU*u),y,center.z+(r+.009)*cos(TAU*u)]
         },{loop:true,both:true});
         o.robe=seam?78:73;o.name='Denim_cuff';
         o.restBinding={ids:new Uint16Array(ids),weights:new Float32Array(weights)};root.add(o)
      }
   }
   const seat=new T.Mesh(g,silk);seat.robe=79;seat.neutralChart=item.hip;seat.name='Denim';seat.restBinding=item.restBinding;root.add(seat);
}
// Underarm facing follows the same weights as the moving shoulder instead
// of rotating with the sleeve cap. End it inside the arm and jacket.
function armFacing(source,yoke=false){
   const body=source.getObjectByName('Anatomy'),g=body.geometry,src=g.attributes.position;
   const ids=[],weights=[],pos=[],ind=[],panelUV=[],remap=new Map(),p=V(),n=V(),q=V();
   const m=new T.Matrix3().getNormalMatrix(body.matrixWorld),normal=g.attributes.normal;
   const {ids:A,weights:W}=body.restBinding;
   const bones=['.L','.R'].map(s=>new T.Line3(rigBones[jointMap['UpperArm'+s]].head,rigBones[jointMap['UpperArm'+s]].tail));
   for(let i=0;i<src.count;i++){
      p.fromBufferAttribute(src,i).applyMatrix4(body.matrixWorld);
      if(yoke){
         // Cut a bias facing from the neutral torso before it turns.
         // Its armholes and piping must not stretch out with the arm.
         const a=body.neutralChart,x=a[3*i],y=a[3*i+1];
         if(y<5.09||y>5.805||abs(x)>.48||a[3*i+2]<-.64)continue;
         panelUV.push(x,y,-8);
      }else{
         if(p.y<5.12||p.y>5.813||abs(p.x+.04)<.164)continue;
         const arm=bones[p.x<0?1:0],t=arm.closestPointToPointParameter(p,false);
         if(t>.365||arm.at(clamp(t),q).distanceTo(p)>.264)continue;
      }
      n.fromBufferAttribute(normal,i).applyMatrix3(m).normalize();
      remap.set(i,pos.length/3);p.addScaledVector(n,yoke?.005:.013);
      pos.push(p.x,p.y,p.z);
      for(let j=4*i;j<4*i+4;j++){ids.push(A[j]);weights.push(W[j])}
   }
   const index=g.index.array;
   for(let i=0;i<index.length;i+=3){
     const a=remap.get(index[i]),b=remap.get(index[i+1]),d=remap.get(index[i+2]);
     if(a!=null&&b!=null&&d!=null)ind.push(a,b,d)
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ind);geo.computeVertexNormals();
   const panel=new T.Mesh(geo,silk);panel.robe=yoke?1:-6;panel.name=yoke?'Mandarin_facing':'Armhole_facing';
   if(yoke)panel.neutralChart=new Float32Array(panelUV);
   panel.bustDelta=new Float32Array(pos.length);
   for(const [i,to] of remap)panel.bustDelta.set(body.bustDelta.subarray(3*i,3*i+3),3*to);
   panel.restBinding={ids:new Uint16Array(ids),weights:new Float32Array(weights)};source.add(panel);
}
