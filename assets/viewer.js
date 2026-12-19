'use strict'

const enUI = document.documentElement.lang === 'en'
const tx = (zh, en) => enUI ? en : zh
for (const rec of items) {
  for (const sh of rec.shots) {
    sh.motion = tx(...sh.motion)
    for (const m of ['wet','dry']) sh[m].focus = tx(...sh[m].focus)
  }
  for (const m of ['wet','dry']) {
    for (const row of rec.notes[m]) row[1] = tx(...row[1])
  }
}

const $=id=>document.getElementById(id)
const main=$('v'),other=$('other'),deck=$('deck'),cmp=$('compare')
const labels=['3DGS','SeaThru-NeRF','3D-UIR','SeaSplat','WaterSplatting','UW-GS','Ours (CoDSplat)']
const ranges=[0,121,202,323,404],titles={wet:tx("有水","With water"),dry:tx("无水","Without water")},flip=x=>x==='wet'?'dry':'wet'
const playIcon='<svg viewBox="0 0 24 24"><path d="M6 4 20 12 6 20Z" fill="currentColor"/></svg>'
const pauseIcon='<svg viewBox="0 0 24 24"><path d="M7 5v14M17 5v14" style="stroke-width:4"/></svg>'
const fmt=i=>String(i).padStart(2,'0'),second=n=>(n/24).toFixed(2),clamp=i=>Math.min(403,Math.max(0,Math.round(i)))
const chapter=n=>(n>=202?2:0)+(n%202>=121?1:0),shot=n=>n>=202?1:0
const source=n=>n%202-(n%202>=121?101:0)
const frameAt=v=>clamp(Math.floor(v.currentTime*24+.001))
const urls={wet:'linkWet',dry:'linkDry'}
const nav=$('scenes'),notes=$('notes'),cuts=$('cuts')
const N=items.length
let index=0,unit=items[0],mode='wet',frame=0,view='grid',selection=3,loop=-1,remaining=0,lastPhase=-1
let playing=false,runningTick=0,videoTick=0,guardTick=0,failed=false,status=''
const files=[main,other]
const S=new Map(files.map(a=>[a,{name:'',target:-1,ready:false,request:0}]))
const canvases=[0,1,2,3].map(n=>$('can'+n))
const ctx=canvases.map(a=>a.getContext('2d',{alpha:false}))
const sourceName=(m,k)=>k===7?tx("有水实拍","Underwater photo"):k===0&&m==='dry'?tx("3DGS · RGB 参照","3DGS · RGB ref."):labels[k]
const position=n=>unit.shots[shot(n)][mode]
function keyLabel(k){return sourceName(mode,k)}
function press(key,flag){$(key).setAttribute('aria-pressed',String(flag))}
const refChoices=[0,1,2,3,4,5,7]
const isAnchor=t=>t===0||t===120
function photoName(m,t){
 return (m==='wet'&&isAnchor(t)?tx("实拍 GT","Photo GT"):tx("有水实拍","Underwater photo"))+' · '+(isAnchor(t)?tx("同机位","Match"):tx("邻近机位","Nearby photo"))
}
function refRegion(scene,k){
 if(k!==7)return scene.regions[k]
 const [,y,w,h]=scene.regions[0]
 return [8*scene.width/1920,y,w,h]
}
function photoFor(scene,j,t){return realPhotos[scene.key][j][t]}
let activeRun=null
function loadPhotos(sc,j,partial){
 if(activeRun&&activeRun.sc===sc&&activeRun.j===j&&activeRun.partial===partial)return activeRun
 const lo=partial?20:0,hi=partial?100:120,stops=[lo]
 for(let i=lo+1;i<=hi;i++)if(photoFor(sc,j,i)[0]!==photoFor(sc,j,i-1)[0])stops.push(i)
 const wrap=$('gtTicks'),progress=document.createElement('b')
 wrap.replaceChildren(progress)
 for(let v of stops.slice(1)){
  const line=document.createElement('i')
  line.style.left=(100*(v-lo)/(hi+1-lo))+'%';wrap.append(line)
 }
 activeRun={sc,j,partial,lo,hi,stops,progress}
 return activeRun
}
function markRef(){
 const pair=view==='duo'&&selection===7
 press('gtCompare',pair)
 $('gtCompare').textContent=pair?tx("返回同屏","Grid"):tx("实拍对照","Photo")
 $('gtCompare').title=pair?tx("返回实拍与七种模型同屏　G","Return to grid · G"):tx("实拍与 CoDSplat 并排放大　G","Compare photo with CoDSplat · G")
 deck.classList.toggle('withPhoto',selection===7&&view!=='grid')
 press('duo',view==='duo'&&selection!==7)
}
function photoText(j,t,detail){
 const [key,held,angle,dist]=photoFor(unit,j,t)
 const same=isAnchor(t)
 const {lo,hi,stops,progress}=loadPhotos(unit,j,detail)
 const idx=stops.findLastIndex?stops.findLastIndex(v=>v<=t):stops.filter(v=>v<=t).length-1
 const bar=$('gtBar')
 const stamp=unit.key+'-'+j+'-'+t+'-'+mode+'-'+view+'-'+selection+'-'+Number(detail)
 if(bar.dataset.frame!==stamp){
  bar.dataset.frame=stamp;bar.dataset.same=String(same)
  $('gtKind').textContent=photoName(view==='still'?'dry':mode,t)
  $('gtKey').textContent=key
  $('gtSplit').textContent=held?tx("留出集","Held out"):tx("训练集","Train")
  const dest=t===0||t>60&&t!==120?tx("末帧","end"):tx("首帧","start")
  $('gtAnchor').title=tx("跳到本镜头的全幅","Jump to the ")+dest+tx("，再次点击切换另一端。仅有水实拍为同机位 GT"," of this shot. Click again to switch. Only the underwater photo here is pose-matched ground truth.")
  const str=(x,p)=>x<(10**-p)?'＜'+(10**-p).toFixed(p):x.toFixed(p)
  $('gtDelta').textContent=same?tx("实拍机位与渲染机位重合","Same pose"):tx("旋转差 ","Angle ")+str(angle,1)+tx("°　相对间距 ","° · Gap ")+str(dist,2)+'%'
  $('gtStatus').textContent=(idx+1)+' / '+stops.length
  $('gtPrev').disabled=idx===0
  $('gtNext').disabled=idx===stops.length-1
  progress.style.left=(100*(stops[idx]-lo)/(hi+1-lo))+'%'
  progress.style.width=(100*((stops[idx+1]??(hi+1))-stops[idx])/(hi+1-lo))+'%'
  if(selection===7&&view!=='grid'){
   $('label0').textContent=photoName(view==='still'?'wet':mode,t)
   if(view==='still')$('label2').textContent=photoName('dry',t)
  }
 }
}
function photoStep(delta){
 capture()
 const j=shot(frame),t=source(frame),detail=chapter(frame)%2!==0
 const {stops}=loadPhotos(unit,j,detail)
 const n=stops.filter(v=>v<=t).length-1
 if(n+delta<0||n+delta>=stops.length)return
 const target=delta<0?stops[n]-1:stops[n+1]
 endTours()
 jump(202*j+(detail?101:0)+target,false)
}
function pickReference(k){
 selection=k
 if(view==='duo'){viewState();show(frame,true);paint()}
 else viewTo('duo')
 refreshSeries(shot(frame),k)
}
function togglePhotos(){
 if(view==='duo'&&selection===7){viewTo('grid');return}
 pickReference(7)
}
$('gtPrev').onclick=()=>photoStep(-1)
$('gtNext').onclick=()=>photoStep(1)
$('gtAnchor').onclick=()=>{
 capture()
 const t=source(frame),end=t===0||(t>60&&t!==120)
 endTours()
 jump(202*shot(frame)+(end?120:0),false)
}
$('gtCompare').onclick=togglePhotos


function cameraPath(p,q){
 const deg=Math.PI/180
 function mul(a,b){return [0,1,2].flatMap(i=>[0,1,2].map(k=>a[3*i]*b[k]+a[3*i+1]*b[3+k]+a[3*i+2]*b[6+k]))}
 const rows=Array.from({length:121},(_,i)=>{
  const t=i*Math.PI/120,blend=(1-Math.cos(t))/2,amount=i===120?0:Math.sin(t)**2
  const [x,y,z]=q.axis.map(a=>a*blend),r=Math.hypot(x,y,z),A=r?Math.sin(r)/r:1,B=r>1e-6?(1-Math.cos(r))/r**2:.5
  const base=[1-B*(y*y+z*z),B*x*y-A*z,B*x*z+A*y,B*x*y+A*z,1-B*(x*x+z*z),B*y*z-A*x,B*x*z-A*y,B*y*z+A*x,1-B*(x*x+y*y)]
  const [u,v,w]=p.move, dy=Math.sin(2*t)
  const center=q.end.map((e,k)=>e*blend+amount*(u*base[3*k]+(v+.012*dy)*base[3*k+1]+(w-.022*dy)*base[3*k+2]))
  const yaw=amount*p.yaw,pitch=amount*p.pitch,h=yaw*deg,k=pitch*deg,C=Math.cos(h),S=Math.sin(h),P=Math.cos(k),Q=Math.sin(k)
  const R=mul(base,[C,S*Q,S*P,0,P,-Q,-S,C*Q,C*P])
  return {i,center,R,yaw,pitch,heading:Math.atan2(R[2],R[8])/deg,elevation:Math.atan2(-R[5],Math.hypot(R[2],R[8]))/deg}
 })
 const [fx,fy,cx,cy,width,height]=q.K
 return {rows,hw:width/(2*fx),hh:height/(2*fy),cx:((width-1)/2-cx)/fx,cy:((height-1)/2-cy)/fy,start:p.start,end:p.end,loop:p.start===p.end}
}

