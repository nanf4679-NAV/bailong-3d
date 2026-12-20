// Assign anchors before clothing meshes are batched. A set may include
// gems, wires, caps and loose silk in different materials and draw calls.
module.exports=(s,{sub})=>{
 const edit=(a,b)=>s=sub(s,a,b);
 edit('function tassel(p,x,y,z,L=.34){',[
   'function suspended(object,id,role="link",u=-1){',
   ' object.traverse(o=>{if(o.isMesh)o.suspension={id,role:o.name==="Silk_fringe"?"fibre":role,u}});return object',
   '}',
   'function tassel(p,x,y,z,L=.34){'
 ].join('\n'));
 edit(' trim(hair,silverHi,t=>[.454+', ' const pinStart=hair.children.length;\n trim(hair,silverHi,t=>[.454+');
 edit(' tassel(hair,.453,-.355,.247,.119);', ' tassel(hair,.453,-.355,.247,.119);for(const o of hair.children.slice(pinStart))suspended(o,"ear");');
 edit('const a=drop(p,...pt,scale,j?.093:.104,j%2?silverHi:moon);','const a=drop(p,...pt,scale,j?.093:.104,j%2?silverHi:moon);if(j===0)suspended(a,"collar");');
 edit('drop(p,...clasp,.087,.138,opal);','suspended(drop(p,...clasp,.087,.138,opal),"front");');
 edit('trim(p,k?silverHi:silver,chain,.007,52);','suspended(trim(p,k?silverHi:silver,chain,.007,52),"chain"+k,"wire");');
 edit('ball(p,j%2?silverHi:purple,x,y,z,.012,.014,.012,10);','suspended(ball(p,j%2?silverHi:purple,x,y,z,.012,.014,.012,10),"chain1","bead",j/16);');
 edit('drop(p,x,y-.039,z,.066,.099);tassel(p,x,y-.103,z,j===12?.237:.16+j*.006).rotation.x=-.205;',[
   'suspended(drop(p,x,y-.039,z,.066,.099),"belt"+j);',
   'suspended(tassel(p,x,y-.103,z,j===12?.237:.16+j*.006),"belt"+j).rotation.x=-.205;'
 ].join('\n'));
 edit('line(p,silver,[[x,y-.114,z],[x,y-.36,z+.066],[x,y-.536,z+.129]],.005);','suspended(line(p,silver,[[x,y-.114,z],[x,y-.36,z+.066],[x,y-.536,z+.129]],.005),"lower");');
 edit('drop(p,x,y-.523,z+.13,.095,.158);tassel(p,x,y-.604,z+.13,.21).rotation.x=-.244','suspended(drop(p,x,y-.523,z+.13,.095,.158),"lower");suspended(tassel(p,x,y-.604,z+.13,.21),"lower").rotation.x=-.244');
 edit('tassel(p,x+s*.028,y-.116,.302,.272)','suspended(tassel(p,x+s*.028,y-.116,.302,.272),"side"+s)');
 edit('jewel(limbs,px,py-.105,pz+.026,.019,.037,.016,silverHi)','suspended(jewel(limbs,px,py-.105,pz+.026,.019,.037,.016,silverHi),"leg"+s)');
 edit('tassel(limbs,x+s*.111-.008,.55,z-.048,.109)','suspended(tassel(limbs,x+s*.111-.008,.55,z-.048,.109),"ankle"+s)');
 edit('for(let t of [.011,.084,.969])trim(side,','cuff.bailSocket=s;for(let t of [.011,.084,.969])trim(side,');
 edit('if(s<0)tassel(side,cx,cy,cz+.017,.126);','if(s<0)suspended(tassel(side,cx,cy,cz+.017,.126),"wrist-1");');
 edit('const jewelPendant=drape.children.at(-1);','const jewelPendant=suspended(drape.children.at(-1),"wrist1");');
 return s
}
