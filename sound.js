// Wind, surf and waterfalls are filtered noise sources located in the scene.
let audio,master
export let enabled=false
export async function toggle(waterfalls){
 if(!audio){
  const Context=window.AudioContext||window.webkitAudioContext
  audio=new Context()
  master=audio.createGain()
  master.gain.value=0
  master.connect(audio.destination)
  const buffer=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
  let data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  function noise(freq,level,pos){
   const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
   source.buffer=buffer
   source.loop=true
   source.playbackRate.value=.87+Math.random()*.25
   filter.type='lowpass'
   filter.frequency.value=freq
   gain.gain.value=level
   source.connect(filter).connect(gain)
   if(pos){
    const panner=audio.createPanner()
    panner.panningModel='equalpower'
    panner.refDistance=2.7
    panner.rolloffFactor=1.6
    panner.setPosition(...pos)
    gain.connect(panner).connect(master)
   }else{
    gain.connect(master)
    const waves=audio.createOscillator(),waveGain=audio.createGain()
    waves.frequency.value=.11+Math.random()*.065
    waveGain.gain.value=level*.35
    waves.connect(waveGain).connect(gain.gain)
    waves.start()
   }
   source.start(0,Math.random()*4)
  }
  noise(410,.36);noise(1050,.085)
  for(const waterfall of waterfalls)noise(4200,.08,waterfall.bottom)
 }
 await audio.resume()
 enabled=!enabled
 master.gain.setTargetAtTime(enabled?.62:0,audio.currentTime,.11)
 if(!enabled)setTimeout(()=>{if(!enabled)audio.suspend()},720)
 return enabled
}
export function listen(camera,target){
 if(!enabled)return
 const l=audio.listener
 const direction=camera.position.clone().normalize()
 const forward=camera.getWorldDirection(direction)
 l.setPosition(target[0]-forward.x*4,target[1]+1.5,target[2]-forward.z*4)
 l.setOrientation(forward.x,forward.y,forward.z,0,1,0)
}
