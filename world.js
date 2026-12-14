import {camera,project,model,visible} from './render.js'
import {sites} from './islands.js'
const tau=2*Math.PI,sin=Math.sin,cos=Math.cos
let W,H,sky,fx,images=[],clock=0,day=1,scale=1,az=0
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const mix=(night,sun)=>'rgb('+night.map((k,i)=>Math.round(k+(sun[i]-k)*day)).join(',')+')'
let seed=452
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const stars=Array.from({length:190},()=>[rnd(),rnd(),rnd()])
const ripples=Array.from({length:480},()=>[rnd(),rnd(),rnd()])
export async function atmosphere(){
 images=await Promise.all(['sea','cloud0','cloud1','cloud2'].map(async name=>{
  const image=new Image()
  image.src=name+'.webp'
  await image.decode()
  return image
 }))
}
export function resizeEffects(width,height,dpr){
 W=width;H=height
 function setup(id){
  const element=document.getElementById(id)
  element.width=Math.round(width*dpr);element.height=Math.round(height*dpr)
  let c=element.getContext('2d')
  c.scale(dpr,dpr)
  return c
 }
 sky=setup('sky');fx=setup('effects')
}
function dot(c,x,y,rx,ry,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),0,0,tau);c.fill()
}
function line(c,a,b,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath()
 c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
}
function halo(c,x,y,w,h,color,alpha=1){
 c.save();c.translate(x,y);c.scale(w,h)
 let grd=c.createRadialGradient(0,0,0,0,0,1)
 grd.addColorStop(0,color);grd.addColorStop(1,color+'00')
 c.globalAlpha=alpha
 dot(c,0,0,1,1,grd);c.restore()
}
const wrap=(v,m)=>((v%m)+m)%m
function cloud(x,y,w,i,alpha){
 sky.filter='none'
 sky.globalAlpha=alpha
 sky.drawImage(images[1+i%3],x-w/2,y-w/4,w,w/2)
 sky.globalAlpha=1
}
function backdrop(horizon){
 const g=sky.createLinearGradient(0,0,0,H)
 g.addColorStop(0,mix([62,63,131],[142,166,239]))
 g.addColorStop(horizon*.83,mix([159,135,193],[255,226,217]))
 g.addColorStop(horizon,mix([111,118,180],[181,196,233]))
 g.addColorStop(horizon+.092,mix([57,88,149],[89,154,204]))
 g.addColorStop(.68,mix([21,54,102],[23,108,161]))
 g.addColorStop(1,mix([21,36,81],[24,69,126]))
 sky.fillStyle=g;sky.fillRect(0,0,W,H)
 halo(sky,.08*W,H*horizon*.72,W*.64,H*.57,'#ffb4bc',.38+day*.48)
 halo(sky,.06*W,H*horizon*.75,W*.38,H*.42,'#fffada',.19+day*.64)
 const moonX=W*.16+W*.075*sin(az),moonY=H*.141
 halo(sky,moonX,moonY,H*.127,H*.127,'#fff6d2',.46)
 dot(sky,moonX,moonY,H*.027,H*.027,'#fff9e6')
 for(let [x,y,a] of stars){
  sky.globalAlpha=(.28+.5*Math.abs(sin(x*50+clock*.45)))*(1-day*.81)
  dot(sky,x*W,y*horizon*H,a*1.35,a*1.35,'#fffce9')
 }
 sky.globalAlpha=1
 const top=horizon*H
 sky.globalAlpha=.74
 sky.drawImage(images[0],-40+12*sin(clock*.24),top,W+80,H-top)
 sky.globalAlpha=1
 for(let [x,y,a] of ripples){
  let yPos=top+y*(H-top),xPos=x*W+3*sin(clock*.5+30*x)
  sky.globalAlpha=(.06+.21*a)*Math.pow(.5+.5*sin(clock*1.67+a*73),2)
  dot(sky,xPos,yPos,(1+a*5)*(.5+y),.42+y*.44,'#e4faff')
 }
 sky.globalAlpha=1
 for(let row=0;row<2;row++)for(let i=0;i<11;i++){
  const w=Math.min(W*.8,H*(.54+.17*sin(i*7)+row*.14))
  const span=W+w*1.2
  let x=wrap(i*span/11+row*112+clock*(2+row*2.35)+az*span/tau,span)-w*.6
  cloud(x,top+(row*.047-.037+.049*sin(i*3.94))*H,w,i+row,(row?.84:.68)*(.67+day*.33))
 }
 for(let s of sites){
  const [a,b]=project([s.x,0,s.z]),r=s.r*scale
  halo(sky,a,b,r*1.82,r*1.02,'#5bffe8',.52)
  halo(sky,a+10,b+6,r*1.27,r*.78,'#062052',.88)
  for(let i=0;i<5;i++){
   let x=a+cos(i*2.7)*r*.69
   halo(sky,x,b+r*.61,r*.19,r*.65,i%2?'#ff88bb':'#6ce1ff',.17)
   for(let j=0;j<12;j++){
    const dx=Math.sin(clock*1.35+j*8+i*12)*.07*r,dy=j*r*.043
    dot(sky,x+dx,b+r*.43+dy,r*.059,.84,i%2?'#ffc9ca40':'#94f8ff45')
   }
  }
  for(let i=0;i<4;i++){
   sky.strokeStyle='rgba(200,254,255,'+(.34-i*.07)+')';sky.lineWidth=.8
   sky.beginPath();sky.ellipse(a,b,r*(1.07+i*.04),r*(.53+i*.025),0,.1,3.15);sky.stroke()
  }
 }
 for(let j=0;j<3;j++){
  const w=H*(.74+.12*j)
  cloud(j===1?W+H*.11:-H*.12,H*(.49+.15*j)+sin(clock*.035+j)*28,w,j,.48)
 }
}
function waterfall(f){
 const {top,bottom,w,dx,dz}=f
 const a=project(top),b=project(bottom),width=Math.max(2,w*scale)
 let facing=dx*(camera.position.x-top[0])+dz*(camera.position.z-top[2])
 if(!visible(bottom,.65)||!visible(top,.55)||facing<=0||a[2]>1||b[1]<0||a[1]>H)return
 const x=top[0],z=top[2]
 const spread=project([x-dz*w,top[1],z+dx*w])
 function pos(t,l){
  return [a[0]+(b[0]-a[0])*Math.sqrt(t)+(spread[0]-a[0])*l,a[1]+(b[1]-a[1])*t+(spread[1]-a[1])*l]
 }
 for(let i=0;i<19;i++){
  let t=wrap(clock*(.83+(i%5)*.084)+i*.618+cos(i*13),1),lane=(i/18-.5)
  line(fx,pos(t*t,lane),pos(Math.min(1,t*t+.27),lane),.52+width*.018,'#edffff9c')
 }
 halo(fx,b[0],b[1],width*1.16,width*.56,'#b7fcff',.88)
 for(let i=0;i<30;i++){
  let t=wrap(clock*1.21+i*.618,1)
  let [x,y]=pos(1,sin(i*12)*.54)
  fx.globalAlpha=.84*(1-t)
  dot(fx,x+t*width*cos(i*27)*.42,y-width*t*(1-t)*.72,width*(.037+t*.078),width*.064,'#ecffff')
 }
 fx.globalAlpha=1
}
function lights(){
 fx.globalCompositeOperation='screen'
 for(let lamp of model.lamps){
  if(!visible(lamp.pos,.4))continue
  let [x,y,d]=project(lamp.pos)
  if(d>1||x<0||x>W||y<0||y>H)continue
  let r=clamp(scale*lamp.size,2,58)
  let color='#'+lamp.c.toString(16).padStart(6,'0')
  halo(fx,x,y,r,r,color,(.74-day*.34)*(.93+.07*sin(clock*2+x)))
  dot(fx,x,y,Math.max(1,r*.078),Math.max(1,r*.078),'#fffce6')
 }
 fx.globalCompositeOperation='source-over'
}
function wheel(w){
 const [x,y,z]=w.center
 const hub=project(w.center),r=w.r
 if(hub[2]>1||!visible(w.center,.3))return
 let point=(t,q)=>project([x+sin(t)*q,y+cos(t)*q,z])
 for(let i=0;i<40;i++){
  let a=i*tau/40+clock*.14
  for(let q of [r,r*.87])line(fx,point(a,q),point(a+tau/40,q),Math.max(1,scale*.042),'#ffc1e6')
  if(i%2===0){
   let p=point(a,r)
   line(fx,p,hub,.75,'#fdc6f4a1')
   dot(fx,...p.slice(0,2),scale*.09,scale*.085,i%4?'#ffe9c7':'#f26cac')
  }
 }
 dot(fx,hub[0],hub[1],scale*.14,scale*.14,'#ffc399')
}
function balloon(x,y,r){
 sky.save();sky.translate(x,y);sky.scale(r,r)
 const body=new Path2D('M-.23 .85 C-.28 .52 -1 .02 -1 -.59 C-1 -1.92 1 -1.92 1 -.59 C1 .02 .28 .52 .23 .85Z')
 sky.fillStyle='#ffecdb';sky.fill(body)
 sky.save();sky.clip(body)
 for(let i=-2;i<=2;i++){
  let p=new Path2D()
  p.moveTo(0,-1.62);p.bezierCurveTo(i*.73-.29,-1.57,i*.68-.25,-.28,i*.131-.063,.87)
  p.lineTo(i*.131+.063,.87);p.bezierCurveTo(i*.68+.25,-.28,i*.73+.29,-1.57,0,-1.62)
  sky.fillStyle='#f4799a';sky.fill(p)
 }
 let g=sky.createRadialGradient(-.52,-1,.12,-.37,-.92,1.56)
 g.addColorStop(0,'#fffcd692');g.addColorStop(.32,'#ff889510');g.addColorStop(.78,'#63265773');g.addColorStop(1,'#482046cb')
 sky.fillStyle=g;sky.fillRect(-2,-2,4,4);sky.restore()
 for(let i of [-1,1])line(sky,[i*.22,.8],[i*.15,1.23],.024,'#674364')
 sky.fillStyle='#885553';sky.fillRect(-.18,1.16,.36,.33)
 sky.fillStyle='#e99c64';sky.fillRect(-.19,1.16,.38,.07)
 sky.restore()
}
function traffic(){
 let h=Math.min(H,W*1.3)
 balloon(W*.817+sin(az)*W*.13+sin(clock*.075)*16,H*.176+sin(clock*.38)*7,h*.048)
 balloon(W*.063+sin(az)*W*.07+sin(clock*.094)*7,H*.318+cos(clock*.3)*4,h*.019)
 let airX=wrap(clock*8+W*.555+az*W/tau,W+130)-65,airY=H*.137+sin(clock*.31)*4
 const r=h*.029
 dot(sky,airX,airY,r,r*.356,'#a390a8')
 dot(sky,airX,airY-r*.088,r*.91,r*.22,'#fff1dc')
 line(sky,[airX-.24*r,airY+.4*r],[airX+.25*r,airY+.4*r],r*.14,'#775f76')
 let px=W+46-wrap(clock*26+W*.84,W+92),py=H*.112+15*sin(clock*.18)
 line(sky,[px-12,py+3],[px+13,py-3],3,'#696c8f')
 line(sky,[px+2,py-6],[px,py+8],3,'#6e6687')
 line(sky,[px+12,py-3],[px+14,py-8],2,'#76698c')
 for(let i=0;i<7;i++){
  let x=wrap(clock*13+W*.24+i*24,W),y=H*.22+10*sin(i*.8)+3*i
  for(let s of [-1,1])line(sky,[x,y],[x+5*s,y-1.6-2*sin(clock*3+i)],1.5,'#625478')
 }
 for(let i=0;i<8;i++){
  const t=i*.785+clock*(i%2?.025:.051)
  const [x,y,d]=project([cos(t)*(13.5+i*.39),0,sin(t)*(14+i*.28)])
  if(y<H*.32||d>1)continue
  let q=clamp(scale*.022,.26,2)
  sky.save();sky.translate(x,y);sky.scale(q,q)
  line(sky,[-35,6],[24,6],1.2,'#e6f5ffaa')
  line(sky,[-22,4],[12,4],2,'#d7efff98')
  sky.fillStyle=i%2?'#bb6f6b':'#f3c4c6';sky.fill(new Path2D('M-16 -4L18 -6L11 3L-10 3Z'))
  if(i%2){
   line(sky,[0,-46],[0,-4],1.3,'#6a5668')
   sky.fillStyle='#fff4e0';sky.fill(new Path2D('M-2 -45L-16 -9L-2 -9Z'))
   sky.fillStyle='#f5b5c3';sky.fill(new Path2D('M2 -37L16 -9L2 -9Z'))
  }else{sky.fillStyle='#d5faff';sky.fillRect(-6,-11,11,6)}
  sky.restore()
 }
}
export function drawEffects(time,daylight,view,angle,tilt){
 day=daylight;clock=time;scale=view.scale;az=angle
 fx.clearRect(0,0,W,H)
 backdrop(clamp(.277-(tilt-.49)*.63,.085,.42))
 traffic()
 for(let stream of model.falls)waterfall(stream)
 for(let w of model.wind)wheel(w)
 for(let [x,y,z] of model.swings){
  if(!visible([x,y,z]))continue
  let bottom=[]
  for(let sign of [-1,1]){
   let a=project([x+sign*.29,y,z])
   let b=project([x+sign*.29,y-1.14,z+.37*sin(time*1.93)])
   line(fx,a,b,1.2,'#6e543c');bottom.push(b)
  }
  line(fx,bottom[0],bottom[1],scale*.084,'#deb17f')
 }
 lights()
 for(let j=0;j<9;j++){
  let s=sites[j%6],t=time*.44+j*3
  let p=project([s.x+cos(t)*s.r,s.y+.86+sin(t*3)*.52,s.z+sin(t)*s.r])
  for(let sign of [-1,1])dot(fx,p[0]+sign*2,p[1],.65+2.2*Math.abs(sin(time*8+j)),2.68,j%2?'#ffbfed':'#ffe6b4')
 }
}
