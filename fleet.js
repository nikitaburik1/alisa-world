import * as T from './three.js'

const {sin,cos,PI}=Math
const TAU=2*PI
const ivory=0xfff1dc, coral=0xf4586b, navy=0x28406a, glass=0x4697b9, brass=0xf9b654
const up = new T.Vector3(0,1,0)

// All models face local +X. Templates are built once, then posed in world space.
function template(build){
 const faces=[]
 const boxGeometry=new T.BoxGeometry()
 const ovalGeometry=new T.SphereGeometry(1,12,7)
 const rodGeometry=new T.CylinderGeometry(1,1,1,6)
 const transform=new T.Matrix4(), quaternion=new T.Quaternion()
 function triangle(a,b,c,color,light){
  if(light===undefined){
   const normal=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize()
   light=.75+.27*normal.y-.16*normal.x+.1*normal.z
  }
  faces.push({xyz:[...a,...b,...c],color,light})
 }
 function add(geo,center,scale,color,rotation){
  quaternion.identity()
  if(rotation)quaternion.copy(rotation)
  transform.compose(new T.Vector3(...center),quaternion,new T.Vector3(...scale))
  const points=geo.attributes.position
  const get=i=>new T.Vector3().fromBufferAttribute(points,geo.index.getX(i)).applyMatrix4(transform)
  for(let i=0;i<geo.index.count;i+=3)triangle(get(i),get(i+1),get(i+2),color)
 }
 function box(center,size,color){add(boxGeometry,center,size,color)}
 function oval(center,radii,color){add(ovalGeometry,center,radii,color)}
 function rod(a,b,r,color){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
  const middle=new T.Vector3(...a).addScaledVector(axis,.5)
  const length=axis.length()
  add(rodGeometry,middle.toArray(),[r,length,r],color,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
 }
 function polygon(coords,color,light){
  const pts=coords.map(p=>new T.Vector3(...p))
  for(let i=1;i<pts.length-1;i++)triangle(pts[0],pts[i],pts[i+1],color,light)
 }
 build({box,oval,rod,polygon})
 return faces
}
function boat(sail,color){
 return template(({box,rod,polygon})=>{
  const stations=[[-.88,.27],[-.54,.35],[.28,.36],[.7,.24],[1,.018]]
  const deck=stations.map(([x,z])=>[x,.255+Math.max(0,x)*.073,z])
  for(let side of [-1,1]){
   const edge=deck.map(([x,y,z])=>[x,y,z*side])
   const trim=edge.map(([x,y,z])=>[x*.98,y-.072,z*.97])
   const keel=edge.map(([x,,z])=>[x*.82,-.045,z*.48])
   const half=edge.map(([x,y])=>[x,y,0])
   for(let j=1;j<edge.length;j++){
    const strip=(a,b,tint,light)=>polygon([a[j-1],a[j],b[j],b[j-1]],tint,light)
    strip(edge,half,0xffd2a0,1)
    strip(edge,trim,ivory,.98)
    strip(trim,keel,color,side>0?.95:.73)
   }
  }
  polygon([[-.88,.26,-.27],[-.88,.26,.27],[-.72,0,.14],[-.72,0,-.14]],color,.74)
  if(sail){
   rod([0,.27,0],[0,2.13,0],.024,navy)
   rod([0,.41,0],[-.77,.41,0],.019,navy)
   for(let side of [-1,1]){
    let tip=[side*.038,side>0?1.86:2.08,0]
    for(let i=0;i<6;i++){
     const hem=t=>[side*(.04+t*.73),.44+.05*t,.21*sin(t*PI)]
     polygon([tip,hem(i/6),hem((i+1)/6)],side>0?ivory:0xff9b91,1.05-.23*i/6)
    }
   }
   polygon([[0,2.14,0],[0,1.96,0],[-.36,2.06,0]],coral,1.2)
  }else{
   box([-.14,.334,0],[.94,.18,.51],ivory)
   box([-.15,.512,0],[.86,.19,.46],navy)
   for(let x of [-.54,-.22,.07,.27])box([x,.515,0],[.037,.19,.49],ivory)
   box([-.13,.637,0],[1,.065,.58],color)
   box([-.38,.735,0],[.16,.14,.18],brass)
   rod([.16,.67,0],[.16,.8,0],.018,ivory)
  }
 })
}
function airship(color){
 return template(({polygon,rod,box,oval})=>{
  function surface(i,j){
   const a=PI*i/18,b=TAU*j/16
   const radius=sin(a)*(.79+.12*cos(a))
   return [1.95*cos(a),radius*cos(b),radius*sin(b)]
  }
  for(let i=0;i<18;i++)for(let j=0;j<16;j++){
   const fabric=i===2||i===15?brass:j%2?ivory:color
   polygon([surface(i,j),surface(i+1,j),surface(i+1,j+1),surface(i,j+1)],fabric,.81+.21*cos((j+.5)*TAU/16)+.09*sin(j*TAU/16))
  }
  for(let s of [-1,1]){
   polygon([[-1.18,0,0],[-1.83,.87*s,0],[-2.15,.88*s,0],[-1.94,0,0]],color,.94)
   polygon([[-1.17,0,0],[-1.79,0,.87*s],[-2.09,0,.81*s],[-1.91,0,0]],ivory,.91)
   for(let x of [-.41,.4])rod([x,-.65,s*.29],[x*.87,-.99,s*.13],.016,navy)
  }
  oval([0,-1.02,0],[.55,.18,.24],0x92534f)
  box([0,-.95,0],[.88,.165,.4],navy)
  for(let i=-2;i<=2;i++)box([i*.16,-.95,0],[.1,.09,.414],0xffda88)
 })
}
function plane(color){
 return template(({oval,box,rod,polygon})=>{
  oval([0,0,0],[1.06,.193,.19],ivory)
  oval([.43,.118,0],[.32,.132,.16],navy)
  oval([.913,0,0],[.2,.184,.185],color)
  rod([-.87,0,0],[.79,0,0],.094,color)
  for(let s of [-1,1]){
   const wing=[[.41,0,0],[.04,.105,s*1.35],[-.22,.114,s*1.32],[-.15,0,0]]
   polygon(wing,ivory,1.03)
   polygon(wing.map(([x,y,z])=>[x,y-.062,z]),color,.87)
   for(let j=0;j<3;j++)rod(wing[j],wing[j+1],.031,color)
   polygon([[-.53,.02,0],[-.88,.06,s*.56],[-1.01,.07,s*.55],[-.94,0,0]],color,.97)
   box([-.17,.04,.176*s],[.66,.08,.033],color)
  }
  polygon([[-.57,.11,0],[-.9,.54,0],[-1.08,.54,0],[-1.01,0,0]],color,1)
 })
}
const propeller=template(({rod})=>rod([1.13,-.41,0],[1.13,.41,0],.036,navy))
const bird=template(({oval,polygon})=>{
 oval([0,0,0],[.29,.078,.084],ivory)
 polygon([[.22,.07,0],[.4,0,0],[.2,-.04,.05]],brass,.94)
 polygon([[-.12,.025,0],[-.41,.09,.14],[-.41,.09,-.14]],0xd9e4f3,.85)
})
const wings=[-1,1].map(side=>template(({polygon})=>{
 const root=[.15,0,0],back=[-.15,-.02,0],tip=[-.07,.165,side*.43],elbow=[.11,.17,side*.41]
 polygon([root,elbow,tip,back],ivory,1)
 polygon([elbow,[-.17,.155,side*.76],[-.24,.148,side*.74],tip],0xe9efff,.91)
 polygon([[-.17,.155,side*.76],[-.33,.102,side*.93],[-.24,.148,side*.74]],navy,.76)
}))

// Low launches cross below the bridges. Tall rigs follow the outer channel.
function route(points){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true)
 curve.arcLengthDivisions=1200
 return curve
}
export const strait=route([[-12.25,-1.3],[-10,-1.28],[-7.6,-1.04],[-5.7,-.39],[-4.12,.6],[-3.1,3.8],[.05,4.14],[2.43,3.25],[4.5,-.35],[7.8,-1.44],[11,-1.95],[13.2,-3.22],[13,-8],[10,-12],[4,-15.8],[-1,-17],[-10,-15],[-13.73,-10],[-13.1,-4.55]])
export const outside=route([[-16,4],[-14,11],[-8,13.2],[-3.5,13.3],[.5,14.75],[6,14.2],[11,10.6],[13,6.6],[16,2],[19,-10],[17,-15],[9,-19],[-6,-19],[-18,-9]])
const fleet=[
 [boat(false,0xed6652),strait,0.16,0.83],
 [boat(false,0x39b8cf),strait,0.355,0.83],
 [boat(false,0xed9942),strait,0.66,0.83],
 [boat(true,navy),outside,0.25,1.04],
 [boat(true,coral),outside,0.54,.93],
 [boat(true,0x187d90),outside,0.91,.84]
]
export function boatPose(i,time){
 const [,path,offset,scale]=fleet[i]
 const period=path===strait?92:147
 const u=((time/period+offset)%1+1)%1
 const p=path.getPointAt(u),v=path.getTangentAt(u)
 return [p.x,.044+.026*sin(time*2.35+i),p.z,Math.atan2(v.z,v.x),scale,.05*sin(2*time+i)]
}
const blueAirship=airship(0x86c1de)
const aerostat=template(({polygon,rod,box,oval})=>{
 // Revolved, scalloped envelope with stitched cream gores.
 const rings=[[.83,.047],[.815,.138],[.769,.246],[.699,.351],[.61,.432],[.511,.492],[.39,.534],[.26,.545],[.128,.532],[0,.49],[-.125,.427],[-.245,.343],[-.358,.255],[-.45,.189],[-.508,.16]]
 const sections=10,steps=sections*4
 function pt(n,i){
  const [h,r]=rings[n],a=TAU*i/steps
  const p=r*(.976-.024*cos(a*sections))
  return [p*cos(a),h,p*sin(a)]
 }
 for(let i=0;i<steps;i++){
  const a=TAU*(i+.5)/steps
  for(let n=0;n<rings.length-1;n++){
   const [y0,r0]=rings[n],[y1,r1]=rings[n+1]
   const dy=y0-y1,dr=r1-r0
   const light=.84+.32*(dy*(.44*sin(a)-.65*cos(a))+.7*dr)/Math.hypot(dy,dr)+.035*sin(a*sections)
   const color=i%4===0?0xffeed3:i%4===1?0xf56a85:i%4===2?0xff8193:0xde496c
   polygon([pt(n,i),pt(n,i+1),pt(n+1,i+1),pt(n+1,i)],color,light)
  }
  polygon([pt(13,i),pt(13,i+1),[0,-.485,0]],0xb34556,.76)
 }
 oval([0,.824,0],[.078,.025,.078],brass)
 oval([0,-.504,0],[.166,.032,.166],0xa34250)
 oval([0,-.543,0],[.056,.065,.056],0xffb644)
 for(const x of [-1,1])for(const z of [-1,1]){
  rod([x*.13,-.441,z*.13],[x*.098,-.71,z*.098],.009,0x603a3a)
 }
 box([0,-.762,0],[.225,.17,.225],0xba7039)
 box([0,-.69,0],[.252,.037,.252],0xffbc68)
 box([0,-.826,0],[.234,.034,.234],0x773f32)
})
// The reference stroke unprojected onto y=8.35 in the home view.
// Negative Z runs behind About Me, beyond the northern cliff.
const circuit=route([[-12.375,3.799],[-13.911,-2.579],[-13.45,-8.5],[-10.1,-13.21],[-6.38,-14.29],[-2.911,-14.22],[3.864,-13.537],[8.479,-11.551],[10.904,-5.531],[11.358,2.359],[10.19,9.533],[8.704,14.393],[7.15,17.612],[5.102,19.415],[3.084,20.3],[1.316,20.478],[-0.082,19.943],[-0.866,18.329],[-0.817,16.081],[0.212,13.92],[1.096,10.952],[1.439,7.706],[0.581,5.308],[-1.078,4.355],[-2.636,5.437],[-4.319,8.469],[-5.957,9.649],[-8.323,9.043],[-10.621,7.301]])
export const lap=144
export function balloonPose(time){
 const t=TAU*time/lap
 const p=circuit.getPointAt(((time/lap+.092)%1+1)%1)
 return [p.x,8.35+.073*sin(12*t),p.z,2*t,.95,.038*sin(17*t)]
}
const planes=[plane(coral),plane(0x428cdf)]
export function animateFleet(time,place){
 fleet.forEach(([object],i)=>place(object,...boatPose(i,time)))
 const balloon=balloonPose(time)
 place(aerostat,...balloon)
 {
  const t=2.54+time*.026,x=16*sin(t),z=-13*cos(t)
  const clearance=1.65*Math.exp(-((x-balloon[0])**2+(z-balloon[2])**2)/14)
  const height=8.9+2.1*Math.exp(-((x+7)**2+(z+8)**2)/26)+.21*sin(time*.45)
  place(blueAirship,x,height+clearance,z,Math.atan2(13*sin(t),16*cos(t)),.78,.045*sin(time*.6))
 }
 planes.forEach((air,i)=>{
  const t=.52+i*PI-time*.125
  const yaw=Math.atan2(-11*sin(t),-15*cos(t))
  const pose=[15*sin(t),10.25+i*.93+.36*sin(t*2),-11*cos(t),yaw,.88,-.25]
  place(air,...pose)
  pose[5]+=time*34
  place(propeller,...pose)
 })
 for(let i=0;i<13;i++){
  const group=i<7?0:1
  const j=i%7,side=j%2?1:-1
  const t=group*PI+.17+time*.105-j*.058
  const r=9+side*j*.32
  const pose=[r*sin(t),6.12+group*1.1+3.99*Math.exp(-((r*sin(t)+7)**2+(8-r*cos(t))**2)/18)+.32*sin(time*1.6+i)+j*.065,-r*cos(t),t,.7,0]
  place(bird,...pose)
  wings.forEach((wing,k)=>{
   pose[5]=(k?1:-1)*(.49*sin(time*6.7+i*.48)-.095)
   place(wing,...pose)
  })
 }
}
// The entire wheel is depth-tested, including the rear rim and the cabin lights.
const ferris=template(({rod,oval})=>{
 const point=(a,r,z)=>[r*sin(a),r*cos(a),z]
 for(let j=0;j<48;j++){
  const a=TAU*j/48,b=TAU*(j+1)/48
  for(const z of [-.10,.10]){
   rod(point(a,1.52,z),point(b,1.52,z),.026,0xff85bf)
   rod(point(a,1.36,z),point(b,1.36,z),.016,0xffbcdb)
   if(j%3===0)rod(point(a,.115,z),point(a,1.52,z),.012,0xffc7e9)
  }
  if(j%3===0)rod(point(a,1.52,-.126),point(a,1.52,.126),.029,0xffde99)
 }
 rod([0,0,-.25],[0,0,.25],.16,0xff8bbe)
 for(let s of [-1,1])oval([0,0,s*.25],[.123,.123,.055],0xffda85)
})
const cabins=[0xff598e,0xffbc60,0x71dce8,0xda95ff].map(paint=>template(({box,rod})=>{
 box([0,-.144,0],[.197,.141,.205],0xffedbd)
 box([0,-.226,0],[.216,.084,.225],paint)
 box([0,-.067,0],[.222,.045,.23],paint)
 rod([0,0,0],[0,-.059,0],.021,0xffdb94)
}))
export function wheelMotion(t,place,wheels){
 for(const {center:[x,y,z],yaw} of wheels){
  const a=t*.14
  place(ferris,x,y,z,yaw,1,0,a,true)
  for(let i=0;i<16;i++){
   const k=i*TAU/16+a,l=1.52*sin(k)
   place(cabins[i%4],x+l*cos(yaw),y+1.52*cos(k),z+l*sin(yaw),yaw,1,0,0,true)
  }
 }
}
