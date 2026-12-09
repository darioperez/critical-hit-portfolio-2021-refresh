export interface ExperienceItem {
  id: string
  questCode: string
  period: string
  company: string
  role: string
  location: string
  summary: string
  metrics: string[]
  highlights: string[]
  stack: string[]
  labLink?: {
    label: string
    href: string
  }
}

export const experienceItems: ExperienceItem[] = [
  {
    id: 'shoplift',
    questCode: 'QUEST 01 // 2026',
    period: 'Apr 2026 – Jul 2026',
    company: 'Shoplift',
    role: 'Senior Frontend & Design Engineer (Contract)',
    location: 'New York, US · Remote',
    summary:
      'Architected analytical merchant tooling for a Shopify Plus Certified CRO platform powering 3,500+ brands (including Liquid Death and Our Place).',
    metrics: ['$4B+ GMV', '3,500+ Brands'],
    highlights: [
      'Translated Bayesian A/B testing outputs (posterior distributions, credible intervals, lift probabilities) into an approachable Vue/TypeScript reporting UI.',
      'Engineered a custom multi-horizon experiment scheduler (day, week, month, quarter) for high-density concurrent storefront testing.',
      'Shipped C#/GraphQL/PostgreSQL data pipelines, flicker-free storefront JS integrations, and Dockerized unit/E2E test suites.',
    ],
    stack: [
      'Vue.js',
      'TypeScript',
      'GraphQL',
      'C#',
      'PostgreSQL',
      'Shopify Plus',
      'Docker',
    ],
    labLink: {
      label: 'Explore Bayesian CRO demo →',
      href: '/lab#bayesian-cro',
    },
  },
  {
    id: 'fun-token-hubs',
    questCode: 'QUEST 02 // 2024–2026',
    period: 'Jul 2024 – Feb 2026',
    company: 'FUN Token Hubs',
    role: 'Senior Frontend & Full-Stack Engineer',
    location: 'New York, US · Remote',
    summary:
      'Built production web apps, interactive games, AI asset tooling, and backend media pipelines across an ecosystem serving 100,000+ unique players.',
    metrics: ['100K+ Players', '7 Browser Games', 'Days → Mins AI Pipeline'],
    highlights: [
      'Engineered frontends for a Game Hub, digital storefront, 7 browser minigames, 2 internal apps, and marketing sites using Vue.js, Svelte, GSAP, and Three.js.',
      'Designed and built interfaces for proprietary 2D-to-3D AI asset pipelines, compressing concept-to-game-ready turnaround from days to minutes.',
      'Implemented Node.js APIs, video/audio encoding & transcoding pipelines, CI/CD monitoring, and Wagmi/Reown Web3 onboarding backed by user research.',
    ],
    stack: [
      'Vue.js',
      'Svelte',
      'TypeScript',
      'Three.js',
      'GSAP',
      'Node.js',
      'Wagmi / Reown',
    ],
    labLink: {
      label: 'Inspect WebGL shaders in Lab →',
      href: '/lab#shader-inspector',
    },
  },
  {
    id: 'ratherlabs',
    questCode: 'QUEST 03 // 2023–2024',
    period: 'Jan 2023 – Jul 2024',
    company: 'RatherLabs',
    role: 'Senior UI/UX Designer & Design Engineer',
    location: 'US · Remote',
    summary:
      'Led UX architecture, large-scale Storybook design systems, and WebGL motion experiences across venture-backed Web3, security, and DeFi platforms.',
    metrics: ['56+ Components', '1,500+ Variants', '$6.5M Venture Funded'],
    highlights: [
      'TestMachine: Conducted heuristic audits, user interviews, and usability testing; architected a 56+ base component / 1,500+ variant Storybook design system integrated with SvelteKit, GraphQL, and MongoDB.',
      'Omnilane: Owned end-to-end visual branding, UX/UI architecture, and SSR/SSG Next.js engineering with TypeScript, GSAP, Framer Motion, Three.js, and WebGL.',
      'Hatom & Soul: Engineered choreographed motion and synchronized audio interactions in Next.js, Framer Motion, and Three.js.',
    ],
    stack: [
      'SvelteKit',
      'Next.js',
      'TypeScript',
      'Storybook',
      'Three.js / WebGL',
      'Framer Motion',
      'GraphQL',
    ],
    labLink: {
      label: 'Explore Shader & Token Lab →',
      href: '/lab#shader-inspector',
    },
  },
  {
    id: 'tropykus',
    questCode: 'QUEST 04 // 2022',
    period: 'Mar 2022 – Dec 2022',
    company: 'Tropykus Finance',
    role: 'Senior Full-Stack Developer & Product Designer',
    location: 'Bogotá, Colombia · Remote',
    summary:
      'Turned complex DeFi savings and collateralized lending into plain-language guided workflows across 17 Latin American markets.',
    metrics: ['50K+ Users', '17 LATAM Countries', 'Days → <1 Min Loans'],
    highlights: [
      'Architected guided savings journeys across Vue.js/React frontends and AWS-hosted Python backend services with automated test coverage.',
      'Integrated local-currency fiat OnRamp/OffRamp flows (including LetsBit), reducing crypto-backed loan access from multi-day waits to under 1 minute.',
      'Mentored 3 engineers on full-stack architecture and supported 20+ non-technical staff on product workflows.',
    ],
    stack: ['Vue.js', 'React', 'TypeScript', 'Python', 'AWS', 'Fiat OnRamp'],
  },
  {
    id: 'jibe-ecommerce',
    questCode: 'QUEST 05 // 2021–2022',
    period: 'Jul 2021 – Mar 2022',
    company: 'JIBE eCommerce',
    role: 'Senior Design Engineer (Contract)',
    location: 'Vancouver, Canada · Remote',
    summary:
      'Scaled a token-based multi-brand design system and headless commerce architecture across 20+ enterprise retail storefronts.',
    metrics: ['20+ Enterprise Brands', 'Weeks → Hours Turnaround'],
    highlights: [
      "Built a WCAG-accessible Storybook design system (React, Next.js, TypeScript, Styled Components) adopted by Arc'teryx, General Electric, SEGA, and UNTUCKit.",
      'Cut storefront update cycles from weeks to hours while propagating Core Web Vitals improvements across Shopify Plus and headless CMS properties.',
    ],
    stack: [
      'React',
      'Next.js',
      'TypeScript',
      'Design Tokens',
      'Storybook',
      'Shopify Plus',
    ],
    labLink: {
      label: 'Explore Design Token Matrix →',
      href: '/lab#token-matrix',
    },
  },
  {
    id: 'sadana',
    questCode: 'QUEST 06 // 2020–2021',
    period: 'Mar 2020 – Jan 2021',
    company: 'Sadana Coaching Platform',
    role: 'UI/UX Designer & Mobile Engineer',
    location: 'England, UK · Remote',
    summary:
      'Rescued and modernized a cross-platform coaching mobile app from legacy PhoneGap to Ionic/Capacitor alongside a full UX overhaul.',
    metrics: ['iOS & Android Rebuild', 'Full UX Overhaul'],
    highlights: [
      'Migrated an undocumented PhoneGap app to Ionic (Angular, TypeScript) with Capacitor, replacing legacy Cordova plugins and introducing fluid Anime.js motion.',
      'Maintained Spring Framework, Oracle SQL, AWS, and Filestack services in Docker while reconstructing documentation asynchronously across time zones.',
    ],
    stack: ['Ionic', 'Capacitor', 'Angular', 'TypeScript', 'Spring', 'AWS'],
  },
]