const lenses=new Map()
function optics(item,j){
 const key=item.key+'-'+j
 if(!lenses.has(key)){
  const v=cameraPath(item.paths[j],opticalBasis[item.key][j])
  v.captures=Object.entries(photoOptics[item.key][j]).map(([id,row])=>({id,center:row.slice(0,3),R:row.slice(3)}))
  const ids=new Map(v.captures.map((q,i)=>[q.id,i]))
  v.poses=realPhotos[item.key][j].map(row=>ids.get(row[0]))
  lenses.set(key,v)
 }
 return lenses.get(key)
}


const rigMemo=new WeakMap()
const SeaInk={a:'#73f3d1',b:'#ffc775',a2:'#a2fbeb',white:'#eefbff'}
function camShape(c,points,color,line='',width=1,close=true){
 c.beginPath()
 for(let k=0;k<points.length;k++)c[k===0?'moveTo':'lineTo'](points[k][0],points[k][1])
 if(close)c.closePath()
 if(color){c.fillStyle=color;c.fill()}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
}
function camLine(c,pts,col,w=1){camShape(c,pts,null,col,w,false)}
function camDot(c,x,y,r,color,b='',w=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2)
 if(color){c.fillStyle=color;c.fill()}
 if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
}
function camRect(c,x,y,w,h,r,color,bd='',bw=1){
 c.beginPath()
 if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
 c.fillStyle=color;c.fill()
 if(bd){c.strokeStyle=bd;c.lineWidth=bw;c.stroke()}
}
function camType(c,t,x,y,size,color='#e3f1f8',align='left',weight=600,max=460){
 c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif'
 c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;c.fillText(t,x,y,max)
}
function camTicks(c,l,t,w,h,step){
 c.save();c.beginPath();c.rect(l,t,w,h);c.clip()
 c.fillStyle='#274353'
 for(let i=l+step*.5;i<l+w;i+=step)for(let v=t+step*.5;v<t+h;v+=step)c.fillRect(i-1,v-1,1.8,1.8)
 c.restore()
}
function camLens2(c,side,lens,amount,tint,size){
 c.save();c.scale(size,size)
 const cap=side?lens.hh:lens.hw,dx=(side?lens.cy:lens.cx)*amount
 const ext=cap*amount
 const grad=c.createLinearGradient(0,-9,0,-amount)
 grad.addColorStop(0,tint+'b8');grad.addColorStop(.5,tint+'56');grad.addColorStop(1,tint+'18')
 camShape(c,[[0,0],[dx-ext,-amount],[dx+ext,-amount]],grad,tint+'c5',1.55)
 camLine(c,[[dx-ext,-amount],[dx+ext,-amount]],tint,2.1)
 camLine(c,[[0,0],[0,-amount-4]],tint+'e6',1.6)
 camShape(c,[[-3.6,-amount+4],[0,-amount-5],[3.6,-amount+4]],tint)
 c.shadowColor='#0008';c.shadowBlur=4
 if(side){
  c.rotate(-Math.PI/2)
  camRect(c,-18,-11,23,23,4,'#dcebf1','#08141f',1.7)
  camShape(c,[[-15,-10],[-13,-15],[-5,-15],[-3,-10]],'#e6f6ff','#08141f',1.5)
  c.shadowBlur=0
  camRect(c,-16,-7,8,15,2,'#487589')
  camRect(c,2,-8,13,16,2,'#305165','#0e2531',1.6)
  camRect(c,9,-9,6,18,1.6,tint,'#14272f',1.3)
  camLine(c,[[5,-6],[5,6]],'#7c9aab',1.4)
  camDot(c,0,0,4,'#0c2630');camDot(c,0,0,2.3,tint)
 }else{
  camRect(c,-20,-5,40,18,4,'#d7eff1','#061822',1.6)
  c.shadowBlur=0
  camRect(c,-19,6,38,6,2,'#7a9aae');camRect(c,-10,-15,20,16,2,'#2a4d61','#0b1e2a',1.8)
  camRect(c,-11,-16,22,6,2,tint,'#07222f',1.6)
  camLine(c,[[-7,-7],[7,-7]],'#7da7bd',1.4)
  camRect(c,-8,-4,16,15,3,'#0a2334','#e2fbff',1.5)
  camRect(c,11,-8,9,13,2,'#c4dfe4','#0c2432',1.1)
  camDot(c,15.4,-2.5,2.8,'#112a36');camDot(c,-14,1,3,'#466e7e')
  camDot(c,0,0,3.6,tint);camDot(c,0,0,1.5,'#0a2430')
 }
 c.restore()
}
function camPrep(lens,side,w,h,size){
 const dict=rigMemo.get(lens)||new Map();rigMemo.set(lens,dict)
 const k=[side,w,h,size].join(':');if(dict.has(k))return dict.get(k)
 const xy=lens.rows.map(p=>side?[p.center[2],p.center[1]]:[p.center[0],-p.center[2]])
 const angles=lens.rows.map(p=>side?Math.atan2(p.R[5],p.R[8])+Math.PI/2:Math.atan2(p.R[2],p.R[8]))
 const fov=side?lens.hh:lens.hw
 const len=Math.min((side?54:64),h*(side?.29:.35)/size,41/fov)
 const xmin=Math.min(...xy.map(a=>a[0])),xmax=Math.max(...xy.map(a=>a[0])),ymin=Math.min(...xy.map(a=>a[1])),ymax=Math.max(...xy.map(a=>a[1]))
 const bound=angles.map((a,i)=>{
  const t=Math.cos(a),s=Math.sin(a),r=size*(side?20:23),d=(side?lens.cy:lens.cx)
  const tips=[-fov,0,fov].map(z=>[(z+d)*t*len*size+(len+4)*size*s,(z+d)*s*len*size-(len+4)*size*t])
  return [Math.min(-r,...tips.map(b=>b[0])),Math.min(-r,...tips.map(b=>b[1])),Math.max(r,...tips.map(b=>b[0])),Math.max(r,...tips.map(b=>b[1]))]
 })
 function box(scale){
  let a=1e9,b=1e9,d=-1e9,e=-1e9
  for(let n=0;n<121;n++){
   const x=xy[n][0]*scale,y=xy[n][1]*scale,B=bound[n]
   a=Math.min(a,x+B[0]);b=Math.min(b,y+B[1]);d=Math.max(d,x+B[2]);e=Math.max(e,y+B[3])
  }
  return [a,b,d,e]
 }
 let lo=0,hi=Math.min(w/Math.max(.00001,xmax-xmin),h/Math.max(.00001,ymax-ymin))
 for(let n=0;n<19;n++){
  let m=(lo+hi)*.5,[l,t,r,b]=box(m)
  if(r-l<=w-6&&b-t<=h-6)lo=m;else hi=m
 }
 const [l,t,r,b]=box(lo)
 const points=xy.map(([x,y])=>[(w-l-r)*.5+x*lo,(h-t-b)*.5+y*lo])
 let result={points,angles,len,size,scale:lo};dict.set(k,result);return result
}
function camProjection(c,lens,n,side,l,t,w,h,size=1){
 const {points:p,angles,len}=camPrep(lens,side,w,h,size)
 const [x,y]=p[n],tint=side?SeaInk.b:SeaInk.a
 c.save();c.translate(l,t)
 c.setLineDash([4*size,5*size])
 camLine(c,[p[0],p[120]],'#648397',1.2*size)
 c.setLineDash([])
 camLine(c,p,'#06202b',5.5*size);camLine(c,p,'#587b8c',3.5*size)
 for(const v of [15,30,45,60,75,90,105])camDot(c,...p[v],(v===60?2.9:1.6)*size,'#b9cdd5')
 camLine(c,p.slice(0,n+1),tint,3.8*size)
 camDot(c,...p[0],5*size,'#0d202d','#edf7ff',2*size)
 if(!lens.loop)camRect(c,p[120][0]-4.6*size,p[120][1]-4.6*size,9.2*size,9.2*size,1.5,'#102635','#edf7ff',2*size)
 c.translate(x,y);c.rotate(angles[n]);camLens2(c,side,lens,len,tint,size);c.restore()
}


