import {
  isSoundEnabled,
  playNat1Thud,
  playNat20Chime,
  playRollClick,
  playUiTick,
  toggleSoundEnabled,
} from '@/scripts/sound-fx'
import { siteConfig } from '@/data/site'

declare global {
  interface Window {
    rollD20?: () => { roll: number; outcome: string; contact: string }
    __chSheetPrinted?: boolean
  }
}

interface PaletteItem {
  id: string
  group: 'Navigation' | 'Case Studies' | 'Craft Lab' | 'Tactical Actions'
  label: string
  hint: string
  keywords: string
  href?: string
  action?: () => void
}

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const

function printCharacterSheet(): void {
  if (typeof window === 'undefined' || window.__chSheetPrinted) return
  window.__chSheetPrinted = true

  const badgeStyle =
    'background:#cb252f;color:#ffffff;font-family:monospace;font-weight:700;padding:4px 8px;border-radius:3px;'
  const titleStyle =
    'background:#141418;color:#fafafa;font-family:monospace;font-weight:700;padding:4px 10px;border:1px solid #3f3f46;border-radius:3px;'
  const monoStyle = 'color:#a1a1aa;font-family:monospace;font-size:11px;'
  const accentStyle =
    'color:#ef3e4a;font-family:monospace;font-weight:700;font-size:11px;'

  console.log(
    '%c CRITICAL HIT %c DARÍO PÉREZ // LVL 12 DESIGN ENGINEER ',
    badgeStyle,
    titleStyle,
  )
  console.log(
    '%cFRONTEND       [||||||||||] 10   DESIGN SYSTEMS [||||||||| ] 09\nWEBGL / 3D     [||||||||  ] 08   CRO & PRODUCT  [||||||||| ] 09\n\n%cCOMMANDS:%c Cmd/Ctrl+K (Console) · ↑↑↓↓←→←→BA (Blueprint) · %crollD20()%c\n%cCONTACT:%c  hi@darioperez.me',
    monoStyle,
    accentStyle,
    monoStyle,
    accentStyle,
    monoStyle,
    accentStyle,
    monoStyle,
  )
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

function getBreakpointLabel(width: number): string {
  if (width >= 1536) return `2xl · ${width}px`
  if (width >= 1280) return `xl · ${width}px`
  if (width >= 1024) return `lg · ${width}px`
  if (width >= 768) return `md · ${width}px`
  if (width >= 640) return `sm · ${width}px`
  return `xs · ${width}px`
}

export function initEasterEggs(): void {
  if (typeof window === 'undefined') return
  if (document.documentElement.dataset.easterEggsBound === 'true') return
  document.documentElement.dataset.easterEggsBound = 'true'

  printCharacterSheet()

  const palette = document.getElementById('ch-command-palette')
  const paletteBackdrop = palette?.querySelector<HTMLElement>(
    '[data-cmd-backdrop]',
  )
  const paletteClose = palette?.querySelector<HTMLButtonElement>(
    '[data-close-command-console]',
  )
  const input = document.getElementById(
    'ch-cmd-input',
  ) as HTMLInputElement | null
  const list = document.getElementById('ch-cmd-list')
  const soundPill = palette?.querySelector<HTMLElement>('[data-cmd-sound-pill]')

  const telemetryHud = document.getElementById('ch-telemetry-hud')
  const fpsEl = telemetryHud?.querySelector<HTMLElement>('[data-telemetry-fps]')
  const vpEl = telemetryHud?.querySelector<HTMLElement>('[data-telemetry-vp]')
  const glEl = telemetryHud?.querySelector<HTMLElement>('[data-telemetry-gl]')
  const motionEl = telemetryHud?.querySelector<HTMLElement>(
    '[data-telemetry-motion]',
  )
  const closeTelemetryBtn = telemetryHud?.querySelector<HTMLButtonElement>(
    '[data-close-telemetry]',
  )

  const blueprintPill = document.getElementById('ch-blueprint-pill')
  const toastEl = document.getElementById('ch-hud-toast')

  let toastTimer: number | undefined
  const showToast = (message: string) => {
    if (!toastEl) return
    toastEl.textContent = message
    toastEl.hidden = false
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true
    }, 3000)
  }

  // Expose interactive window.rollD20() helper in DevTools
  window.rollD20 = () => {
    const roll = Math.floor(Math.random() * 20) + 1
    const outcome =
      roll === 20
        ? 'NAT 20 // CRITICAL HIT — ADVANTAGE ON NEXT PROJECT'
        : roll === 1
          ? 'NAT 1 // CRITICAL MISS — ROLLING BACK TO PREVIOUS COMMIT...'
          : `ROLLED ${roll} // INITIATIVE SET`

    console.log(
      `%c D20 CHECK: ${outcome} %c → ${siteConfig.email}`,
      'background:#141418;color:#ef3e4a;font-family:monospace;font-weight:700;padding:3px 6px;',
      'color:#a1a1aa;font-family:monospace;',
    )
    return { roll, outcome, contact: siteConfig.email }
  }

  // Tab Visibility Title Swap
  let cleanTitle = document.title
  let tabTimer: number | undefined

  const syncCleanTitle = () => {
    if (!document.hidden && document.title !== 'QUEST PAUSED — Darío Pérez') {
      cleanTitle = document.title
    }
  }

  document.addEventListener('astro:page-load', () => {
    window.clearTimeout(tabTimer)
    cleanTitle = document.title
    updateShortcutsLabels()
    if (telemetryHud && !telemetryHud.hidden) {
      updateTelemetrySnapshot()
    }
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      syncCleanTitle()
      window.clearTimeout(tabTimer)
      tabTimer = window.setTimeout(() => {
        if (document.hidden) {
          document.title = 'QUEST PAUSED — Darío Pérez'
        }
      }, 2400)
    } else {
      window.clearTimeout(tabTimer)
      if (document.title === 'QUEST PAUSED — Darío Pérez') {
        document.title = cleanTitle
      }
    }
  })

  // Blueprint Mode Toggle
  const isBlueprintActive = () =>
    document.documentElement.dataset.blueprintMode === 'on'

  const setBlueprintMode = (active: boolean) => {
    if (active) {
      document.documentElement.dataset.blueprintMode = 'on'
    } else {
      delete document.documentElement.dataset.blueprintMode
    }
    if (blueprintPill) {
      blueprintPill.hidden = !active
    }
    window.dispatchEvent(
      new CustomEvent('ch:blueprint-change', { detail: { active } }),
    )
    playUiTick()
    showToast(
      active ? 'BLUEPRINT MODE // ACTIVE' : 'BLUEPRINT MODE // DISENGAGED',
    )
  }

  blueprintPill?.addEventListener('click', () => setBlueprintMode(false))

  // Performance Telemetry HUD
  let telemetryRaf = 0
  let frameCount = 0
  let lastFpsSample = performance.now()

  const updateTelemetrySnapshot = () => {
    if (vpEl) vpEl.textContent = getBreakpointLabel(window.innerWidth)
    if (glEl) {
      const canvases = document.querySelectorAll('canvas').length
      glEl.textContent = `${canvases} ctx`
    }
    if (motionEl) {
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      motionEl.textContent = reduced ? 'reduced' : 'full'
    }
  }

  const tickTelemetry = (now: number) => {
    if (!telemetryHud || telemetryHud.hidden) {
      telemetryRaf = 0
      return
    }
    frameCount++
    const elapsed = now - lastFpsSample
    if (elapsed >= 500) {
      const fps = Math.round((frameCount * 1000) / elapsed)
      if (fpsEl) fpsEl.textContent = String(fps)
      updateTelemetrySnapshot()
      frameCount = 0
      lastFpsSample = now
    }
    telemetryRaf = window.requestAnimationFrame(tickTelemetry)
  }

  const setTelemetryOpen = (open: boolean) => {
    if (!telemetryHud) return
    telemetryHud.hidden = !open
    if (open) {
      frameCount = 0
      lastFpsSample = performance.now()
      updateTelemetrySnapshot()
      if (telemetryRaf === 0) {
        telemetryRaf = window.requestAnimationFrame(tickTelemetry)
      }
    } else if (telemetryRaf !== 0) {
      window.cancelAnimationFrame(telemetryRaf)
      telemetryRaf = 0
    }
    playUiTick()
  }

  closeTelemetryBtn?.addEventListener('click', () => setTelemetryOpen(false))

  // Command Palette Navigation via Astro View Transitions
  const navigateTo = (href: string) => {
    const tempLink = document.createElement('a')
    tempLink.href = href
    tempLink.className = 'hidden'
    document.body.appendChild(tempLink)
    tempLink.click()
    tempLink.remove()
  }

  const syncSoundPill = () => {
    if (!soundPill) return
    soundPill.textContent = isSoundEnabled() ? 'SFX: ON' : 'SFX: MUTED'
  }

  const buildItems = (): PaletteItem[] => [
    {
      id: 'nav-home',
      group: 'Navigation',
      label: 'Home',
      hint: '/',
      keywords: 'top hero landing',
      href: '/',
    },
    {
      id: 'nav-exp',
      group: 'Navigation',
      label: 'Experience & Quests',
      hint: '/#experience',
      keywords: 'career history work shoplift ratherlabs tropykus jibe',
      href: '/#experience',
    },
    {
      id: 'nav-work',
      group: 'Navigation',
      label: 'Selected Case Studies',
      hint: '/#work',
      keywords: 'projects portfolio cards',
      href: '/#work',
    },
    {
      id: 'nav-cap',
      group: 'Navigation',
      label: 'Capabilities & Stack',
      hint: '/#capabilities',
      keywords: 'skills tools typescript threejs vue react',
      href: '/#capabilities',
    },
    {
      id: 'nav-resume',
      group: 'Navigation',
      label: 'Interactive Resume',
      hint: '/resume',
      keywords: 'cv print pdf track',
      href: '/resume',
    },
    {
      id: 'case-rhombus',
      group: 'Case Studies',
      label: 'ES Rhombus',
      hint: 'Brand & Visual Identity',
      keywords: 'rhombus case study branding',
      href: '/projects/es-rhombus',
    },
    {
      id: 'case-europe',
      group: 'Case Studies',
      label: 'Europe Shuttle',
      hint: 'Travel Product & UI',
      keywords: 'shuttle transport ux',
      href: '/projects/europe-shuttle',
    },
    {
      id: 'case-plug',
      group: 'Case Studies',
      label: 'PlugStreaming',
      hint: 'Audio Streaming Platform',
      keywords: 'plugstreaming music ui player',
      href: '/projects/plugstreaming',
    },
    {
      id: 'case-mls',
      group: 'Case Studies',
      label: 'The MLS',
      hint: 'Real Estate SaaS Suite',
      keywords: 'mls broker vestaplus',
      href: '/projects/the-mls',
    },
    {
      id: 'lab-home',
      group: 'Craft Lab',
      label: 'Craft Lab Workbench',
      hint: '/lab',
      keywords: 'experiments playground demos',
      href: '/lab',
    },
    {
      id: 'lab-shader',
      group: 'Craft Lab',
      label: '01 / 3D Shader Inspector',
      hint: '/lab#shader-inspector',
      keywords: 'webgl glsl threejs fresnel blueprint torus monolith',
      href: '/lab#shader-inspector',
    },
    {
      id: 'lab-bayes',
      group: 'Craft Lab',
      label: '02 / Bayesian CRO Explorer',
      hint: '/lab#bayesian-cro',
      keywords: 'ab test beta posterior statistics shoplift',
      href: '/lab#bayesian-cro',
    },
    {
      id: 'lab-tokens',
      group: 'Craft Lab',
      label: '03 / Multi-Brand Design Token Matrix',
      hint: '/lab#token-matrix',
      keywords: 'design system theme wcag storybook css',
      href: '/lab#token-matrix',
    },
    {
      id: 'act-roll',
      group: 'Tactical Actions',
      label: 'Roll Obsidian d20',
      hint: 'Skill Check',
      keywords: 'dice critical hit nat 20 d20 roll',
      action: () => {
        const d20Stage = document.querySelector('[data-d20-stage]')
        if (d20Stage) {
          d20Stage.scrollIntoView({ behavior: 'smooth', block: 'center' })
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent('ch:roll-d20'))
          }, 220)
        } else {
          const roll = Math.floor(Math.random() * 20) + 1
          if (roll === 20) {
            playNat20Chime()
            showToast('NAT 20 // CRITICAL HIT — ADVANTAGE GAINED')
          } else if (roll === 1) {
            playNat1Thud()
            showToast('NAT 1 // CRITICAL MISS — ROLLING BACK...')
          } else {
            playRollClick()
            showToast(`D20 CHECK // ROLLED ${roll}`)
          }
        }
      },
    },
    {
      id: 'act-blueprint',
      group: 'Tactical Actions',
      label: isBlueprintActive()
        ? 'Exit Blueprint Mode'
        : 'Toggle Blueprint / Token X-Ray Mode',
      hint: 'Konami',
      keywords: 'xray wireframe grid cad layout konami',
      action: () => setBlueprintMode(!isBlueprintActive()),
    },
    {
      id: 'act-telemetry',
      group: 'Tactical Actions',
      label: telemetryHud?.hidden
        ? 'Show Performance Telemetry HUD'
        : 'Hide Performance Telemetry HUD',
      hint: 'FPS & WebGL',
      keywords: 'fps performance debug stats contexts',
      action: () => setTelemetryOpen(Boolean(telemetryHud?.hidden)),
    },
    {
      id: 'act-sound',
      group: 'Tactical Actions',
      label: isSoundEnabled() ? 'Mute Sound FX' : 'Enable Sound FX',
      hint: isSoundEnabled() ? 'Audio ON' : 'Muted',
      keywords: 'audio mute chime sound sfx',
      action: () => {
        const enabled = toggleSoundEnabled()
        syncSoundPill()
        showToast(enabled ? 'SFX // ENABLED' : 'SFX // MUTED')
      },
    },
    {
      id: 'act-copy-email',
      group: 'Tactical Actions',
      label: `Copy Email (${siteConfig.email})`,
      hint: 'Clipboard',
      keywords: 'contact hire email address',
      action: () => {
        void navigator.clipboard?.writeText(siteConfig.email)
        playUiTick()
        showToast(`COPIED // ${siteConfig.email}`)
      },
    },
  ]

  let filteredItems: PaletteItem[] = []
  let activeIdx = 0
  let lastFocusedEl: HTMLElement | null = null

  const renderList = () => {
    if (!list) return
    const query = (input?.value || '').trim().toLowerCase()
    const allItems = buildItems()
    filteredItems = query
      ? allItems.filter((item) =>
          `${item.label} ${item.hint} ${item.group} ${item.keywords}`
            .toLowerCase()
            .includes(query),
        )
      : allItems

    if (activeIdx >= filteredItems.length) {
      activeIdx = Math.max(0, filteredItems.length - 1)
    }

    if (filteredItems.length === 0) {
      list.innerHTML =
        '<p class="px-3 py-6 text-center font-mono text-xs text-ink-dark-muted">No matching commands found.</p>'
      return
    }

    let html = ''
    let currentGroup = ''
    filteredItems.forEach((item, idx) => {
      if (item.group !== currentGroup) {
        currentGroup = item.group
        html += `<div class="px-3 pt-2.5 pb-1 font-mono text-[10px] font-semibold tracking-widest text-ink-dark-muted uppercase">${currentGroup}</div>`
      }
      const isSelected = idx === activeIdx
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isSelected}"
          data-cmd-index="${idx}"
          class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
            isSelected
              ? 'bg-brand text-white'
              : 'text-zinc-200 hover:bg-white/5 hover:text-white'
          }"
        >
          <span class="font-medium">${item.label}</span>
          <span class="font-mono text-[11px] ${isSelected ? 'text-white/85' : 'text-ink-dark-muted'}">${item.hint}</span>
        </button>
      `
    })

    list.innerHTML = html
  }

  const executeItem = (item: PaletteItem | undefined) => {
    if (!item) return
    closePalette(false)
    if (item.href) {
      playUiTick()
      navigateTo(item.href)
    } else if (item.action) {
      item.action()
    }
  }

  const openPalette = () => {
    if (!palette || !input) return
    lastFocusedEl =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    input.value = ''
    activeIdx = 0
    syncSoundPill()
    renderList()
    palette.hidden = false
    playUiTick()
    window.requestAnimationFrame(() => input.focus())
  }

  const closePalette = (restoreFocus = true) => {
    if (!palette || palette.hidden) return
    palette.hidden = true
    if (restoreFocus && lastFocusedEl?.isConnected) {
      lastFocusedEl.focus()
    }
    lastFocusedEl = null
  }

  // Bind clickable triggers (delegated on document so View Transitions always work)
  const updateShortcutsLabels = () => {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
    document
      .querySelectorAll<HTMLElement>('[data-cmd-shortcut]')
      .forEach((el) => {
        el.textContent = isMac ? '⌘K' : 'Ctrl K'
      })
  }
  updateShortcutsLabels()

  let brandClicks: number[] = []
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null
    if (!target) return

    if (target.closest('[data-open-command-console]')) {
      event.preventDefault()
      if (palette?.hidden) {
        openPalette()
      } else {
        closePalette()
      }
      return
    }

    if (target.closest('[data-toggle-telemetry]')) {
      event.preventDefault()
      setTelemetryOpen(Boolean(telemetryHud?.hidden))
      return
    }

    if (target.closest('[data-brand-logo]')) {
      const now = Date.now()
      brandClicks = brandClicks.filter((t) => now - t < 1800)
      brandClicks.push(now)
      if (brandClicks.length >= 5) {
        event.preventDefault()
        brandClicks = []
        setTelemetryOpen(Boolean(telemetryHud?.hidden))
        showToast('SYSTEM TELEMETRY // TOGGLED')
      }
    }
  })

  paletteBackdrop?.addEventListener('click', () => closePalette())
  paletteClose?.addEventListener('click', () => closePalette())

  input?.addEventListener('input', () => {
    activeIdx = 0
    renderList()
  })

  list?.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-cmd-index]',
    )
    if (!btn) return
    const idx = Number.parseInt(btn.dataset.cmdIndex || '-1', 10)
    executeItem(filteredItems[idx])
  })

  // Global keyboard shortcuts (Cmd/Ctrl+K, Palette arrows, Konami Code, Blueprint ESC)
  const keyBuffer: string[] = []
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (palette?.hidden) {
        openPalette()
      } else {
        closePalette()
      }
      return
    }

    if (palette && !palette.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePalette()
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        if (filteredItems.length > 0) {
          activeIdx = (activeIdx + 1) % filteredItems.length
          renderList()
          list
            ?.querySelector<HTMLElement>(`[data-cmd-index="${activeIdx}"]`)
            ?.scrollIntoView({ block: 'nearest' })
        }
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        if (filteredItems.length > 0) {
          activeIdx =
            (activeIdx - 1 + filteredItems.length) % filteredItems.length
          renderList()
          list
            ?.querySelector<HTMLElement>(`[data-cmd-index="${activeIdx}"]`)
            ?.scrollIntoView({ block: 'nearest' })
        }
      } else if (event.key === 'Enter') {
        event.preventDefault()
        executeItem(filteredItems[activeIdx])
      }
      return
    }

    if (event.key === 'Escape' && isBlueprintActive()) {
      event.preventDefault()
      setBlueprintMode(false)
      return
    }

    if (isEditableTarget(event.target)) return

    const normalized =
      event.key.length === 1 ? event.key.toLowerCase() : event.key
    keyBuffer.push(normalized)
    if (keyBuffer.length > KONAMI_SEQUENCE.length) {
      keyBuffer.shift()
    }
    if (
      keyBuffer.length === KONAMI_SEQUENCE.length &&
      KONAMI_SEQUENCE.every((code, idx) => keyBuffer[idx] === code)
    ) {
      keyBuffer.length = 0
      setBlueprintMode(!isBlueprintActive())
    }
  })
}
