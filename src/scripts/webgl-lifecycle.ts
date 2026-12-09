export type WebGLCleanup = () => void
export type WebGLSceneFactory = (container: HTMLElement) => WebGLCleanup | void

const registeredStages = new Set<string>()

/**
 * Registers a Phase 2 Three.js / OGL / WebGL scene against an Astro
 * <WebGLStage /> container using View Transitions lifecycle hooks.
 *
 * Automatically skips initialization when `prefers-reduced-motion: reduce`
 * is enabled and disposes GPU resources on `astro:before-swap`.
 */
export function registerWebGLScene(
  stageId: string,
  factory: WebGLSceneFactory,
): void {
  if (typeof window === 'undefined' || registeredStages.has(stageId)) {
    return
  }
  registeredStages.add(stageId)

  let activeCleanup: WebGLCleanup | null = null

  const teardown = () => {
    if (activeCleanup) {
      activeCleanup()
      activeCleanup = null
    }
    const container = document.querySelector<HTMLElement>(
      `[data-webgl-stage="${stageId}"]`,
    )
    if (container) {
      delete container.dataset.webglMounted
    }
  }

  const mount = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      teardown()
      return
    }

    const container = document.querySelector<HTMLElement>(
      `[data-webgl-stage="${stageId}"]`,
    )
    if (!container) {
      teardown()
      return
    }

    if (container.dataset.webglMounted === 'true' && activeCleanup) {
      return
    }

    teardown()
    const maybeCleanup = factory(container)
    if (typeof maybeCleanup === 'function') {
      activeCleanup = maybeCleanup
      container.dataset.webglMounted = 'true'
    }
  }

  document.addEventListener('astro:page-load', mount)
  document.addEventListener('astro:before-swap', teardown)

  if (document.readyState !== 'loading') {
    mount()
  }
}
