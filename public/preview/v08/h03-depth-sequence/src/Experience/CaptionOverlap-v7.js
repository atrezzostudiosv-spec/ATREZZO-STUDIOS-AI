import * as THREE from 'three'

// Presentation-only adapter: project the visible image planes into the existing caption space.
// No changes to camera, gallery transforms, timing, scroll, or the renderer.
const compactQuery = '(max-width: 1100px), (max-aspect-ratio: 3/2)'
export const MIN_CAPTION_OPACITY = 0.68

export function projectedImageBounds(plane, camera, viewport) {
  if (!plane.visible || plane.material.opacity <= 0.025) return null
  const p = plane.geometry.parameters
  const x = p.width / 2, y = p.height / 2
  plane.updateWorldMatrix(true, false)
  const polygon = [[-x,-y],[x,-y],[x,y],[-x,y]].map(([a,b]) =>
    new THREE.Vector3(a,b,0).applyMatrix4(plane.matrixWorld).applyMatrix4(camera.matrixWorldInverse))
  // Clip against the near plane before projection to avoid mirrored/exploding bounds.
  const clipped = []
  const near = -camera.near - 0.0001
  for (let i=0;i<polygon.length;i++) {
    const a=polygon[i], b=polygon[(i+1)%polygon.length]
    const insideA=a.z<=near, insideB=b.z<=near
    if (insideA) clipped.push(a)
    if (insideA!==insideB) clipped.push(a.clone().lerp(b,(near-a.z)/(b.z-a.z)))
  }
  if (clipped.length<3) return null
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for (const point of clipped) {
    point.applyMatrix4(camera.projectionMatrix)
    const sx=viewport.left+(point.x+1)*viewport.width/2
    const sy=viewport.top+(1-point.y)*viewport.height/2
    left=Math.min(left,sx);right=Math.max(right,sx)
    top=Math.min(top,sy);bottom=Math.max(bottom,sy)
  }
  left=Math.max(viewport.left,left);right=Math.min(viewport.right,right)
  top=Math.max(viewport.top,top);bottom=Math.min(viewport.bottom,bottom)
  if (right<=left || bottom<=top) return null
  return {left,right,top,bottom,opacity:plane.material.opacity}
}

export function captionTarget(rect, bounds) {
  const area=(rect.right-rect.left)*(rect.bottom-rect.top)
  if (area<=0) return 1
  let conflict=0
  for (const image of bounds) {
    const w=Math.max(0,Math.min(rect.right,image.right)-Math.max(rect.left,image.left))
    const h=Math.max(0,Math.min(rect.bottom,image.bottom)-Math.max(rect.top,image.top))
    const covered=w*h/area
    const visible=THREE.MathUtils.smoothstep(image.opacity,0.025,0.8)
    conflict=Math.max(conflict,THREE.MathUtils.smoothstep(covered,0,0.65)*visible)
  }
  return 1-(1-MIN_CAPTION_OPACITY)*conflict
}

export class CaptionOverlap {
  constructor(overlay,gallery) {
    this.gallery=gallery
    this.blocks=[overlay.querySelector('.plane-label-overlay__left'),overlay.querySelector('.plane-label-overlay__right')]
    this.canvas=document.querySelector('.webgl')
    this.compact=matchMedia(compactQuery)
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
    this.current=[1,1]
    this.lastTime=null
    this.rects=null
    this.observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>this.invalidate()):null
    if (this.observer) for (const node of [...this.blocks,this.canvas]) if(node)this.observer.observe(node)
    this.invalidate=this.invalidate.bind(this)
    window.addEventListener('resize',this.invalidate,{passive:true})
  }
  invalidate(){this.rects=null}
  update(camera,time=performance.now()) {
    if (!camera || !this.canvas || this.compact.matches || this.reduced.matches) {
      this.current=[1,1]
      this.lastTime=null
      this.blocks.forEach(el=>{if(el.style.opacity!=='1')el.style.opacity='1'})
      return
    }
    if (!this.rects) this.rects={viewport:this.canvas.getBoundingClientRect(),labels:this.blocks.map(el=>el.getBoundingClientRect())}
    camera.updateMatrixWorld()
    const bounds=this.gallery.planes.map(plane=>projectedImageBounds(plane,camera,this.rects.viewport)).filter(Boolean)
    const dt=this.lastTime===null?16:Math.min(100,Math.max(0,time-this.lastTime))
    this.lastTime=time
    this.blocks.forEach((el,i)=>{
      const target=captionTarget(this.rects.labels[i],bounds)
      const rate=1-Math.exp(-dt/(target<this.current[i]?115:170))
      this.current[i]+=(target-this.current[i])*rate
      if(Math.abs(this.current[i]-target)<0.002)this.current[i]=target
      const value=this.current[i].toFixed(3)
      if(el.style.opacity!==value)el.style.opacity=value
    })
  }
  dispose(){
    this.observer?.disconnect()
    window.removeEventListener('resize',this.invalidate)
    this.blocks.forEach(el=>el.style.removeProperty('opacity'))
  }
}
