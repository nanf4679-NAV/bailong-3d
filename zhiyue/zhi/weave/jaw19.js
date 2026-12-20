// Join the 96-sample mandible to the 48-sample inner throat with a
// regular arc. A single aggressive offset on the coarse loops made a
// small triangular spur in the silhouette, most visible on the far side.
function fairJaw19(attr,neck){
 const first=neck[0],v=V(),a=V(),b=V(),c=V(),d=V(),buf=attr.array.slice();
 const index=(k,i)=>k<=3?first-48*k+((i+96)%96>>1):first-144-96*(k-3)+(i+96)%96;
 const get=(k,i,p)=>{
   p.fromArray(buf,3*index(k,i));
   if(k<=3&&(i&1)){
     const j=3*index(k,i+1);
     p.set((p.x+buf[j])*.5,(p.y+buf[j+1])*.5,(p.z+buf[j+2])*.5)
   }
   return p
 };
 // Filter along and across loops separately. Protect the mouth, chin,
 // nape and the welded boundary, and soften the change in vertex spacing.
 for(let pass=0;pass<12;pass++){
   for(let k=1;k<=5;k++)for(let i=0;i<96;i+=k<=3?2:1){
     const id=index(k,i),step=k<=3?2:1;
     get(k,i,v);
     const lateral=ramp3(.077,.156,abs(v.x+.012));
     const mask=lateral*ramp3(-.14,.033,v.z)*(1-ramp3(.19,.32,v.z))*
         (1-ramp3(-.363,-.282,v.y))*(1-ramp3(4,6,k));
     if(!mask)continue;
     get(k-1,i,a);get(k+1,i,b);
     get(k,i-step,c);get(k,i+step,d);
     // Preserve a modestly wider spacing on the underside.
     a.lerp(b,k===3?.624:k===4?.607:k===5?.54:.5);
     c.lerp(d,.5);
     v.lerp(a.lerp(c,.31),mask*(k===1?.21:.67));
     attr.setXYZ(id,v.x,v.y,v.z);
   }
   buf.set(attr.array)
 }
}
