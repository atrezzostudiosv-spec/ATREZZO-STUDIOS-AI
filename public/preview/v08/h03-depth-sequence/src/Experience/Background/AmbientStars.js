import * as THREE from 'three'

// Decorative background only. Shares the existing background scene, camera and renderer.
// Three depth bands with restrained ambient drift and scroll parallax; no input listeners or RAF.
const MAX_POINTS = 320
const vertexShader = `
  attribute vec4 aStar;
  attribute vec3 aTint;
  uniform float uTime;
  uniform float uDepth;
  uniform float uAspect;
  uniform float uDpr;
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float depth = aStar.x;
    float phase = aStar.y;
    float slow = uTime * (0.09 + depth * 0.06);
    vec2 drift = vec2(
      sin(slow + phase) * (0.035 + depth * 0.045) / max(uAspect, 0.5),
      cos(slow * 0.7 + phase) * (0.022 + depth * 0.034)
    );
    vec2 p = position.xy + drift;
    p.x += uDepth * (0.05 + depth * 0.10) / max(uAspect, 0.5);
    p.y += uDepth * (0.04 + depth * 0.12);
    // Overscan preserves a continuous distribution as the viewport changes.
    gl_Position = vec4(p, 0.0, 1.0);
    float shimmer = 0.82 + 0.18 * sin(uTime * 0.38 + phase);
    gl_PointSize = aStar.z * uDpr;
    vTint = aTint;
    vAlpha = aStar.w * shimmer;
  }
`
const fragmentShader = `
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float soft = 1.0 - smoothstep(0.12, 1.0, d);
    float core = 1.0 - smoothstep(0.0, 0.46, d);
    float a = vAlpha * (soft * 0.78 + core * 0.22);
    if (a < 0.008) discard;
    gl_FragColor = vec4(vTint, a);
  }
`
function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

class AmbientStars {
  constructor(scene) {
    this.scene = scene
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    this.startTime = null
    this.lastWidth = 0
    this.lastHeight = 0
    const random = seededRandom(903024)
    const positions = new Float32Array(MAX_POINTS * 3)
    const attributes = new Float32Array(MAX_POINTS * 4)
    const tints = new Float32Array(MAX_POINTS * 3)
    const colours = [[0.88, 0.91, 1.0], [0.48, 0.65, 1.0], [0.76, 0.58, 0.99]]
    for (let i = 0; i < MAX_POINTS; i++) {
      const depth = [0.22, 0.55, 0.92][i % 3]
      positions.set([(random() * 2 - 1) * 1.13, (random() * 2 - 1) * 1.13, 0], i * 3)
      const phase = random() * Math.PI * 2
      const rare = random() > 0.94
      const size = rare ? 3.8 : 1.8 + depth * 1.05 + random() * 0.55
      const opacity = 0.24 + depth * 0.34 + random() * 0.12
      attributes.set([depth, phase, size, opacity], i * 4)
      tints.set(colours[Math.floor(random() * colours.length)], i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aStar', new THREE.BufferAttribute(attributes, 4))
    geometry.setAttribute('aTint', new THREE.BufferAttribute(tints, 3))
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: {
        uTime: {value: 0}, uDepth: {value: 0},
        uAspect: {value: 1}, uDpr: {value: 1},
      }
    })
    this.points = new THREE.Points(geometry, material)
    this.points.name = 'ATREZZO ambient stars'
    this.points.frustumCulled = false
    this.points.renderOrder = 10
    scene.add(this.points)
  }

  update(time, depth) {
    if (this.startTime === null) this.startTime = time
    const uniforms = this.points.material.uniforms
    uniforms.uTime.value = this.motion.matches ? 0 : (time - this.startTime) * 0.001
    uniforms.uDepth.value = this.motion.matches ? 0 : THREE.MathUtils.clamp(depth || 0, 0, 1)
  }

  syncViewport(renderer) {
    const canvas = renderer.domElement
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    const uniforms = this.points.material.uniforms
    uniforms.uDpr.value = renderer.getPixelRatio()
    uniforms.uAspect.value = width / height
    if (width !== this.lastWidth || height !== this.lastHeight) {
      this.lastWidth = width
      this.lastHeight = height
      const count = THREE.MathUtils.clamp(Math.round(width * height / 4600), 72, MAX_POINTS)
      this.points.geometry.setDrawRange(0, count)
    }
  }

  dispose() {
    this.scene.remove(this.points)
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}

export { AmbientStars }
