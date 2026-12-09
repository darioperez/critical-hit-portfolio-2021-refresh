import * as THREE from 'three'
import { registerWebGLScene } from '@/scripts/webgl-lifecycle'
import { createTopoBackground } from '@/scripts/webgl/topo-shader'
import { createCHMonolith } from '@/scripts/webgl/ch-monolith'

let isRegistered = false

export function initHeroWebGLScene(): void {
  if (isRegistered) {
    return
  }
  isRegistered = true

  registerWebGLScene('hero-stage', (container) => {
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

    const heroSection = container.closest('section')
    const anchor = heroSection?.querySelector<HTMLButtonElement>(
      '[data-monolith-anchor]',
    )

    renderer.setClearColor(0x09090b, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.domElement.className =
      'block h-full w-full opacity-0 transition-opacity duration-700'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50)
    camera.position.set(0, 0, 9.2)

    const topo = createTopoBackground()
    const monolith = createCHMonolith()
    scene.add(topo.mesh, monolith.group)

    const resolution = new THREE.Vector2(1, 1)
    const pointerUv = new THREE.Vector2(0.68, 0.5)
    const targetPointerUv = new THREE.Vector2(0.68, 0.5)
    const pointerNdc = new THREE.Vector2(0.2, 0.1)
    const targetPointerNdc = new THREE.Vector2(0.2, 0.1)

    let pointerVelocity = 0
    let targetVelocity = 0
    let lastClientX = 0
    let lastClientY = 0
    let hasMoved = false

    let isHovered = false
    let isLockedExploded = false
    let scrollProgress = 0
    let isVisible = true
    let isTabHidden = document.hidden
    let rafId = 0
    let hasRevealed = false
    let lastTime = performance.now()
    let elapsed = 0

    const syncLayout = () => {
      const rect = container.getBoundingClientRect()
      const width = Math.max(rect.width, 1)
      const height = Math.max(rect.height, 1)
      const isDesktop = window.innerWidth >= 768
      const dpr = Math.min(window.devicePixelRatio || 1, isDesktop ? 2 : 1.5)

      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      resolution.set(width, height)

      camera.aspect = width / height
      camera.updateProjectionMatrix()

      if (!isDesktop || !anchor || anchor.offsetParent === null) {
        monolith.group.visible = false
        return
      }

      const anchorRect = anchor.getBoundingClientRect()
      if (anchorRect.width <= 0 || anchorRect.height <= 0) {
        monolith.group.visible = false
        return
      }

      const cx = (anchorRect.left + anchorRect.width * 0.5 - rect.left) / width
      const cy = (anchorRect.top + anchorRect.height * 0.5 - rect.top) / height
      const ndcX = cx * 2 - 1
      const ndcY = -(cy * 2 - 1)

      const vFovRad = THREE.MathUtils.degToRad(camera.fov)
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * camera.position.z
      const visibleWidth = visibleHeight * camera.aspect

      monolith.group.position.set(
        ndcX * (visibleWidth * 0.5),
        ndcY * (visibleHeight * 0.5),
        0,
      )

      const anchorWorldWidth = (anchorRect.width / width) * visibleWidth
      const scale = THREE.MathUtils.clamp(anchorWorldWidth / 4.9, 0.56, 0.94)
      monolith.group.scale.setScalar(scale)
      monolith.group.visible = true
    }

    const updateScroll = () => {
      if (!heroSection) return
      const rect = heroSection.getBoundingClientRect()
      const denom = Math.max(rect.height * 0.85, 1)
      scrollProgress = THREE.MathUtils.clamp(-rect.top / denom, 0, 1)
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect()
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

      targetPointerUv.set(uvX, uvY)
      targetPointerNdc.set(uvX * 2 - 1, uvY * 2 - 1)

      if (hasMoved) {
        const dx = event.clientX - lastClientX
        const dy = event.clientY - lastClientY
        const dist = Math.hypot(dx, dy)
        targetVelocity = Math.min(targetVelocity + dist * 0.012, 1.0)
      }
      lastClientX = event.clientX
      lastClientY = event.clientY
      hasMoved = true
    }

    const syncPressedState = () => {
      if (anchor) {
        anchor.setAttribute('aria-pressed', String(isLockedExploded))
      }
    }

    const onAnchorEnter = () => {
      isHovered = true
    }

    const onAnchorLeave = () => {
      isHovered = false
    }

    const onAnchorClick = () => {
      isLockedExploded = !isLockedExploded
      syncPressedState()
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
      pointerUv.lerp(targetPointerUv, pointerSmooth)
      pointerNdc.lerp(targetPointerNdc, pointerSmooth)

      targetVelocity *= Math.exp(-4.5 * dt)
      pointerVelocity += (targetVelocity - pointerVelocity) * pointerSmooth

      topo.update(
        elapsed,
        pointerUv,
        pointerVelocity,
        resolution,
        scrollProgress,
      )

      if (monolith.group.visible) {
        monolith.update(dt, elapsed, {
          pointerNdc,
          isHovered,
          isLockedExploded,
          scrollProgress,
        })
      }

      renderer.render(scene, camera)

      if (!hasRevealed) {
        hasRevealed = true
        renderer.domElement.style.opacity = '1'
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

    const resizeObserver = new ResizeObserver(syncLayout)
    resizeObserver.observe(container)
    if (anchor) {
      resizeObserver.observe(anchor)
    }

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
    if (heroSection) {
      intersectionObserver.observe(heroSection)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScrollAndLayout, { passive: true })
    document.addEventListener('visibilitychange', onVisibilityChange)

    if (anchor) {
      anchor.addEventListener('pointerenter', onAnchorEnter)
      anchor.addEventListener('pointerleave', onAnchorLeave)
      anchor.addEventListener('click', onAnchorClick)
    }

    function onScrollAndLayout() {
      updateScroll()
    }

    syncLayout()
    updateScroll()
    syncPressedState()
    ensureLoop()

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScrollAndLayout)
      document.removeEventListener('visibilitychange', onVisibilityChange)

      if (anchor) {
        anchor.removeEventListener('pointerenter', onAnchorEnter)
        anchor.removeEventListener('pointerleave', onAnchorLeave)
        anchor.removeEventListener('click', onAnchorClick)
        anchor.setAttribute('aria-pressed', 'false')
      }

      topo.dispose()
      monolith.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  })
}
