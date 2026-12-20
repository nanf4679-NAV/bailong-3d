
// Fit the shoulder panel to nearby skin. Limit influence to the armhole.
(()=>{
 const body=figure.getObjectByName('Mannequin'),{ids,weights}=body.restBinding;
 const pos=body.geometry.attributes.position,norm=body.geometry.attributes.normal;
 const grid=new Map(),q=V(),p=V(),cell=v=>Math.floor(v/.063),hash=(x,y,z)=>(x+80)*512*512+(y+80)*512+z+80;
 for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(body.matrixWorld);
   if(p.y<5.059||p.y>5.911||p.x<-.134||p.x>.521||p.z<.046)continue;
   const h=hash(cell(p.x),cell(p.y),cell(p.z));if(!grid.has(h))grid.set(h,[]);
   grid.get(h).push([p.clone(),i])
 }
 function bind(pt,arr,i,blend=1){
   const cx=cell(pt.x),cy=cell(pt.y),cz=cell(pt.z),near=[];
   for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++)for(let z=cz-1;z<=cz+1;z++){
     const pts=grid.get(hash(x,y,z));if(pts)for(const [v,j] of pts)near.push([pt.distanceToSquared(v),j])
   }
   near.sort((a,b)=>a[0]-b[0]);if(!near.length)return false;
   const chosen=near.slice(0,9);let sum=0;
   for(const a of chosen)sum+=a[0]=(.00014+a[0])**-1.72;
   const mix=new Map(),add=(key,v)=>{if(v>0)mix.set(key,(mix.get(key)||0)+v)};
   for(const [w,j] of chosen)for(let n=j*4;n<j*4+4;n++)add(ids[n],weights[n]*w*blend/sum);
   for(let n=i*4;n<i*4+4;n++)add(arr.ids[n],arr.weights[n]*(1-blend));
   const list=[...mix].sort((a,b)=>b[1]-a[1]).slice(0,4),total=list.reduce((s,a)=>s+a[1],0);if(!list.length)return false;
   for(let k=0;k<4;k++){arr.ids[i*4+k]=list[k]?.[0]||0;arr.weights[i*4+k]=(list[k]?.[1]||0)/total}
   return true
 }
 const silkG=figure.getObjectByName('Frost_silk');if(!silkG)return;
 let touched=0;
 silkG.traverse(o=>{
    if(!o.restBinding||!o.geometry)return;
    const a=o.geometry.attributes.position;if(a.count<5000)return;
    for(let i=0;i<a.count;i++){
     const {x,y,z}=p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
     const amt=ramp3(.003,.057,x)*ramp3(.18,.313,z)*ramp3(5.207,5.347,y)*(1-ramp3(5.693,5.81,y))*.949;
     if(amt>.001&&bind(p,o.restBinding,i,amt))touched++
    }
 });
 // The seam is cut from the bodice pattern. A separate hand-fitted
 // curve tied to the old shoulder no longer shares its rest surface.
 if(typeof window!=='undefined')window.__collar=touched
})();
