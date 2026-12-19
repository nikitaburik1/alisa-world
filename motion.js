import {animateFleet,wheelMotion} from './fleet.js'
export const xyz=new Float32Array(9*34000),rgb=new Uint8Array(xyz.length)
let cursor,light,cam
const {sin,cos,min}=Math
function vertex(x,y,z,r,g,b){
 xyz[cursor]=x;rgb[cursor++]=r
 xyz[cursor]=y;rgb[cursor++]=g
 xyz[cursor]=z;rgb[cursor++]=b
}
function place(faces,x,y,z,yaw,s,bank,spin=0,lit=false){
 if(!lit&&y>4)s*=min(1,Math.max(0,(Math.hypot(cam.x-x,cam.y-y,cam.z-z)-5)/5))
 if(!s)return
 const ca=cos(spin),sa=sin(spin)
 const c=cos(yaw)*s,d=sin(yaw)*s,v=cos(bank),u=sin(bank)
 for(let f of faces){
  const a=f.xyz,k=lit?.96+.14*f.light:light*f.light,col=f.color
  let r=min(255,(col>>16)*k+6),g=min(255,((col>>8)&255)*k+7),b=min(255,(col&255)*k+24-18*light)
  for(let i=0;i<9;i+=3){
   const h=a[i+1]*v-a[i+2]*u,w=a[i+2]*v+a[i+1]*u
   const u1=ca*a[i]+sa*h,v1=ca*h-sa*a[i]
   vertex(x+c*u1-d*w,y+v1*s,z+d*u1+c*w,r,g,b)
  }
 }
}
// Independent ballistic filaments with varying launch speeds and breakup.
function cascade({top:[x,h,z],dx,dz,w,style},time){
 const mode=style-1
 const segments=Math.hypot(cam.x-x,cam.y-h,cam.z-z)<18?32:16
 const brightness=mode===2?.82+.18*light:.39+.61*light
 const count=[26,48,32][mode]
 for(let i=0;i<count;i++){
  const phase=i*37.42,lane=(i+.5)/count-.5
  const flow=time*(1.02+.11*cos(phase))+phase
  let X,Y,Z,R
  for(let j=0;j<=segments;j++){
   let t=j/segments,wave=sin((flow-t)*13),s=sin(Math.PI*t)
   let a=t*(.48+.07*cos(phase)+.013*wave)
   let l=lane*w,r=w/count*.57
   let red=33,green=158,blue=203,tone=.26+.14*wave+.15*cos(i*.62)
   if(mode===0){
    a+=.084*sin(i*.76)*t
    l*=1-.14*s
    r*=1+.17*wave
    tone+=.52*Math.pow(Math.max(0,cos((time-t)*15+i*.55)),8)+.39*t**3
   }else if(mode===1){
    const group=Math.floor(i/12),side=(group-1.5)
    l=(lane+.152*sin(phase)*t*t*t)*w*(1+.095*t)
    l+=(side*.029-.052*(i%12-5.5)/6)*s+.024*s*sin(group*7+t*6)
    a+=t*(.139*sin(i*.91)+.12*sin(group*3.86))
    r*=1.45-.55*t+.22*wave
    if(t>.53&&wave<-.88)r*=.12
    red=83;green=186;blue=212;tone+=.19+.23*wave+.28*t
   }else{
    a+=.085*t*sin(phase)
    l=l*(1-.38*s)+.17*t*sin(t*4-time*1.6+i*.13)
    r*=.82+.24*wave
    red=106+71*sin(i*.32+time*1.4);green=131+44*cos(i*.28+time);blue=246
    tone+=.16+.35*wave
   }
   let nx=x+dx*a-dz*l,ny=h*(1-t*t)-.055*(1-t),nz=z+dz*a+dx*l
   if(j){
    const blend=Math.max(0,min(1,tone))
    const cr=min(255,(red+(255-red)*blend)*brightness)
    const cg=min(255,(green+(255-green)*blend)*brightness)
    const cb=min(255,(blue+(255-blue)*blend)*brightness)
    vertex(X+dz*R,Y,Z-dx*R,cr,cg,cb)
    vertex(X-dz*R,Y,Z+dx*R,cr,cg,cb)
    vertex(nx+dz*r,ny,nz-dx*r,cr,cg,cb)
    vertex(nx+dz*r,ny,nz-dx*r,cr,cg,cb)
    vertex(X-dz*R,Y,Z+dx*R,cr,cg,cb)
    vertex(nx-dz*r,ny,nz+dx*r,cr,cg,cb)
   }
   X=nx;Y=ny;Z=nz;R=r
  }
 }
}
export function updateMotion(t,day,falls,camera,wheels=[]){
 cursor=0;light=.49+.54*day;cam=camera.position
 animateFleet(t,place)
 wheelMotion(t,place,wheels)
 for(const f of falls)cascade(f,t)
 if(cursor>xyz.length)throw Error('Motion capacity exceeded')
 return cursor
}
