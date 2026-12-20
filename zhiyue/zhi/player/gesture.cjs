// Reuse the two existing wrist solvers in the selected limb's local frame.
module.exports=(src,{sub})=>{
 // The screen avatar extends the elbow-to-wrist span and scales both
 // palms. Allow the resulting finger pads to meet at the midline.
 src=sub(src,'heart:[.25571,5.31991,1.02287','heart:[.370,5.31991,1.02287');
 src=sub(src,'const q=frame(a.dir,a.inside,v(k*z[3]',"if(name==='heart'){pos.z+=k*.024;}\n   const q=frame(a.dir,a.inside,v(k*z[3]");
 let s=sub(src,'function upper(p,l,id,t,u,amp,phase){','let activeHands=-1;\n function upper(p,l,id,t,u,amp,phase){');
 s=sub(s,'seq=phrases[id];',"seq=activeHands>=0&&id==='wave'?(activeHands===2||activeHands===j?lift:lowHand):phrases[id];");
 s=sub(s,'return {actions,sample};',[
  "const lift=[[0,'0','0'],[.396,'sweep','sweep'],[.916,'wave','wave'],[2.122,'wave','wave'],[2.607,'cup','cup'],[3,'0','0']];",
  "const lowHand=[[0,'0','0'],[.396,'rest','rest'],[.916,'low','low'],[2.122,'low','low'],[2.607,'rest','rest'],[3,'0','0']];",
  "function signal(t,hands){activeHands=hands;try{return sample('wave',t)}finally{activeHands=-1}}",
  'return {actions,sample,signal};'
 ].join('\n'));return s
}