function camLabels(ang,txt){
 if(Math.abs(ang)<1.e-8)return '0.0°'
 const v=Math.abs(ang)
 return (ang>0?txt[1]:txt[0])+' '+(v<.05?'＜0.1':v.toFixed(1))+'°'
}
function camBoard(c,lens,n,shotNo,detail,h,medium,smallMode=false){
 const v=lens.rows[n],left=262
 c.save()
 c.lineJoin='round';c.lineCap='round'
 c.fillStyle='#0c1e2a';c.fillRect(0,0,470,h)
 const mint=SeaInk.a,gold=SeaInk.b,ice='#9ed3f2'
 const ink=medium==='dry'?gold:ice
 const nav=h>286?43:40,foot=h-40
 camTicks(c,4,nav,462,foot-nav,17)
 camRect(c,0,0,470,nav,0,'#102735')
 camLine(c,[[left,nav+10],[left,foot-7]],'#2a4555',1.2)
 camType(c,tx("移动中摆头","Move + turn"),15,nav*.52,22,SeaInk.white,'left',660)
 camType(c,(n===0||n===120?tx("原始机位","Original"):tx("新视角","Novel")),142,nav*.52,17,n===0||n===120?'#c6d6e0':mint,'left',580)
 camType(c,'0'+(shotNo+1)+'   /   '+(detail?tx("局部回放","Crop"):tx("全幅","Full view")),455,nav*.52,18,ink,'right',570)
 camType(c,tx("俯视","Top"),15,nav+16,17,'#a8c4d3')
 camType(c,tx("侧视","Side"),left+16,nav+16,17,'#a8c4d3')
 const liveH=foot-nav-28
 camProjection(c,lens,n,false,7,nav+24,left-14,liveH,1.13)
 camProjection(c,lens,n,true,left+7,nav+24,470-left-14,liveH,1.05)
 camRect(c,0,foot+1,470,h-foot,0,'#112b37')
 camType(c,tx("叠加","Added "),15,foot+21,16,'#a8c4d3')
 camType(c,camLabels(v.yaw,[tx("左转","Left"),tx("右转","Right")]),left*.58,foot+21,20,mint,'center',650,164)
 camType(c,camLabels(v.pitch,[tx("低头","Down"),tx("抬头","Up")]),left+(470-left)*.5,foot+21,20,gold,'center',650,168)
 c.fillStyle='#2a4454';c.fillRect(0,h-3,470,3)
 c.fillStyle=ink;c.fillRect(0,h-3,470*(detail?(n-19)/81:(n+1)/121),3)
 c.restore()
}
function camPaint(card,obj,j,n,detail,dry,mixed=false){
 if(!card)return
 const lens=optics(obj,j)
 const k=[obj.key,j,n,+detail,+dry].join(':')
 if(card.dataset.key!==k){
  const h=Math.round(obj.regions[0][3]*1920/obj.width)
  if(card.width!==940)card.width=940
  if(card.height!==h*2)card.height=h*2
  const c=card.getContext('2d',{alpha:false})
  c.setTransform(2,0,0,2,0,0)
  camBoard(c,lens,n,j,detail,h,dry?'dry':'wet')
  card.dataset.key=k
  card.dataset.h=h
 }
 const anchor=mixed?$('mixVid'):main
 const w=anchor.clientWidth,h=anchor.clientHeight
 const ratio=obj.width/1920,H=(mixed?736:obj.height/ratio)
 const scale=Math.min(w/1920,h/H)
 const origin=anchor.offsetLeft+(w-1920*scale)/2
 const side=anchor.offsetTop+(h-H*scale)/2
 const r=obj.regions[0],pad=mixed?(H-obj.height/ratio)*.5:0
 const p=[origin+8*scale,side+(r[1]/ratio+pad)*scale,470*scale,r[3]/ratio*scale]
 const place=p.map(x=>x.toFixed(3)).join(' ')
 if(card.dataset.place!==place){
  for(const [i,prop] of ['left','top','width','height'].entries())card.style[prop]=p[i]+'px'
  card.dataset.place=place
 }
}


let orbitAz=-.72,orbitEl=.65,orbitTarget=null
function spaceState(lens,W,H,az,el){
 const cs=Math.cos(az),sn=Math.sin(az),cp=Math.cos(el),sp=Math.sin(el)
 const proj=([x,y,z])=>[cs*x-sn*z,cp*y-sp*(sn*x+cs*z),sp*y+cp*(sn*x+cs*z)]
 const allPoses=lens.rows.concat(lens.captures)
 const xyz=allPoses.map(p=>proj(p.center))
 const space=(x,y,z,R)=>proj([R[0]*x+R[1]*y+R[2]*z,R[3]*x+R[4]*y+R[5]*z,R[6]*x+R[7]*y+R[8]*z])
 const size=Math.min(1.95,H/122,W/194)
 const frustum=Math.min(52,38/lens.hw,24/lens.hh)
 const corners=[[lens.cx-lens.hw,lens.cy-lens.hh],[lens.cx+lens.hw,lens.cy-lens.hh],[lens.cx+lens.hw,lens.cy+lens.hh],[lens.cx-lens.hw,lens.cy+lens.hh]]
 const cones=allPoses.map(p=>corners.map(([x,y])=>space(x*frustum*size,y*frustum*size,frustum*size,p.R)))
 const bounds=cones.map(q=>[0,1].map(ax=>[Math.min(-22*size,...q.map(a=>a[ax])),Math.max(22*size,...q.map(a=>a[ax]))]))
 const range=(f,ax)=>{
  let low=Infinity,high=-Infinity
  for(let i=0;i<allPoses.length;i++){
   const a=xyz[i][ax]*f
   low=Math.min(low,a+bounds[i][ax][0])
   high=Math.max(high,a+bounds[i][ax][1])
  }
  return [high-low,(high+low)*.5]
 }
 const span=Math.max(...allPoses.flatMap(p=>p.center.map(Math.abs)))
 let lo=0,hi=Math.max(W,H)*1.5/(span||1)
 for(let i=0;i<18;i++){
  const f=(lo+hi)/2
  if(range(f,0)[0]<W-12&&range(f,1)[0]<H-9)lo=f;else hi=f
 }
 const ox=W*.5-range(lo,0)[1],oy=H*.5-range(lo,1)[1]
 const screen=([x,y,z])=>[x*lo+ox,y*lo+oy,z*lo]
 const floor=Math.max(...allPoses.map(p=>p.center[1]))+10/Math.max(lo,1)
 const base=lens.rows.map(p=>screen(proj([p.center[0],floor,p.center[2]])))
 const points=xyz.slice(0,121).map(screen),refs=xyz.slice(121).map(screen)
 return {W,H,az,el,lens,points,base,refs,screen,proj,space,cones,floor,scale:lo,size}
}
const orbitCache=new WeakMap()
function camSpace(board,lens,n,az=orbitAz,el=orbitEl){
 if(!board.clientWidth||!board.clientHeight)return
 const W=board.clientWidth,H=board.clientHeight
 if(board.width!==2*W||board.height!==2*H){board.width=2*W;board.height=2*H}
 let pack=orbitCache.get(board)
 if(!pack||pack.az!==az||pack.el!==el||pack.lens!==lens||pack.W!==W||pack.H!==H){
  pack=spaceState(lens,W,H,az,el);orbitCache.set(board,pack)
 }
 const {points,base,screen,proj,space,cones,floor,scale,size}=pack
 const c=board.getContext('2d')
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H)
 c.save();c.lineJoin='round';c.lineCap='round'
 const m=lens.rows[n],p=points[n],a=SeaInk.a
 const relative=q=>[q[0]+p[0],q[1]+p[1],q[2]+p[2]]
 const local=(x,y,z)=>relative(space(x*size,y*size,z*size,m.R))
 const ground=(x,z)=>screen(proj([x,floor,z]))
 const focus=lens.rows[60].center
 const radius=Math.hypot(W,H)*1.2/scale
 const step=25/scale
 const x0=Math.round(focus[0]/step)*step,z0=Math.round(focus[2]/step)*step
 for(let i=-14;i<=14;i++){
  const x=x0+step*i,z=z0+step*i,col=i?'#213c4b':'#355261'
  camLine(c,[ground(x,z0-radius),ground(x,z0+radius)],col,.65)
  camLine(c,[ground(x0-radius,z),ground(x0+radius,z)],col,.65)
 }
 camLine(c,base,'#3e596a',1.2)
 c.setLineDash([2,3])
 for(let i of [0,30,60,90,120])camLine(c,[base[i],points[i]],'#708695',.85)
 camLine(c,[p,base[n]],'#b9fff0',1.45);c.setLineDash([])
 camDot(c,...base[n].slice(0,2),2.8,'#113337',a,1)
 camLine(c,points,'#07151e',4);camLine(c,points,'#90aab8',2)
 camLine(c,points.slice(0,n+1),a,2.5)
 for(const idx of [0,120])camDot(c,...points[idx].slice(0,2),3.5,'#102533','#edf7ff',1.5)
 const id=lens.poses[n],q=pack.refs[id]
  board.dataset.photo=lens.captures[id].id
  if(!isAnchor(n)){
   const fr=cones[121+id].map(v=>[v[0]+q[0],v[1]+q[1],v[2]+q[2]])
   const blue='#74c8ff'
   c.save()
   c.setLineDash(H>=95?[3,3]:[2.3,1.7])
   camLine(c,[q,p],'#abdfffac',1)
   for(let j=0;j<4;j++)camLine(c,[q,fr[j]],'#75caffcc',H>=95?1.1:.8)
   camShape(c,fr,'#52abff1c',blue,H>=95?1.5:1)
   c.setLineDash([])
   camDot(c,q[0],q[1],H>=95?4:2.8,'#0b2439',blue,1.6)
   c.restore()
  }
  const cone=cones[n].map(relative)
 for(let j=0;j<4;j++){
  camShape(c,[p,cone[j],cone[(j+1)%4]],'#69efcc14')
  camLine(c,[p,cone[j]],'#7df6cd95',1.1)
 }
 camShape(c,cone,'#67ffda25',a,1.4)
 camLine(c,[cone[0],cone[1]],'#f7ca7d',2.1)
 const surfaces=[]
 const add=(corners,fill,edge='#071828')=>surfaces.push({corners,fill,edge,z:corners.reduce((s,q)=>s+q[2],0)/corners.length})
 function box(x,y,z,w,h,d,tints){
  const b=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>local(x+a*w/2,y+b*h/2,z+c*d/2))
  for(const [i,f] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]].entries())add(f.map(k=>b[k]),tints[i]||tints[0])
 }
 const metal=['#bdd4df','#5f8aa0','#f1faff','#435c72','#87adbf','#78a4b7']
 box(0,0,-6,26,15.5,9,metal);box(0,-9.3,-6,10,4,6,metal)
 box(10,0,-4,6,14,11,metal)
 box(-1,.3,-10.9,17,10,1,['#153341','#0b1a24','#86b7c4'])
 box(-1,.3,-11.6,14,7.4,.4,['#487982','#102b39'],a)
 const ring=(rad,z)=>Array.from({length:20},(_,i)=>local(rad*Math.cos(i*Math.PI/10),rad*Math.sin(i*Math.PI/10),z))
 function barrel(r,z,far,colors,cap){
  const back=ring(r,z),front=ring(r,far)
  for(let k=0;k<20;k++)add([back[k],back[(k+1)%20],front[(k+1)%20],front[k]],colors[Math.floor(k/5)],colors[Math.floor(k/5)])
  add(front,cap,'#09202d')
 }
 barrel(7.1,-1.7,8,['#345060','#152f40','#597888','#7babb4'],'#87b0b6')
 barrel(7.8,8,11.3,['#5aaf9f','#477f7c','#79dbbd','#a8fff0'],'#14383c')
 add(ring(5.4,11.7),'#185a64','#83e6d4');add(ring(3.1,12),'#081d30','#0d4f57')
 for(const face of surfaces.sort((u,v)=>v.z-u.z))camShape(c,face.corners,face.fill,face.edge,.75*size)
 c.restore();board.dataset.source=String(n)
}


