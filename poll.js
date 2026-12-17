(function(){
const $=s=>document.querySelector(s),root=$('#app'),q=new URLSearchParams(location.search)
const mode=q.has('host')?'host':q.has('screen')?'screen':'vote',screen=mode==='screen',host=mode==='host'
document.body.className=mode
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
let access='',auth=false
if(host){
 access=location.hash.slice(1)
 if(location.hash)history.replaceState(null,'',location.pathname+'?host')
 if(!access){try{access=sessionStorage.getItem('design-key')||''}catch{}}
}
const esc=v=>String(v).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const pad=n=>String(n).padStart(2,'0')
const status={ready:"尚未开始",open:"投票中",closed:"投票已截止"}
let data=null,selection=null,updating=false,seq=0,prev='',timeout,toastTime
const toast=document.createElement('div')
toast.id='toast';toast.setAttribute('role','alert');document.body.appendChild(toast)
function tip(msg){toast.textContent=msg;clearTimeout(toastTime);toastTime=setTimeout(()=>toast.textContent='',3600)}

const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const repeat=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('')
function mark(i){
 const fan=(n,p)=>repeat(n,k=>`<g transform="rotate(${360*k/n})">${p}</g>`)
 const slats=(n,w,h,rot,r)=>`<g transform="rotate(${rot})">${repeat(n,j=>`<rect x="${(j-(n-1)/2)*w*1.45-w*.5}" y="${-h/2}" width="${w}" height="${h}" rx="${r}"/>`)}</g>`
 const symbols=[
 slats(4,7,36,28,0),
 fan(10,'<ellipse cx="0" cy="-11" rx="3.2" ry="10"/>'),
 fan(6,'<ellipse cy="-7" ry="14" rx="6" fill="none" stroke="currentColor" stroke-width="2.4"/>'),
 repeat(4,j=>`<rect x="${(j%2)*20-19}" y="${Math.floor(j/2)*20-19}" width="18" height="18" transform="rotate(12)" rx="${j===0||j===3?9:0}"/>`),
 fan(3,'<circle cy="-10.5" r="10.5"/>'),
 `<path d="M-19-18H19Q-7 0 19 18H-19Q7 0-19-18Z"/>`,
 repeat(3,j=>`<ellipse cy="${(j-1)*12}" rx="19" ry="5"/>`),
 fan(4,'<path d="M0 0V-20H18C18-6 14-2 0 0Z"/>'),
 slats(3,9,33,-36,5),
 fan(6,'<path d="M0 0Q-18-16 0-21Z"/>'),
 `<path d="M-20-2H-9V-11H2V-20H20V2H10V11H-1V20H-20Z"/>`,
 fan(9,'<rect x="-2.2" y="-21" height="15" width="4.4"/>')
 ]
 return `<svg class="symbol s${i}" aria-hidden="true" viewBox="-24 -24 48 48" fill="currentColor">${symbols[i]}</svg>`
}
function titleblock(){
 return `<div class="wordmark"><span>设计学院</span><span>作品评选</span></div><h1>最佳小组${mark(11)}</h1>`
}
const sculpture=document.createElement('canvas')
sculpture.setAttribute('aria-hidden','true')
const ctx=sculpture.getContext('2d')
let previousPoints,model,blend=1,form=-1, surge=0,last=-1,tick=0
function installArt(target){
 const wrap=$('.art')
 if(!wrap)return
 wrap.prepend(sculpture)
 if(target!==form){previousPoints=model;blend=reduced?1:0;form=target;surge=1}
 if(reduced||last===-1)paint(0)
}
function paint(time){
 if(!sculpture.isConnected||!ctx)return
 const w=sculpture.clientWidth,h=sculpture.clientHeight
 if(!w||!h)return
 const scale=Math.min(devicePixelRatio||1,2,1400/w)
 if(sculpture.width!==Math.round(w*scale)||sculpture.height!==Math.round(h*scale)){
  sculpture.width=Math.round(w*scale);sculpture.height=Math.round(h*scale)
 }
 ctx.setTransform(scale,0,0,scale,0,0)
 ctx.clearRect(0,0,w,h)
 const {sin,cos,PI,hypot}=Math, tau=PI*2, id=form+1
 let t=time*.00045
 const N=screen?136:90
 const pts=[]
 const tilt=.54+.32*sin(.81*t)+.1*sin(id), yaw=.24*cos(t*.8)+.14*cos(id*3),spin=-.38+.18*sin(t*.59)+id*.47
 let degree=[3,2,4,3,5,2,3,4,3,2,4,5,3][id],swirl=(id%4===0||id===3)?2:1
 for(let j=0;j<N;j++){
  let u=tau*j/N,phi=u*swirl+.16*sin(t*.9)
  let b=u*degree+t*.7
  let r=1+(.28+.11*sin(t*.87+id))*cos(b)
  let x=r*cos(phi),y=r*sin(phi),z=(.46+.12*sin(id))*sin(b)
  let v=y*cos(tilt)-z*sin(tilt),d=y*sin(tilt)+z*cos(tilt)
  let l=x*cos(yaw)+d*sin(yaw)
  pts.push({x:l*cos(spin)-v*sin(spin),y:(v*cos(spin)+l*sin(spin))*.87,z:d*cos(yaw)-x*sin(yaw),i:j,rad:.35+.084*sin(3*u-t*1.4)+.042*cos(5*u+t)+.025*surge})
 }
 if(previousPoints&&blend<1){
   blend=Math.min(1,blend+.045)
   const ease=blend*blend*(3-2*blend)
   for(const point of pts){
    const from=previousPoints[point.i]
    for(const key of ['x','y','z','rad']) point[key]=from[key]+(point[key]-from[key])*ease
   }
 }
 model=pts.slice()
 let mx=0,my=0,nx=0,ny=0
 for(const p of pts){
  const a=pts[(p.i+N-1)%N],b=pts[(p.i+1)%N],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  p.rot=Math.atan2(dy,dx)+PI/2
  p.d=Math.max(.05,Math.abs(dz)/hypot(dx,dy,dz))
  mx=Math.max(mx,p.x+p.rad);my=Math.max(my,p.y+p.rad);nx=Math.min(nx,p.x-p.rad);ny=Math.min(ny,p.y-p.rad)
 }
 const k=Math.min(w*.985/(mx-nx),h*.994/(my-ny))*(1+.022*surge)
 ctx.translate(w/2-k*(mx+nx)/2,h/2-k*(my+ny)/2)
 ctx.lineWidth=Math.max(.84,k*.012)
 pts.sort((a,b)=>a.z-b.z)
 for(const p of pts){
  const rad=k*p.rad
  ctx.beginPath();ctx.ellipse(p.x*k,p.y*k,rad,rad*p.d,p.rot,0,tau)
  ctx.fillStyle='#10100f';ctx.fill()
  ctx.strokeStyle='#f7f6ef';ctx.stroke()
 }
 surge*=.9
}
function animate(now){
 if(now-last>32&&sculpture.isConnected){
 tick+=last<0?0:Math.min(60,now-last)*(1+surge*2)
 paint(tick);last=now
 }
 requestAnimationFrame(animate)
}
if(!host&&!reduced)requestAnimationFrame(animate)
if(reduced)window.addEventListener('resize',()=>paint(0))
function badge(){return `<span class="badge ${data.phase}"><i></i>${status[data.phase]}</span>`}

function rows(){
 const a=data.names.map((name,i)=>({name,i,n:data.counts[i]})).sort((x,y)=>y.n-x.n)
 let rank=1
 return a.map((v,j)=>({...v,rank:!v.n?'–':j&&a[j-1].n===v.n?rank:(rank=j+1),pct:total()?+(100*v.n/total()).toFixed(1):0}))
}
function total(){return data.counts.reduce((s,n)=>s+n,0)}

function ballot(){
 const {mine,phase,names}=data,done=mine!==null,open=phase==='open',closed=phase==='closed'
 const btn=done?'已投给 '+esc(names[mine]):closed?'投票已截止':open?(selection===null?'请选择一个小组':'确认投给 '+esc(names[selection])):'等待主持人开票'
 const desc=done?'投票成功，感谢你的参与！':open?'仅选一组，提交后不能更改。':closed?'本轮已结束，点击下方查看结果。':'开票后页面将自动更新。'
 root.innerHTML=`<section class="sheet"><header class="hero"><div>${titleblock()}<div class="eng">AUDIENCE CHOICE</div></div><div class="art"></div></header>
 <section class="options"><div class="sectiontitle"><b>${names.length} 组作品　/　匿名单选</b>${badge()}</div>
 <div class="grid">${names.map((name,i)=>`<button data-id="${i}" ${!open||done?'disabled':''} aria-pressed="${(mine??selection)===i}">${mark(i)}<strong>${esc(name)}</strong><small>${pad(i+1)}</small></button>`).join('')}</div></section>
 <footer><button class="primary" id="submit" ${!open||done||selection===null?'disabled':''}>${btn}</button>
 <p>${desc} ${done||closed?'<a href="?screen">查看现场票数</a>':''}</p></footer></section>`
 installArt(mine??selection??-1)
}
const expand=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15"/></svg>`
let oldData,qrImage
function board(){
 const a=rows(),end=data.phase==='closed',voting=data.phase==='open',num=total(),before=!num
 const winners=a.filter(r=>r.rank===1)
 const names=winners.map(r=>esc(r.name)).join('、')
 const previous=oldData?.epoch===data.epoch?oldData:null
 let jump=a.filter(r=>previous&&r.n>previous.counts[r.i])
 const changed=!previous||previous.phase!==data.phase;const zoomed=!!document.querySelector(".poster.zoom")
 if(!qrImage){
  const code=qrcode(0,'M');code.addData(new URL('?vote',location.href).href);code.make()
  qrImage=code.createSvgTag({cellSize:6,margin:24,scalable:true})
 }
 const saved={}
 document.querySelectorAll('.row').forEach(row=>{saved[row.dataset.team]=row.getBoundingClientRect().top})
 if(changed){
 root.innerHTML=`<section class="board ${data.phase}">
 <section class="poster"><header>${titleblock()}<div class="eng">AUDIENCE CHOICE</div></header>
 <div class="art"></div>
 <div class="entry">${end?`<div class="award"><div>${winners.length>1?'并列最佳小组':num?'获奖小组':'投票已截止'}</div><strong>${names||'本轮暂无得票'}</strong></div>`:`<button id="qr" aria-label="放大或缩小投票二维码" aria-pressed="false" title="点击放大或缩小">${qrImage}</button><div class="scan"><div class="scanlabel"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3"><path d="M2 12V3H11M21 3H30V12M30 20V29H21M11 29H2V20M2 16H30"/></svg>扫码投票</div><p>匿名单选 · 每人一票</p></div>`}</div></section>
 <section class="tally"><header><div class="boardtitle"><h2>${end?'最终排名':'实时票榜'}</h2>${badge()}</div><div class="tools"><span>共 <b id="total"></b> 票</span><button id="full" aria-label="切换全屏" title="切换全屏">${expand}</button></div></header>
 <div class="labels"><span>${before?'组号':'排名'}</span><span>作品名称</span><span></span><span>票数</span><span>占比</span></div><div class="list"></div>
 </section></section>`
 }
 if(changed&&zoomed&&!end){$('.poster').classList.add('zoom');$('#qr').setAttribute('aria-pressed','true')}
 $('.labels span').textContent=before?'组号':'排名';$('#total').textContent=num
 const high=Math.max(1,a[0].n)
 $('.list').innerHTML=a.map(v=>`<div data-team="${v.i}" class="row ${v.rank===1?'top':''} ${jump.includes(v)?'new':''}">
 <span class="rank">${before?pad(v.i+1):v.n?pad(v.rank):'—'}</span><div class="name">${mark(v.i)}<strong>${esc(v.name)}</strong></div>
 <div class="track"><div style="transform:scaleX(${v.n/high})"></div></div><b>${v.n}</b><span>${v.pct}%</span></div>`).join('')
 if(!reduced){
  document.querySelectorAll('.row').forEach(row=>{
   const i=Number(row.dataset.team),y=saved[i],top=row.getBoundingClientRect().top
   if(y!==undefined&&Math.abs(top-y)>1)row.animate([{transform:`translateY(${y-top}px)`},{transform:'translateY(0)'}],{duration:650,easing:'cubic-bezier(.2,.8,.2,1)'})
   if(previous){
    const v=previous.counts[i]/Math.max(1,...previous.counts)
    const bar=row.querySelector('.track div')
    bar.animate([{transform:`scaleX(${v})`},{transform:bar.style.transform}],{duration:610,easing:'ease-out'})
   }
  })
  if(jump.length){surge=1;$('#total').animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:400})}
 }
 const focus=end?winners[0]?.i:jump[0]?.i??(voting&&num?form:-1)
 installArt(focus??-1)
 oldData=data
}

function panel(){
 if(!auth)return
 const ready=data.phase==='ready',open=data.phase==='open'
 root.innerHTML=`<section class="panel"><div class="head"><h1>主持人控制台</h1><button id="exit">退出</button></div>
 <div class="info"><div class="head">${badge()}<b>第 ${data.epoch} 轮 · ${total()} 票</b></div>
 <div class="tools"><a href="?screen" target="_blank" rel="noopener">打开投影大屏</a><a href="?vote" target="_blank" rel="noopener">预览手机投票</a></div>
 <button class="primary ${open?'stop':''}" data-act="${open?'close':'open'}">${open?'截止投票':ready?'开始投票':'继续本轮投票'}</button>
 ${!ready&&!open?'<button id="reset" data-act="reset">清零并准备新一轮</button>':''}
 <p>${ready?'确认名单后再开票。已扫码的手机会自动更新。':open?'正在收票，大屏会自动刷新。':'继续投票保留原票。清零前请先导出本轮结果。'}</p></div>
 <div class="head"><h2>${ready?'小组名单':'本轮票数'}</h2><button id="csv">导出 CSV</button></div>
 <form id="groups">${data.names.map((name,i)=>`<label><small>${pad(i+1)}</small>${ready?`<input aria-label="第${i+1}组" name="team" required maxlength="25" value="${esc(name)}">`:`<strong>${esc(name)}</strong>`}<b>${data.counts[i]} 票</b></label>`).join('')}
 ${ready?'<button class="primary">保存组名</button>':''}</form></section>`
}
function draw(force=false){
 const stamp=JSON.stringify([data,auth,selection])
 if(!force&&stamp===prev)return
 prev=stamp
 if(host)panel();else if(screen)board();else ballot()
}
const config={"appId":"4d9f81c0-b9a7-4ea3-a73a-d979b66fa6d3","pid":"925cadef-9392-4066-acf2-e9f93c6c43b4"}

const db=instant.init({appId:config.appId})
const pid=config.pid
let connected=false,onlineOnce=false,snapshot,controller,ballots=[],round=0,unwatch,ballotId='',watchdog
const query={polls:{$:{where:{id:pid}}}}
function refresh(){
 if(!snapshot||updating||!connected||host&&!auth||round!==snapshot.epoch||!ballots)return
 const names=JSON.parse(snapshot.names),counts=names.map(()=>0)
 let mine=null
 for(const v of ballots){
  if(v.epoch!==round||!Number.isInteger(v.pick)||v.pick<0||v.pick>=names.length)continue
  counts[v.pick]++
  if(v.id===ballotId)mine=v.pick
 }
 if(snapshot.rev!==data?.rev||mine!==null)selection=null
 data={mine,names,counts,rev:snapshot.rev,phase:snapshot.phase,epoch:round}
 draw()
}
function watch(p){
 if(!p)return
 snapshot=p
 if(round!==p.epoch){
  if(unwatch)unwatch()
  const epoch=p.epoch
  round=epoch
  const localId='vote-'+pid+'-'+round
  ballotId=get(localId)||instant.id()
  set(localId,ballotId)
  ballots=null
  const where=screen||host?{epoch}:{id:ballotId}
  unwatch=db.subscribeQuery({ballots:{$:{where}}},r=>{
   if(round!==epoch)return
   if(r.error){tip('票数同步失败，请刷新');return}
   if(r.data){ballots=r.data.ballots;refresh()}
  })
 }
 refresh()
}
function loadingError(){
 if(!data&&!$('#entryHelp'))root.innerHTML='<div class="loading">暂时连不上计票服务。<br>请在手机浏览器中打开，或切换网络后重试。<br><br><button id="retry" style="padding:12px 24px;background:#ff5018">重新连接</button></div>'
}
db.subscribeConnectionStatus(s=>{
 connected=s==='authenticated'
 if(connected){
  onlineOnce=true;document.body.classList.remove('offline')
  refresh()
 }else if(onlineOnce&&!updating)document.body.classList.add('offline')
})
db.subscribeQuery(query,r=>{
 if(r.error){loadingError();return}
 if(r.data?.polls?.[0])watch(r.data.polls[0])
})
setTimeout(loadingError,14000)
async function sync(act='read',extra={}){
 if(act==='read'||updating)return
 if(!connected||!data){tip('正在连接，请稍后重试');return}
 updating=true;root.classList.add('pending')
 if(act==='vote'&&$('#submit'))$('#submit').textContent='正在提交…'
 try{
   const {epoch,rev,phase}=data
   let op
   if(act==='vote'){
    if(phase!=='open'||data.mine!==null||!Number.isInteger(extra.pick))return
    op=db.tx.ballots[ballotId].update({epoch,rev,pick:extra.pick}).link({poll:pid})
   }else{
    if(!host||!auth)return
    const fields={rev:rev+1}
    if(act==='edit'){
      const list=extra.names.map(n=>n.trim())
      if(list.length!==12||list.some(n=>!n||n.length>25)||new Set(list).size!==12){tip('请填入 12 个不同组名，每个最多 25 字');return}
      fields.names=JSON.stringify(list)
    }else if(act==='reset'&&phase==='closed'){fields.phase='ready';fields.epoch=epoch+1}
    else if(act==='open')fields.phase='open'
    else if(act==='close')fields.phase='closed'
    else return
    op=db.tx.polls[pid].update(fields)
   }
   const result=await db.transact(op)
   if(result.status!=='synced'){tip('等待服务器确认，请保持页面开启');return}
   if(act==='vote')tip('投票成功')
   if(act==='edit')tip('组名已保存')
 }catch(e){
  tip('提交未确认，请刷新核对票数和投票状态')
 }finally{
  updating=false;root.classList.remove('pending');if(act==='vote')prev=''
  refresh()
 }
}

root.addEventListener('click',async e=>{
 const el=e.target.closest('button')
 if(!el||el.disabled||updating)return
 if(el.id==='retry'){location.reload();return}
 if(el.dataset.id!==undefined){selection=+el.dataset.id;draw();return}
 if(el.id==='submit'&&selection!==null){sync('vote',{pick:selection});return}
 if(el.id==='qr'){
  const zoom=$('.poster').classList.toggle('zoom')
  el.setAttribute('aria-pressed',String(zoom))
  if(reduced)paint(0)
  return
 }
 if(el.id==='full'){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tip('请使用浏览器的全屏模式')}
 }
 if(el.id==='exit'){
  auth=false
  access=''
  try{sessionStorage.removeItem('design-key')}catch{}
  root.innerHTML='<div class="loading">已退出控制台</div>'
  await db.auth.signOut({invalidateToken:false})
  location.replace('?screen')
  return
 }
 if(el.id==='csv'){
 const csv=['排名,组号,组名,票数,占比',...rows().map(v=>[v.rank,v.i+1,'"'+v.name.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"',v.n,v.pct+'%'].join(',')),'合计,,,'+total()+',' ].join('\\r\\n'.replaceAll('\\r','\r').replaceAll('\\n','\n'))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='最佳小组-第'+data.epoch+'轮.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 if(el.dataset.act){
 const a=el.dataset.act
 if(a==='open'&&data.phase==='ready'&&new FormData($('#groups')).getAll('team').some((v,i)=>v!==data.names[i]))return tip('请先保存修改后的组名')
 if(a==='reset'&&!confirm('大屏将清零，所有手机可重新投票。已导出本轮结果并确定开始新一轮？'))return
 if(a==='close'&&!confirm('现在截止投票并显示最终排名？'))return
 sync(a)
 }
})
root.addEventListener('submit',e=>{
 e.preventDefault()
 const fields=new FormData(e.target)
 if(e.target.id==='groups')sync('edit',{names:fields.getAll('team')})
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
window.addEventListener('online',()=>sync())
async function openDesk(){
 const help=(retry)=>{
  root.innerHTML='<section class="panel" id="entryHelp"><h1>主持人控制台</h1><p>'+(retry?'控制台暂时没有连上，请重试或重新打开主持人入口。':'请打开投票包里的「主持人入口.html」，或用手机扫包里的主持人二维码。')+'</p>'+(retry?'<button class="primary" id="connect">重新连接</button>':'')+'<a href="?screen">查看现场大屏</a></section>'
  if(retry)$('#connect').onclick=openDesk
 }
 try{
  root.innerHTML='<div class="loading">正在打开主持人控制台…</div>'
  let user=await db.getAuth()
  if(access&&user?.refresh_token!==access)user=(await db.auth.signInWithToken(access)).user
  if(!user){help(false);return}
  const settings=(await db.queryOnce(query)).data.polls[0]
  if(!settings||user.id!==settings.owner){help(false);return}
  try{if(access)sessionStorage.setItem('design-key',access)}catch{}
  auth=true
  watch(settings)
 }catch{help(true)}
}
if(host)openDesk()
})()
