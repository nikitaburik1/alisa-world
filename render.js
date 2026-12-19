import {xyz,rgb,updateMotion} from './motion.js'
let moving,layer
import {loadCottage} from './mousse.js'
let placeCottage
import * as T from './three.js'
import {makeWorld,sites} from './islands.js'

export const camera=new T.PerspectiveCamera(36,1,.1,220)
const matrix=new T.Matrix4(),point=new T.Vector3()
// Shared height field for soft contact shadows and masking particles behind terrain.
const resolution=13, side=544
const heights=new Float32Array(side*side)
function fieldIndex(x,z){
 return Math.round(z*resolution+side/2)*side+Math.round(x*resolution+side/2)
}
function buildField(){
 const xyz=model.positions
 heights.fill(0)
 for(let i=0;i<xyz.length;i+=3){
  let index=fieldIndex(xyz[i],xyz[i+2])
  const h=xyz[i+1]
  if(heights[index]>=h)continue
  for(let n=-1;n<=1;n++)for(let m=-1;m<=1;m++){
   const k=index+n*side+m
   heights[k]=Math.max(heights[k],h)
  }
 }
 for(const s of sites){
  for(let dx=-s.r;dx<=s.r;dx+=.06)for(let dz=-s.r;dz<=s.r;dz+=.06){
   if(dx*dx+dz*dz<s.r*s.r*.91){
    const i=fieldIndex(s.x+dx,s.z+dz)
    heights[i]=Math.max(s.y,heights[i])
   }
  }
 }
}
let depthView
let width,height,ratio=1,ctx,renderer,geometry,software,stage,output,mesh
let colorBuffer,initialLight=-10,exact=false,staticWorld
export let model
export function project(p){
 point.set(...p).applyMatrix4(matrix)
 return [(point.x+1)*width/2,(1-point.y)*height/2,point.z]
}
export function orient(view,angle,pitch,distance,target,offset){
 const radius=distance*Math.cos(pitch)
 camera.position.set(target[0]+radius*Math.sin(angle),target[1]+distance*Math.sin(pitch),target[2]+radius*Math.cos(angle))
 camera.lookAt(...target)
 camera.updateMatrixWorld()
 camera.aspect=width/height
 camera.updateProjectionMatrix()
 camera.projectionMatrix.elements[8]=-offset[0]*2
 camera.projectionMatrix.elements[9]=offset[1]*2
 matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 view.scale=camera.projectionMatrix.elements[5]*height*.5/distance
 view.depth=distance
}
export function size(w,h,pixelRatio){
 width=w;height=h;ratio=pixelRatio
 const rw=Math.round(w*ratio),rh=Math.round(h*ratio)
 if(renderer)renderer.setSize(rw,rh,false)
 else{
  output.width=rw;output.height=rh
  reserve()
 }
}
function reserve(){
 const initial=software.base(),positions=initial+64,colors=positions+model.positions.byteLength
 const pixels=(colors+colorBuffer.byteLength+3)&~3
 const depth=pixels+output.width*output.height*4
 const n=output.width*output.height, pos=depth+n*4,col=pos+xyz.byteLength,buf=col+rgb.byteLength,dep=buf+n*4
 const need=dep+n*4-software.memory.buffer.byteLength
 if(need>0)software.memory.grow(Math.ceil(need/65536))
 const data=software.memory.buffer
 layer={pos,col,buf,dep,terrain:new Uint32Array(data,pixels,n),pixels:new Uint32Array(data,buf,n),
  depth:new Float32Array(data,dep,n),vertices:new Float32Array(data,pos,xyz.length),colors:new Uint8Array(data,col,rgb.length),
  image:new ImageData(new Uint8ClampedArray(data,buf,n*4),output.width,output.height)}
 depthView=new Float32Array(data,depth,output.width*output.height)
 new Float32Array(data,positions,model.positions.length).set(model.positions)
 new Uint8Array(data,colors,colorBuffer.length).set(colorBuffer)
 stage={initial,positions,colors,pixels,depth,mtx:new Float32Array(data,initial,16),
    image:new ImageData(new Uint8ClampedArray(data,pixels,depth-pixels),output.width,output.height)}
}
export function detail(value){
 if(exact===value&&model)return
 exact=value
 model=value?makeWorld(placeCottage,true):staticWorld
 colorBuffer=new Uint8Array(model.positions.length)
 initialLight=-10
 if(renderer){
  geometry?.dispose()
  geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(model.positions,3))
  geometry.setAttribute('color',new T.BufferAttribute(colorBuffer,3,true))
  mesh.geometry=geometry
 }else if(width)reserve()
}
function shade(day){
 const light=model.colors
 for(let i=0,k=0;i<light.length;i+=2){
  let col=light[i],intensity=light[i+1],lit=intensity>=1.4
  const cottage=k>=model.cottageStart && k<model.cottageEnd
  const ambient=cottage ? .52+.49*day : .39+.65*day
  let sunlight=lit?1.06:ambient*intensity
  if(!lit){
   const v=model.positions
   const x=(v[k]+v[k+3]+v[k+6])/3,y=(v[k+1]+v[k+4]+v[k+7])/3,z=(v[k+2]+v[k+5]+v[k+8])/3
   for(let j=1;j<=6;j++){
    const dist=j*.22
    if(heights[fieldIndex(x-dist,z+dist*.45)]>y+dist*.82+.07){
     sunlight*=cottage ? .93 : .79;break
    }
   }
   if(y<.3)sunlight*=.81
  }
  let r=(col>>16)*sunlight+(lit?5:12)
  let g=((col>>8)&255)*sunlight+(lit?2:11)
  let b=(col&255)*sunlight+(lit?0:26-12*day)
  if(intensity>=3){
   const u=Math.min(1,Math.max(0,(.33+(intensity-3)*.38-day)/.26))
   const glow=u*u*(3-2*u),glass=(1-glow)*(.45+.55*day)
   r=109*glass+glow*(col>>16)
   g=149*glass+glow*((col>>8)&255)
   b=188*glass+glow*(col&255)
  }
  if(!lit){r+=Math.max(0,intensity-.75)*46*day; b+=14*(1-day)}
  for(let n=0;n<3;n++){
   colorBuffer[k++]=Math.min(255,r)
   colorBuffer[k++]=Math.min(255,g)
   colorBuffer[k++]=Math.min(255,b)
  }
 }
 if(renderer)geometry.attributes.color.needsUpdate=true
 else new Uint8Array(software.memory.buffer,stage.colors,colorBuffer.length).set(colorBuffer)
 initialLight=day
}
export function drawTerrain(day){
 if(Math.abs(day-initialLight)>.015)shade(day)
 if(renderer)return
 const {mtx,initial,positions,colors,pixels,depth,image}=stage
 mtx.set(matrix.elements)
 software.render(output.width,output.height,model.positions.length/9,initial,positions,colors,pixels,depth)
}
export function drawMotion(time,day){
 const length=updateMotion(time,day,model.falls,camera,model.wind)
 if(renderer){
  moving.setDrawRange(0,length/3)
  for(const attr of Object.values(moving.attributes)){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,length)
   attr.needsUpdate=true
  }
  renderer.render(stage,camera)
  return
 }
 const {pos,col,buf,dep,vertices,colors,terrain,pixels,depth,image}=layer
 vertices.set(xyz.subarray(0,length));colors.set(rgb.subarray(0,length))
 software.render(output.width,output.height,length/9,stage.initial,pos,col,buf,dep)
 for(let i=0;i<depth.length;i++)if(depth[i]<=depthView[i])pixels[i]=terrain[i]
 ctx.putImageData(image,0,0)
}
export async function initialize(canvas){
 output=canvas
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
 if(gl){
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setClearColor(0,0)
  stage=new T.Scene()
  mesh=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,
   vertexShader:'varying vec3 tint; void main(){ tint=color.rgb;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec3 tint; void main(){ gl_FragColor=vec4(tint,1.0);}'
  }))
  mesh.frustumCulled=false
  moving=new T.BufferGeometry()
  moving.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
  moving.setAttribute('color',new T.BufferAttribute(rgb,3,true).setUsage(T.DynamicDrawUsage))
  const movers=new T.Mesh(moving,mesh.material)
  movers.frustumCulled=false
  stage.add(mesh,movers)
 }else{
  const response=await fetch('./raster.wasm')
  software=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports
  ctx=canvas.getContext('2d')
 }
 placeCottage=await loadCottage()
 staticWorld=makeWorld(placeCottage)
 detail(false)
 buildField()
 return !!renderer
}

export function visible(pos,tolerance=.21){
 const [x,y,z]=project(pos)
 if(z>=1||x<0||x>=width||y<0||y>=height)return false
 if(!depthView){
  const [a,b,c]=pos
  const dx=camera.position.x-a,dy=camera.position.y-b,dz=camera.position.z-c
  const length=Math.hypot(dx,dy,dz)
  for(let i=tolerance+.05;i<Math.min(26,length);i+=.105){
   let u=i/length
   if(b+dy*u>12)break
   const ground=heights[fieldIndex(a+dx*u,c+dz*u)]
   if(ground>b+dy*u+.1)return false
  }
  return true
 }
 const m=matrix.elements
 const d=m[3]*pos[0]+m[7]*pos[1]+m[11]*pos[2]+m[15]
 const ix=Math.floor(x*output.width/width),iy=Math.floor(y*output.height/height)
 const behind=depthView[iy*output.width+ix]
 return behind===0||1/behind>=d-tolerance
}