const camCard=$('camCard'),camPair=$('camPair'),spaceCanvas=$('camSpace3')
let camPlanOnly=false
function moveDiagram(obj,j,n,detail,dry){
 const lens=optics(obj,j)
 camCard.hidden=true
 camCard.setAttribute('aria-expanded',String(!railPanel.hidden))
 camPair.hidden=!railPanel.hidden
 if(!camPair.hidden)camSpace(camPair,lens,n)
 if(!railPanel.hidden&&!camPlanOnly)camSpace(spaceCanvas,lens,n)
}
function refreshCamera(){
 moveDiagram(unit,shot(frame),source(frame),chapter(frame)%2===1,mode==='dry')
}
function openRig(){
 $('trajectory').click()
 if(!railPanel.hidden&&railPanel.getBoundingClientRect().top<0)railPanel.scrollIntoView({block:'nearest'})
}
for(const board of [camCard,camPair]){
 board.onclick=openRig
 board.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openRig()}
 }
}
function poseView(plan=false,reset=false){
 if(reset){orbitAz=-.72;orbitEl=.65}
 camPlanOnly=plan
 spaceCanvas.hidden=plan
 $('routeCurve').style.display=plan?'block':'none'
 $('spaceTip').textContent=plan?tx("上方为起始前方","Up is the initial forward axis"):tx("拖动旋转 · 双击复位","Drag to rotate · Double-click to reset")
 press('planTab',plan);press('spaceTab',!plan)
 refreshCamera()
}
$('planTab').onclick=()=>poseView(true)
$('spaceTab').onclick=()=>poseView(false,!camPlanOnly)
spaceCanvas.ondblclick=()=>poseView(false,true)
function dragRig(az,el){
 orbitAz=az;orbitEl=Math.max(-1.35,Math.min(1.49,el))
 refreshCamera()
}
spaceCanvas.onpointerdown=e=>{
 if(orbitTarget||e.button!==0)return
 spaceCanvas.setPointerCapture(e.pointerId)
 orbitTarget={x:e.clientX,y:e.clientY,az:orbitAz,el:orbitEl,id:e.pointerId}
}
spaceCanvas.onpointermove=e=>{
 const o=orbitTarget
 if(!o||o.id!==e.pointerId)return
 dragRig(o.az+(e.clientX-o.x)*.014,o.el+(e.clientY-o.y)*.014)
}
spaceCanvas.onlostpointercapture=spaceCanvas.onpointercancel=spaceCanvas.onpointerup=e=>{
 if(orbitTarget&&orbitTarget.id===e.pointerId)orbitTarget=null
}
spaceCanvas.onkeydown=e=>{
 const keys={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.12],ArrowDown:[0,-.12],Home:[0,0]}
 if(!Object.hasOwn(keys,e.key))return
 const [x,y]=keys[e.key]
 e.preventDefault();e.stopPropagation()
 if(e.key==='Home')poseView(false,true);else dragRig(orbitAz+x,orbitEl+y)
}
if('ResizeObserver' in window){
 const watchSpace=new ResizeObserver(refreshCamera)
 for(const board of [main,spaceCanvas,camPair])watchSpace.observe(board)
}
window.addEventListener('resize',refreshCamera)

$('rigLarge').onclick=()=>{
 const big=railPanel.classList.toggle('rigLarge')
 press('rigLarge',big)
 $('rigLarge').textContent=big?tx("缩小","Shrink"):tx("放大","Enlarge")
 $('rigLarge').title=big?tx("恢复示意图大小","Restore diagram size"):tx("放大相机示意图","Enlarge camera diagram")
 refreshCamera()
 if(railPanel.getBoundingClientRect().top<0)railPanel.scrollIntoView({block:'start'})
}

function sourceLink(s){return s+'?v=grid-3'}

if($('overview')){
 const link=$('overview'),dialog=$('watchMix'),film=$('mixVid'),file=link.getAttribute('href')
 const chapters=$('mixJumpers'),idxMax=N*162-1
 let tick=0,lastN=-1,requested=-1
 const frameNow=()=>Math.max(0,Math.min(idxMax,Math.floor(film.currentTime*24+.001)))
 function cue(){
  const n=requested>=0?requested:frameNow(),i=Math.floor(n/162),dry=n%162>=81,t=n%81+20
  return {n,i,dry,t,item:items[i],j:items[i].notes.pick}
 }
 function paintSummary(){
  const {n,i,dry,t,item,j}=cue()
  camSpace($('mixCam'),optics(item,j),t)
  if(lastN===n)return
  lastN=n
  const path=item.paths[j],amount=Math.sin(Math.PI*t/120)**2
  const dir=(x,neg,pos)=>x?(x<0?neg:pos)+' '+Math.abs(x*amount).toFixed(1)+'°':''
  $('mixScene').textContent=fmt(i+1)+'　'+item.title
  $('mixDetail').textContent=tx("镜头 ","Shot ")+fmt(j+1)+tx("　·　额外"," · Added ")+[dir(path.yaw,tx("左转","Left"),tx("右转","Right")),dir(path.pitch,tx("低头","Down"),tx("抬头","Up"))].filter(Boolean).join('　')
  const [photo,held]=photoFor(item,j,t)
  $('mixRef').textContent=tx("邻近有水实拍　","Nearby underwater photo · ")+photo+'　·　'+(held?tx("留出集","Held out"):tx("训练集","Train"))
  press('mixW',!dry);press('mixD',dry)
  for(const [k,b] of [...chapters.children].entries())b.setAttribute('aria-current',String(k===i))
 }
 function playhead(){
  paintSummary()
  if(dialog.open&&!film.paused&&!film.ended)tick=requestAnimationFrame(playhead)
 }
 let seekID=0,resumeAfter=false
 function applyCue(){
  if(requested<0||film.readyState<1||!dialog.open)return
  film.currentTime=(requested+.2)/24
  if(resumeAfter){
   resumeAfter=false
   film.play().catch(()=>{})
  }
 }
 function completeCue(){
  if(film.seeking||film.readyState<2)return
  if(requested>=0&&frameNow()!==requested&&film.paused)return
  requested=-1;paintSummary()
 }
 function seek(n){
  const task=++seekID
  requested=n
  applyCue();paintSummary()
  const checkCue=attempt=>{
   if(task!==seekID||requested<0||!dialog.open)return
   completeCue()
   if(requested<0)return
   if(attempt===2){
    film.pause();requested=-1;lastN=-1;paintSummary()
    $('mixDetail').textContent=tx("定位超时，请再点一次场景。","Seek timed out. Select the scene again.")
    return
   }
   resumeAfter=!film.paused||resumeAfter
   if(film.error){film.pause();film.src=file;film.load()}
   else if(!film.seeking&&film.readyState>=1)applyCue()
   setTimeout(()=>checkCue(attempt+1),attempt?14000:7500)
  }
  setTimeout(()=>checkCue(0),3400)
 }
 if('ResizeObserver' in window)new ResizeObserver(()=>{if(dialog.open)paintSummary()}).observe(film)
 for(const [i,row] of items.entries()){
  const button=document.createElement('button')
  button.textContent=row.title
  button.title=tx("跳至 ","Jump to ")+row.title+' · '+(i*6.75).toFixed(2)+tx(" 秒"," s")
  button.onclick=()=>seek(i*162)
  chapters.appendChild(button)
 }
 link.removeAttribute('target')
 link.setAttribute('aria-haspopup','dialog')
 link.setAttribute('aria-controls','watchMix')
 $('saveMix').href=file;$('saveMix').download=decodeURIComponent(new URL(file,document.baseURI).pathname.split('/').at(-1))
 link.onclick=e=>{
  e.preventDefault()
  endTours();stop()
  if(dialog.open)return
  dialog.showModal();dialog.scrollTop=0
  if(!film.hasAttribute('src')){film.src=file;film.load()}
  else if(film.ended)seek(0)
  film.muted=true;film.playbackRate=main.playbackRate
  paintSummary()
  film.play().then(()=>{if(!dialog.open)film.pause()}).catch(()=>{})
 }
 film.addEventListener('loadedmetadata',applyCue)
 film.addEventListener('seeked',completeCue)
 for(const ev of ['timeupdate','loadeddata','pause','ended'])film.addEventListener(ev,paintSummary)
 film.addEventListener('playing',()=>{cancelAnimationFrame(tick);playhead()})
 film.addEventListener('error',()=>{$('mixDetail').textContent=tx("未能播放，请保存 MP4 后查看。","Could not play the video. Try saving the MP4.")})
 dialog.addEventListener('close',()=>{film.pause();seekID++;resumeAfter=false;requested=-1;cancelAnimationFrame(tick)})
 $('exitMix').onclick=()=>{film.pause();dialog.close()}
 for(const [name,m] of [['mixD',81],['mixW',0]])$(name).onclick=()=>{
  const {i,t}=cue()
  seek(i*162+m+t-20)
 }
 $('mixJump').onclick=()=>{
  film.pause()
  const {i,dry,t,j}=cue()
  dialog.close()
  viewTo('grid')
  switchTo(i,dry?'dry':'wet',j*202+t,false)
  $('work').scrollIntoView({block:'nearest'})
 }
}

