module.exports=function(hit,{sub,snip,read}){
 const swap=(a,b)=>{hit=sub(hit,a,b)};
 swap('const uniforms={PART:', 'const uniforms={...Loom.values,PART:');
 swap('varying vec3 originPos; varying float picked;', 'varying vec3 vPanel;varying vec2 vCylinder; varying vec3 originPos; varying float picked;');
 swap('originPos=position;gl_Position=', 'if(hiddenRobe(PART)){gl_Position=vec4(3.,3.,3.,1.);return;}originPos=position;vPanel=fabricUV;vCylinder=vec2(sin(fabricUV.x*6.2831853),cos(fabricUV.x*6.2831853));gl_Position=');
 swap('vec4(posePoint(position),1.)','vec4(armPick,1.)');
 swap('originPos=position;vPanel=', 'vec3 armPick=posePoint(position);if(couture==-5.&&fabricUV.z< -1.5){vec3 n;float t;vec3 q=armSurface(n,t);armPick=mix(armPick,q,t);}if(fabricUV.z< -9.5){vec3 n;armPick=sleeveSurface(n);}armPick=fitLayer(tissue(armPick));if(dangling()){vec3 n;armPick=jewelPoint(position,n);}originPos=wCompliance.y>.5&&PART==6?armPick:position;vPanel=');
 swap('uniform float editRig;varying vec3 originPos;',read('weave/cuts.glsl')+'\n'+read('weave/lace.glsl')+'\nuniform vec4 wCompliance;uniform float editRig;varying vec3 originPos;');
 swap('varying vec3 vPanel;varying vec2 vCylinder;', 'varying float vBrief;varying vec3 vPanel;varying vec2 vCylinder;');
 swap('vPanel=fabricUV;', 'vBrief=couture;vPanel=fabricUV;');
 swap('uniform float editRig;varying vec3 originPos;', 'varying float vBrief;uniform float editRig;varying vec3 originPos;');
 swap('if(editRig>.5){',[
    'if(abs(vBrief+11.)<.1){vec3 cut=cutLace(vPanel);if(min(cut.x,cut.y)<0.)discard;}',
    'if(editRig<.5&&abs(vPanel.z+6.75)<.1){float j=floor(vPanel.y*2048.+.5);gl_FragColor=vec4(vPanel.x,floor(j/256.),mod(j,256.),191.)/255.;return;}',
    'if(abs(vPanel.z+8.)<.25&&abs(vPanel.x)>.435-.254*smoothstep(5.297,5.784,vPanel.y))discard;',
    'if(editRig<.5&&wCompliance.y>.5&&abs(picked-6.)<.01){gl_FragColor=vec4((originPos+vec3(3.5,.35,3.5))/vec3(7.,8.,7.),(200.+floor(segment+.5))/255.);return;}',
    'float zone=floor(vPanel.z+.5);',
    'if(editRig<.5&&wCompliance.y>.5&&zone>7.5)discard;',
    'if(zone>7.5&&(wMode.y<.5||((picked>13.5)!=(wMode.y>1.5))))discard;',
    'if(zone>7.5&&(vPanel.y<0.||vPanel.y>1.))discard;',
    'if(zone>.5){',
    ' vec2 uv=loomChart(zone);',
    ' if(wCount>0&&fibreTear(uv,zone).x>.5)discard;',
    ' if(editRig<.5){vec2 id=floor(clamp(uv,0.,1.)*4095.+.5);vec2 bits=mod(id,16.);gl_FragColor=vec4(floor(id/16.),bits.x*16.+bits.y,zone+150.)/255.;return;}',
    '}',
    'if(editRig>.5){'
 ].join('\n'));
 swap('if(code>=130)return',[
    'if(code===191&&!poseMode)return {jewel:bytes[0],t:(bytes[1]*256+bytes[2])/2048};',
    'if(code>=200&&!poseMode)return {tissueID:code-200,object:{userData:{region:6}},point:V(7*bytes[0]/255-3.5,8*bytes[1]/255-.35,7*bytes[2]/255-3.5)};',
    'if(code>150&&code<=159&&!poseMode){',
    ' const zone=code-150,u=(bytes[0]*16+(bytes[2]>>4))/4095,v=(bytes[1]*16+(bytes[2]&15))/4095;',
    ' return {zone,u,v,code,object:{userData:{region:Loom.byRegion(zone)}},point:Loom.fabricCoords(zone,u,v)}',
    '}',
    'if(code>=130)return'
 ].join('\n'));
 // One depth-tested ID pass. A small neighbourhood makes narrow wires
 // pickable without a projected hit box grabbing through hair or clothes.
 swap('function ray(x,y,poseMode=false){',`const smallParts=new T.WebGLRenderTarget(19,19,{depthBuffer:true,magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 const nearby=new Uint8Array(19*19*4);
 function ray(x,y,poseMode=false,radius=0){
   const extent=radius&&!poseMode?9:0,size=extent*2+1,target=extent?smallParts:pixel;`);
 swap('Math.floor(x+Lens.ox),Math.floor(y+Lens.oy),1,1);','Math.floor(x+Lens.ox)-extent,Math.floor(y+Lens.oy)-extent,size,size);');
 swap('renderer.setRenderTarget(pixel);','renderer.setRenderTarget(target);');
 swap('renderer.readRenderTargetPixels(pixel,0,0,1,1,bytes);',`renderer.readRenderTargetPixels(target,0,0,size,size,extent?nearby:bytes);
     if(extent){
       let at=(size*extent+extent)*4,best=radius*radius+1;
       for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
          const dist=x*x+y*y,index=4*((extent+y)*size+x+extent);
          if(dist<best&&nearby[index+3]===191){at=index;best=dist}
       }
       bytes.set(nearby.subarray(at,at+4))
     }`);
 return hit
}
