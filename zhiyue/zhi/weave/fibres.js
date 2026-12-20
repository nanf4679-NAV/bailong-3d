 // A crack is stored in material coordinates as two independently growing
 // tips. Keep prior knots fixed when the hand changes direction.
 const samples=49;
 const outline=new Float32Array(samples*maxTears*4);
 const contour=new T.DataTexture(outline,samples,maxTears,T.RGBAFormat,T.FloatType);
 contour.needsUpdate=true;values.wRoute={value:contour};
 function knot(f,sign,along,offset,p){
    const c=panels[f.zone];
    const u=f.u+(cos(f.tilt)*offset-sin(f.tilt)*along*sign)/f.co;
    const v=f.v+(sin(f.tilt)*offset+cos(f.tilt)*along*sign)/f.span;
    const x=round(u*c.cols),y=round(v*c.rows);
    const at=(a,b)=>c.stress[c.ix(x+a,y+b)]||0;
    const lateral=(at(1,0)-at(-1,0))*cos(f.tilt)+(at(0,1)-at(0,-1))*sin(f.tilt);
    const bias=p?sin(traction(p)-f.tilt):0;
    const seed=f.seed*172+sign*along*41.38;
    const drift=sign*(.27*lateral-.49*bias)+.27*f.curve+.38*(jitter(seed)-.5);
    const left=.65+.35*jitter(seed-3)+.21*clamp(at(-1,0));
    const right=.62+.43*jitter(seed+6)+.20*clamp(at(1,0));
    return [along,offset,left,right,drift]
 }
 function advanceRoute(f,p){
    const c=panels[f.zone],step=c.sock?.0131:.0226;
    if(!f.trace){
       let origin=knot(f,1,0,0,p);f.trace=[[origin.slice()],[origin.slice()]];
       f.trace[0][0][4]*=-1;
    }
    for(let end=0;end<2;end++){
       const sign=end?1:-1,list=f.trace[end],limit=f.h*(1+sign*f.skew);
       let node=list.at(-1);
       while(node[0]<limit&&list.length<72){
          const delta=min(step,limit-node[0]);
          const next=knot(f,sign,node[0]+delta,node[1]+delta*node[4],p);
          next[4]=.33*node[4]+.67*next[4];
          node=next;list.push(next)
       }
    }
 }
 function sampleRoute(f,x){
    const list=f.trace[x<0?0:1],t=abs(x);
    let k=1;while(k<list.length-1&&list[k][0]<t)k++;
    const a=list[k-1],b=list[k],s=clamp((t-a[0])/max(.000001,b[0]-a[0]));
    return [mix(a[1],b[1],s),mix(a[2],b[2],s),mix(a[3],b[3],s),mix(a[4],b[4],s)]
 }
 function commitRoute(f,index){
    advanceRoute(f,null);
    for(let i=0;i<samples;i++){
       const x=(2*i/(samples-1)-1+f.skew)*f.h;
       outline.set(sampleRoute(f,x),4*(index*samples+i))
    }
    contour.needsUpdate=true
 }
 function cleanTrace(input){
    if(!Array.isArray(input)||input.length!==2)return;
    for(const list of input){
       if(!Array.isArray(list)||list.length<2||list.length>72||!Array.isArray(list[0])||list[0][0]!==0)return;
       let last=-1;
       for(const node of list){
          if(!Array.isArray(node)||node.length!==5||!node.every(Number.isFinite))return;
          const [x,y,l,r,m]=node;
          if(x<=last||x>1||abs(y)>.65||l<.21||l>2||r<.21||r>2||abs(m)>1.5)return;
          last=x
       }
    }
    return input.map(tip=>tip.map(v=>v.slice()))
 }