function textError(value){failed=true;playing=false;main.pause();cancelTicks();status=value;$('notice').textContent=value;controls()}
function controls(){
 const trigger=$('play')
 if(trigger.dataset.flag!==String(playing)){
  trigger.dataset.flag=String(playing);trigger.innerHTML=playing?pauseIcon:playIcon
  trigger.setAttribute('aria-label',playing?tx("暂停","Pause"):tx("播放","Play"))
  $('playTop').innerHTML=trigger.innerHTML
  $('playTop').setAttribute('aria-label',playing?tx("暂停当前场景","Pause this scene"):tx("播放当前场景","Play this scene"))
 }
 press('repeat',loop!==-1);press('tour',remaining>0)
 for(const k of ['grid','duo','still'])press(k,view===k)
 for(const k of ['dry','wet'])press(k,k===mode)
 markRef()
 $('hint').innerHTML=(view==='grid'?tx("<span id=\"mark\">点选实拍或模型</span> 与 CoDSplat 并排放大","<span id=\"mark\">Select a photo or method</span> vs. CoDSplat"):selection===7?tx("左侧为有水实拍，按机位跳切","The left tile cuts between real underwater photos"):view==='duo'?tx("左右两格取自同一帧","Both tiles show the same frame"):tx("上下两排为同一机位","Both rows share a pose"))+(mode==='dry'||view==='still'?tx("　·　3DGS 仅作 RGB 参照"," · 3DGS is an RGB reference"):'')
}
let railMemo=null
const railPanel=$('routePanel')
const railX=i=>30+i*2.5
const railY=angle=>43-angle*2.125
const railNames=['atA','atM','atB']
function loadRail(j){
 const info=unit.paths[j]
 const bytes=Uint8Array.from(atob(unit.rail[j]),c=>c.charCodeAt(0))
 const packed=new DataView(bytes.buffer)
 const rows=Array.from({length:121},(_,i)=>[packed.getInt16(i*6),packed.getInt16(i*6+2),packed.getInt16(i*6+4)/100])
 const optical=optics(unit,j)
 const refs=optical.captures.map(r=>[r.center[0]*12000,r.center[2]*12000,Math.atan2(r.R[2],r.R[8])*180/Math.PI])
 const all=rows.concat(refs)
 let xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
 const scale=Math.min(266/Math.max(1,x1-x0),60/Math.max(1,z1-z0))
 const f=x=>Number(x.toFixed(2))
 const plot=([x,z,a])=>[f(170+scale*(x-.5*(x0+x1))),f(60-scale*(z-.5*(z0+z1))),a]
 const points=rows.map(plot),real=refs.map(plot)
 const coords=points.map(p=>p[0]+' '+p[1])
 const path='M'+coords.join(' L')
 const begin=points[0],end=points[120],mid=points[60]
 const ring=(v,color,r=4)=>'<circle cx="'+v[0]+'" cy="'+v[1]+'" r="'+r+'" stroke-width="1.5" stroke="'+color+'" fill="#0b1a24"/>'
 const line=(x1,y1,x2,y2,color,dash)=>'<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="1.1" stroke-dasharray="'+dash+'"/>'
 let board=[0,1,2,3,4].map(i=>line(38+66*i,6,38+66*i,99,'#203743','2 4')).join('')
 board+=[0,1,2,3].map(i=>line(27,12+27*i,313,12+27*i,'#203743','2 4')).join('')
 board+=line(begin[0],begin[1],end[0],end[1],'#758c9a','3 4')
 board+='<path d="'+path+'" fill="none" stroke="#497281" stroke-width="2.5" stroke-linecap="round"/>'
 board+=ring(mid,'#ffd490',3)+ring(begin,'#c8d6dd')+(info.start===info.end?'':ring(end,'#c8d6dd'))
 $('railBase').innerHTML=board
 const wave=(deg,color,dash)=>'<path d="M'+points.map((p,i)=>railX(i)+' '+f(railY(deg*Math.sin(Math.PI*i/120)**2))).join(' L')+'" stroke="'+color+'" stroke-width="2.1" fill="none" stroke-dasharray="'+dash+'"/>'
 const label=(x,y,txt,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="#9eb6c5" font-size="11" text-anchor="'+anchor+'">'+txt+'</text>'
 let axis=[0,30,60,90,120].map(i=>line(railX(i),5,railX(i),81,'#233b4c','2 3')+label(railX(i),101,String(i))).join('')
 axis+=[-16,0,16].map(v=>line(30,railY(v),330,railY(v),v?'#294352':'#536e7e',v?'3 4':'0')+label(23,railY(v)+4,(v>0?'+':'')+v+'°','end')).join('')
 axis+=wave(info.yaw,'#94dafa','0')
 if(info.pitch)axis+=wave(info.pitch,'#ffd490','5 3')
 railPanel.querySelector('.legendPitch').hidden=$('upDot').hidden=!info.pitch
 $('upDot').style.display=info.pitch?'':'none'
 $('railAngle').innerHTML=axis
 $('motionKey').textContent=tx("镜头 ","Shot ")+fmt(j+1)+'　·　'+(info.start===info.end?tx("移出后返回原机位","Round trip"):tx("在两个原机位之间移动","Between two photographed poses"))
 $('routeIDs').textContent=info.start+'  →  '+info.end
 railMemo={j,points,coords,unit,real,refIndex:optical.poses}
}
function paintRail(j,t,w){
 if(railPanel.hidden)return
 if(!railMemo||railMemo.unit!==unit||railMemo.j!==j)loadRail(j)
 const [x,y,a]=railMemo.points[t],info=unit.paths[j],offset=railX(t)
 $('railPoint').setAttribute('transform','translate('+x+' '+y+') rotate('+a+')')
 const [px,py,pa]=railMemo.real[railMemo.refIndex[t]]
 $('photoPoint').style.display=isAnchor(t)?'none':''
 $('photoPoint').setAttribute('transform','translate('+px+' '+py+') rotate('+pa+')')
 $('railPast').setAttribute('d','M'+railMemo.coords.slice(0,t+1).join(' L'))
 $('railTip').setAttribute('d','M'+offset+' 4V83')
 for(let [id,v] of [['yawDot',info.yaw],['upDot',info.pitch]]){
  $(id).setAttribute('cx',offset);$(id).setAttribute('cy',railY(v*w))
 }
 $('routeNow').textContent=$('offset').textContent
 $('railSeek').value=t
 $('railSeek').setAttribute('aria-valuetext',tx("镜内第 ","Frame ")+t+tx(" 帧，",", ")+$('routeNow').textContent)
 for(let [k,id] of railNames.entries())$(id).setAttribute('aria-current',String(t===k*60))
}
$('trajectory').onclick=()=>{
 railPanel.hidden=!railPanel.hidden
 $('trajectory').setAttribute('aria-expanded',String(!railPanel.hidden))
 show(frame,true)
 if(!railPanel.hidden&&deck.getBoundingClientRect().bottom>innerHeight&&deck.offsetHeight+railPanel.offsetHeight+35<=innerHeight){
  deck.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
}
for(let [k,id] of railNames.entries())$(id).onclick=()=>{endTours();jump(shot(frame)*202+k*60)}
$('railSeek').oninput=e=>{
 const t=Number(e.target.value)
 endTours();jump(shot(frame)*202+t+(chapter(frame)%2&&t>=20&&t<=100?101:0))
}

function show(n,force=false){
 n=clamp(n);let phase=chapter(n),i=shot(n)
 frame=n
 const route=unit.paths[i],t=source(n),w=Math.sin(Math.PI*t/120)**2
 const angle=x=>{let b=Math.abs(x*w);return b<.05&&b>0?'＜0.1°':b.toFixed(1)+'°'}
 const dir=(x,h)=>x?(x>0?h[1]:h[0])+angle(x):''
 $('offset').textContent=t===0||t===120?tx("原始机位 · 额外转角 0°","Original pose · no added turn"):tx("新视角 · 额外","Novel view · added ")+[dir(route.yaw,[tx("左转 ","left "),tx("右转 ","right ")]),dir(route.pitch,[tx("低头 ","down "),tx("抬头 ","up ")])].filter(Boolean).join('　')
 paintRail(i,t,w)
 moveDiagram(unit,i,t,phase%2===1,mode==='dry')
 photoText(i,t,phase%2===1)
 if(force||lastPhase!==phase){
  lastPhase=phase
  $('match').textContent=phase%2?tx("同帧看全幅","Full frame"):tx("同帧看局部","See crop")
  for(const [p,b] of [...cuts.children].entries())b.setAttribute('aria-current',String(p===phase))
  for(const [p,a] of [...notes.children].entries())a.setAttribute('aria-current',String(p===i))
  let t=unit.shots[i]
  $('where').innerHTML=tx("<strong>镜头 ","<strong>Shot ")+fmt(i+1)+'　'+t.motion+'</strong>　'+position(n).focus+'　·　'+(phase%2?(view==='still'&&unit.overlap[i]?tx("局部回放 · 两版共有区域","Crop · shared area"):tx("局部回放","Crop")):tx("全幅","Full view"))
 }
 $('seek').value=n;$('seek').style.setProperty('--progress',100*n/403+'%')
 $('clock').textContent=second(n)+' / 16.83 s'
 $('frames').textContent=tx("镜内 ","Frame ")+String(source(n)).padStart(3,'0')+' / 120'
 $('seek').setAttribute('aria-valuetext',tx("镜头 ","Shot ")+(i+1)+'，'+(phase%2?tx("局部回放","Crop"):tx("全幅","Full view"))+tx("，第 ",", frame ")+source(n)+tx(" 帧"," "))
 $('match').disabled=source(n)<20||source(n)>100
 $('prev').disabled=n===0;$('next').disabled=n===403
}
function labelPair(){
 $('gtBar').dataset.frame=''
 $('choose').innerHTML=refChoices.map(i=>'<option value="'+i+'">'+keyLabel(i)+'</option>').join('')
 $('choose').value=selection
 for(let i=0;i<4;i++){
  let m=view==='still'?(i<2?'wet':'dry'):mode
  $('label'+i).innerHTML=(view==='still'?'<small style="color:var(--'+m+')">'+titles[m]+'</small>':'')+sourceName(m,i%2?6:selection)
 }
 if(selection===7&&view!=='grid')photoText(shot(frame),source(frame),chapter(frame)%2===1)
 $('pairHint').textContent=view==='still'?tx("方向键逐帧　·　播放返回并排对照","Arrow keys to step · Play for side by side"):tx("点画面返回七模型同屏","Click the image to return to the grid")
}
function viewState(){
 let z=view!=='grid',f=view==='still'
 deck.classList.toggle('zoomed',z);deck.classList.toggle('frozen',f)
 $('models').hidden=cmp.hidden=!z
 $('u2').hidden=$('u3').hidden=!f
 labelPair();controls()
}
function renderScene(){
 let w=unit.width,h=unit.height
 document.documentElement.dataset.mode=mode
 $('title').textContent=unit.title
 document.title=unit.title+tx(" · 新视角偏移 · "," · Novel views · ")+titles[mode]+' | CoDSplat'
 for(let i=0;i<N;i++)nav.children[i].setAttribute('aria-current',String(i===index))
 for(let m of ['wet','dry'])$(urls[m]).href=sourceLink(unit[m])
 $('open').href=sourceLink(unit[mode])
 deck.style.aspectRatio=w+' / '+h
 cuts.replaceChildren();notes.replaceChildren()
 for(let j=0;j<2;j++){
  let sh=unit.shots[j],p=sh[mode],n0=202*j,cue=n0+p.cue,guide=unit.notes[mode][j]
  for(let b=0;b<2;b++){
   let link=document.createElement('button'),start=n0+121*b
   link.innerHTML='<span class="num">'+fmt(j+1)+'</span>'+(b?tx("局部回放","Crop"):tx("全幅 · ","Full · ")+sh.motion)
   link.title=second(start)+tx(" 秒　"," s ")+p.focus
   link.onclick=()=>{endTours();jump(start,true)}
   cuts.append(link)
  }
  const card=document.createElement('article')
  card.innerHTML='<h3><span class="k">'+fmt(j+1)+'</span>'+p.focus+'</h3><p>'+guide[1]+'</p><div class="row"><button>'+tx("全幅定帧 ","Full frame ")+second(cue)+' s</button><button>'+tx("局部定帧","Crop frame")+'</button><button>'+tx("回放局部","Replay crop")+'</button></div>'
  const [hold,detail,zoom]=card.querySelectorAll('button')
  function inspect(n,run=false){
   endTours()
   refreshSeries(j)
   jump(n,run)
  }
  hold.onclick=()=>inspect(cue)
  detail.onclick=()=>inspect(cue+101)
  zoom.onclick=()=>inspect(n0+121,true)
  notes.append(card)
 }
 $('record').textContent=unit.title+tx(" 检查了 "," · ")+unit.search+tx(" 条候选路线。"," paths considered. ")+unit.paths.map((a,i)=>tx("镜头 ","Shot ")+fmt(i+1)+'　'+a.start+' → '+a.end+tx("，相对偏航 ",", yaw ")+a.yaw+tx("°，俯仰 ","°, pitch ")+a.pitch+'°。').join(' ')
 for(let a of canvases){
  if(a.width!==unit.regions[0][2]||a.height!==unit.regions[0][3]){
   a.width=unit.regions[0][2];a.height=unit.regions[0][3]
  }
 }
 viewState()
}
function paint(){
 if(view==='grid'||S.get(main).target>=0)return
 if(view==='still'&&(S.get(other).target>=0||frameAt(main)!==frame||frameAt(other)!==frame))return
 let a=view==='still'&&mode==='dry'?other:main,b=mode==='wet'?other:main
 for(let i=0;i<(view==='still'?4:2);i++){
  let k=i%2?6:selection,v=i<2?a:b
  const [x,y,w,h]=refRegion(unit,k)
  if(v.readyState<2||v.seeking||v.videoWidth!==unit.width)return
  const align=view==='still'&&chapter(frame)%2&&unit.overlap[shot(frame)]
  if(align){
   const [l,t,r,s]=align.coeff[i<2?0:1]
   ctx[i].drawImage(v,x+l*w,y+t*h,r*w,s*h,0,0,w,h)
  }else ctx[i].drawImage(v,x,y,w,h,0,0,w,h)
 }
}
function viewTo(key){
 if(view===key)return
 capture()
 const held=key==='still',was=playing
 if(held)endTours()
 view=key;viewState()
 if(held||S.get(main).target>=0||main.seeking)jump(frame,held?false:was)
 else{ $('notice').textContent=failed?status:'';show(frame,true);paint() }
}
function endTours(){loop=-1;remaining=0;controls()}
function capture(){
 if(S.get(main).target<0&&main.readyState>=2&&!main.seeking&&!failed){show(frameAt(main));paint()}
}
function cancelTicks(){
 cancelAnimationFrame(runningTick)
 if(videoTick&&main.cancelVideoFrameCallback)main.cancelVideoFrameCallback(videoTick)
 clearInterval(guardTick)
 runningTick=videoTick=guardTick=0
}
function stop(){playing=false;main.pause();cancelTicks();capture();controls()}
function advance(){
 if(remaining>1){
  const next=(index+1)%N;remaining--
  switchTo(next,mode,items[next].notes.pick*202+121,true,true)
 }else{
  const end=(unit.notes.pick+1)*202-1
  endTours();jump(end,false)
 }
}
function track(){
 if(!playing||S.get(main).target>=0||failed||main.seeking)return
 const n=frameAt(main)
 if(loop!==-1&&n>=ranges[loop+1]){jump(ranges[loop],true);return}
 if(remaining>0&&n>=202*(unit.notes.pick+1)){advance();return}
 if(frame!==n){show(n);paint()}
}
function tick(){
 if(!playing)return
 track()
 if(playing&&!main.paused){cancelAnimationFrame(runningTick);runningTick=requestAnimationFrame(tick)}
}
function beginTicks(){
 cancelTicks()
 const id=S.get(main).request
 if(!playing||failed||S.get(main).target>=0)return
 function newFrame(){
  if(!playing||main.paused||id!==S.get(main).request)return
  const before=frame
  track()
  if(!playing||main.paused||id!==S.get(main).request)return
  if(view==='duo'&&frame===before)paint()
  videoTick=main.requestVideoFrameCallback(newFrame)
 }
 if(main.requestVideoFrameCallback)videoTick=main.requestVideoFrameCallback(newFrame)
 else tick()
 guardTick=setInterval(()=>{if(playing&&!main.paused&&id===S.get(main).request)track()},22)
}
function start(){
 if(failed||!playing||view==='still')return
 const st=S.get(main),id=st.request
 main.playbackRate=Number($('speed').value)
 main.play().then(()=>{if(st.request===id&&playing)beginTicks()}).catch(err=>{
  if(st.request===id&&err.name!=='AbortError'&&playing){stop();$('notice').textContent=tx("请按播放键继续","Press play to continue")}
 })
}
function displayed(v){
 const st=S.get(v)
 if(st.target<0)return true
 if(st.deferred||!st.ready||v.readyState<2||v.seeking||v.videoWidth!==unit.width||v.videoHeight!==unit.height)return false
 if(frameAt(v)!==st.target){
  if(Math.abs(v.currentTime-(st.target+.2)/24)>.001)v.currentTime=(st.target+.2)/24
  return false
 }
 return true
}
function check(){
 if(failed||S.get(main).target===-1)return
 if(!displayed(main)||(view==='still'&&!displayed(other)))return
 S.get(main).target=-1;S.get(other).target=-1
 $('notice').textContent=''
 paint();controls()
 if(playing)start()
}
function request(v,name,n,delaySeek=false){
 const st=S.get(v),token=++st.request
 st.target=n;st.deferred=false
 const outstanding=()=>st.request===token&&st.target===n&&!failed
 const reload=()=>{
  st.deferred=false;st.ready=false
  v.pause();v.src=sourceLink(name);v.muted=true;v.load()
 }
 const seekNow=()=>{
  if(!outstanding())return
  st.deferred=false
  if(st.ready&&v.readyState>=1)v.currentTime=(n+.2)/24
 }
 if(st.name!==name){st.name=name;reload()}
 else if(delaySeek){st.deferred=true;setTimeout(seekNow,16)}
 else seekNow()
 function verifySeek(attempt){
  if(!outstanding())return
  check()
  if(!outstanding()||displayed(v))return
  if(attempt<2){
   if(v.error)reload()
   else if(!v.seeking&&v.readyState>=2)seekNow()
   setTimeout(()=>verifySeek(attempt+1),attempt===0?8000:16000)
  }else textError(tx("这一帧读取超时。请按播放键重试，或直接打开 MP4。","Frame timed out. Press play to retry or open the MP4."))
 }
 setTimeout(()=>verifySeek(0),3500)
}
for(const v of files){
 const st=S.get(v)
 v.onloadedmetadata=()=>{
  st.ready=true
  if(st.target>=0)v.currentTime=(st.target+.2)/24
 }
 v.onloadeddata=check;v.onseeked=check;v.oncanplay=check
 v.onerror=()=>{if(v.error&&(v===main||view==='still'))textError(tx("无法载入 ","Unable to load ")+st.name+tx("，请按播放键重试或直接打开 MP4。",". Press play to retry or open the MP4."))}
}
main.addEventListener('timeupdate',track)
main.onpause=()=>{if(document.hidden&&playing&&main.paused&&!main.ended&&S.get(main).target<0)stop()}
main.onended=()=>{
 if(S.get(main).target>=0||!playing)return
 if(loop>=0)jump(ranges[loop],true)
 else if(remaining>0)advance()
 else{stop();show(403);paint()}
}
function jump(n,run=false){
 n=clamp(n)
 if(view==='still'&&run){view='duo';viewState()}
 const moving=playing&&!main.paused
 cancelTicks()
 playing=run;main.pause()
 show(n,true);controls()
 if(failed){for(let a of files)S.get(a).name='';failed=false}
 const change=S.get(main).name!==unit[mode]
 if(change||view==='still')$('notice').textContent=change?tx("正在读取 ","Loading ")+unit.title+'…':tx("正在对齐两版画面…","Aligning both versions…")
 request(main,unit[mode],n,moving)
 if(view==='still')request(other,unit[flip(mode)],n)
 else S.get(other).target=-1
 check()
}
function switchTo(k,m,n,run=false,keep=false){
 if(!keep)endTours()
 const changed=k!==index
 index=k;unit=items[index];mode=m
 if(view==='grid'||(changed&&selection!==7))selection=unit.notes[mode][shot(n)][0]
 renderScene();jump(n,run)
 if(tray.open&&(sampleScene!==unit||sampleMode!==mode))refreshSeries(shot(n))
}
function toggle(){
 if(playing){stop();return}
 if(frame===403||(loop>=0&&frame>=ranges[loop+1]-1&&S.get(main).target<0)){
  jump(loop>=0?ranges[loop]:0,true);return
 }
 if(view==='still'||failed){jump(frame,true);return}
 playing=true;controls()
 if(S.get(main).target===-1){$('notice').textContent='';start()}
}
function step(d){
 endTours()
 capture()
 jump(frame+d)
}
function changeMode(m){
 if(mode===m)return
 capture()
 const run=playing
 switchTo(index,m,frame,run,true)
}
function selectScene(k){
 if(k<0||k>=N)return
 switchTo(k,mode,0,playing)
}

function matchFrame(){
 if(source(frame)<20||source(frame)>100)return
 const run=playing
 endTours()
 jump(frame+(chapter(frame)%2?-101:101),run)
}
$('match').onclick=matchFrame
const tray=$('series'),strip=$('threes'),stripStatus=$('seriesStatus'),compareMenu=$('against')
let arcMode=null
let sampleTake=0,sampleModel=0,sampleScene=null,sampleMode=null,serial=0,loader
function disposeSeries(){
 serial++
 const old=loader
 if(old){
  old.onseeked=old.onerror=old.onloadedmetadata=old.oncanplay=null
  old.pause();old.removeAttribute('src');old.load();old.remove()
  loader=null
 }
}
function refreshSeries(j=shot(frame),k=view==='grid'?unit.notes[mode][j][0]:selection){
 if(!tray.open)return
 sampleTake=j;sampleModel=k;sampleScene=unit;sampleMode=mode
 disposeSeries()
 const arc=arcMode===null?chapter(frame)%2===0:arcMode
 const id=serial,sc=unit,m=mode,offset=j*202+(arc?0:101),at=sc.shots[j][m].cue,route=sc.paths[j]
 // Early focus points can be less than one second into the 20–100 crop.
 const stepFrames=Math.min(24,at-20,100-at)
 const gap=Number((stepFrames/24).toFixed(2))
 const positions=arc?[0,60,120]:[at-stepFrames,at,at+stepFrames]
 const labelTurn=[(route.yaw<0?tx("左转 ","left "):tx("右转 ","right "))+Math.abs(route.yaw)+'°',route.pitch?(route.pitch<0?tx("低头 ","down "):tx("抬头 ","up "))+Math.abs(route.pitch)+'°':''].filter(Boolean).join('、')
 press('compareArc',arc);press('compareDetail',!arc)
 $('seriesTip').textContent=k===7?tx("上排为有水实拍，仅全幅首尾与渲染机位重合。下排为 CoDSplat。","The underwater photo is above CoDSplat. Only the endpoints have a matching pose."):arc?tx("全幅渲染　·　中间一帧额外","Full view · added turn at peak ")+labelTurn+tx("。点图查看。",". Click a frame to inspect."):tx("上排为对照模型，下排为 CoDSplat。点图回到对应的局部回放。","Reference above, CoDSplat below. Click a frame to jump to the crop.")
 strip.replaceChildren()
 stripStatus.textContent=arc?tx("正在读取起点、最大摆幅和终点…","Loading the start, peak and end…"):tx("正在读取局部回放…","Loading crops…")
 $('seriesContext').textContent=sc.title+' · '+titles[m]+' · '+(arc?route.start+' → '+route.end:sc.shots[j][m].focus)
 press('take0',!j);press('take1',!!j)
 compareMenu.innerHTML=refChoices.map(i=>'<option value="'+i+'">'+sourceName(m,i)+'</option>').join('')
 compareMenu.value=k
 function readFrames(attempt){
  if(!tray.open||serial!==id)return
  let step=0
  const buffer=document.createDocumentFragment()
  const video=document.createElement('video')
  loader=video
  video.playsInline=true;video.muted=true;video.preload='auto'
  $('seriesSource').replaceChildren(video)
  const active=()=>tray.open&&serial===id&&loader===video
  function reset(){
   video.onseeked=video.onerror=video.onloadedmetadata=video.oncanplay=null
   video.pause();video.removeAttribute('src');video.load();video.remove()
   if(loader===video)loader=null
  }
  const retry=()=>{
   if(!active())return
   reset()
   if(!attempt)readFrames(1)
   else stripStatus.textContent=tx("三帧对照读取失败。可以重新展开，或从上方局部回放逐帧查看。","Could not load the three frames. Reopen this section or step through the crop above.")
  }
  function seekSample(){
   if(!active())return
   const want=offset+positions[step]
   video.currentTime=(want+.25)/24
   setTimeout(()=>{if(active()&&offset+positions[step]===want)retry()},attempt?14000:8000)
  }
  function sample(){
   if(!active()||video.seeking||video.readyState<2)return
   const src=positions[step],n=offset+src
   if(frameAt(video)!==n||video.videoWidth!==sc.width||video.videoHeight!==sc.height)return
   const col=document.createElement('button'),top=document.createElement('b')
   col.dataset.frame=n
   top.textContent=(arc?[tx("起点机位","Start"),tx("新视角 · 最大摆幅","Peak turn"),route.start===route.end?tx("回到起点","Return"):tx("终点机位","End")]:[tx("前 "+gap+" 秒","−"+gap+" s"),tx("观察帧","Focus"),tx("后 "+gap+" 秒","+"+gap+" s")])[step]+'　·　'+second(n)+' s'
   col.title=tx("在","In ")+(arc?tx("全幅","Full view"):tx("局部回放","Crop"))+tx("中并排查看第 "," compare frame ")+src+tx(" 帧"," ")
   col.append(top)
   for(const method of [k,6]){
    const box=document.createElement('figure'),name=document.createElement('figcaption'),cv=document.createElement('canvas')
    const [x,y,w,h]=refRegion(sc,method)
    cv.width=w;cv.height=h;cv.getContext('2d',{alpha:false}).drawImage(video,x,y,w,h,0,0,w,h)
    name.textContent=method===7?photoName(m,src)+' · '+photoFor(sc,j,src)[0]:sourceName(m,method)
    box.append(name,cv);col.append(box)
   }
   col.onclick=()=>{
    if(sc!==unit||mode!==m||serial!==id)return
    endTours();selection=k;view='duo';viewState();jump(n,false)
    $('work').scrollIntoView({block:'start'})
   }
   buffer.append(col)
   if(++step<3){setTimeout(seekSample,15);return}
   reset();stripStatus.textContent='';strip.replaceChildren(buffer)
  }
  video.onerror=retry;video.onloadedmetadata=seekSample
  video.onseeked=video.oncanplay=sample
  video.src=sourceLink(sc[m]);video.load()
  setTimeout(()=>{if(active()&&video.readyState<1)retry()},attempt?15000:9000)
 }
 readFrames(0)
}
tray.ontoggle=()=>{
 if(tray.open){if(playing){endTours();stop()}refreshSeries()}
 else{disposeSeries();strip.replaceChildren();$('seriesContext').textContent='';stripStatus.textContent=''}
}
for(const [id,value] of [['compareArc',true],['compareDetail',false]])$(id).onclick=()=>{
 arcMode=value
 refreshSeries(sampleTake,sampleModel)
}
for(const j of [0,1])$('take'+j).onclick=()=>refreshSeries(j,sampleModel===7?7:unit.notes[mode][j][0])
compareMenu.onchange=e=>refreshSeries(sampleTake,Number(e.target.value))
$('play').onclick=toggle
$('playTop').onclick=()=>{
 const starting=!playing
 toggle()
 if(starting){
  const box=$('work'), focus=box.offsetHeight+20<=innerHeight?box:deck
  focus.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('wet').onclick=()=>changeMode('wet');$('dry').onclick=()=>changeMode('dry')
for(const k of ['grid','duo','still'])$(k).onclick=()=>{
 if(k==='duo'&&selection===7){pickReference(unit.notes[mode][shot(frame)][0]);return}
 if(view==='grid'&&k!=='grid')selection=unit.notes[mode][shot(frame)][0]
 viewTo(k)
}
$('seek').oninput=e=>{endTours();jump(Number(e.target.value))}
$('speed').onchange=()=>{main.playbackRate=Number($('speed').value)}
$('choose').onchange=e=>{selection=Number(e.target.value);refreshSeries(shot(frame),selection);labelPair();controls();if(S.get(main).target<0)paint()}
$('repeat').onclick=()=>{
 if(loop>=0){loop=-1;controls();return}
 loop=chapter(frame);remaining=0
 jump(ranges[loop],true)
}
$('tour').onclick=()=>{
 if(remaining){endTours();stop();return}
 view='grid';remaining=N;loop=-1
 switchTo(index,mode,unit.notes.pick*202+121,true,true)
}
cmp.onclick=()=>viewTo('grid')
main.onclick=e=>{
 const r=main.getBoundingClientRect(),scale=Math.min(r.width/unit.width,r.height/unit.height)
 const x=(e.clientX-r.left-(r.width-unit.width*scale)/2)/scale
 const y=(e.clientY-r.top-(r.height-unit.height*scale)/2)/scale
 const id=unit.regions.findIndex(([l,t,w,h])=>x>=l&&x<l+w&&y>=t-44*unit.width/1920&&y<t+h)
 if(id<0){
  const [l,t,w,h]=refRegion(unit,7)
  if(x>=l&&x<l+w&&y>=t-44*unit.width/1920&&y<t+h)pickReference(7)
  else toggle()
  return
 }
 selection=id===6?unit.notes[mode][shot(frame)][0]:id
 viewTo('duo')
}
async function fullscreen(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   await (document.exitFullscreen||document.webkitExitFullscreen).call(document);return
  }
  const a=$('work')
  if(a.requestFullscreen||a.webkitRequestFullscreen){await(a.requestFullscreen||a.webkitRequestFullscreen).call(a)}
  else if(view==='grid'&&main.webkitEnterFullscreen)main.webkitEnterFullscreen()
  else document.body.classList.toggle('theater')
 }catch(e){document.body.classList.toggle('theater')}
}
$('full').onclick=fullscreen
document.addEventListener('keydown',e=>{
 if($('watchMix')?.open||$('copyPanel').open)return
 if((e.target.id==='railSeek'&&e.key.startsWith('Arrow'))||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return
 if(e.target.tagName==='SUMMARY'&&['Enter',' '].includes(e.key))return
 if(e.target.tagName==='BUTTON'&&e.key===' '&&e.target.matches(':focus-visible'))return
 let k=e.key.toLowerCase()
 if(k===' ')toggle()
 else if(k==='arrowleft')step(-1)
 else if(k==='arrowright')step(1)
 else if(k==='g')togglePhotos()
 else if(k==='w')changeMode(flip(mode))
 else if(k==='r')matchFrame()
 else if(k==='f')fullscreen()
 else if(k==='escape'){document.body.classList.remove('theater');viewTo('grid')}
 else if(/^[1-8]$/.test(k))selectScene(Number(k)-1)
 else return
 e.preventDefault()
})
for(const [i,card] of items.entries()){
 const el=document.createElement('button')
 el.innerHTML='<img alt="" src="images/'+fmt(i+1)+'.webp?v=grid-3"><span class="num">'+fmt(i+1)+'</span><strong>'+card.title+'</strong>'
 el.title=(i<4?'SeaThru-NeRF':'IHUS')+'　/　'+card.title+tx("　·　按 "," · Press ")+(i+1)+tx(" 切换"," to switch")
 el.setAttribute('aria-label',fmt(i+1)+' '+card.title+'，'+(i<4?'SeaThru-NeRF':'IHUS'))
 el.setAttribute('aria-keyshortcuts',String(i+1))
 el.onclick=()=>selectScene(i);nav.append(el)
}
const total=items.reduce((n,a)=>n+a.bytes,0)+Number($('overview')?.dataset.bytes||0)
$('headline').textContent=fmt(N)+tx(" 个场景　/　07 个模型　/　24 FPS"," scenes / 07 methods / 24 FPS")
$('selection').innerHTML=tx("<strong>视角选择</strong>　从八个场景的 99 个留出机位中选取起点和终点，共检查 1496 条候选轨迹。先用六种高斯方法预览 616 条候选轨迹，另用 WaterSplatting 和 CoDSplat 的有水渲染预览 880 条轨迹。选片时特别关注 WaterSplatting 出现拉丝、遮挡或局部细节缺失，而 CoDSplat 相对稳定的片段。对入选的 16 条轨迹，七种方法均按同一相机路径逐帧渲染，先播放全幅，再用相同范围回放局部。这些定向选取的案例不能代表全部视角的表现。","<strong>Selection</strong> The endpoints come from 99 held-out poses across eight scenes. We screened 1496 paths in total. We previewed 616 paths with six Gaussian methods and 880 additional paths with underwater renders from WaterSplatting and CoDSplat. We looked for cases where WaterSplatting showed streaks, occlusions or missing detail while CoDSplat remained relatively stable. All seven methods rendered every frame on each of the 16 selected paths. Each full view is followed by the same crop across methods. This targeted selection cannot establish an overall ranking.")
$('footerMeta').textContent=(items[0].width===1920?tx("轻量预览","Web preview"):tx("高清母版","Full resolution"))+'　·　'+items[0].width+' px　·　'+(N*2)+tx(" 条分场景视频"," scene videos")+($('overview')?tx(" + 总览"," + overview"):'')+'　·　'+(total/1e6).toFixed(1)+' MB'
const params = new URLSearchParams(location.hash.slice(1))
// A shared replay stays on the seven-method grid. Ordinary frame links stay paused.
function openReplay(params, sameTab = false) {
 const match = items.findIndex(scene => scene.key === params.get('scene'))
 const gridLink = match >= 0 && !params.has('view') && !params.has('strip') && !params.has('track')
 // A new grid link can open in the same tab. Leave guide anchors alone.
 if (sameTab) {
  if (!gridLink) return
  view = 'grid'
  endTours()
 }
 const initial = Math.max(0, match)
 const at = Number(params.get('f') || 0)
 const playMode = gridLink ? params.get('play') : null
 const loopLink = playMode === 'loop'
 const tourLink = playMode === 'tour'
 const firstFrame = tourLink ? items[initial].notes.pick * 202 + 121 : (Number.isFinite(at) ? clamp(at) : 0)
 if (loopLink) loop = chapter(firstFrame)
 if (tourLink) remaining = N
 const replay = loopLink || tourLink
 const autoplay = replay && !matchMedia('(prefers-reduced-motion: reduce)').matches
 switchTo(initial, params.get('mode') === 'dry' ? 'dry' : 'wet', firstFrame, autoplay, replay)
 if (replay) requestAnimationFrame(() => {
  const box = $('work')
  const focus = box.offsetHeight + 20 <= innerHeight ? box : deck
  focus.scrollIntoView({block:'nearest', behavior:'instant'})
 })
}
openReplay(params)
window.addEventListener('hashchange', () => openReplay(new URLSearchParams(location.hash.slice(1)), true))
if(['0','1','2','3','4','5','7'].includes(params.get('pair')))selection=Number(params.get('pair'))
if(params.get('view')==='photo'){selection=7;viewTo('duo')}
if(params.get('view')==='duo'||params.get('view')==='still')viewTo(params.get('view'))

if(params.get('track')==='1'&&railPanel.hidden)$('trajectory').click()
if(params.has('arc'))arcMode=params.get('arc')==='1'
if(params.get('strip')==='1'){
 tray.open=true
 requestAnimationFrame(()=>tray.scrollIntoView({block:'start'}))
 const watch=new MutationObserver(()=>{if(strip.childElementCount){watch.disconnect();tray.scrollIntoView({block:'start'})}})
 watch.observe(strip,{childList:true})
 setTimeout(()=>watch.disconnect(),23000)
}

// Share the selected frame and its comparison layout. The hash contains no file paths.
function currentLink() {
  const url = new URL(location.href)
  const p = new URLSearchParams({scene:unit.key,mode:mode,f:String(frame)})
  if (view !== 'grid') {
    p.set('view',view)
    p.set('pair',String(selection))
  }
  if (!railPanel.hidden) p.set('track','1')
  url.hash = p.toString()
  return url
}
function setDestination() {
  const alt = new URL(tx('viewer-en.html','viewer.html'),location.href)
  alt.hash = currentLink().hash
  $('language').href = alt.href
  const home = new URL(tx('./','./?lang=en'), location.href)
  home.hash = new URLSearchParams({scene:unit.key,shot:shot(frame)+1,f:source(frame),split:mode==='wet'?50:0}).toString()
  $('home').href = home.href
}
for (const el of [$('language'),$('home')]) {
  for (const action of ['pointerdown','focus','contextmenu','click']) el.addEventListener(action,setDestination)
}
setDestination()
let copyTimer
$('linkFrame').onclick = async () => {
  const url = currentLink().href
  try {
    await navigator.clipboard.writeText(url)
    $('notification').textContent = tx('已复制此帧链接','Frame link copied')
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => $('notification').textContent = '',2000)
  } catch {
    $('copyValue').value = url
    $('copyPanel').showModal()
    $('copyValue').select()
  }
}
$('copyDismiss').onclick = () => $('copyPanel').close()
$('guideLink').onclick = () => $('explain').open = true
document.addEventListener('visibilitychange',() => {
  if (document.hidden) {
    if (playing) stop()
    if ($('watchMix').open) $('mixVid').pause()
  }
})

// A tappable key in the same order as the eight tiles on narrow screens.
const mobileKey = document.createElement('div')
mobileKey.id = 'mobileKey'
mobileKey.setAttribute('role','group')
mobileKey.setAttribute('aria-label',tx('选择与 CoDSplat 并排对比的画面','Choose a view to compare with CoDSplat'))
for (const k of [7,0,1,2,3,4,5,6]) {
  const b = document.createElement(k === 6 ? 'span' : 'button')
  b.textContent = k === 7 ? tx('有水实拍','Photo') : k === 6 ? 'CoDSplat' : labels[k]
  if (k !== 6) {
    b.onclick = () => pickReference(k)
    b.setAttribute('aria-label',tx(b.textContent+' 与 CoDSplat 并排对照','Compare '+b.textContent+' with CoDSplat'))
  }
  mobileKey.append(b)
}
deck.after(mobileKey)
