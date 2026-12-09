import * as THREE from 'three'
import { registerWebGLScene } from '@/scripts/webgl-lifecycle'

export type LabGeometryType = 'torus-knot' | 'ch-monolith' | 'icosahedron'
export type LabShaderPreset =
  'obsidian-pbr' | 'fresnel-glsl' | 'blueprint' | 'normal'

// 5x5 Critical Hit Monolith coordinates matching public/assets/brands/ch-mark.svg
const CH_MONOLITH_CELLS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [0, 2],
  [4, 0],
  [3, 1],
  [2, 2],
  [1, 3],
  [0, 4],
  [4, 2],
  [4, 3],
  [4, 4],
  [2, 4],
  [3, 4],
]

/**
 * Combines the 15 translated CH Monolith voxel boxes into one BufferGeometry
 * so custom GLSL vertex shaders deform the silhouette continuously.
 */
function buildChMonolithGeometry(): THREE.BufferGeometry {
  const unitBox = new THREE.BoxGeometry(0.36, 0.36, 0.36, 6, 6, 6)
  const posAttr = unitBox.getAttribute('position')
  const normAttr = unitBox.getAttribute('normal')
  const uvAttr = unitBox.getAttribute('uv')
  const indexAttr = unitBox.getIndex()

  const vertCount = posAttr.count
  const idxCount = indexAttr ? indexAttr.count : 0
  const cellCount = CH_MONOLITH_CELLS.length

  const positions = new Float32Array(cellCount * vertCount * 3)
  const normals = new Float32Array(cellCount * vertCount * 3)
  const uvs = new Float32Array(cellCount * vertCount * 2)
  const indices = new Uint32Array(cellCount * idxCount)

  CH_MONOLITH_CELLS.forEach(([col, row], cellIdx) => {
    const ox = (col - 2) * 0.42
    const oy = (2 - row) * 0.42
    const oz = 0
    const vertOffset = cellIdx * vertCount

    for (let i = 0; i < vertCount; i++) {
      const pBase = (vertOffset + i) * 3
      positions[pBase] = posAttr.getX(i) + ox
      positions[pBase + 1] = posAttr.getY(i) + oy
      positions[pBase + 2] = posAttr.getZ(i) + oz

      normals[pBase] = normAttr.getX(i)
      normals[pBase + 1] = normAttr.getY(i)
      normals[pBase + 2] = normAttr.getZ(i)

      const uBase = (vertOffset + i) * 2
      uvs[uBase] = uvAttr.getX(i)
      uvs[uBase + 1] = uvAttr.getY(i)
    }

    if (indexAttr) {
      const iBase = cellIdx * idxCount
      for (let i = 0; i < idxCount; i++) {
        indices[iBase + i] = indexAttr.getX(i) + vertOffset
      }
    }
  })

  unitBox.dispose()

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  merged.setIndex(new THREE.BufferAttribute(indices, 1))
  merged.computeBoundingSphere()
  return merged
}

function createGeometry(type: LabGeometryType): THREE.BufferGeometry {
  switch (type) {
    case 'ch-monolith':
      return buildChMonolithGeometry()
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(1.18, 3)
    case 'torus-knot':
    default:
      return new THREE.TorusKnotGeometry(0.86, 0.28, 180, 32)
  }
}

const FRESNEL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    float wave = sin(position.y * 3.4 + uTime * 2.1) * cos(position.x * 2.8 - uTime * 1.5);
    vec3 displaced = position + normal * wave * (0.11 * uIntensity);

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    vLocalPos = displaced;

    gl_Position = projectionMatrix * mvPos;
  }
`

const FRESNEL_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uIntensity;

  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.3);

    vec3 obsidian = vec3(0.045, 0.045, 0.065);
    vec3 crimson = vec3(0.937, 0.243, 0.290);
    vec3 highlight = vec3(0.98, 0.94, 0.95);

    vec3 lightDir = normalize(vec3(0.6, 0.8, 0.5));
    float spec = pow(max(dot(reflect(-lightDir, N), V), 0.0), 28.0);

    float rimMix = clamp(fresnel * (0.65 + uIntensity * 0.95), 0.0, 1.0);
    vec3 color = mix(obsidian, crimson, rimMix);
    color += highlight * spec * (0.25 + uIntensity * 0.45);
    color += crimson * smoothstep(-1.2, 1.2, vLocalPos.y) * 0.08 * uIntensity;

    gl_FragColor = vec4(color, 1.0);
  }
`

