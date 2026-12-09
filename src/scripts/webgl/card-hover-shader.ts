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

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      val += amp * noise2D(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 coverUv = getCoverUv(vUv, uPlaneRes, uImageRes);
    vec3 color = texture2D(uTexture, coverUv).rgb;

    float aspect = uPlaneRes.x / max(uPlaneRes.y, 1.0);
    vec2 foilCoord = vec2(vUv.x * aspect, vUv.y);
    vec2 p = foilCoord * 3.1;

    // 3-octave FBM elevation and finite-difference embossed normal
    float eps = 0.016;
    float elev = fbm(p);
    float elevX = fbm(p + vec2(eps, 0.0));
    float elevY = fbm(p + vec2(0.0, eps));
    vec2 grad = vec2(elevX - elev, elevY - elev) / eps;
    vec3 normal = normalize(vec3(-grad * 0.45, 1.0));

    // Subtle brushed collector's foil grain
    float grain = sin((foilCoord.x + foilCoord.y) * 240.0 + elev * 10.0) * 0.5 + 0.5;

    // Overhead pointer-tracking studio light
    vec3 surfPos = vec3(foilCoord, 0.0);
    vec3 lightPos = vec3(uPointer.x * aspect, uPointer.y, 0.44);
    vec3 lightVec = lightPos - surfPos;
    float dist = length(lightVec.xy);
    vec3 L = normalize(lightVec);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);

    float lightFalloff = smoothstep(0.88, 0.0, dist);
    float spec = pow(max(dot(normal, H), 0.0), 20.0);
    float satinSheen = lightFalloff * (0.28 + 0.72 * spec) * (0.86 + 0.14 * grain);

    // Crisp embossed topographic contour lines with subtle lit/deboss relief
    float iso = abs(fract(elev * 8.5 - 0.5) - 0.5);
    float lineWidth = clamp(length(grad) * 0.14, 0.025, 0.12);
    float contour = 1.0 - smoothstep(0.0, lineWidth, iso);
    float bevel = dot(normalize(grad + vec2(0.0001)), L.xy);

    // Silver-champagne & Critical Hit crimson metallic foil tint
    float sweepBoost = 1.0 + 0.55 * uVelocity;
    vec3 foilChampagne = vec3(0.96, 0.92, 0.90);
    vec3 foilCrimson = vec3(0.937, 0.243, 0.290);
    vec3 foilTint = mix(foilChampagne, foilCrimson, 0.26 + 0.22 * smoothstep(0.55, 0.0, dist));

    float hoverMask = uHover;
    color += foilTint * satinSheen * 0.15 * sweepBoost * hoverMask;
    color += foilTint * contour * lightFalloff * (0.14 + 0.10 * max(bevel, 0.0)) * sweepBoost * hoverMask;
    color -= vec3(0.05, 0.05, 0.06) * contour * lightFalloff * max(-bevel, 0.0) * hoverMask;

    // Subtle pointer-weighted crimson edge gleam
    vec2 edgeDist = min(vUv, 1.0 - vUv);
    float border = 1.0 - smoothstep(0.0, 0.022, min(edgeDist.x * aspect, edgeDist.y));
    float edgeLight = smoothstep(0.95, 0.0, dist);
    color += foilCrimson * border * (0.12 + 0.24 * edgeLight) * hoverMask;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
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
  const boundsEl = card.closest<HTMLElement>('[data-webgl-card-bounds]') ?? card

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
    card.style.transform = ''
    card.style.willChange = ''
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
    const rect = boundsEl.getBoundingClientRect()
    const w = Math.max(rect.width, 1)
    const h = Math.max(rect.height, 1)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    material.uniforms.uPlaneRes.value.set(w, h)
  }

  const tick = (now: number) => {
    if (isDisposed) {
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

    if (currentHover >= 0.004 || isHovering) {
      const rotX = (currentPointer.y - 0.5) * 8 * currentHover
      const rotY = (currentPointer.x - 0.5) * 10 * currentHover
      const scale = 1 + 0.012 * currentHover
      card.style.willChange = 'transform'
      card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`
    } else {
      card.style.transform = ''
      card.style.willChange = ''
    }

    if (renderer && scene && camera && material) {
      material.uniforms.uHover.value = currentHover
      material.uniforms.uPointer.value.copy(currentPointer)
      material.uniforms.uVelocity.value = currentVelocity
      material.uniforms.uTime.value = elapsed
      renderer.render(scene, camera)
    }

    if (!isHovering && currentHover < 0.004 && currentVelocity < 0.004) {
      if (renderer) {
        renderer.domElement.style.opacity = '0'
      }
      card.style.transform = ''
      card.style.willChange = ''
      rafId = 0
      return
    }

    rafId = window.requestAnimationFrame(tick)
  }

  const ensureLoop = () => {
    if (rafId === 0 && !isDisposed) {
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
    resizeObserver.observe(boundsEl)
    syncSize()
  }

  boundsEl.addEventListener('pointerenter', () => {
    isHovering = true
    targetHover = 1
    initWebGL()
    if (renderer && texture?.image) {
      renderer.domElement.style.opacity = '1'
    }
    ensureLoop()
  })

  boundsEl.addEventListener('pointermove', (event) => {
    const rect = boundsEl.getBoundingClientRect()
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

  boundsEl.addEventListener('pointerleave', () => {
    isHovering = false
    targetHover = 0
    hasMoved = false
    ensureLoop()
  })

  const link = card.closest('a')
  link?.addEventListener('click', () => {
    isHovering = false
    targetHover = 0
    card.style.transform = ''
    card.style.willChange = ''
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
