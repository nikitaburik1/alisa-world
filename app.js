import {sites} from './islands.js'
import {initialize,orient,camera,model,project,detail,size,drawMotion,drawTerrain} from './render.js'
import {atmosphere,daylight,drawEffects,resizeEffects} from './world.js'
import {titles,copy} from './content.js'
import * as sound from './sound.js'

const $=s=>document.querySelector(s)
const map=$('#map'),panel=$('#panel'),content=$('#content'),body=document.body
const paths={
 home:'M2 11 12 3 22 11M5 10V21H10V15H14V21H19V10',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM17 9L22 15M17 15L22 9',
 clear:'M2 8V3H7M17 3H22V8M22 16V21H17M7 21H2V16',
 restore:'M8 3V8H3M16 3V8H21M3 16H8V21M21 16H16V21',
 menu:'M3 6H21M3 12H21M3 18H21',close:'M5 5L19 19M19 5L5 19',
 plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 reset:'M4 10Q6 2 14 4A8 8 0 1 1 5 17M3 4V11H10',
 play:'M6 4L20 12 6 20Z',pause:'M6 5H9V19H6ZM15 5H18V19H15Z',
 orbit:'M2 12C2 4 22 4 22 12S2 20 2 12M9 10L13 6 9 2M8 12H8.1M16 12H16.1',
 zoom:'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M15 15L22 22M7 10H13M10 7V13',
 person:'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21Q4 14 12 14T20 21Z',
 book:'M2 4Q9 3 12 6Q16 3 22 4V19Q16 18 12 21Q8 18 2 19ZM12 6V21',
 heart:'M12 21C9 18 2 14 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 14 15 18 12 21Z',
 note:'M9 17V5L21 2V15M9 9L21 6M9 17a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0',
 star:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
 hobby:'M3 21L9 15M8 16C-3 6 19-4 21 6S11 20 8 16ZM11 6L18 13M8 10L14 16M8 12L15 5M11 15L19 7'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const button=(key,label)=>'<button data-do="'+key+'">'+label+'</button>'
const symbols=['person','book','hobby','note','heart','star']
const nav=button('home',icon('home')+'Home')+sites.map((s,i)=>button(i,s.name)).join('')
for(let key of ['sound','clear','menu','plus','minus','close']){
 $('[data-do="'+key+'"]').innerHTML=icon(key==='sound'?'mute':key)
}
$('.restore').innerHTML=icon('restore')
$('.controls [data-do=home]').innerHTML=icon('reset')
const music=$('#music')
function syncTrackButtons(){
 const active=!music.paused&&!music.ended
 const label=active?'Пауза':'Включить'
 for(const control of document.querySelectorAll('[data-track]')){
  control.setAttribute('aria-label',label+' One Sided — Myles Lloyd')
  control.querySelector('i').innerHTML=icon(active?'pause':'play')
 }
}
function toggleTrack(){
 if(!music.paused){
  music.pause()
  return
 }
 if(music.error)music.load()
 if(music.ended)music.currentTime=0
 music.play().catch(error=>{
  syncTrackButtons()
  if(error.name!=='AbortError')hint('Не удалось запустить One Sided. Нажми ещё раз.')
 })
}
for(const event of ['play','pause','ended','error'])music.addEventListener(event,syncTrackButtons)
music.addEventListener('timeupdate',()=>{
 const progress=music.duration?music.currentTime/music.duration:0
 document.body.style.setProperty('--played',String(progress))
})
syncTrackButtons()
$('.hint i').innerHTML=icon('orbit')
$('.hint i:last-of-type').innerHTML=icon('zoom')
if(matchMedia('(pointer:coarse)').matches)$('.zoomTip').textContent='Pinch to zoom'
const markers=sites.map((s,i)=>{
 const b=document.createElement('button')
 b.className='marker';b.dataset.site=i;b.setAttribute('aria-label',titles[i])
 b.innerHTML='<span class="tag">'+s.name+icon(symbols[i])+'</span>'
 $('#markers').append(b)
 return b
})
let W,H,gpu,baseDistance,portrait,density,previousDetail=false,slow=0
let view={},pose,home,previous,transition=null,ready=false,focus=-1,flight=true
let lastRender=-500,lastTerrain=-500,dirty=true,lastLight=-1
$('.tools .more').insertAdjacentHTML('afterbegin','<img src="alisa.webp" alt="">')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
const mix=(a,b,f)=>a+(b-a)*f
function resolution(){
 size(W,H,density)
 resizeEffects(W,H,Math.min(devicePixelRatio,1.35,density+.3))
 dirty=true
}
function layout(){
 W=map.clientWidth;H=map.clientHeight
 portrait=W/H<.93
 baseDistance=Math.max(40,1.54*H/(W/(portrait?25:29)))
 home=[.04,portrait?.72:.497,baseDistance,0,1.8,.1,0,portrait?.025:.06]
 density=Math.min(devicePixelRatio,gpu?1.8:1.28,Math.sqrt((gpu?3600000:1800000)/(W*H)))
 resolution()
 transition=null;previous=null;pose=[...home]
 if(focus>=0)pose=destination(focus)
}
function fly(to,ms=730){
 transition={from:[...pose],to,start:performance.now(),duration:reduced?1:ms}
 dirty=true
}
function destination(index){
 const s=sites[index]
 const low=W<761||H<=600
 const bottom=low&&!(H<=500&&W>=560)
 const d=Math.max(15,s.r*4.5,1.54*H/(W/(s.r*2.7)),s.height*3.35)
 const yaw=pose[0]-Math.atan2(Math.sin(pose[0]),Math.cos(pose[0]))+[-.23,.27,-.28,.03,.27,.38][index]
 return [yaw+.12,index===4?.31:.41,d,s.x,s.y+s.height*.32,s.z,bottom?0:-.207,bottom?-.245:-.018]
}
function select(index){
 if(focus<0)previous=[...pose]
 focus=index
 fly(destination(index),920)
 const s=sites[index]
 present('<small>0'+(index+1)+' · '+s.name+'</small><h1 id="heading">'+titles[index]+'</h1>'+
  (index===0?'<img class="headpic" src="alisa.webp" alt="Алиса">':'')+copy[index]+
  '<div class="visit">'+button('close','На карту')+button((index+1)%6,sites[(index+1)%6].name)+'</div>',false)
}
function present(html,center=true){
 panel.classList.toggle('center',center)
 content.innerHTML=html
 syncTrackButtons()
 panel.hidden=false;panel.scrollTop=0
 body.classList.add('opened')
 $('#interface').inert=true;map.inert=true
 $('.close').focus({preventScroll:true})
}
function close(){
 if(focus>=0)fly(previous||home)
 focus=-1;previous=null;panel.hidden=true;map.inert=false
 body.classList.remove('opened');$('#interface').inert=false
}
function reset(){
 close()
 const to=[...home]
 to[0]+=Math.round((pose[0]-to[0])/(Math.PI*2))*Math.PI*2
 fly(to)
}
function labels(){
 let rects=[]
 for(let i=0;i<sites.length;i++){
  const s=sites[i],b=markers[i]
  let [x,y,d]=project([s.x+s.tag[0],s.y+s.tag[1],s.z+s.tag[2]])
  const compactWidth=W<=760||H<=600
  x=clamp(x,compactWidth?62:78,W-(compactWidth?59:74))
  y=Math.max(compactWidth?133:155,y)
  if(portrait&&focus<0&&Math.abs(Math.sin(pose[0]*.5))<.11){
   const positions=W<550?[[.18,.293],[.53,.43],[.149,.672],[.53,.777],[.843,.694],[.825,.356]]:[[.195,.191],[.56,.374],[.144,.526],[.64,.746],[.879,.53],[.818,.235]]
   const influence=clamp(1-Math.abs(Math.sin((pose[0]-.04)*.5))*12-Math.abs(pose[2]/baseDistance-1)*3-Math.abs(pose[1]-home[1])*4,0,1)
   x=mix(x,W*positions[i][0],influence)
   y=mix(y,H*positions[i][1],influence)
  }
  const screen=project([s.x,s.y,s.z])
  const hidden=d>1||screen[0]<-s.r*view.scale*.7||screen[0]>W+s.r*view.scale*.7||screen[1]>H+view.scale*s.height||screen[1]<-30
  b.style.display=hidden?'none':''
  if(hidden)continue
  const gap=compactWidth?108:143
  x=clamp(x,gap/2+3,W-gap/2-3)
  const target=clamp(y,96,H-78)
  y=target
  let best=Infinity
  for(let row=0;row<7;row++)for(let direction of [1,-1]){
   const candidate=target+direction*row*50
   if(candidate<91||candidate>H-69)continue
   const score=rects.filter(a=>Math.abs(x-a.x)<gap&&Math.abs(candidate-a.y)<48).length*100+row
   if(score<best){best=score;y=candidate}
  }
  rects.push({x,y})
  b.style.left=x+'px';b.style.top=y+'px'
 }
}
function animate(now){
 requestAnimationFrame(animate)
 if(document.hidden)return
 const active=dirty||transition||pointers.size
 if(now-lastRender<(active?13:30))return
 lastRender=now
 if(transition){
  const u=clamp((now-transition.start)/transition.duration,0,1)
  const f=u*u*(3-2*u)
  pose=transition.to.map((v,i)=>mix(transition.from[i],v,f))
  if(u===1){transition=null;flight=false}
  dirty=true
 }
 const t=reduced?0:now/1000
 const drift=reduced||focus>=0||pointers.size||transition?0:Math.sin(t*.49)
 if(dirty||now-lastTerrain>(gpu?35:130)){
  const start=performance.now()
  const day=daylight(now/1000)
  if(day!==lastLight){
   body.classList.toggle('night',day<.38)
   body.style.setProperty('--opacity',.11+day*.085)
   lastLight=day
  }
  orient(view,pose[0]+drift*.003,pose[1],pose[2],[pose[3],pose[4]+drift*.061,pose[5]],pose.slice(6))
  const fine=pose[2]<baseDistance*.78
  if(previousDetail!==fine){detail(fine);previousDetail=fine}
  drawTerrain(day)
  labels()
  sound.listen(camera,pose.slice(3,6))
  dirty=false;lastTerrain=now
  if(performance.now()-start>39)slow++
  else slow=Math.max(0,slow-.5)
  if(slow>=7&&density>.9&&gpu){
   density=Math.max(.9,density*.85)
   slow=0
   resolution()
   drawTerrain(day)
  }
 }
 drawMotion(t,lastLight)
 drawEffects(t,lastLight,view,pose[0],pose[1],now/1000)
}
const pointers=new Map()
let drag=false,ref,clicked=-1,timer,toast
function hint(t){
 clearTimeout(toast);$('#message').textContent=t
 toast=setTimeout(()=>$('#message').textContent='',2500)
}
function pick(x,y){
 let chosen=-1,score=1.1
 sites.forEach((s,i)=>{
  const [a,b,d]=project([s.x,s.y+s.height*.21,s.z])
  const m=Math.hypot((x-a)/(s.r*view.scale),(y-b)/((s.r*.55+s.height*.42)*view.scale))
  if(d<1&&m<score){score=m;chosen=i}
 })
 return chosen
}
function basis(){
 const [a,b]=pointers.values()
 return {x:a.x,y:a.y,d:b?Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)):1,start:[...pose]}
}
function motion(){
 clearTimeout(timer);body.classList.add('spin')
 timer=setTimeout(()=>{if(!pointers.size)body.classList.remove('spin')},720)
}
function zoom(d){pose[2]=clamp(d,Math.max(16,baseDistance*.24),baseDistance*1.38);dirty=true}
map.addEventListener('pointerdown',ev=>{
 if(!ready||ev.button!==0)return
 transition=null
 if(flight){pose=[...home];flight=false;dirty=true}
 map.setPointerCapture(ev.pointerId)
 pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
 ref=basis()
 drag=pointers.size>1
 const marker=ev.target.closest('.marker')
 clicked=marker?Number(marker.dataset.site):pick(ref.x,ref.y)
})
map.addEventListener('pointermove',ev=>{
 if(!pointers.has(ev.pointerId)){
  if(ev.pointerType==='mouse')map.style.cursor=ev.target.closest('.marker')||pick(ev.clientX,ev.clientY)>=0?'pointer':'grab'
  return
 }
 pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
 const cur=basis(),dx=cur.x-ref.x,dy=cur.y-ref.y
 if(!drag&&Math.hypot(dx,dy)<6)return
 drag=true;motion();map.style.cursor='grabbing'
 if(pointers.size>=2)zoom(ref.start[2]*ref.d/cur.d)
 else{
  pose[0]=ref.start[0]-dx*5/Math.max(W,430)
  pose[1]=clamp(ref.start[1]+dy*1.33/H,.275,1.13)
  dirty=true
 }
})
for(const event of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(event,ev=>{
 if(!pointers.delete(ev.pointerId))return
 if(pointers.size){ref=basis();drag=true;return}
 map.style.cursor=''
 if(!drag&&clicked>=0&&event==='pointerup'&&!body.classList.contains('clear'))select(clicked)
 if(drag)motion()
})
map.addEventListener('click',ev=>{
 const btn=ev.target.closest('.marker')
 if(btn&&ev.detail===0)select(+btn.dataset.site)
})
map.addEventListener('wheel',ev=>{
 ev.preventDefault();transition=null;motion()
 zoom(pose[2]*Math.exp(clamp(ev.deltaY*.0012,-.33,.33)))
},{passive:false})
map.oncontextmenu=e=>e.preventDefault()
const actions={
 home:reset,close,
 menu:()=>present('<img class="headpic" src="alisa.webp" alt=""><h1 id="heading">Алиса</h1><div class="links">'+nav+button('help','Controls')+'</div>'),
 help:()=>present('<h1 id="heading">Управление</h1><p>Проведи влево или вправо, чтобы повернуть острова. Движение вверх и вниз меняет наклон.</p><p>Разведи два пальца или прокрути колесо мыши для приближения. Нажми на остров, чтобы узнать его историю.</p><p>Кнопка со стрелкой возвращает общий вид. Двойное касание в режиме обзора возвращает интерфейс.</p>'),
 clear:()=>{body.classList.toggle('clear');map.blur()},
 plus:()=>{transition=null;zoom(pose[2]/1.24)},
 minus:()=>{transition=null;zoom(pose[2]*1.24)},
 sound:async()=>{
  try{
   const on=await sound.toggle(model.falls)
   $('.tools [data-do=sound]').innerHTML=icon(on?'sound':'mute')
   $('.tools [data-do=sound]').setAttribute('aria-pressed',on)
   sound.listen(camera,pose.slice(3,6))
  }catch{hint('Браузер ограничил воспроизведение звука')}
 }
}
document.addEventListener('pointerdown',ev=>{
 if(!panel.hidden&&!panel.contains(ev.target)){ev.preventDefault();close()}
},true)
document.addEventListener('click',ev=>{
 if(!ready)return
 if(ev.target.closest('[data-track]')){toggleTrack();return}
 const btn=ev.target.closest('[data-do]')
 if(!btn)return
 const a=btn.dataset.do
 if(/^\d$/.test(a))select(+a)
 else {if(!panel.hidden&&a!=='close')close();actions[a]?.()}
})
map.addEventListener('dblclick',()=>body.classList.remove('clear'))
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!panel.hidden)close();else body.classList.remove('clear');return}
 if(!panel.hidden||!ready||e.ctrlKey||e.metaKey)return
 let delta={KeyA:[-.11,0],ArrowLeft:[-.11,0],KeyD:[.11,0],ArrowRight:[.11,0],KeyW:[0,.045],ArrowUp:[0,.045],KeyS:[0,-.045],ArrowDown:[0,-.045]}[e.code]
 if(delta){
  e.preventDefault();motion();transition=null
  pose[0]+=delta[0];pose[1]=clamp(pose[1]+delta[1],.275,1.13);dirty=true
 }else if(e.key==='Home')reset()
 else if(e.key==='+'||e.key==='=')actions.plus()
 else if(e.key==='-')actions.minus()
})
async function init(){
 const results=await Promise.all([initialize($('#scene')),atmosphere()])
 gpu=results[0];layout()
 window.addEventListener('resize',layout)
 pose[2]*=1.54;pose[1]+=.11
 fly(home,1850)
 ready=true
 requestAnimationFrame(animate)
 $('#splash').classList.add('done')
 setTimeout(()=>$('#splash').remove(),1900)
}
init().catch(err=>{
 console.error(err)
 $('#splash').innerHTML='<div>Не удалось загрузить мир. <button onclick="location.reload()">Повторить</button></div>'
 $('#splash').style.pointerEvents='auto'
})
