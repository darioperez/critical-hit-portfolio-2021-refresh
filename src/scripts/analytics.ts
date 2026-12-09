declare global {
  interface Window {
    umami?: {
      track: (
        eventName: string,
        eventData?: Record<string, string | number | boolean>,
      ) => void
    }
  }
}

export function trackEvent(
  eventName: string,
  data?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return
  try {
    if (data && Object.keys(data).length > 0) {
      window.umami?.track(eventName, data)
    } else {
      window.umami?.track(eventName)
    }
  } catch {
    // No-op when blocked or unavailable
  }
}

const LAB_DEMO_IDS = [
  'shader-inspector',
  'bayesian-cro',
  'token-matrix',
] as const

export function initAnalyticsTracking(): void {
  if (typeof window === 'undefined') return
  if (document.documentElement.dataset.analyticsBound === 'true') return
  document.documentElement.dataset.analyticsBound = 'true'

  const trackedLabDemos = new Set<string>()

  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null
    if (!target) return

    if (target.closest('[data-copy-email]')) {
      trackEvent('copy-email')
      return
    }

    const mailtoLink = target.closest<HTMLAnchorElement>('a[href^="mailto:"]')
    if (mailtoLink) {
      trackEvent('mailto-click')
      return
    }

    if (target.closest('[data-print-resume]')) {
      trackEvent('resume-print')
      return
    }

    const resumeTab = target.closest<HTMLElement>('[data-resume-tab]')
    if (resumeTab?.dataset.resumeTab) {
      trackEvent('resume-track', { track: resumeTab.dataset.resumeTab })
      return
    }

    const labControl = target.closest('button, input')
    if (labControl) {
      for (const demoId of LAB_DEMO_IDS) {
        if (!trackedLabDemos.has(demoId) && target.closest(`#${demoId}`)) {
          trackedLabDemos.add(demoId)
          trackEvent('lab-interact', { demo: demoId })
          break
        }
      }
    }
  })
}
