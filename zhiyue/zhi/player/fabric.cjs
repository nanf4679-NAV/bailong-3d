module.exports=function(s,{read,snip,sub}){
 const swap=(a,b)=>s=sub(s,a,b);
 swap('const motionCode=',read('player/silk.js')+'\nconst motionCode=');
 swap('uniform mat4 cloudModel;', 'uniform mat4 cloudModel; uniform vec4 silkW,silkLift; uniform vec3 legs[6];');
 swap('    return point;\n  }\n','    '+read('player/skirt.glsl')+'\n    return point;\n  }\n');
 swap('cloudModel:companionFrame,posture:{value:poseMatrices}', 'silkW,silkLift,legs:skirtLimits,cloudModel:companionFrame,posture:{value:poseMatrices}');
 swap('p.y=max(p.y,radius);','SilkRig.tailFloor(p,radius);');
 swap('a.y+=gravity*(hairDown.y+1)',[
  'a.y+=gravity*(hairDown.y+1);',
  'const inert=SilkRig.rootLag(a.x,a.y,a.z);',
  'a.addScaledVector(inert,h*h*v*w*l*(c.fringe?.113:c.temple?.435:.882))'
 ].join('\n'));
 swap('targetP.z+=(pulse*.156+wave*.058)*end',[
  'targetP.z+=(pulse*.156+wave*.058)*end;',
  'const ed=remap(.028,.832,u);',
  'const curlForce=SilkRig.rootLag(r[i].x,r[i].y,r[i].z,.59);',
  'targetP.addScaledVector(curlForce,ed*.026);',
  'targetP.y+=ed*(.18*silkW.value.w+.133*silkLift.value.x)+.183*end*sin(hairTime*2.09-5.363*u)*silkLift.value.y'
 ].join('\n'));
 swap('if(c.tail&&(tailIntent.pulse||tailIntent.wave))','if(c.tail&&(tailIntent.pulse||tailIntent.wave||silkLift.value.y||silkW.value.z))');
 // At a hard cut reconstruct the textile in the gravity frame. The old
 // initialization would hold a horizontal sleeve until gravity caught up.
 swap('c.x[i].copy(p);c.old[i].copy(p);c.goal[i].copy(p);c.weight[i]=0','c.x[i].copy(p);c.old[i].copy(p);c.goal[i].copy(p);c.weight[i]=0');
 swap('c.weight[i]=0\n    }\n    paintFabric(c)', [
   'c.weight[i]=0','    }','    fabricFrame(c,1);',
   '    for(let i=0;i<c.n;i++){c.x[i].copy(c.goal[i]);c.old[i].copy(c.goal[i])}',
   '    paintFabric(c)'
 ].join('\n'));
 swap('slerp(correction,.94)','slerp(correction,.981)');
 swap('remap(0,c.loop?.51:.61,v)','remap(0,c.loop?.364:.438,v)');
 swap('if(r.y>4.42){','if(p.y>A.y-1.1&&p.y<A.y+1.15){');
 swap('const d=wC.length(),safe=c.armRoom[i];','const d=wC.length(),safe=max(c.armRoom[i],(.134-.027*m)*free);');
 swap('if(d<safe)p.addScaledVector(wC,(safe-d)/max(.0001,d)*.74)','if(d<safe)p.addScaledVector(wC,(safe-d)/max(.0001,d)*.926)');
 swap('const motion=state[6];','const motion=state[6];');
 swap('p.add(wC).lerp(a,stiff);',[
   'p.add(wC).lerp(a,stiff);',
   'const windJ=SilkRig.rootLag(p.x,p.y,p.z,1.05);',
   'p.addScaledVector(windJ,dt*dt*g*(.82+.21*v));',
   'p.y+=dt*dt*g*(3.24*silkLift.value.x+.84*silkLift.value.y);'
 ].join('\n'));
 return s
}
