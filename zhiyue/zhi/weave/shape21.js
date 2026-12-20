// One signed rest-shape coefficient for the body and the cut of every top.
// Keep immutable centres and two normal samples per affected vertex. All
// draw passes (including hit tests) share the same merged BufferAttributes.
const Shape21=(()=>{
 const groups=new Map(),key='zhiyue.body.bust.v1';
 let value=50;
 function bind(o,geo,first){
   const delta=o.bustDelta;
   if(!delta||o.suspension)return; // suspended parts move at their pivots
   const {position,normal}=geo.attributes,start=first*3,end=start+delta.length;
   if(o.geometry.attributes.position.count*3!==delta.length)throw Error('Bust topology: '+o.name);
   const temp=new T.BufferGeometry(),points=new T.BufferAttribute(position.array.slice(start,end),3);
   temp.setAttribute('position',points);
   if(o.geometry.index)temp.setIndex(o.geometry.index);
   // Transfer changes in the geometric normal, retaining the authored
   // split normals and hand-smoothed seams at the centre setting.
   function sample(f){
     for(let j=0;j<delta.length;j++)points.array[j]=position.array[j+start]+f*delta[j];
     temp.computeVertexNormals();
     return temp.attributes.normal.array.slice()
   }
   const base=sample(0),low=sample(-1),high=sample(1);
   let out=groups.get(geo);
   if(!out){out={position,normal,indices:[],data:[],ranges:[],parts:new Map()};groups.set(geo,out)}
   const {indices,data,ranges}=out;
   let n=0;
   for(let j=0;j<delta.length;j+=3){
     if(!(delta[j]||delta[j+1]||delta[j+2])&&
        Math.abs(high[j]-low[j])+Math.abs(high[j+1]-low[j+1])+Math.abs(high[j+2]-low[j+2])<.000002)continue;
     const d=j+start;
     indices.push(d);n++;
     for(let k=0;k<3;k++)data.push(position.array[d+k],delta[j+k],normal.array[d+k],low[j+k]-base[j+k],high[j+k]-base[j+k]);
     const last=ranges.at(-1);
     if(last&&d<=last[1]+4096)last[1]=d+3;else ranges.push([d,d+3])
   }
   const tag=o.name||'outfit '+(o.robe||-1);
   out.parts.set(tag,(out.parts.get(tag)||0)+n)
 }
 function apply(group,f){
   const {position,normal,indices,data,ranges}=group;
   const p=position.array,n=normal.array,a=Math.abs(f),k=f<0?3:4;
   for(let j=0,t=0;j<indices.length;j++,t+=15){
      const d=indices[j];
      p[d]=data[t]+f*data[t+1];p[d+1]=data[t+5]+f*data[t+6];p[d+2]=data[t+10]+f*data[t+11];
      const x=data[t+2]+a*data[t+k],y=data[t+7]+a*data[t+k+5],z=data[t+12]+a*data[t+k+10];
      const r=f===0?1:1/(Math.sqrt(x*x+y*y+z*z)||1);
      n[d]=x*r;n[d+1]=y*r;n[d+2]=z*r
   }
   for(const attr of [position,normal]){
      // Rapid pointer events can be coalesced before the next draw.
      if(!attr.updateRanges.length){
        for(const [lo,hi] of ranges)attr.addUpdateRange(lo,hi-lo)
      }else{
        for(const [lo,hi] of ranges)if(!attr.updateRanges.some(r=>r.start<=lo&&r.start+r.count>=hi))attr.addUpdateRange(lo,hi-lo)
      }
      attr.needsUpdate=true
   }
 }
 function set(num,save=true){
   if(!Number.isFinite(num))return;
   const v=Math.min(100,Math.max(0,Math.round(num)));
   if(v!==value){
      value=v;
      for(const group of groups.values())apply(group,(v-50)/50)
   }
   if(save)try{localStorage.setItem(key,String(value))}catch{}
 }
 function mount(){
   for(const group of groups.values()){
     group.indices=new Uint32Array(group.indices);
     group.data=new Float32Array(group.data)
   }
   try{
     const stored=localStorage.getItem(key);
     if(stored!==null&&/^\d{1,3}$/.test(stored))set(Number(stored),false)
   }catch{}
 }
 return {bind,mount,set,get value(){return value},get factor(){return (value-50)/50},
   stats:()=>Array.from(groups.values(),g=>({count:g.indices.length,ranges:g.ranges.length,parts:Object.fromEntries(g.parts)}))}
})();
