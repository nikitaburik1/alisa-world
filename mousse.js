// Mesh exported from Mousse(1).blend, converted to Y-up coordinates.
// Header: vertex count. Vertices: signed XYZ at 1/2000 unit precision.
// Faces: three uint16 indices, sRGB and baked diffuse light.
export async function loadCottage(){
  const response = await fetch('./mousse.bin')
  if (!response.ok) throw new Error('Could not load My Dream cottage')
  const data = new DataView(await response.arrayBuffer())
  const count = data.getUint32(0, true)
  const faces = 4 + count * 6
  if (faces >= data.byteLength || (data.byteLength - faces) % 10)
    throw new Error('Incomplete cottage geometry')
  return function placeCottage(at, triangle){
    const scale = 0.457 / 2000
    const points = Array.from({length: count}, (_, i) => {
      const offset = 4 + i * 6
      return at(
        data.getInt16(offset,true) * scale - 0.36,
        data.getInt16(offset+2,true) * scale + 0.015,
        data.getInt16(offset+4,true) * scale - 0.21
      )
    })
    for(let i = faces; i < data.byteLength; i += 10){
      const a = points[data.getUint16(i,true)]
      const b = points[data.getUint16(i+2,true)]
      const c = points[data.getUint16(i+4,true)]
      const rgb = data.getUint32(i+6) >>> 8
      const light = data.getUint8(i+9) / 128
      triangle(a,b,c,rgb,light)
    }
  }
}
