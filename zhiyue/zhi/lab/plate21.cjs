const {launch,qa}=require('./browse.cjs'),path=require('path'),fs=require('fs');
const tag=process.argv[2]||'run';
const url=id=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(qa,tag+id+'.jpg')).toString('base64');
const looks=['霜月','绛霞','青莲','星阙','花信','西装','水手服','街头','打底'];
const style=`
*{box-sizing:border-box}body{margin:0;background:linear-gradient(143deg,#111a2d,#1b243c 54%,#15182c);font:22px "Microsoft Yahei",sans-serif;color:#f2f1fd;padding:34px 38px 29px}
header,footer,h2{display:flex;align-items:center;justify-content:space-between}
header{padding:0 0 20px;border-bottom:1px solid #859bbe52}
header span{letter-spacing:.13em;color:#afbfdc;font-size:20px}
b{color:#f1d4a5;font:italic 28px Georgia;letter-spacing:.02em;margin-right:21px}
h1{margin:0;font-weight:500;letter-spacing:.08em;font-size:34px}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:18px}
figure{margin:0;height:413px;background:#202c45;border-radius:8px;overflow:hidden;position:relative}
img{position:absolute;transform:translate(-50%,-50%);height:auto}
h2{margin:0;font-weight:500;font-size:23px;gap:22px;color:#dce4f7;justify-content:center}
h2 em{font:italic 32px Georgia;color:#f3d7a1}
label{position:absolute;top:14px;left:14px;padding:6px 13px 7px;background:#121b31df;color:#f6f3ff;font-size:20px;border-radius:5px;letter-spacing:.05em}
footer{font-size:20px;color:#c4cfe4;letter-spacing:.04em;margin-top:22px}
footer span:last-child{color:#f2d9ae}
`;
(async()=>{
 const b=await launch();
 try{
    const p=await b.newPage({viewport:{width:1496,height:1500}});
    const figure=(f,l,w=144,x=50,y=51)=>'<figure><img style="width:'+w+'%;left:'+x+'%;top:'+y+'%" src="'+url(f)+'">'+(l?'<label>'+l+'</label>':'')+'</figure>';
    async function make(key,n,title,content,desc){
       await p.setContent('<!doctype html><meta charset="utf-8"><style>'+style+'</style><header><h1><b>'+n+'</b>'+title+'</h1><span>镜海潮生　 /　织月　 v021</span></header><main>'+content.join('')+'</main><footer><span>'+desc+'</span><span>白龙娘　·　舞台实拍</span></footer>');
       await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
       await p.setViewportSize({width:1496,height:await p.evaluate(()=>Math.ceil(document.body.getBoundingClientRect().height))});
       await p.screenshot({path:path.join(qa,key+'.jpg'),quality:96,type:'jpeg'})
    }
    const range=[0,50,100];
    const head=range.map((v,i)=>'<h2><em>'+v+'%</em>'+['最小','默认','最大'][i]+'</h2>');
    await make('compare','01','胸部大小与衣料贴合',[...head,
       ...range.map(v=>figure('oblique'+v,'',160,53,54)),
       ...range.map(v=>figure('side'+v,'',160,53,54)),
       ...range.map(v=>figure('dress'+v,'',156,59,54))
    ],'每行使用相同姿势和镜头。50% 对应上一版体型，滑块右侧可一键复位。');
    await make('wardrobe','02','九套穿搭　·　100% 档',looks.map((l,i)=>figure('look'+i+'-100',l,137,53,50)),'同一待机姿势下切换服装，保留滑块设定。');
    await make('motion','03','抬手时的分层贴合',[...head,
       ...range.map(v=>figure('arms5-'+v,'西装',151,56,54)),
       ...range.map(v=>figure('arms7-'+v,'夹克',151,56,54)),
       ...range.map(v=>figure('turn5-'+v,'侧看',147,53,50))
    ],'前两排为同一舞蹈帧，末排为西装站姿。')
 }finally{await b.close()}
})()
