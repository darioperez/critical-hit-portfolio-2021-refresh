function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function initScrollChoreography(): void {
  if (typeof window === 'undefined') return
  if (document.documentElement.dataset.scrollEngineBound === 'true') return
  document.documentElement.dataset.scrollEngineBound = 'true'

  let cleanupActive: (() => void) | null = null

  const teardown = () => {
    if (cleanupActive) {
      cleanupActive()
      cleanupActive = null
    }
  }

  const mountPage = () => {
    teardown()

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    document.documentElement.classList.toggle(
      'ch-motion-ready',
      !prefersReducedMotion,
    )

    // 1. One-shot IntersectionObserver reveals
    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal]'),
    )
    let revealObserver: IntersectionObserver | null = null

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.setAttribute('data-reveal', 'visible'))
    } else if (revealEls.length > 0) {
      const pending: HTMLElement[] = []
      const eagerCut = window.innerHeight * 0.96

      revealEls.forEach((el) => {
        if (el.getBoundingClientRect().top < eagerCut) {
          el.setAttribute('data-reveal', 'visible')
        } else {
          pending.push(el)
        }
      })

      if (pending.length > 0) {
        revealObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                entry.target.setAttribute('data-reveal', 'visible')
                revealObserver?.unobserve(entry.target)
              }
            }
          },
          { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
        )
        pending.forEach((el) => revealObserver?.observe(el))
      }
    }

    // 2. Cached DOM queries for passive scroll + rAF driver
    const progressBar = document.querySelector<HTMLElement>(
      '[data-scroll-progress-bar]',
    )
    const isHomePage = window.location.pathname === '/'
    const navLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'),
    )
    const spyTargets: Array<{ href: string; el: HTMLElement }> = isHomePage
      ? [
          {
            href: '/#experience',
            el: document.getElementById('experience'),
          },
          { href: '/#work', el: document.getElementById('work') },
          {
            href: '/#capabilities',
            el: document.getElementById('capabilities'),
          },
        ].filter(
          (item): item is { href: string; el: HTMLElement } => item.el !== null,
        )
      : []

    const heroParallaxEl = document.querySelector<HTMLElement>(
      '[data-hero-parallax]',
    )
    const heroSection = heroParallaxEl?.closest('section') ?? null

    const questSpine = document.querySelector<HTMLElement>('[data-quest-spine]')
    const questSpineFill = document.querySelector<HTMLElement>(
      '[data-quest-spine-fill]',
    )
    const questItems = Array.from(
      document.querySelectorAll<HTMLElement>('[data-quest-item]'),
    )
    const cardParallaxEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-card-parallax]'),
    )

    let rafId = 0

    const updateScrollEffects = () => {
      rafId = 0
      const vh = window.innerHeight

      // Reading progress hairline
      if (progressBar) {
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - vh,
          1,
        )
        const docProgress = clamp(window.scrollY / maxScroll, 0, 1)
        progressBar.style.transform = `scaleX(${docProgress.toFixed(4)})`
      }

      // Navbar Scroll-Spy on Home
      if (isHomePage && spyTargets.length > 0) {
        const triggerBand = vh * 0.42
        let activeHref: string | null = null
        for (const target of spyTargets) {
          const rect = target.el.getBoundingClientRect()
          if (rect.top <= triggerBand && rect.bottom >= 100) {
            activeHref = target.href
          }
        }
        for (const link of navLinks) {
          const href = link.getAttribute('href')
          if (
            href === '/#experience' ||
            href === '/#work' ||
            href === '/#capabilities'
          ) {
            const isActive = href === activeHref
            link.classList.toggle('text-white', isActive)
            link.classList.toggle('text-ink-dark-muted', !isActive)
          }
        }
      }

      // Hero text depth exit
      if (heroSection && heroParallaxEl) {
        if (prefersReducedMotion) {
          heroParallaxEl.style.transform = ''
          heroParallaxEl.style.opacity = ''
        } else {
          const rect = heroSection.getBoundingClientRect()
          const denom = Math.max(rect.height * 0.85, 1)
          const p = clamp(-rect.top / denom, 0, 1)
          if (p <= 0.001) {
            heroParallaxEl.style.transform = ''
            heroParallaxEl.style.opacity = ''
          } else {
            heroParallaxEl.style.transform = `translate3d(0, ${(-24 * p).toFixed(2)}px, 0)`
            heroParallaxEl.style.opacity = (1 - p * 0.42).toFixed(3)
          }
        }
      }

      // Quest Timeline Progress Spine & Node Activation
      if (questSpine && questSpineFill) {
        const spineRect = questSpine.getBoundingClientRect()
        const triggerY = vh * 0.65
        const raw = (triggerY - spineRect.top) / Math.max(spineRect.height, 1)
        const spineProgress = clamp(raw, 0, 1)
        questSpineFill.style.transform = `scaleY(${spineProgress.toFixed(4)})`

        for (const item of questItems) {
          const active = item.getBoundingClientRect().top <= triggerY
          item.setAttribute('data-quest-active', active ? 'true' : 'false')
        }
      }

      // Alternating Case Study Counter-Parallax (Desktop only)
      if (cardParallaxEls.length > 0) {
        const enableCardParallax =
          !prefersReducedMotion && window.innerWidth >= 768
        for (const el of cardParallaxEls) {
          if (!enableCardParallax) {
            el.style.transform = ''
            continue
          }
          const dir = Number.parseFloat(el.dataset.cardParallax || '1')
          const rect = el.getBoundingClientRect()
          const centerRatio = clamp(
            (rect.top + rect.height * 0.5 - vh * 0.5) / Math.max(vh, 1),
            -1,
            1,
          )
          const offset = centerRatio * 12 * dir
          el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`
        }
      }
    }

    const scheduleFrame = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateScrollEffects)
      }
    }

    window.addEventListener('scroll', scheduleFrame, { passive: true })
    window.addEventListener('resize', scheduleFrame, { passive: true })
    updateScrollEffects()

    cleanupActive = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      revealObserver?.disconnect()
      window.removeEventListener('scroll', scheduleFrame)
      window.removeEventListener('resize', scheduleFrame)
    }
  }

  document.addEventListener('astro:page-load', mountPage)
  document.addEventListener('astro:before-swap', teardown)

  if (document.readyState !== 'loading') {
    mountPage()
  }
}
