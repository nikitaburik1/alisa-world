import {boatPose} from './fleet.js'
import {camera,project,model,visible} from './render.js'
import {sites} from './islands.js'
const tau=2*Math.PI,sin=Math.sin,cos=Math.cos
let W,H,sky,fx,images=[],clock=0,day=1,scale=1,az=0
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))

let seed=452
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const stars=Array.from({length:190},()=>[rnd(),rnd(),rnd()])
const ripples=Array.from({length:480},()=>[rnd(),rnd(),rnd()])
export async function atmosphere(){
 images=await Promise.all(['sea','day0','day1','pink0','pink1','stardust'].map(async name=>{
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
export function daylight(seconds){
 const t=clamp((cos(seconds*tau/600)+.26)/.81,0,1)
 return t*t*(3-2*t)
}
let phase
function panorama(index,y,h,alpha,speed,offset){
 if(alpha<.005)return
 const w=h*4096/560
 sky.globalAlpha=alpha
 for(let x=wrap(az/tau*w+clock*speed+offset*w,w)-w;x<W;x+=w)
  sky.drawImage(images[index],x,y,w+.6,h)
 sky.globalAlpha=1
}
function backdrop(horizon){
 const height=cos(phase),warm=Math.exp(-((height/.28)**2)),top=horizon*H
 const dusk=sin(phase)>0
 const tint=(a,b,c)=>'rgb('+a.map((v,i)=>Math.round((v+(b[i]-v)*day)*(1-warm)+c[i]*warm)).join(',')+')'
 const g=sky.createLinearGradient(0,0,0,H)
 g.addColorStop(0,tint([9,13,51],[97,155,234],[84,69,157]))
 g.addColorStop(horizon*.62,tint([34,39,98],[170,205,252],dusk?[239,124,165]:[251,164,188]))
 g.addColorStop(horizon,tint([85,82,147],[255,238,230],dusk?[255,185,101]:[255,221,162]))
 g.addColorStop(horizon+.092,tint([24,44,96],[84,157,209],[161,99,160]))
 g.addColorStop(.68,tint([9,26,64],[20,107,159],[67,66,133]))
 g.addColorStop(1,tint([5,12,42],[23,68,124],[34,41,97]))
 sky.fillStyle=g;sky.fillRect(0,0,W,H)
 sky.save();sky.beginPath();sky.rect(0,0,W,top);sky.clip()
 const dark=clamp((.14-height)*3.2,0,1)
 if(dark>0){
  sky.globalCompositeOperation='screen'
  panorama(5,0,Math.max(top,W*.138),dark*.86,.26,.27)
  for(let [x,y,a] of stars){
   sky.globalAlpha=dark*(.4+.5*sin(x*50+clock*.95)**2)
   dot(sky,wrap(x*W+az*W/tau,W),y*top,a*1.14,a*1.14,'#fffce9')
  }
  sky.globalCompositeOperation='source-over';sky.globalAlpha=1
 }
 const lunar=height<0
 const sx=W*(.5-.14*Math.abs(height)+.33*sin(phase)+.085*sin(az))
 const sy=top*(1-.61*Math.abs(height)),rad=Math.min(H*.03,W*.044)
 const light=lunar?"#d9eaff":"#ffce87"
 const disk=clamp(Math.abs(height)*16,0,1)
 sky.globalAlpha=disk
 halo(sky,sx,sy,rad*10,rad*9,light,disk*(lunar?.22:.51))
 halo(sky,sx,sy,rad*3,rad*3,'#fff8df',.63*disk)
 dot(sky,sx,sy,rad,rad,lunar?'#e4f3ff':'#fffde6')
 sky.restore()
 sky.globalAlpha=.2+.51*day
 sky.drawImage(images[0],-40+12*sin(clock*.24),top,W+80,H-top)
 sky.globalAlpha=1
 for(let j=0;j<2;j++){
  const h=Math.min(top*1.22,H*(j?.215:.274)),y=top-h*(j?.725:.795),alpha=(j?.96:.81)*(.14+.86*day+.49*warm)
  const speed=j?4.7:1.9,shift=j?.53:.11
  panorama(j+1,y,h,Math.min(1,alpha*(1-warm)),speed,shift)
  panorama(j+3,y,h,Math.min(1,alpha*warm),speed,shift)
 }
 halo(sky,sx,top,H*.23,H*.05,light,.22)
 for(let [x,y,a] of ripples){
  let yPos=top+y*(H-top),xPos=x*W+3*sin(clock*.5+30*x)
  sky.globalAlpha=(.04+.19*a)*(.4+.6*day)*Math.pow(.5+.5*sin(clock*1.67+a*73),2)
  dot(sky,xPos,yPos,(1+a*5)*(.5+y),.42+y*.44,'#e4faff')
  sky.globalAlpha=(.15+.34*a)*(1-y)**3
  dot(sky,sx+(x-.5)*(.04+y*.32)*W+4*sin(clock*2+a*33),yPos,1+a*5,.6,light)
 }
 sky.globalAlpha=1

 for(let s of sites){
  const [a,b]=project([s.x,0,s.z]),r=s.r*scale
  halo(sky,a,b,r*1.82,r*1.02,'#5bffe8',.14+.38*day)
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

 for(let i=0;i<6;i++)for(let side of [-1,1]){
  let prev
  for(let j=0;j<=13;j++){
   const [x,,z,a,k]=boatPose(i,clock-.53-j*.16)
   const r=(.14+j*.033)*side*k
   const pt=project([x-sin(a)*r,0,z+cos(a)*r])
   if(prev&&pt[2]<1&&prev[2]<1){
    sky.globalAlpha=(1-j/14)*.55
    line(sky,prev,pt,.6+scale*.014,'#dcffff')
   }
   prev=pt
  }
 }
 sky.globalAlpha=1
}
function waterfall({bottom,w,dx,dz,style,top}){
 if(!visible(bottom,.26))return
 const [x,y]=project(bottom),r=w*scale
 halo(fx,x,y,r*.99,r*.47,'#adfaff',.39+day*.29)
 for(let i=0;i<3;i++){
  const t=wrap(clock*.68+i/3,1)
  fx.strokeStyle='rgba(215,255,255,'+.52*(1-t)+')'
  fx.beginPath();fx.lineWidth=.9;fx.ellipse(x,y,r*(.39+t*.54),r*(.15+t*.29),0,0,tau);fx.stroke()
 }
 const m=style-1
 for(let j=0;j<(r<52?32:68);j++){
  const t=wrap(clock*.93+j*.618,1)
  const u=x+r*(.52+t*.19)*sin(j*41)
  const v=y+t*.14*r*cos(j*26)-.19*r*t*(1-t)*3
  const b=r*(.045+.063*t)*(m===1?.92:1)
  fx.globalAlpha=(1-t)*(.56+.31*day)
  dot(fx,u,v,b,b*.89,m===2?'#fbd2ff':'#eaffff')
 }
 fx.globalAlpha=1
 if(m===1)halo(fx,x,y-r*.41,r*.72,r*.89,'#dbfaff',.48)
 if(m===2&&visible(top,.45)){
  halo(fx,x,y-r*.69,r*.68,r*1.68,'#b389ff',.4)
  for(let j=0;j<42;j++){
   const t=wrap(clock*.38+j*.618,1)
   const [u,v]=project([bottom[0]+(top[0]-bottom[0])*t+sin(j*19+t)*w*.69,top[1]*t,bottom[2]+(top[2]-bottom[2])*t+cos(j*19+t)*w*.69])
   const size=r*.042*(.5+.45*sin(clock*4+j))
   halo(fx,u,v,size*3,size*3,'#ffbaff',.8)
   dot(fx,u,v,size*.22,size,'#fffde5');dot(fx,u,v,size,size*.2,'#fffde5')
  }
 }
 for(let i=0;i<(r<52?38:88);i++){
  const t=wrap(clock*(1.15+.34*sin(i))+i*.618,1)
  const l=w*(.46*sin(i*31)+.17*t*cos(i)),a=.28*t*w*cos(i*4)
  const [u,v]=project([bottom[0]-dz*l+dx*a,w*t*(1-t)*(.66+.56*sin(i*3)),bottom[2]+dx*l+dz*a])
  fx.globalAlpha=(.81-.72*t)*(.52+.48*day)
  dot(fx,u,v,r*(.025+t*.036),r*.038,'#edffff')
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
  halo(fx,x,y,r,r,color,(.73-day*.65)*(.93+.07*sin(clock*2+x)))
  dot(fx,x,y,Math.max(.5,r*.048),Math.max(.5,r*.048),'#fffce6')
 }
 fx.globalCompositeOperation='source-over'
}
export function drawEffects(time,daylight,view,angle,tilt,seconds=time){
 phase=seconds*tau/600
 day=daylight;clock=time;scale=view.scale;az=angle
 fx.clearRect(0,0,W,H)
 backdrop(clamp(.277-(tilt-.49)*.63,.085,.42))
 for(let stream of model.falls)waterfall(stream)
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
 const amount=clamp((.06-cos(phase))/.22,0,1)
 if(!amount)return
 for(let j=0;j<78;j++){
  const s=sites[j%6],t=time*.32+j*3.71,a=j*2.39+sin(t)*.18
  const p=[s.x+cos(a)*s.r*.89,s.y+.54+sin(t*2)*.36,s.z+sin(a)*s.r*.89]
  if(!visible(p))continue
  const [x,y]=project(p),pulse=amount*(.28+.7*sin(t*4.2)**2)
  halo(fx,x,y,3,3,'#ffde69',pulse*.57)
  fx.globalAlpha=pulse
  dot(fx,x,y,.79,.79,'#fff6ae')
  fx.globalAlpha=1
 }
}
