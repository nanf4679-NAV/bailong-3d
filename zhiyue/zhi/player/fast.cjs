module.exports=function(s,{sub,snip,read}){
 function dynamic(text){
   return text.replace(/#if PART==3 \|\| PART==4(\s*uniform highp sampler2D fabricMap;[^#]+)#endif/,(_,a)=>a)
    .replace(/#if (PART[^\n]*)/g,'if ($1) {')
    .replace(/#elif (PART[^\n]*)/g,'}else if ($1) {')
    .replace(/#else/g,'}else {').replace(/#endif/g,'}')
 }
 const k='const motionCode=',x=s.indexOf(k),z=s.indexOf('function applyMotion(',x);
 const original=s.slice(x,z);
 if(x<0||z<0||original.includes('#include'))throw Error('Invalid motion source');
 const compiled=dynamic(original).replace('uniform vec3 grasp','uniform int PART; uniform vec3 grasp');
 s=s.slice(0,x)+compiled+s.slice(z);
 const qs=JSON.stringify;
 const fs=dynamic(read('player/actor.frag').replace('/*PEARL*/',()=>read('player/pearl.glsl')).replace('void main(){',()=>read('weave/cuts.glsl')+'\n'+read('weave/nylon.glsl')+'\n'+read('weave/ink16.glsl')+'\n'+read('weave/close17.glsl')+'\n'+read('weave/yarn.glsl').replace('/*KNIT_BOUNDARY*/',read('weave/boundary.glsl'))+'\n'+read('weave/regalia.glsl')+'\n'+read('weave/lace.glsl')+'\n'+read('weave/laceColor.glsl')+'\nvoid main(){').replace('gl_FragColor=vec4(outgoingLight,1.);','vec4 clothFinal;finishFabric(outgoingLight,normal,Vp,lambert,clothFinal); if(clothFinal.a<0.)discard; gl_FragColor=clothFinal; if(wLook>4.5){gl_FragColor=daily(clothFinal,normal,Vp);}else if(wLook>.5){gl_FragColor=atelier(clothFinal,normal,Vp);} if(wScope>0.)gl_FragColor.rgb=pow(max(vec3(.0),gl_FragColor.rgb),vec3(.765,.743,.713));'));
 const vs=read('player/actor.vert');
 const block=[
 'const dragonPaintVS='+qs(vs)+';',
 'const dragonPaintFS='+qs(fs)+';',
 'function inkMaterial(display){',
 ' const m=display.material;if(!m?.isMeshStandardMaterial)return;',
 ' const {region:id,layer}=display.userData;if(!id)return;',
 ' const st=state[id===1?2:id===10?5:id];',
 ' const source={actorPalette,actorParams,uCel:celStyle,polish:{value:new T.Vector2(m.roughness,m.metalness)},PART:{value:id},shading:{value:layer===1?1:layer===2?2:[1,2,11].includes(id)?3:0}};',
 ' const uniforms={...source,...Ink16.uniforms,...(typeof SilkRig!=="undefined"?{silkW,silkLift,legs:skirtLimits}:{}),cloudModel:companionFrame,posture:{value:poseMatrices},inspecting:inspection,boneMap:{value:bones},fabricMap:{value:fabricMap},grasp:{value:st.origin},pull:{value:st.pos},follow:{value:st.trail},lean:{value:state[6].pos},lag:{value:state[6].trail},timeMotion:rhythm,wind:breeze};',
 ' const next=new T.ShaderMaterial({uniforms,vertexShader:motionCode+dragonPaintVS,fragmentShader:dragonPaintFS,side:m.side,vertexColors:true});',
 ' next.defaultAttributeValues.inkChart16=[0,0,0,0];next.name="Bailong / "+id;display.material=next;',
 ' display.castShadow=false;',
 '}',''].join('\n');
 s=snip(s,'function inkMaterial(display){','function makeFilm(renderer){',block);
 s=sub(s,'lightBox();','');
 return s
}
