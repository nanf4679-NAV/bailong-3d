// Local build fixture. Release requires dance/dance.js.
const moonDance=(()=>{
 const actions=[['wave','招手',3],['kiss','飞吻',3],['heart','比心',4],['wings','展翼',4],['jump','跃起',2],['spin','旋身',3],['bow','谢幕',4],['cloud','云团',4],['point','指向',2.5],['sleep','瞌睡',4],['walk','前行',1,1.2],['back','后退',1.2,-.9],['sideL','右移',1.2,1],['sideR','左移',1.2,-1],['glide','滑翔',2,2],['turnL','左转',1],['turnR','右转',1]].map(([id,label,duration,speed],j)=>({id,label,duration,speed,loop:j>=10}));
 return {actions,sample(id,t){
  const p=idleSample(id==='dance'?t:t+(actions.findIndex(a=>a.id===id)+1)*3);
  p.root=[0,0,0,0];return p;
 }}
})();
