import {figure,fingerWeights} from './sculpt.mjs';
const data=fingerWeights(figure.getObjectByName('Mannequin'));
const records=Buffer.alloc(data.ids.length*6);
let n=0;
for(let j=0;j<data.ids.length;j+=4){
 if(!data.ids[j])continue;
 records.writeUInt32LE(j,n);
 for(let i=0;i<4;i++){
   records[n+4+i]=data.ids[j+i];records.writeFloatLE(data.weights[j+i],n+8+4*i)
 }
 n+=24
}
process.stdout.write(records.subarray(0,n).toString('base64'));
