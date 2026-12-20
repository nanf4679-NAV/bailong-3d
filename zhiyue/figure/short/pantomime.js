// Extra shapes used by this film only. Do not alter the published poseable asset.
function sceneAdjust(input){
 let code=input;
 function change(src,out){
   if(!code.includes(src))throw Error('missing animation hook '+src.slice(0,60));code=code.replace(src,()=>out)
 }
 change('const lastLook=[0,0,0,0,0];','const lastLook=[0,0,0,0,0,0,0,0];');
 change('for(let k=0;k<5;k++)lastLook[k]=values[k]','for(let k=0;k<8;k++)lastLook[k]=values[k]||0');
 change('const smiling=expressive([4],n=>softSmile=n);',`
 let speakNow=0,lipRound=0;
 const smiling=expressive([4],n=>softSmile=n);
 const talk=expressive([4,5,6],n=>{softSmile=+(n===1);speakNow=+(n===2);lipRound=+(n===3)});`);
 change("named(s===1?'Upper_lip':'Lower_lip',smiling(","named(s===1?'Upper_lip':'Lower_lip',talk(");
 change("named('Lip_seam',smiling(","named('Lip_seam',talk(");
 code=code.replaceAll('x=q*lipRadius*(1+.26*softSmile)','x=q*lipRadius*(1+.26*softSmile+.084*speakNow-.417*lipRound)');
 change('const y=y0+s*tall*k*v;','const y=y0+s*tall*k*v+k*((s===1?.008:-.018)*speakNow+(s===1?.006:-.012)*lipRound);');
 change('const half=k*(.00162','const half=k*(.013*speakNow+.009*lipRound+.00162');
 change('G(x,y+(v*2-1)*half,.00156','G(x,y+(v*2-1)*half-(.005*speakNow+.003*lipRound)*k,.00156');
 change('cloud.rotation.z=.244;',`
 for(const item of cloud.children.slice(1,7)){
   item.idleShapes=()=>{
      const pos=item.geometry.attributes.position.clone(),normal=item.geometry.attributes.normal.clone();
      const dot=item.position.z>.16,vertical=dot?.008:.114;
      for(let j=0;j<pos.count;j++){
        pos.setY(j,pos.getY(j)*vertical+(.014-item.position.y)/item.scale.y);
        if(dot)pos.setZ(j,pos.getZ(j)-.036/item.scale.z);
        else pos.setZ(j,pos.getZ(j)+.017/item.scale.z);
      }
      return [{index:7,position:pos,normal}]
   }
 }
 cloud.rotation.z=.244;`);
 return code
}
module.exports=sceneAdjust;
