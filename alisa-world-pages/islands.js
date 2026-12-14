// Coordinates are in world units. The ocean surface is at y = 0.
export const sites = [
 {name:'About Me', x:-6.6,y:2.55,z:-7.7,r:5.25, height:7, tag:[-3,5,0]},
 {name:'Education',x:.1,y:1.55,z:-1.3,r:3.12,height:2.7,tag:[-.8,3.8,0]},
 {name:'Hobbies',x:-8.3,y:1.25,z:3.1,r:3.35,height:2.4,tag:[-1,3.2,0]},
 {name:'Music',x:.35,y:1.35,z:9.25,r:3.3,height:2.45,tag:[2.75,2.4,.4]},
 {name:'My Dream',x:7.45,y:1.6,z:4.2,r:3.7,height:3.15,tag:[2,3.7,0]},
 {name:'Skills',x:7.6,y:2,z:-6.7,r:3.36,height:4,tag:[.5,4.7,0]}
]
const tau=Math.PI*2, sin=Math.sin,cos=Math.cos
export function makeWorld(fine=false){
 let seed=893
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const between=(a,b)=>a+(b-a)*random()
 const pick=list=>list[Math.floor(random()*list.length)]
 const vertices=[], colors=[], lamps=[],falls=[],swings=[],wind=[],extras=[]
 const cream=0xffe6c6,iron=0x465573,glass=0x667faa,wood=0x95584b,rose=0xff78ae,
 plum=0x804888,gold=0xffcb70, mint=0x67ecf8, pink=0xff60ce, lilac=0xc689ff
 let ox=0,oy=0,oz=0, angle=0, detail=false
 function origin(x=0,y=0,z=0,a=0){ox=x;oy=y;oz=z;angle=a}
 function at(x,y,z){return [ox+x*cos(angle)-z*sin(angle),oy+y,oz+z*cos(angle)+x*sin(angle)]}
 function tri(a,b,c,col,bright){
   const buffer=detail?extras:vertices
   buffer.push(...a,...b,...c)
   colors.push(col,bright)
 }
 function quad(a,b,c,d,col,bright){
  tri(a,b,c,col,bright);tri(a,c,d,col,bright)
 }
 function box(x,y,z,w,h,d,col,light=0,rot=0){
  const ring=[]
  for(let i=0;i<4;i++){
   let dx=i===0||i===3?-w*.5:w*.5,dz=i<2?-d*.5:d*.5
   ring.push(at(x+dx*cos(rot)-dz*sin(rot),y,z+dz*cos(rot)+dx*sin(rot)))
  }
  let top=ring.map(([a,b,c])=>[a,b+h,c])
  for(let i=0;i<4;i++){
   let j=(i+1)%4
   quad(ring[i],ring[j],top[j],top[i],col,light||(.64+.26*cos(i*tau/4+angle+rot+1.6)))
  }
  quad(...top,col,light||1.14);quad(...ring,col,light||.46)
 }
 function cylinder(x,y,z,r,h,col,topR=r,n=16,light=0,stretch=1){
  const bottom=at(x,y,z),top=at(x,y+h,z)
  function pt(i,radius,dy){return at(x+cos(i*tau/n)*radius,y+dy,z+sin(i*tau/n)*radius*stretch)}
  for(let i=0;i<n;i++){
   let a=pt(i,r,0),b=pt(i+1,r,0),c=pt(i+1,topR,h),d=pt(i,topR,h)
   quad(a,b,c,d,col,light||(.66-.29*cos((i+.5)*tau/n+angle+.32)))
   if(topR)tri(top,d,c,col,light||1.13)
  }
 }
 function ball(x,y,z,r,h,col,n=7,rows=4,rough=.12,lit=0){
  let previous
  for(let j=0;j<=rows;j++){
   let elev=(j/rows-.5)*Math.PI
   let ring=[]
   for(let i=0;i<n;i++){
    let a=(i+(j%2)*.46)*tau/n,rad=r*cos(elev)*(1+rough*between(-1,1))
    ring.push(at(x+rad*cos(a),y+h*sin(elev),z+rad*sin(a)))
   }
   if(previous)for(let i=0;i<n;i++){
    const k=(i+1)%n
    const l=lit||(.45+.56*(j-.5)/rows-.24*cos((i+.5)*tau/n+angle+.46)+rough*between(-.5,.5))
    if(j>1)tri(previous[i],previous[k],ring[i],col,l)
    if(j<rows)tri(ring[i],previous[k],ring[k],col,lit||l*.92)
   }
   previous=ring
  }
 }
 function beam(a,b,w,col,lit=0){
  const [x,y,z]=a,[X,Y,Z]=b
  let dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz)||1
  let span=Math.hypot(dx,dz)||1
  const side=[-dz/span,0,dx/span],up=[dx*dy/span/len,-span/len,dz*dy/span/len]
  if(dx===0&&dz===0){side[0]=1;up[2]=1}
  function corner(pt,i){
   const v=pt.map((s,k)=>s+w*(side[k]*(i<2?1:-1)+up[k]*(i===1||i===2?1:-1))*.5)
   return at(...v)
  }
  for(let i=0;i<4;i++)quad(corner(a,i),corner(a,(i+1)%4),corner(b,(i+1)%4),corner(b,i),col,lit||(.63+i*.13))
 }
 function glow(x,y,z,c,size=.28){lamps.push({pos:at(x,y,z),c,size})}
 const shrubColors=[0x4c976d,0x437865,0x90ad61,0x68986b,0x78a36f]
 function tree(x,z,h,kind,y=0){
  const blossoms=kind===1
  const leaves=blossoms?[0xffabbe,0xff8ab1,0xe66b94,0xffc7cf]:kind===3?[0xb3a0e8,0xdfa3eb]:shrubColors
  cylinder(x,y+.012,z,h*.39,.006,0x405959,h*.39,8,.7,.76)
  cylinder(x,y,z,h*.052,h*.71,wood,h*.023,5)
  if(kind===2){
    for(let i=0;i<3;i++)cylinder(x,y+h*(.2+i*.19),z,h*(.26-.044*i),h*.55,pick([0x286560,0x398574,0x437863]),0,8)
    return
  }
  let count=blossoms?8:5
  for(let i=0;i<count;i++){
   let a=i*2.4,q=i/count,horizontal=h*(.12+q*.17),dx=x+cos(a)*horizontal,dz=z+sin(a)*horizontal
   let cy=y+h*(1-q*.42)
   ball(dx,cy,dz,h*between(.19,.28),h*.236,pick(leaves),6,3,.28)
   if(i%3===0)beam([x,y+.32*h,z],[dx,cy,dz],h*.041,wood)
  }
 }
 function lamp(x,z,y=0){
   cylinder(x,y,z,.035,.61,iron,.021,5)
   cylinder(x,y+.6,z,.074,.14,0xffdf8d,.088,6,2)
   cylinder(x,y+.74,z,.113,.09,wood,0,6)
   glow(x,y+.66,z,gold,.45)
 }
 function cliff(site,index){
  const {x,y,z,r}=site
  origin(x,y,z)
  const n=Math.max(15,Math.round(r*7))
  const grass=[0x82a76c,0x9cae70,0x89a775,0x88af87,0x7d9d65,0x78a286][index%6]
  cylinder(0,-y-.09,0,r*.91,y-.1,0x736877,r*.966,n)
  cylinder(0,-.22,0,r*.97,.22,grass,r*.93,n)
  for(let i=0;i<n;i++){
   const a=tau*i/n,px=cos(a)*r*.918,pz=sin(a)*r*.918
   const size=r*between(.102,.183),h=between(.67,.97)*y
   cylinder(px,-y,pz,size*.93,h,pick([0x92848a,0x8e8382,0x756f79,0xc3a595,0x877987]),size,6)
   cylinder(px,-y+h,pz,size,.09,grass,size*.94,7)
   ball(px*1.12,-y,pz*1.12,size*.51,size*.56,pick([0x706979,0x9a8f84]),5,3)
   if(i%3!==0)ball(px,-.055,pz,size*.77,size*.43,pick(shrubColors),6,3,.31)
   if(i%2===0){
    for(let f=0;f<3;f++)ball(px+between(-.29,.29),.105,pz+between(-.22,.22),.11,.115,pick([rose,cream,0xe46e9f]),5,2)
   }
  }
  if(index>5){tree(0,0,r*1.18,index%3);return}
  for(let i=0;i<18;i++){
   let a=tau*(i+.22)/18
   let px=cos(a)*r*.791,pz=sin(a)*r*.791
   if((pz>0&&Math.abs(px)<r*.5)||i%5===0)continue
   tree(px,pz,between(.74,1.52)*(pz>0?.76:1.08),pick([[1,0,0],[2,2,0],[1,1,0],[3,3,1],[2,2,1],[0,3,2]][index]))
  }
  // The paths and raised ledges cast short contact shadows.
  const backup=seed
  for(let j=0;j<20;j++){
   const a=j*2.4,q=between(.79,.945)*r
   const x=cos(a)*q,z=sin(a)*q
   if(z>0&&Math.abs(x)<.57*r)continue
   if(j%2===0)tree(x,z,between(.54,1.1),index===4?2:index===3?3:index===2?1:0)
   for(let k=0;k<8;k++){
    const dx=x+between(-.27,.27),dz=z+between(-.27,.27)
    ball(dx,between(.11,.31),dz,.135,.134,k%3===0?pick([rose,cream,0xe778a6]):pick(shrubColors),5,2,.22)
   }
  }
  for(let j=0;j<27;j++){
   const a=tau*j/27,q=r*between(.986,1.027)
   const size=between(.055,.185)*r
   const top=-between(.01,.17)
   ball(q*cos(a),top,q*sin(a),size,.18,pick(shrubColors),6,3,.37)
   for(let k=0;k<3;k++){
    const radius=between(.11,.33),sz=between(.08,.27)
    const angle=a+.09*k
    const px=cos(angle)*(r*.96+sz),pz=sin(angle)*(r*.96+sz)
    ball(px,-y+radius*.42,pz,sz*1.65,radius,pick([0x655b69,0xb6a19b,0x837784]),5,3,.31)
   }
   if(j%2===1){
    for(let k=0;k<5;k++)ball(cos(a)*r,-.08*k,sin(a)*r,.13-k*.011,.135,pick(shrubColors),5,2)
   }
  }
  seed=backup
  for(let a of [.71,1.13,2.05,2.43])lamp(r*.73*cos(a),r*.73*sin(a))
  const streams=[[1.64,2.05],[2.16],[1.37],[1.85],[1.1],[1.99]][index]
  for(let a of streams){
   const dx=cos(a),dz=sin(a),w=index===0?1.15:.82
   const start=r*.74,edge=r*1.103
   for(let i=-6;i<=6;i++){
    let t=i*w/13
    let pt=(rad,h)=>[dx*rad-dz*t,h,dz*rad+dx*t]
    let c=pick([0x8fdbed,0x88d4f7,0xe8ffff,0xc2f0ff])
    const line=[pt(start,.105),pt(edge-.24,.105),pt(edge,.02),pt(edge+.095,-.2),pt(edge+.16,-y+.01)]
    for(let j=1;j<line.length;j++)beam(line[j-1],line[j],w*.082,c,1.24)
   }
   falls.push({top:at(dx*edge,.07,dz*edge),bottom:at(dx*(edge+.16),-y,dz*(edge+.16)),w,dx,dz})
  }
 }
 function bridge(first,last){
  const a=sites[first],b=sites[last],dx=b.x-a.x,dz=b.z-a.z
  const dist=Math.hypot(dx,dz),nx=dx/dist,nz=dz/dist
  const length=dist-(a.r+b.r)*.81
  const steps=Math.ceil(length/.24)
  origin()
  function pos(t,offset=0,height=0){
   let d=a.r*.81+length*t
   return [a.x+d*nx-offset*nz,a.y+(b.y-a.y)*t-.32*sin(Math.PI*t)+.113+height,a.z+d*nz+offset*nx]
  }
  for(let i=0;i<steps;i++){
   let t=(i+.5)/steps
   const [x,y,z]=pos(t)
   box(x,y-.09,z,length/steps*.96,.12,.87,i%2?0xc69779:0xb9836a,0,Math.atan2(dz,dx))
  }
  for(let side of [-.413,.413]){
   let n=Math.ceil(length/1.12)
   for(let j=0;j<=n;j++){
    const t=j/n
    let [x,y,z]=pos(t,side)
    box(x,y-.21,z,.077,.69,.077,wood)
    ball(x,y+.49,z,.068,.07,rose,5,3,0,2)
    glow(x,y+.49,z,pink,.31)
    if(j<n){
     beam(pos(t,side,.39),pos((j+1)/n,side,.39),.045,wood)
     beam(pos(t,side,-.13),pos((j+1)/n,side,-.13),.125,wood)
    }
   }
  }
 }
 function tower(x,z,w,h,col,neon){
  box(x,0,z,w,h,w,col)
  box(x,h,z,w*.94,.16,w*.94,cream)
  box(x,h+.16,z,w*.61,.23,w*.62,iron)
  let count=Math.floor(h/.29)
  for(let k=0;k<4;k++){
   let a=k*tau/4
   let point=(dx,dz)=>[x+cos(a)*dx-sin(a)*dz,z+sin(a)*dx+cos(a)*dz]
   for(let j=1;j<count;j++){
    for(let l=-1;l<=1;l++){
     const [px,pz]=point(l*w*.25,w*.505)
     const lit=random()>.58
     box(px,j*.29,pz,w*.193,.145,.028,lit?pick([neon,cream,gold]):0x475479,lit?1.78:.68,a)
    }
   }
   const [px,pz]=point(-w*.466,w*.508)
   box(px,.06,pz,.04,h-.12,.04,neon,1.75)
  }
  glow(x,h+.22,z,neon,.86)
 }
 function city(){
  tower(-.51,-.85,1.42,5.83,0x526387,mint)
  tower(-.51,-.85,.94,6.83,0x627497,lilac)
  cylinder(-.51,6.83,-.85,.15,1.28,iron,.025,8)
  glow(-.51,8.11,-.85,rose,.63)
  for(let [x,z,w,h,c] of [[-2.1,-.38,1.12,3.68,rose],[1.09,-1.23,1.13,4.48,pink],[-3.13,.53,.76,1.84,mint],[.73,.42,1.13,3.12,pink],[-.83,.92,1,2.68,lilac],[-1.95,1.64,.85,1.61,gold],[2,-2.16,.85,2.45,mint]])tower(x,z,w,h,glass,c)
  for(let [x,z,w,d,c] of [[0,2.2,2.6,.89,pink],[2.34,1.4,1.48,1.13,mint],[-2.2,2.57,1.23,.83,gold]]){
   box(x,0,z,w,1,d,cream);box(x,.35,z,w+.04,.44,d+.04,iron)
   box(x,.88,z,w+.09,.12,d+.09,c,1.88)
   for(let k=0;k<4;k++)box(x+(k-1.5)*w/4,.38,z+d*.52,w*.16,.31,.06,c,1.72)
  }
  for(let s of [-1,1])beam([2.9+s*.8,0,-.09],[2.9,1.97,-.09],.11,cream)
  for(let i=0;i<32;i++){
   const t=i*tau/32
   const q=a=>[2.9+Math.sin(a)*1.52,1.97+Math.cos(a)*1.52,-.04]
   beam(q(t),q(t+tau/32),.041,rose,1.47)
   if(i%2===0)beam(q(t),[2.9,1.97,-.04],.014,cream)
  }
  wind.push({center:at(2.9,1.97,-.04),r:1.52})
 }
 function school(){
  for(let s of [-1,1]){
   box(1.34*s,0,-.28,1.16,1.66,1.74,0xcf977d)
   for(let j=0;j<2;j++){
    box(1.34*s,.27+j*.74,-.28,1.2,.43,1.8,glass)
    for(let l=-1;l<=1;l++)box(1.34*s+l*.38,.3+j*.74,.632,.21,.37,.036,cream,1.41)
   }
   box(1.34*s,1.65,-.28,1.34,.16,1.88,cream)
  }
  box(0,0,0,1.76,2.14,1.89,glass)
  for(let i=-2;i<=2;i++)box(i*.383,.26,.989,.125,1.73,.25,cream)
  box(0,2,0,2.18,.25,2.3,cream)
  box(0,2.23,0,2.14,.085,2.27,0xd1bb92)
  box(0,2.308,0,1.97,.071,2.07,0x645668)
  box(0,2.12,1.148,2.13,.052,.04,mint,1.65)
  for(let i=0;i<5;i++)box(.42+i*.092,2.38,-.4,.046,.16,.51,0xcac0ba)
  for(let i=0;i<3;i++)box(-.49,2.38,i*.14,.38,.07,.095,0x818cb2)
  for(let i=0;i<4;i++)box(0,i*.063,1.69-i*.16,1.95,.069,.29,cream)
  beam([0,2.28,0],[0,3.27,0],.042,iron)
  box(.34,2.83,0,.68,.38,.04,rose)
  for(let s of [-1,1]){
   cylinder(1.44*s,.01,1.16,.43,.18,cream,.46)
   cylinder(1.44*s,.2,1.16,.38,.02,mint)
   cylinder(1.44*s,.2,1.16,.045,.53,0xabf0ff,.014,7)
  }
 }
 function sport(){
  box(-.36,.018,.05,2.58,.075,3.73,cream)
  box(-.36,.1,.05,2.42,.022,3.59,0x429890)
  box(-.36,.13,.05,2.05,.012,3.38,0x5388ad)
  for(let dz of [-1.62,-.91,.96,1.71])box(-.36,.145,dz,2.08,.015,.038,cream)
  for(let dx of [-1.4,-1.17,.45,.68])box(dx,.145,.05,.035,.015,3.35,cream)
  box(-.36,.145,.05,.034,.02,1.87,cream)
  for(let j=0;j<6;j++)box(-.36,.16+j*.05,.05,2.4,.018,.02,iron)
  box(-.36,.49,.05,2.42,.046,.048,cream)
  for(let s of [-1,1])cylinder(-.36+s*1.18,.11,.05,.036,.47,iron)
  box(1.41,0,-.4,1.2,1.4,1.7,cream)
  box(1.41,.4,-.4,1.23,.75,1.73,glass)
  for(let j=0;j<7;j++)box(1.41,1.42,-1.26+j*.28,1.43,.2,.29,j%2?cream:rose)
  for(let s of [-1,1])beam([1.51+s*.36,0,1.21],[1.51,1.41,1.21],.062,wood)
  box(1.51,.49,1.21,.86,.75,.071,cream)
  for(let j=0;j<4;j++)box(1.51,.55+j*.14,1.26,.68,.14,.025,[0x6da364,0xdf9a98,0xffc866,0x8fc0fe][j])
 }
 function music(){
  cylinder(0,0,0,1.79,.49,cream,1.83,32)
  cylinder(0,.49,0,1.56,1.19,iron,1.56,32)
  for(let j=0;j<32;j++){
   let a=tau*j/32
   box(1.58*cos(a),.52,1.58*sin(a),.076,.37+.58*(.5+.5*cos(a*7)),.076,j%2?pink:lilac,2)
  }
  for(let i=0;i<4;i++)cylinder(0,[.48,1.55,1.76,2.05][i],0,1.76-i*.1,.125,i%2?rose:cream,1.78-i*.1,36,1.6)
  cylinder(0,1.7,0,1.41,.54,plum,1.28,32)
  cylinder(0,2.21,0,1.28,.13,iron,1.29,32)
  for(let x of [-.48,.5]){
   ball(x,2.69+x*.2,0,.27,.19,rose,10,5,0,2)
   beam([x+.2,2.7+x*.2,0],[x+.2,3.74+x*.2,0],.11,rose,2)
   glow(x,2.8,0,pink,.67)
  }
  beam([-.32,3.66,0],[.77,3.875,0],.21,rose,2)
 }
 function dream(){
  box(-.33,.01,0,2.64,1.74,2.21,wood)
  for(let i=0;i<10;i++)box(-.33,.08+i*.17,0,2.69,.06,2.24,0xbe8058)
  for(let s of [-1,1]){
   for(let i=0;i<9;i++){
    let w=2.66-i*.29
    box(-.33,1.73+i*.14,s*1.05,w,.15,.13,0xb67c52)
   }
   for(let j=0;j<16;j++){
    let v=j*.105
    box(-.33+s*v,2.98-v*.89,0,.15,.128,2.83,j%3?0x834951:0xa0554e)
   }
   beam([-.33,3.08,s*1.42],[-.33+s*1.71,1.53,s*1.42],.105,cream)
   for(let q of [-1,1]){
    let x=-.33+q*.83
    box(x,.51,s*1.141,.51,.73,.081,0xffbd66,1.84)
    box(x,.51,s*1.191,.046,.75,.09,wood)
    box(x,.85,s*1.191,.54,.04,.09,wood)
    glow(x,.9,s*1.18,gold,.71)
   }
  }
  box(-.33,0,1.16,.55,1.24,.14,0x673f46)
  box(-.33,2.01,1.19,.47,.47,.09,gold,2)
  box(.34,2.32,-.47,.38,.92,.4,0x8f6360)
  box(-.33,.05,1.48,3,.21,.7,0xe7a276)
  for(let i=0;i<4;i++)box(-.33,.04*i,2.39-i*.15,1.1,.07,.18,0xedc697)
  for(let side of [-1,1]){
   const x=-.33+side*1.14
   for(let i=-2;i<3;i++)box(x+i*.16,.23,1.76,.054,.49,.05,wood)
   box(x,.71,1.76,.75,.062,.1,0xdb9470)
   box(-.33+side*1.36,.19,1.41,.11,1.68,.11,wood)
   beam([-.33,3.1,side*1.42],[-.33-side*1.71,1.53,side*1.42],.105,cream)
  }
  for(let i=0;i<17;i++)ball(-1.6+Math.sin(i*9)*.3,.21,-1.3+i*.16,.225,.245,i%2?rose:cream,6,3)
  box(-.33,.66,1.24,.31,.38,.036,gold,1.67)
  box(-.125,.61,1.253,.058,.07,.045,gold,1.74)
  for(let x of [1.57,2.58])box(x,0,.4,.092,1.73,.092,wood)
  box(2.07,1.64,.4,1.27,.125,.11,wood)
  swings.push(at(2.07,1.63,.43))
 }
 function observatory(){
  cylinder(0,0,0,1.8,.31,cream,1.77,32)
  cylinder(0,.31,0,1.58,1.34,0x423e6a,1.58,36)
  for(let j=0;j<24;j++){
   let a=tau*j/24
   box(1.59*cos(a),.58,1.59*sin(a),.1,.69,.1,j%3?lilac:mint,1.8)
  }
  cylinder(0,1.57,0,1.83,.23,cream,1.8,32)
  cylinder(0,1.85,0,1.62,.08,lilac,1.62,36,2)
  ball(0,1.85,0,1.46,1.49,0x9f9ee7,24,16,.015)
  for(let j=0;j<12;j++){
   let a=tau*j/12
   const pos=t=>[1.49*cos(a)*cos(t),1.85+1.52*sin(t),1.49*sin(a)*cos(t)]
   for(let i=0;i<8;i++)beam(pos(i*tau/32),pos((i+1)*tau/32),.036,cream,1.52)
  }
  beam([.5,2.31,.2],[1.87,3.34,.48],.37,iron)
  beam([1.74,3.24,.45],[1.92,3.39,.49],.45,gold,1.52)
  glow(0,2.32,1.31,lilac,.92)
 }
 sites.forEach((s,i)=>{
  cliff(s,i)
  origin(s.x,s.y,s.z,[.079,.22,-.28,-.16,-.29,0][i])
  ;[city,school,sport,music,dream,observatory][i]()
 })
 for(let pair of [[0,1],[0,2],[1,5],[1,3],[2,3],[3,4],[4,5]])bridge(...pair)
 for(let [x,z,r] of [[-15,-2,1.35],[13.2,-1,.91],[-5,9,.68],[5.3,11,.85],[1.1,-14,.85],[-13,8,1.21],[16,-11,1.58]]){
  cliff({x,y:.59,z,r},6)
 }
 detail=true
 for(const s of sites){
  origin(s.x,s.y,s.z)
  for(let j=0;j<88;j++){
   let a=random()*tau,q=between(.72,.93)*s.r,x=cos(a)*q,z=sin(a)*q
   let h=between(.07,.22)
   if(fine){
    beam([x,0,z],[x+.025,h,z],.017,0x599248)
    ball(x+.025,h,z,.043,.053,pick([cream,rose,0xee8aaa,gold]),5,2)
   }
  }
 }
 return {positions:new Float32Array(vertices.concat(extras)),colors,lamps,falls,swings,wind}
}
