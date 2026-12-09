import * as THREE from 'three'
import { registerWebGLScene } from '@/scripts/webgl-lifecycle'
import { createD20Mesh, type D20Theme } from '@/scripts/webgl/d20-mesh'
import { playNat1Thud, playNat20Chime, playRollClick } from '@/scripts/sound-fx'
import { trackEvent } from '@/scripts/analytics'

const registeredD20Ids = new Set<string>()

export function initD20Stage(stageId: string): void {
  if (registeredD20Ids.has(stageId)) {
    return
  }
  registeredD20Ids.add(stageId)

  registerWebGLScene(stageId, (container) => {
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    const theme: D20Theme =
      container.dataset.d20Theme === 'light' ? 'light' : 'dark'
    const wrapper = container.closest('[data-d20-wrapper]')
    const trigger =
      wrapper?.querySelector<HTMLButtonElement>('[data-d20-trigger]')
    const readoutEl = wrapper?.querySelector<HTMLElement>('[data-d20-readout]')
    const pulseEl = wrapper?.querySelector<HTMLElement>('[data-d20-pulse]')
    const fallbackEl = wrapper?.querySelector<HTMLElement>(
      '[data-d20-fallback]',
    )

    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.className =
      'absolute inset-0 block h-full w-full opacity-0 transition-opacity duration-500'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20)
    camera.position.set(0, 0, 4.45)

    const d20 = createD20Mesh(theme)
    scene.add(d20.group)

    // Nat 20 radial spark burst particles
    const SPARK_COUNT = 28
    const sparkPositions = new Float32Array(SPARK_COUNT * 3)
    const sparkColors = new Float32Array(SPARK_COUNT * 3)
    const sparkVelocities = new Float32Array(SPARK_COUNT * 3)
    const crimson = new THREE.Color(0xef3e4a)
    const silver = new THREE.Color(0xf4f4f5)
    for (let i = 0; i < SPARK_COUNT; i++) {
      const c = i % 3 === 0 ? silver : crimson
      sparkColors[i * 3] = c.r
      sparkColors[i * 3 + 1] = c.g
      sparkColors[i * 3 + 2] = c.b
    }
    const sparkGeo = new THREE.BufferGeometry()
    const sparkPosAttr = new THREE.BufferAttribute(sparkPositions, 3)
    sparkGeo.setAttribute('position', sparkPosAttr)
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3))
    const sparkMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const sparks = new THREE.Points(sparkGeo, sparkMat)
    sparks.visible = false
    scene.add(sparks)
    let sparkLife = 0

    const triggerSparkBurst = () => {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const theta = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.4
        const phi = (Math.random() - 0.5) * Math.PI * 0.75
        const speed = 2.2 + Math.random() * 2.4
        const i3 = i * 3
        sparkPositions[i3] = Math.cos(theta) * 0.15
        sparkPositions[i3 + 1] = Math.sin(theta) * 0.15
        sparkPositions[i3 + 2] = 0.35
        sparkVelocities[i3] = Math.cos(theta) * Math.cos(phi) * speed
        sparkVelocities[i3 + 1] = Math.sin(theta) * Math.cos(phi) * speed
        sparkVelocities[i3 + 2] = Math.sin(phi) * speed * 0.8
      }
      sparkPosAttr.needsUpdate = true
      sparkLife = 1.0
      sparkMat.opacity = 1
      sparks.visible = true
    }

    const pointerNdc = new THREE.Vector2(0, 0)
    const targetPointerNdc = new THREE.Vector2(0, 0)

    let isHovered = false
    let isDragging = false
    let suppressNextClick = false
    let dragDistance = 0
    let startClientX = 0
    let startClientY = 0
    let lastClientX = 0
    let lastClientY = 0
    let lastRollFace = 20

    let isVisible = true
    let isTabHidden = document.hidden
    let rafId = 0
    let hasRevealed = false
    let lastTime = performance.now()
    let elapsed = 0
    let readoutTimer: number | undefined
    let pulseTimer: number | undefined
    let missTimer: number | undefined

    const syncSize = () => {
      const rect = container.getBoundingClientRect()
      const width = Math.max(rect.width, 1)
      const height = Math.max(rect.height, 1)
      const isDesktop = window.innerWidth >= 768
      const dpr = Math.min(window.devicePixelRatio || 1, isDesktop ? 2 : 1.5)

      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    const showReadout = (face: number) => {
      const isCrit = face === 20
      const isMiss = face === 1
      trackEvent('d20-roll')

      if (isCrit) {
        playNat20Chime()
        triggerSparkBurst()
        trackEvent('d20-nat20')
      } else if (isMiss) {
        playNat1Thud()
        if (wrapper) {
          wrapper.classList.remove('d20-miss-shake')
          void (wrapper as HTMLElement).offsetWidth
          wrapper.classList.add('d20-miss-shake')
          window.clearTimeout(missTimer)
          missTimer = window.setTimeout(() => {
            wrapper.classList.remove('d20-miss-shake')
          }, 600)
        }
      }

      if (!readoutEl) return

      readoutEl.textContent = isCrit
        ? 'NAT 20 // CRITICAL HIT'
        : isMiss
          ? 'NAT 1 // CRITICAL MISS — ROLLING BACK...'
          : `ROLLED ${face}`
      readoutEl.classList.remove('opacity-0')
      readoutEl.classList.add('opacity-100')

      readoutEl.classList.remove(
        'text-brand-bright',
        'text-brand',
        'text-amber-300',
        'text-amber-700',
        'text-ink-dark-muted',
        'text-ink-muted',
      )
      if (isCrit) {
        readoutEl.classList.add(
          theme === 'dark' ? 'text-brand-bright' : 'text-brand',
        )
      } else if (isMiss) {
        readoutEl.classList.add(
          theme === 'dark' ? 'text-amber-300' : 'text-amber-700',
        )
      } else {
        readoutEl.classList.add(
          theme === 'dark' ? 'text-ink-dark-muted' : 'text-ink-muted',
        )
      }

      if (isCrit && pulseEl) {
        pulseEl.classList.remove('d20-crit-pulse')
        void pulseEl.offsetWidth
        pulseEl.classList.add('d20-crit-pulse')
        window.clearTimeout(pulseTimer)
        pulseTimer = window.setTimeout(() => {
          pulseEl.classList.remove('d20-crit-pulse')
        }, 900)
      }

      window.clearTimeout(readoutTimer)
      readoutTimer = window.setTimeout(() => {
        readoutEl.classList.remove('opacity-100')
        readoutEl.classList.add('opacity-0')
      }, 4500)
    }

    const hideReadout = () => {
      if (!readoutEl) return
      window.clearTimeout(readoutTimer)
      readoutEl.classList.remove('opacity-100')
      readoutEl.classList.add('opacity-0')
    }

    const pickRandomFace = (): number => {
      let next = Math.floor(Math.random() * 20) + 1
      if (next === lastRollFace) {
        next = (next % 20) + 1
      }
      lastRollFace = next
      return next
    }

    const triggerRoll = (impulse?: THREE.Vector2) => {
      hideReadout()
      playRollClick()
      const targetFace = pickRandomFace()
      d20.rollToFace(targetFace, impulse, showReadout)
    }

    const onPointerEnter = () => {
      isHovered = true
    }

    const onPointerLeave = () => {
      isHovered = false
      targetPointerNdc.set(0, 0)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      isDragging = true
      suppressNextClick = false
      dragDistance = 0
      startClientX = event.clientX
      startClientY = event.clientY
      lastClientX = event.clientX
      lastClientY = event.clientY
      trigger?.setPointerCapture(event.pointerId)
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
        const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
        targetPointerNdc.set(
          THREE.MathUtils.clamp(nx, -1, 1),
          THREE.MathUtils.clamp(ny, -1, 1),
        )
      }

      if (!isDragging) return
      const dx = event.clientX - lastClientX
      const dy = event.clientY - lastClientY
      dragDistance += Math.hypot(dx, dy)
      d20.applyDrag(dx, dy)
      lastClientX = event.clientX
      lastClientY = event.clientY
    }

    const onPointerUp = (event: PointerEvent) => {
      if (!isDragging) return
      isDragging = false
      if (trigger?.hasPointerCapture(event.pointerId)) {
        trigger.releasePointerCapture(event.pointerId)
      }

      if (dragDistance >= 6) {
        suppressNextClick = true
        window.requestAnimationFrame(() => {
          suppressNextClick = false
        })
        const impulse = new THREE.Vector2(
          event.clientX - startClientX,
          event.clientY - startClientY,
        )
        triggerRoll(impulse)
      }
    }

    const onClick = () => {
      if (suppressNextClick) {
        suppressNextClick = false
        return
      }
      triggerRoll()
    }

    const tick = (now: number) => {
      if (!isVisible || isTabHidden) {
        rafId = 0
        return
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      elapsed += dt

      const pointerSmooth = 1 - Math.exp(-8 * dt)
      pointerNdc.lerp(targetPointerNdc, pointerSmooth)

      d20.update(dt, elapsed, { isHovered, pointerNdc })

      if (sparkLife > 0) {
        const drag = Math.exp(-3.2 * dt)
        for (let i = 0; i < SPARK_COUNT * 3; i++) {
          sparkPositions[i] += sparkVelocities[i] * dt
          sparkVelocities[i] *= drag
        }
        sparkPosAttr.needsUpdate = true
        sparkLife = Math.max(0, sparkLife - dt * 1.45)
        sparkMat.opacity = sparkLife
        if (sparkLife === 0) {
          sparks.visible = false
        }
      }

      renderer.render(scene, camera)

      if (!hasRevealed) {
        hasRevealed = true
        renderer.domElement.style.opacity = '1'
        if (fallbackEl) {
          fallbackEl.classList.add('opacity-0')
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    const ensureLoop = () => {
      if (rafId === 0 && isVisible && !isTabHidden) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onVisibilityChange = () => {
      isTabHidden = document.hidden
      if (isTabHidden && rafId !== 0) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      } else {
        ensureLoop()
      }
    }

    const resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(container)

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting)
        if (!isVisible && rafId !== 0) {
          window.cancelAnimationFrame(rafId)
          rafId = 0
        } else {
          ensureLoop()
        }
      },
      { threshold: 0.01 },
    )
    intersectionObserver.observe(container)

    const onExternalRoll = (event: Event) => {
      const detail = (event as CustomEvent<{ face?: number }>).detail
      hideReadout()
      playRollClick()
      const targetFace =
        typeof detail?.face === 'number' &&
        detail.face >= 1 &&
        detail.face <= 20
          ? detail.face
          : pickRandomFace()
      d20.rollToFace(targetFace, undefined, showReadout)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('ch:roll-d20', onExternalRoll)

    if (trigger) {
      trigger.addEventListener('pointerenter', onPointerEnter)
      trigger.addEventListener('pointerleave', onPointerLeave)
      trigger.addEventListener('pointerdown', onPointerDown)
      trigger.addEventListener('pointermove', onPointerMove)
      trigger.addEventListener('pointerup', onPointerUp)
      trigger.addEventListener('pointercancel', onPointerUp)
      trigger.addEventListener('click', onClick)
    }

    syncSize()
    ensureLoop()

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
      window.clearTimeout(readoutTimer)
      window.clearTimeout(pulseTimer)
      window.clearTimeout(missTimer)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('ch:roll-d20', onExternalRoll)

      if (trigger) {
        trigger.removeEventListener('pointerenter', onPointerEnter)
        trigger.removeEventListener('pointerleave', onPointerLeave)
        trigger.removeEventListener('pointerdown', onPointerDown)
        trigger.removeEventListener('pointermove', onPointerMove)
        trigger.removeEventListener('pointerup', onPointerUp)
        trigger.removeEventListener('pointercancel', onPointerUp)
        trigger.removeEventListener('click', onClick)
      }

      if (fallbackEl) {
        fallbackEl.classList.remove('opacity-0')
      }

      d20.dispose()
      sparkGeo.dispose()
      sparkMat.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  })
}