const BLUEPRINT_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vLocalPos;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    float pulse = sin(position.y * 4.0 - uTime * 2.4) * 0.04 * uIntensity;
    vec3 displaced = position + normal * pulse;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vLocalPos = displaced;
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`

const BLUEPRINT_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vLocalPos;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewDir);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0);

    float gridY = abs(fract(vLocalPos.y * 5.0) - 0.5);
    float gridX = abs(fract(vLocalPos.x * 5.0) - 0.5);
    float contour = 1.0 - smoothstep(0.02, 0.07, min(gridX, gridY));

    float scanPos = mod(uTime * 0.85, 3.2) - 1.6;
    float scanline = exp(-abs(vLocalPos.y - scanPos) * 5.5) * (0.4 + uIntensity * 0.8);

    vec3 base = vec3(0.04, 0.055, 0.085);
    vec3 gridColor = vec3(0.35, 0.72, 0.96);
    vec3 crimson = vec3(0.937, 0.243, 0.290);

    vec3 color = base + gridColor * contour * (0.35 + uIntensity * 0.45);
    color += gridColor * rim * 0.55;
    color += crimson * scanline;

    gl_FragColor = vec4(color, 1.0);
  }
`

const NORMAL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vNormalView;

  void main() {
    float wave = sin(position.x * 3.0 + uTime * 2.0) * 0.05 * uIntensity;
    vec3 displaced = position + normal * wave;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const NORMAL_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec3 vNormalView;

  void main() {
    vec3 color = normalize(vNormalView) * 0.5 + 0.5;
    gl_FragColor = vec4(color, 1.0);
  }
`

interface PresetResources {
  material: THREE.Material
  update: (time: number, intensity: number, wireframe: boolean) => void
}

function createMaterialPreset(preset: LabShaderPreset): PresetResources {
  if (preset === 'fresnel-glsl') {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX,
      fragmentShader: FRESNEL_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.65 },
      },
    })
    return {
      material: mat,
      update: (time, intensity, wireframe) => {
        mat.uniforms.uTime.value = time
        mat.uniforms.uIntensity.value = intensity
        mat.wireframe = wireframe
      },
    }
  }

  if (preset === 'blueprint') {
    const mat = new THREE.ShaderMaterial({
      vertexShader: BLUEPRINT_VERTEX,
      fragmentShader: BLUEPRINT_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.65 },
      },
    })
    return {
      material: mat,
      update: (time, intensity, wireframe) => {
        mat.uniforms.uTime.value = time
        mat.uniforms.uIntensity.value = intensity
        mat.wireframe = wireframe
      },
    }
  }

  if (preset === 'normal') {
    const mat = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERTEX,
      fragmentShader: NORMAL_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.65 },
      },
    })
    return {
      material: mat,
      update: (time, intensity, wireframe) => {
        mat.uniforms.uTime.value = time
        mat.uniforms.uIntensity.value = intensity
        mat.wireframe = wireframe
      },
    }
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x111116,
    roughness: 0.2,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    emissive: 0x3b070c,
    emissiveIntensity: 0.25,
  })
  return {
    material: mat,
    update: (_time, intensity, wireframe) => {
      mat.emissiveIntensity = 0.1 + intensity * 0.75
      mat.wireframe = wireframe
    },
  }
}

export function initLabShaderInspector(): void {
  registerWebGLScene('lab-shader-stage', (container) => {
    const root = document.getElementById('shader-inspector')
    if (!root) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.className =
      'absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing'
    container.appendChild(renderer.domElement)

    const fallback = container.querySelector<HTMLElement>(
      '[data-webgl-fallback]',
    )
    if (fallback) {
      fallback.classList.add('hidden')
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 0, 4.4)

    // Studio three-point lighting for Obsidian PBR material
    const ambient = new THREE.AmbientLight(0xffffff, 0.65)
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4)
    keyLight.position.set(3.2, 4.0, 4.2)
    const crimsonRim = new THREE.PointLight(0xef3e4a, 6.0, 12)
    crimsonRim.position.set(-3.0, -1.6, 2.4)
    const coolRim = new THREE.DirectionalLight(0x93c5fd, 1.1)
    coolRim.position.set(2.5, -3.2, -2.5)
    scene.add(ambient, keyLight, crimsonRim, coolRim)

    let currentGeometryType: LabGeometryType = 'torus-knot'
    let currentPresetType: LabShaderPreset = 'obsidian-pbr'
    let currentIntensity = 0.65
    let currentSpeed = 1.0
    let currentWireframe = false

    let geometry = createGeometry(currentGeometryType)
    let preset = createMaterialPreset(currentPresetType)
    const mesh = new THREE.Mesh(geometry, preset.material)
    scene.add(mesh)

    const vertReadout = root.querySelector<HTMLElement>('[data-shader-verts]')
    const presetReadout = root.querySelector<HTMLElement>(
      '[data-shader-active-label]',
    )

    const syncHud = () => {
      if (vertReadout) {
        const count = geometry.getAttribute('position')?.count ?? 0
        vertReadout.textContent = `${count.toLocaleString()} verts`
      }
      if (presetReadout) {
        presetReadout.textContent = `${currentPresetType} · uIntensity=${currentIntensity.toFixed(2)}`
      }
    }
    syncHud()

    const setGeometry = (next: LabGeometryType) => {
      if (next === currentGeometryType) return
      currentGeometryType = next
      const nextGeo = createGeometry(next)
      mesh.geometry = nextGeo
      geometry.dispose()
      geometry = nextGeo
      syncHud()
    }

    const setPreset = (next: LabShaderPreset) => {
      if (next === currentPresetType) return
      currentPresetType = next
      const prevMat = preset.material
      preset = createMaterialPreset(next)
      mesh.material = preset.material
      prevMat.dispose()
      preset.update(elapsed, currentIntensity, currentWireframe)
      syncHud()
    }

    // Orbit drag state
    let isDragging = false
    let prevX = 0
    let prevY = 0
    let targetRotX = 0.22
    let targetRotY = -0.35
    let currentRotX = 0.22
    let currentRotY = -0.35

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true
      prevX = e.clientX
      prevY = e.clientY
      renderer.domElement.setPointerCapture(e.pointerId)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return
      const dx = e.clientX - prevX
      const dy = e.clientY - prevY
      prevX = e.clientX
      prevY = e.clientY
      targetRotY += dx * 0.009
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.009, -1.35, 1.35)
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return
      isDragging = false
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId)
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', onPointerUp)

    // Control listeners scoped inside #shader-inspector
    const geoButtons = root.querySelectorAll<HTMLButtonElement>(
      '[data-shader-geometry]',
    )
    const presetButtons = root.querySelectorAll<HTMLButtonElement>(
      '[data-shader-preset]',
    )
    const intensityInput = root.querySelector<HTMLInputElement>(
      '[data-shader-intensity]',
    )
    const speedInput = root.querySelector<HTMLInputElement>(
      '[data-shader-speed]',
    )
    const wireframeToggle = root.querySelector<HTMLInputElement>(
      '[data-shader-wireframe]',
    )
    const resetBtn = root.querySelector<HTMLButtonElement>(
      '[data-shader-reset]',
    )
    const intensityValueEl = root.querySelector<HTMLElement>(
      '[data-shader-intensity-val]',
    )
    const speedValueEl = root.querySelector<HTMLElement>(
      '[data-shader-speed-val]',
    )

    const setActivePill = (
      buttons: NodeListOf<HTMLButtonElement>,
      attr: string,
      value: string,
    ) => {
      buttons.forEach((btn) => {
        const active = btn.getAttribute(attr) === value
        btn.setAttribute('aria-pressed', String(active))
        btn.classList.toggle('bg-brand', active)
        btn.classList.toggle('text-white', active)
        btn.classList.toggle('border-brand', active)
        btn.classList.toggle('bg-white/5', !active)
        btn.classList.toggle('text-ink-dark-muted', !active)
        btn.classList.toggle('border-white/10', !active)
      })
    }

    const cleanupListeners: Array<() => void> = []

    geoButtons.forEach((btn) => {
      const handler = () => {
        const val = btn.dataset.shaderGeometry as LabGeometryType | undefined
        if (!val) return
        setGeometry(val)
        setActivePill(geoButtons, 'data-shader-geometry', val)
      }
      btn.addEventListener('click', handler)
      cleanupListeners.push(() => btn.removeEventListener('click', handler))
    })

    presetButtons.forEach((btn) => {
      const handler = () => {
        const val = btn.dataset.shaderPreset as LabShaderPreset | undefined
        if (!val) return
        setPreset(val)
        setActivePill(presetButtons, 'data-shader-preset', val)
      }
      btn.addEventListener('click', handler)
      cleanupListeners.push(() => btn.removeEventListener('click', handler))
    })

    if (intensityInput) {
      const handler = () => {
        currentIntensity = Number.parseFloat(intensityInput.value) || 0
        if (intensityValueEl) {
          intensityValueEl.textContent = currentIntensity.toFixed(2)
        }
        crimsonRim.intensity = 2.5 + currentIntensity * 8.0
        syncHud()
      }
      intensityInput.addEventListener('input', handler)
      cleanupListeners.push(() =>
        intensityInput.removeEventListener('input', handler),
      )
    }

    if (speedInput) {
      const handler = () => {
        currentSpeed = Number.parseFloat(speedInput.value) || 0
        if (speedValueEl) {
          speedValueEl.textContent = `${currentSpeed.toFixed(1)}x`
        }
      }
      speedInput.addEventListener('input', handler)
      cleanupListeners.push(() =>
        speedInput.removeEventListener('input', handler),
      )
    }

    if (wireframeToggle) {
      const handler = () => {
        currentWireframe = wireframeToggle.checked
      }
      wireframeToggle.addEventListener('change', handler)
      cleanupListeners.push(() =>
        wireframeToggle.removeEventListener('change', handler),
      )
    }

    if (resetBtn) {
      const handler = () => {
        targetRotX = 0.22
        targetRotY = -0.35
        currentIntensity = 0.65
        currentSpeed = 1.0
        currentWireframe = false
        if (intensityInput) intensityInput.value = '0.65'
        if (intensityValueEl) intensityValueEl.textContent = '0.65'
        if (speedInput) speedInput.value = '1.0'
        if (speedValueEl) speedValueEl.textContent = '1.0x'
        if (wireframeToggle) wireframeToggle.checked = false
        crimsonRim.intensity = 2.5 + currentIntensity * 8.0
        setGeometry('torus-knot')
        setPreset('obsidian-pbr')
        setActivePill(geoButtons, 'data-shader-geometry', 'torus-knot')
        setActivePill(presetButtons, 'data-shader-preset', 'obsidian-pbr')
        syncHud()
      }
      resetBtn.addEventListener('click', handler)
      cleanupListeners.push(() =>
        resetBtn.removeEventListener('click', handler),
      )
    }

    const syncSize = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(rect.width, 1)
      const h = Math.max(rect.height, 1)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    const resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(container)
    syncSize()

    let isVisible = true
    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting)
        if (isVisible && rafId === 0) {
          lastTime = performance.now()
          rafId = window.requestAnimationFrame(tick)
        }
      },
      { threshold: 0.05 },
    )
    visObserver.observe(container)

    let rafId = 0
    let elapsed = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      if (!isVisible) {
        rafId = 0
        return
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      elapsed += dt * Math.max(currentSpeed, 0.15)

      if (!isDragging) {
        targetRotY += dt * 0.38 * currentSpeed
      }

      const smooth = 1 - Math.exp(-8 * dt)
      currentRotX += (targetRotX - currentRotX) * smooth
      currentRotY += (targetRotY - currentRotY) * smooth
      mesh.rotation.set(currentRotX, currentRotY, 0)

      preset.update(elapsed, currentIntensity, currentWireframe)
      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
      cleanupListeners.forEach((fn) => fn())
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointercancel', onPointerUp)
      resizeObserver.disconnect()
      visObserver.disconnect()
      geometry.dispose()
      preset.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      if (fallback) {
        fallback.classList.remove('hidden')
      }
    }
  })
}
