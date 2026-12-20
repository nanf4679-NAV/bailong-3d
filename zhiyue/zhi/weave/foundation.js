const standAngles={"Hips": [-2.663, -16.48, -1.5859], "Spine": [2.5471, 27.1026, 1.9692], "Chest": [1.4989, 30.8153, -1.4224], "UpperChest": [-3.8213, 14.2008, -3.7937], "Neck": [1.8754, -21.51, 0.1428], "Head": [-3.2489, -23.6952, -1.7161], "Thigh.R": [-10.9667, -35.8425, -6.6066], "Shin.R": [-6.0784, 0.1624, 4.8316], "Foot.R": [-5.8326, 14.3477, 12.0277], "Toes.R": [0.0, -0.0, -0.0], "Clavicle.R": [-8.5624, -10.431, -6.2454], "UpperArm.R": [39.6409, 5.8863, -22.5424], "Forearm.R": [-99.4264, -0.0354, -0.6724], "Palm.R": [28.921, -2.0085, -14.9549], "Thigh.L": [12.6296, -15.0815, -3.0687], "Shin.L": [19.7517, -0.0001, 1.6193], "Foot.L": [-5.689, -0.1897, 0.0013], "Toes.L": [0.0, 0.0, -0.0], "Clavicle.L": [-13.4531, -2.8865, 3.1543], "UpperArm.L": [4.86, -9.7564, -2.2787], "Forearm.L": [-128.6084, 0.0757, -0.9214], "Palm.L": [-2.6614, -0.5197, 50.8313]};
// The neutral surface is built without clothing in sculpt.py. Reproject
// onto the animated skeleton, retaining the original finger and foot rigs.
function refitFoundation(source){
 const old=source.getObjectByName('Mannequin'),geo=old.geometry;
 const p=V(),q=V(),r=V(),idx=geo.index.array,pts=geo.attributes.position;
 const sides=[-1,1].map(s=>{
   const suffix=s>0?'.L':'.R',bone=k=>jointMap[k+suffix];
   const a=bone('UpperArm'),b=bone('Forearm'),A=rigBones[a].head,B=rigBones[b].head,D=rigBones[b].tail;
   const up=B.clone().sub(A).normalize(),lo=D.clone().sub(B).normalize();
   // Use the turned shoulder's lateral axis. Bending the left elbow
   // across the body would otherwise flip the sleeve chart inside out.
   const cross=V(.574*s,.19,.819*s);
   cross.addScaledVector(up,-cross.dot(up)).normalize();
   const foreCross=cross.clone().applyQuaternion(Q().setFromUnitVectors(up,lo));
   const t=bone('Thigh'),k=bone('Shin'),foot=bone('Foot');
   return {s,a,b,A,B,D,up,lo,cross,foreCross,t,k,foot,hip:rigBones[t].head,knee:rigBones[k].head,ankle:rigBones[k].tail}
 });
 const girdle=shoulderFrame17(sides);
 const palmPlane=values.wPalm19={value:[V(),V()]};
 const handFit=new T.Matrix4(),delta=V(),pivot=V();
 trackArmFrames=(fit=false)=>{girdle.pose();
   for(let n=0;n<2;n++){
     const {A,B,D,a,b,cross}=sides[n],dest=values.wArm.value;
     dest[4*n].copy(A).applyMatrix4(poseMatrices[a]);dest[4*n+1].copy(B).applyMatrix4(poseMatrices[b]);
     dest[4*n+2].copy(D).applyMatrix4(poseMatrices[b]);dest[4*n+3].copy(cross).transformDirection(poseMatrices[a]);
     if(fit){
        const wrist=dest[4*n+2],base=16*n+1;
        // Share the same new pivot between skin, nails, target handles
        // and all fifteen finger joints. Do not accumulate across frames.
        const extra=(n?.131:.163);
        delta.copy(wrist).sub(dest[4*n+1]).normalize().multiplyScalar(extra);
        const factor=1.235;
        const palm=rigBones[base];values.wHand.value[n].copy(palm.tail).sub(palm.head).transformDirection(poseMatrices[base]);
        palmPlane.value[n].copy(handDigits[n?7:2].span).transformDirection(poseMatrices[base]).projectOnPlane(values.wHand.value[n]).normalize();
        pivot.copy(wrist).multiplyScalar(1-factor).add(delta);
        handFit.makeScale(factor,factor,factor).setPosition(pivot);
        for(let k=base;k<base+16;k++)poseMatrices[k].premultiply(handFit);
        wrist.add(delta)
     }
   }
 };
 trackArmFrames();
 const retained=new Uint8Array(pts.count),tri=[],handLocal=old.matrixWorld.clone().invert();
 for(let i=0;i<pts.count;i++){
    p.fromBufferAttribute(pts,i).applyMatrix4(old.matrixWorld);
    if(p.y<.391){retained[i]=1;continue}
    if(p.y<4.98)continue;
    const {lo,D}=sides[+(p.x>0)];
    q.copy(p).sub(D);
    const palm=rigBones[p.x<0?1:17],axis=r.copy(palm.tail).sub(palm.head).normalize();
    if(q.lengthSq()<.276&&q.dot(axis)>-.024&&abs(p.x)>.36)retained[i]=1;
    for(let j=i*4;j<i*4+4;j++){
      const id=old.restBinding.ids[j];
      if(id>0&&id<33&&old.restBinding.weights[j]>.2&&q.dot(axis)>-.024)retained[i]=1
    }
 }
 for(let i=0;i<idx.length;i+=3)if(retained[idx[i]]&&retained[idx[i+1]]&&retained[idx[i+2]])tri.push(idx[i],idx[i+1],idx[i+2]);
 // Retaining vertices in a ball about the old wrist also picked up
 // an isolated strip of the folded forearm. Keep only the components
 // that really include distal hand or foot vertices.
 const parent=Int32Array.from({length:pts.count},(_,i)=>i);
 function rootPart(a){while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a}
 for(let i=0;i<tri.length;i+=3){
    const a=rootPart(tri[i]);parent[rootPart(tri[i+1])]=a;parent[rootPart(tri[i+2])]=a
 }
 const keep=new Set();
 for(let i=0;i<pts.count;i++)if(retained[i]){
    p.fromBufferAttribute(pts,i).applyMatrix4(old.matrixWorld);
    const b=rigBones[p.x<0?1:17];
    if(p.y<.22||q.copy(p).sub(b.head).dot(r.copy(b.tail).sub(b.head).normalize())>.23)keep.add(rootPart(i))
 }
 for(let i=0;i<pts.count;i++)if(retained[i]&&!keep.has(rootPart(i)))retained[i]=0;
 geo.setIndex(tri.filter(i=>retained[i]));old.robe=-4;
 old.neutralChart=new Float32Array(pts.count*3);
 for(let i=0;i<pts.count;i++)if(retained[i]){
    p.fromBufferAttribute(pts,i).applyMatrix4(old.matrixWorld);
    if(p.y<4)continue;
    const wrist=p.x<0?1:17;
    // Round the cut of the old hand inside the new forearm. A slanted
    // band of original wrist skin otherwise fans outward in flexion.
    const bone=rigBones[wrist],axis=q.copy(bone.tail).sub(bone.head).normalize();
    r.copy(p).sub(bone.head);
    const h=r.dot(axis),radial=r.addScaledVector(axis,-h),radius=radial.length();
    old.neutralChart.set([p.x<0?-1:1,h,-.5],3*i);
    if(h<.073&&h>-.19&&radius<.216){
       const u=clamp((h-.007)/.066),d=u*u*(3-2*u);
       const cap=.062+.0009*cos(56*h);
       const size=radius>.0001?mix(cap/radius,1,d):1;
       p.copy(bone.head).addScaledVector(radial,size).addScaledVector(axis,h);
       p.applyMatrix4(handLocal);
       pts.setXYZ(i,p.x,p.y,p.z)
    }
    for(let j=i*4;j<i*4+4;j++){
      if(old.restBinding.ids[j]===0||old.restBinding.ids[j]>32)old.restBinding.ids[j]=wrist;
    }
 }
 geo.computeVertexNormals();
 const bytes=Uint8Array.from(atob('@SURFACE@'),c=>c.charCodeAt(0));
 const [count,nf]=new Uint32Array(bytes.buffer,0,2);
 const data=new Int16Array(bytes.buffer,8,4*count),faces=new Uint32Array(bytes.buffer,8+count*8,nf*3);
 const eased=new Uint16Array(bytes.buffer,8+count*8+nf*12,count*2);
 const output=new T.BufferGeometry(),xyz=new Float32Array(count*3),chart=new Float32Array(count*3);
 const ids=new Uint16Array(count*4),weights=new Float32Array(count*4);
 const depth=new Float32Array(count);
 const S=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const {Hips,Spine,Chest,UpperChest,Neck}=jointMap;
 // Solve the inverse of the blended bind transform point by point.
 // This preserves the sculpt at the neutral pose through the axilla and
 // centre seam without baking the asymmetric idle pose into the skin.
 const previousMatrices=poseMatrices.map(t=>t.clone());
 updateRig(standAngles);girdle.bind();
 const skinToRest=new T.Matrix4(),neutral=V();
 const bustDelta=new Float32Array(count*3),bustOffset=V(),toRest=new T.Matrix3();
 const form=(d,w)=>Math.exp(-(d*d)/(w*w));
 const local=old.parent.matrixWorld.clone().invert();
 for(let i=0;i<count;i++){
    const j=4*i,zone=data[j+3]/4900,arm=eased[i]/65535;
    let x=data[j]/4900,y=data[j+1]/4900,z=data[j+2]/4900;
    // Surface anatomy, including the clavicles, is already in the retopologised mesh.
    const {s,a,b,A,B,D,up,lo,cross,foreCross,t,k,foot,hip,knee,ankle}=sides[+(x>0)];
    let h=(abs(x)-.525)*.407-(y-5.548)*.9134;
    const v=(abs(x)-.525)*.9134+(y-5.548)*.407;
    // Ease the inframammary transition into the rib cage, soften
    // the sternum and taper out before the axilla. Keep the back intact.
    const dh=y-5.175,ax19=abs(x),facing19=S(.035,.229,z)*(1-S(.319,.414,ax19))*(1-arm);
    z+=facing19*(.053*form(ax19,.132)*form(dh,.221)
        -.017*form(ax19-.244,.152)*form(dh,.179)
        +.021*form(ax19-.18,.16)*form(y-4.946,.084));
    const add20=profile20(x,y,z)*(1-arm);
    // The same rest-space displacement drives the shell, facing and hull.
    bustOffset.set(.72*x*add20,0,add20);
    z+=add20;
    x+=.72*x*add20;
    depth[i]=z;
    chart.set([x,y,-zone],i*3);
    const set=(a,b,f)=>{ids[j]=a;ids[j+1]=b;weights[j]=1-f;weights[j+1]=f};
    if(y<2.96)set(k,foot,1-S(.29,.581,y));
    if(y<2.96&&y>1.586)set(k,t,S(1.64,2.22,y));
    if(y>=2.96&&y<3.97){
       // Keep separate thigh weights below the saddle. Ease the width
       // of the shared zone to zero before the leg-only rings.
       const seat=S(3.22,3.929,y);
       const blend=mix(x>0?1:0,eased[count+i]/65535,S(2.985,3.18,y));
       ids[j]=sides[0].t;ids[j+1]=sides[1].t;ids[j+2]=Hips;
       weights[j]=(1-seat)*(1-blend);weights[j+1]=(1-seat)*blend;weights[j+2]=seat
    }
    if(y>=3.97&&y<4.38)set(Hips,Spine,S(3.97,4.345,y));
    if(y>=4.38&&y<4.95)set(Spine,Chest,S(4.38,4.95,y));
    if(y>=4.95&&y<5.59)set(Chest,UpperChest,S(4.95,5.55,y));
    if(y>=5.59)set(UpperChest,Neck,S(5.63,5.891,y));
    const f=S(4.058,5.616,y),a0=-.95993*f,roll=.128*f;
    const cx=.05-.092*S(3.97,5.22,y)+.067*S(5.23,5.72,y)-.06*S(5.73,6.07,y);
    p.set(cx+x*cos(a0)+z*sin(a0),y+roll*x,.009+.038*f+z*cos(a0)-x*sin(a0));
    if(y<4.04){
      const u=clamp((y-.382)/1.555),w=clamp((y-1.937)/1.728);
      q.copy(ankle).lerp(knee,u).lerp(hip,w);
      q.x+=x-s*mix(mix(.242,.208,u),.263,w);
      q.y=y;q.z+=z-.088*(1-abs(2*clamp((y-.382)/3.11)-1));
      // Both thighs share the seat. Blend the two sagittal offsets at
      // the centre seam before rotating them into a staggered stance.
      const join=S(2.91,3.34,y)*(1-S(.013,.218,abs(x)));
      if(join>0){
         const midZ=mix((sides[0].knee.z+sides[1].knee.z)*.5,(sides[0].hip.z+sides[1].hip.z)*.5,w);
         q.z=mix(q.z,z+midZ,join);q.x=mix(q.x,x+.043,join)
      }
      p.lerp(q,1-S(3.19,4.04,y))
    }
    if(arm>0){
       const e=S(.805,1.08,h),z0=z+.04*S(0,.93,h)-.099*S(.93,1.78,h);
       if(h>.242&&zone>.97)chart[3*i+2]=-2-z0;
       const high=A.clone().lerp(B,h/.93).addScaledVector(cross,v).addScaledVector(q.crossVectors(up,cross),z0*s);
       const low=B.clone().lerp(D,(h-.93)/.848).addScaledVector(foreCross,v+.01*S(.93,1.78,h)).addScaledVector(q.crossVectors(lo,foreCross),z0*s);
       r.copy(high).lerp(low,e);
       // Ease the upper-arm rotation into a band across the deltoid.
       // The cap must stay continuous with the collarbone when lifting.
       const shoulderMix=S(.345,.673,abs(x))*(1-S(.12,.37,h));
       const skin=arm*mix(S(.257,.521,abs(x)),.29+.71*shoulderMix,1-S(.05,.27,h));
       p.lerp(r,skin);
       weights[j]*=1-skin;weights[j+1]*=1-skin;
       ids[j+2]=a;ids[j+3]=b;weights[j+2]=skin*(1-e);weights[j+3]=skin*e
    }
    // Split the collarbone and deltoid influences. Build a single
    // continuous transition, including the centre of the shoulder cap.
    const cap=y>4.956&&h<.562&&abs(x)>.148;
    const bind=girdle.neutral[+(s>0)];
    if(cap){
       const ax=abs(x),rise=S(5.237,5.653,y);
       const mask=S(.148,.36,ax)*S(4.956,5.38,y);
       const band=S(.271,.703,ax);
       const sw=mix(S(.015,.978,arm),band,.76*S(5.353,5.689,y))*(.87+.13*S(-.24,.205,h));
       const collar=mask*(.23+.74*rise)*(1-sw);
       const neckBase=S(5.635,5.885,y)*(1-S(.12,.332,ax));
       const chestLo=1-S(4.95,5.55,y);
       const remainder=max(0,1-sw-collar);
       ids.set([UpperChest,neckBase>0?Neck:Chest,bind.cl,a],j);
       const neckMix=max(neckBase,chestLo);
       weights.set([remainder*(1-neckMix),remainder*neckMix,collar,sw],j);
    }
    if(y>2.31&&y<6.025){
       const amount=cap?1:S(2.31,2.925,y)*(1-S(5.753,6.025,y))*(1-arm*S(.112,.458,h));
       if(amount>.0001){
          const m=skinToRest.elements;m.fill(0);
          for(let b=0;b<4;b++)if(weights[j+b]>0){
             const a=poseMatrices[ids[j+b]].elements;
             for(let ll=0;ll<16;ll++)m[ll]+=a[ll]*weights[j+b]
          }
          const offset=.043*(1-S(3.95,5.44,y));
          const shoulder=.041*arm*S(.32,.62,abs(x));
          neutral.set(x+offset-s*shoulder,y+.025*arm,z);
          if(cap){
             // Match the cross section of the arm sweep before blending.
             const out=mix(S(.005,.985,arm),S(.186,.679,abs(x)),.95*S(5.23,5.604,y));
             const angleZ=z+.04*S(0,.93,h);
             q.copy(bind.root).addScaledVector(bind.basis,h*bind.len/.93)
               .addScaledVector(bind.side,v).addScaledVector(bind.front,angleZ);
             neutral.x+=s*shoulder;
             neutral.lerp(q,out);
             if(add20)bustOffset.lerp(q.copy(bind.front).multiplyScalar(add20),out);
             const roundTop=form(abs(x)-.493,.115)*S(5.556,5.752,y);
             const settle=S(.12,.256,abs(x))*(1-S(.56,.76,abs(x)))*S(5.422,5.802,y);
             neutral.y-=.017*roundTop+(s>0?.062:.018)*settle;
             neutral.y-=.021*form(abs(x)-.303,.128)*S(5.62,5.805,y);
             neutral.x+=s*.019*settle*(1-S(.42,.62,abs(x)));
          }
          if(skinToRest.determinant()>.13){
            neutral.applyMatrix4(skinToRest.invert());
            if(add20)bustOffset.applyMatrix3(toRest.setFromMatrix4(skinToRest)).multiplyScalar(amount).toArray(bustDelta,3*i);
            p.lerp(neutral,amount)
          }
       }
    }
    if(y>5.62&&arm<.95){
       // Use the same cervical frame as the piping and the embroidered
       // band. Bring the base of the neck in under the flared lower edge.
       const t=S(5.635,5.744,y)*(1-S(5.967,6.105,y))*(1-S(.06,.6,arm));
       const l=clamp((y-5.719)/.169),d=Math.hypot(x,z-.018);
       const limit=.129+.044*(1-l)**2;
       const rad=d>0?min(1,limit/d):1;
       const factor=mix(1,rad,S(5.664,5.755,y)*(1-S(5.92,6.04,y)));
       const neckPt=q.set(-.044-.063*(y-5.70)+x*factor,y,.016+.079*(y-5.70)+(z-.018)*factor);
       source.userData.neckFrame(neckPt,r);p.lerp(r,t*(1-S(.157,.427,d)))
    }
    p.applyMatrix4(local).toArray(xyz,i*3)
 }
 previousMatrices.forEach((m,i)=>poseMatrices[i].copy(m));
 output.setAttribute('position',new T.BufferAttribute(xyz,3));output.setIndex(new T.BufferAttribute(faces,1));output.computeVertexNormals();
 const torso=mesh(old.parent,output,skin);torso.name='Anatomy';torso.bustDelta=bustDelta;torso.robe=-5;
 torso.neutralChart=chart;torso.neutralDepth=depth;torso.restBinding={ids,weights};source.updateMatrixWorld(true);
 torso.neckFrame17=source.userData.neckFrame;
 Porcelain13.join(torso);
 updateRig(standAngles);
 refineCaps17(torso,poseMatrices);
 training19(torso);
 previousMatrices.forEach((m,i)=>poseMatrices[i].copy(m));
 girdle.pose();
 return torso
}
