import * as THREE from 'three'

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexture;
  uniform vec2 uPlaneRes;
  uniform vec2 uImageRes;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uVelocity;
  uniform float uTime;

  vec2 getCoverUv(vec2 uv, vec2 planeRes, vec2 imageRes) {
    float planeAspect = planeRes.x / max(planeRes.y, 1.0);
    float imageAspect = imageRes.x / max(imageRes.y, 1.0);
    vec2 scale = vec2(1.0);

    if (planeAspect > imageAspect) {
      scale.y = imageAspect / planeAspect;
    } else {
      scale.x = planeAspect / imageAspect;
    }

    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 coverUv = getCoverUv(vUv, uPlaneRes, uImageRes);

    float aspect = uPlaneRes.x / max(uPlaneRes.y, 1.0);
    vec2 diff = (vUv - uPointer) * vec2(aspect, 1.0);
    float dist = length(diff);

    float rippleMask = smoothstep(0.55, 0.0, dist) * uHover;
    float wave = sin(dist * 24.0 - uTime * 5.2) * 0.011;
    vec2 dir = normalize(diff + 0.0001);

    // Restrained liquid push + velocity-reactive chromatic split
    vec2 displacedUv = coverUv + dir * rippleMask * (wave + 0.014 * uVelocity);
    float rgbShift = (0.0022 + 0.0055 * uVelocity) * rippleMask;

    float r = texture2D(uTexture, displacedUv + vec2(rgbShift, 0.0)).r;
    float g = texture2D(uTexture, displacedUv).g;
    float b = texture2D(uTexture, displacedUv - vec2(rgbShift, 0.0)).b;
    vec3 color = vec3(r, g, b);

    // Subtle specular sheen near cursor
    float sheen = smoothstep(0.42, 0.0, dist) * uHover * 0.14;
    color += vec3(1.0, 0.92, 0.93) * sheen;

    gl_FragColor = vec4(color, 1.0);
  }
