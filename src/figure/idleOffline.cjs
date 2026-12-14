const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
let s=read('sculpt.mjs').split('export {T,figure')[0]+['dynamics','weave','fingerpose','physics','idle'].map(f=>read(f+'.mjs')).join('\n')+`
const root=assemble(figure);for(const f of handDigits)moveFinger(f,openHandPose());
`;
fs.writeFileSync('idleLab.mjs',s+read('idleBake.part'))