`

interface ActiveCardInstance {
  dispose: () => void
}

let activeInstances: ActiveCardInstance[] = []
let swapBound = false

function mountCardShader(card: HTMLElement): void {
  if (card.dataset.webglCardBound === 'true') return
  card.dataset.webglCardBound = 'true'

  const img = card.querySelector<HTMLImageElement>('img')
  if (!img) return

  let renderer: THREE.WebGLRenderer | null = null
  let scene: THREE.Scene | null = null
  let camera: THREE.OrthographicCamera | null = null
  let geometry: THREE.PlaneGeometry | null = null
  let material: THREE.ShaderMaterial | null = null
  let texture: THREE.Texture | null = null
  let resizeObserver: ResizeObserver | null = null

  let isHovering = false
  let targetHover = 0
  let currentHover = 0
  let targetVelocity = 0
  let currentVelocity = 0
  const targetPointer = new THREE.Vector2(0.5, 0.5)
  const currentPointer = new THREE.Vector2(0.5, 0.5)
  let lastX = 0
  let lastY = 0
  let hasMoved = false
  let rafId = 0
  let lastTime = performance.now()
  let elapsed = 0
  let isDisposed = false

  const cleanup = () => {
    isDisposed = true
    delete card.dataset.webglCardBound
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    resizeObserver?.disconnect()
    geometry?.dispose()
    material?.dispose()
    texture?.dispose()
    if (renderer) {
      renderer.dispose()
      renderer.domElement.remove()
    }
    renderer = null
    scene = null
    camera = null
    geometry = null
    material = null
    texture = null
    resizeObserver = null
  }

  activeInstances.push({ dispose: cleanup })

  const syncSize = () => {
    if (!renderer || !material) return
    const rect = card.getBoundingClientRect()
    const w = Math.max(rect.width, 1)
    const h = Math.max(rect.height, 1)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    material.uniforms.uPlaneRes.value.set(w, h)
  }

  const tick = (now: number) => {
    if (isDisposed || !renderer || !scene || !camera || !material) {
      rafId = 0
      return
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05)
    lastTime = now
    elapsed += dt

    const smooth = 1 - Math.exp(-10 * dt)
    currentHover += (targetHover - currentHover) * smooth
    currentPointer.lerp(targetPointer, smooth)
    targetVelocity *= Math.exp(-5.5 * dt)
    currentVelocity += (targetVelocity - currentVelocity) * smooth

    material.uniforms.uHover.value = currentHover
    material.uniforms.uPointer.value.copy(currentPointer)
    material.uniforms.uVelocity.value = currentVelocity
    material.uniforms.uTime.value = elapsed

    renderer.render(scene, camera)

    if (!isHovering && currentHover < 0.004 && currentVelocity < 0.004) {
      renderer.domElement.style.opacity = '0'
      rafId = 0
      return
    }

    rafId = window.requestAnimationFrame(tick)
  }

  const ensureLoop = () => {
    if (rafId === 0 && renderer) {
      lastTime = performance.now()
      rafId = window.requestAnimationFrame(tick)
    }
  }

  const initWebGL = () => {
    if (renderer || isDisposed) return
    const src = img.currentSrc || img.src
    if (!src) return

    let localRenderer: THREE.WebGLRenderer
    try {
      localRenderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer = localRenderer
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className =
      'pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300'
    card.appendChild(renderer.domElement)

    scene = new THREE.Scene()
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const loadedTex = new THREE.TextureLoader().load(src, (tex) => {
      if (isDisposed || !material) return
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearFilter
      tex.magFilter = THREE.LinearFilter
      material.uniforms.uImageRes.value.set(
        tex.image?.width || img.naturalWidth || 1,
        tex.image?.height || img.naturalHeight || 1,
      )
      if (isHovering && renderer) {
        renderer.domElement.style.opacity = '1'
      }
      ensureLoop()
    })
    texture = loadedTex

    geometry = new THREE.PlaneGeometry(2, 2)
    material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTexture: { value: texture },
        uPlaneRes: { value: new THREE.Vector2(1, 1) },
        uImageRes: {
          value: new THREE.Vector2(
            img.naturalWidth || 1,
            img.naturalHeight || 1,
          ),
        },
        uPointer: { value: currentPointer },
        uHover: { value: 0 },
        uVelocity: { value: 0 },
        uTime: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    })

    const quad = new THREE.Mesh(geometry, material)
    scene.add(quad)

    resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(card)
    syncSize()
  }

  card.addEventListener('pointerenter', () => {
    isHovering = true
    targetHover = 1
    initWebGL()
    if (renderer && texture?.image) {
      renderer.domElement.style.opacity = '1'
    }
    ensureLoop()
  })

  card.addEventListener('pointermove', (event) => {
    const rect = card.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const uvX = THREE.MathUtils.clamp(
      (event.clientX - rect.left) / rect.width,
      0,
      1,
    )
    const uvY = THREE.MathUtils.clamp(
      1 - (event.clientY - rect.top) / rect.height,
      0,
      1,
    )
    targetPointer.set(uvX, uvY)

    if (hasMoved) {
      const dist = Math.hypot(event.clientX - lastX, event.clientY - lastY)
      targetVelocity = Math.min(targetVelocity + dist * 0.015, 1.0)
    }
    lastX = event.clientX
    lastY = event.clientY
    hasMoved = true
    ensureLoop()
  })

  card.addEventListener('pointerleave', () => {
    isHovering = false
    targetHover = 0
    hasMoved = false
    ensureLoop()
  })

  const link = card.closest('a')
  link?.addEventListener('click', () => {
    isHovering = false
    targetHover = 0
    if (renderer) {
      renderer.domElement.style.opacity = '0'
    }
  })
}

function teardownAll() {
  for (const instance of activeInstances) {
    instance.dispose()
  }
  activeInstances = []
}

export function initCardHoverShaders(): void {
  if (typeof window === 'undefined') return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  if (reduced || coarse) return

  if (!swapBound) {
    swapBound = true
    document.addEventListener('astro:before-swap', teardownAll)
  }

  document
    .querySelectorAll<HTMLElement>('[data-webgl-card]')
    .forEach(mountCardShader)
}
