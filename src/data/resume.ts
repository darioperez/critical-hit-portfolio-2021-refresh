export type ResumeTrackId = 'frontend' | 'fullstack' | 'design'

export interface ResumeSkillGroup {
  label: string
  items: string[]
}

export interface ResumeRole {
  company: string
  title: string
  meta: string
  bullets: string[]
}

export interface ResumeEarlierRole {
  company: string
  title: string
  period: string
  summary: string
}

export interface ResumeTrack {
  id: ResumeTrackId
  tabLabel: string
  shortLabel: string
  headline: string
  summary: string
  skillHeading: string
  skills: ResumeSkillGroup[]
  experience: ResumeRole[]
  earlier: ResumeEarlierRole[]
}

export const resumeMeta = {
  name: 'Darío Pérez',
  location: 'Remote (UTC-4 / EST-Aligned)',
  email: 'hi@darioperez.me',
  website: 'darioperez.me',
  websiteUrl: 'https://darioperez.me',
  linkedinLabel: 'linkedin.com/in/darioperezzz',
  linkedinUrl: 'https://www.linkedin.com/in/darioperezzz/',
  githubLabel: 'github.com/darioperez',
  githubUrl: 'https://github.com/darioperez/',
  education: {
    degree: 'B.S. in Computer Science',
    institution: 'Universidad Nacional Experimental de Guayana (UNEG)',
  },
  languages: 'English (C2 / Fluent) · Spanish (Native)',
  // Optional: drop redacted PDFs into public/cv/ and add filenames here (e.g. '/cv/dario-perez-frontend.pdf')
  pdfUrls: {
    frontend: null as string | null,
    fullstack: null as string | null,
    design: null as string | null,
  },
}

export const resumeTracks: Record<ResumeTrackId, ResumeTrack> = {
  frontend: {
    id: 'frontend',
    tabLabel: 'Frontend Engineer',
    shortLabel: 'Frontend',
    headline:
      'Senior Frontend Engineer · UI Architecture, Design Systems & Interactive Web',
    summary:
      'Senior Frontend Engineer with 10+ years of experience architecting scalable web applications, multi-brand design systems, and data-intensive interfaces across SaaS, headless eCommerce, fintech, and interactive media. Deep expertise in TypeScript, Vue.js, React/Next.js, SvelteKit, and WebGL/motion engineering, combining strong UI/UX craft with automated testing rigor, Core Web Vitals optimization, and WCAG accessibility.',
    skillHeading: 'Technical Skills',
    skills: [
      {
        label: 'Core Frontend',
        items: [
          'TypeScript',
          'JavaScript (ES6+)',
          'Vue.js',
          'React',
          'Next.js (SSR/SSG)',
          'Svelte',
          'SvelteKit',
          'Angular',
          'HTML5',
          'CSS3',
          'Styled Components',
        ],
      },
      {
        label: 'Architecture & Systems',
        items: [
          'Design Systems',
          'Design Tokens',
          'Storybook',
          'State Management',
          'Headless CMS',
          'Shopify Plus',
          'Accessibility (WCAG)',
          'Core Web Vitals',
        ],
      },
      {
        label: 'Data Viz & Interactive UI',
        items: [
          'Data Visualization',
          'GSAP',
          'Framer Motion',
          'Three.js',
          'WebGL',
          'Anime.js',
        ],
      },
      {
        label: 'Testing, Backend & Tooling',
        items: [
          'Vitest',
          'Jest',
          'Cypress',
          'Playwright',
          'GraphQL',
          'REST APIs',
          'Node.js',
          'C#',
          'Python',
          'PostgreSQL',
          'Docker',
          'CI/CD',
          'AWS',
          'Vercel',
          'Azure',
          'Capacitor',
          'Ionic',
          'Git',
          'Wagmi',
          'Reown',
          'Figma',
        ],
      },
    ],
    experience: [
      {
        company: 'Shoplift',
        title: 'Senior Frontend Engineer (Contract)',
        meta: 'New York, US · Remote · Apr 2026 – Jul 2026',
        bullets: [
          "Architected a Bayesian reporting UI in Vue/TypeScript (posterior distributions, credible intervals, lift probabilities) for Shoplift's Shopify Plus Certified CRO platform ($4B+ GMV, 3,500+ brands including Liquid Death and Our Place).",
          'Engineered a custom multi-horizon experiment scheduler (day, week, month, quarter views) with accessible, high-density components to coordinate concurrent storefront tests.',
          'Shipped GraphQL/PostgreSQL-backed C# features, flicker-free vanilla JS storefront integrations, and automated unit/E2E tests in Dockerized workflows without degrading storefront speed.',
        ],
      },
      {
        company: 'FUN Token Hubs',
        title: 'Senior Frontend Engineer',
        meta: 'New York, US · Remote · Jul 2024 – Feb 2026',
        bullets: [
          'Engineered production frontends for a Game Hub, storefront, 7 browser minigames, 2 internal apps, and marketing sites (Vue.js, Svelte, TypeScript, GSAP, Three.js) serving 100,000+ unique players.',
          'Built frontend workflows for proprietary 2D-to-3D AI asset pipelines, compressing concept-to-game-ready asset turnaround from days to minutes.',
          'Integrated Wagmi/Reown wallet authentication and on-chain transaction flows with automated test coverage, streamlining onboarding for both crypto-native and mainstream players.',
        ],
      },
      {
        company: 'RatherLabs',
        title: 'Senior Frontend Developer',
        meta: 'US · Remote · Jan 2023 – Jul 2024',
        bullets: [
          'TestMachine: Led SvelteKit/TypeScript frontend architecture, GraphQL/MongoDB service integrations, and automated testing in Docker, building a 56+ base component / 1,500+ variant Storybook design system still actively extended across the platform that secured $6.5M in venture funding.',
          'Omnilane: Owned visual branding, UX/UI, and SSR/SSG Next.js frontend engineering using TypeScript, GSAP, Framer Motion, Three.js, and WebGL.',
          'Hatom & Soul: Engineered choreographed motion and synchronized audio interfaces in Next.js, Framer Motion, and Three.js for flagship DeFi protocols.',
        ],
      },
      {
        company: 'Tropykus Finance',
        title: 'Senior Full-Stack Developer',
        meta: 'Bogotá, Colombia · Remote · Mar 2022 – Dec 2022',
        bullets: [
          'Built guided Vue.js/TypeScript workflows backed by AWS Python services and automated tests for 50,000+ users across 17 LATAM countries.',
          'Integrated local-currency fiat OnRamp/OffRamp flows (with partners including LetsBit), cutting crypto-backed loan access from multi-day waits to under 1 minute, while mentoring 3 engineers and supporting 20+ non-technical staff.',
        ],
      },
      {
        company: 'JIBE eCommerce',
        title: 'Senior Frontend Developer (Contract)',
        meta: 'Vancouver, Canada · Remote · Jul 2021 – Mar 2022',
        bullets: [
          "Built and scaled a token-based Storybook design system (React, Next.js, TypeScript, Styled Components) adopted across 20+ brands including Arc'teryx, General Electric, SEGA, and UNTUCKit.",
          'Cut storefront update cycles from weeks to hours, propagating Lighthouse/Core Web Vitals gains and automated test stability across headless CMS and Shopify Plus storefronts.',
        ],
      },
      {
        company: 'Sadana Coaching Platform',
        title: 'Mobile Software Developer & UI/UX Designer',
        meta: 'England, UK · Remote · Mar 2020 – Jan 2021',
        bullets: [
          'Migrated an undocumented PhoneGap app to Ionic (Angular, TypeScript) with Capacitor and a full UI redesign, replacing legacy Cordova plugins and rebuilding native iOS/Android projects for modern OS compatibility.',
          'Maintained Spring/Oracle SQL/AWS/Filestack services in Docker with automated testing while recovering product intent and technical documentation asynchronously across time zones.',
        ],
      },
      {
        company: 'iVelopment, Inc.',
        title: 'Senior Frontend Developer, UX Design & Strategy',
        meta: 'Rosario, Argentina / Los Angeles, US · Remote · Apr 2018 – Dec 2020',
        bullets: [
          'Led discovery, UX strategy, prototyping, and Vue.js/GraphQL/Docker delivery across 6 offshore engagements, aligning stakeholders early to ship on schedule and drive repeat business.',
          'Client Engagement — The MLS™ (Apr 2018 – Aug 2019, Los Angeles, US): Built Angular/TypeScript features, automated tests, and legacy modernization for VestaPlus Suite (Azure, SQL Server, Docker); shipped accessible MLS Summit and Broker Caravan web platforms.',
          'Client Engagement — Europe Shuttle (Feb 2019 – Jun 2019): Delivered UI/UX, Vue.js/GraphQL frontend architecture, and Stripe/PayPal integrations in Docker.',
          'Led the corporate website redesign from prototyping and validation through production launch and team coordination.',
        ],
      },
    ],
    earlier: [
      {
        company: 'Plug Altermedia',
        title: 'Product Manager & Full-Stack Developer',
        period: 'Apr 2017 – Sep 2018 (part-time lead/mentor Apr–Sep 2018)',
        summary:
          'Led user research, prototyping, and delivery across 3 web clients and 1 mobile app (Angular, NativeScript, Express.js, Laravel, MongoDB).',
      },
      {
        company: 'Jam Tech Corp C.A.',
        title: 'Web Developer',
        period: 'Jun 2016 – Mar 2017',
        summary:
          'Shipped SMB web apps, MVPs, and Docker/PostgreSQL-backed deployments (Angular, Vue.js, Ionic) while coordinating frontend delivery.',
      },
      {
        company: 'Freelance',
        title: 'Web Developer & Designer',
        period: 'Jun 2011 – Jun 2016',
        summary:
          'Designed wireframes and built cross-browser, accessible frontends (HTML, CSS, JavaScript) with turnkey hosting and deployment for SMB clients.',
      },
    ],
  },

  fullstack: {
    id: 'fullstack',
    tabLabel: 'Full-Stack Engineer',
    shortLabel: 'Full-Stack',
    headline:
      'Senior Full-Stack Engineer · TypeScript, Node.js, Vue/React & Cloud Systems',
    summary:
      'Senior Full-Stack Web Engineer with 10+ years of experience shipping end-to-end web and mobile products across SaaS, headless eCommerce, fintech, and enterprise real estate. Proven track record owning full feature lifecycles—from TypeScript frontend architecture (Vue, React/Next.js, SvelteKit) through Node.js, Python, and C# APIs, GraphQL, relational/NoSQL databases (PostgreSQL, SQL Server, Oracle SQL, MongoDB), Dockerized CI/CD, and cloud deployments (AWS, Azure, Vercel).',
    skillHeading: 'Technical Skills',
    skills: [
      {
        label: 'Languages',
        items: [
          'TypeScript',
          'JavaScript (ES6+)',
          'Python',
          'C#',
          'PHP',
          'SQL',
          'HTML5',
          'CSS3',
        ],
      },
      {
        label: 'Frontend',
        items: [
          'Vue.js',
          'React',
          'Next.js',
          'Svelte',
          'SvelteKit',
          'Angular',
          'Ionic',
          'Capacitor',
          'Storybook',
          'Three.js',
          'GSAP',
        ],
      },
      {
        label: 'Backend & APIs',
        items: [
          'Node.js',
          'Express.js',
          'Python (AWS)',
          'C#',
          'Laravel',
          'Spring Framework',
          'GraphQL',
          'REST APIs',
          'Webhooks',
          'Authentication',
          'Video/Audio Encoding & Transcoding',
          'Headless CMS',
          'Shopify Plus',
          'Fiat OnRamp/OffRamp',
        ],
      },
      {
        label: 'Data, Cloud, Testing & DevOps',
        items: [
          'PostgreSQL',
          'Microsoft SQL Server',
          'Oracle SQL',
          'MongoDB',
          'Docker',
          'AWS',
          'Vercel',
          'Azure',
          'CI/CD',
          'Monitoring',
          'Vitest',
          'Jest',
          'Cypress',
          'Playwright',
          'Git',
          'Agile Delivery',
          'Technical Mentoring',
        ],
      },
    ],
    experience: [
      {
        company: 'Shoplift',
        title: 'Senior Full-Stack & Frontend Engineer (Contract)',
        meta: 'New York, US · Remote · Apr 2026 – Jul 2026',
        bullets: [
          'Owned end-to-end delivery of merchant experimentation tools across Vue/TypeScript frontends, C# backend APIs, GraphQL/PostgreSQL data transformations, Dockerized environments, and flicker-free Shopify storefront integrations ($4B+ GMV, 3,500+ brands including Liquid Death and Our Place).',
          'Built the Bayesian statistical reporting UI (posterior distributions, credible intervals, lift probabilities) backed by experimentation data pipelines and automated unit/E2E testing.',
          'Engineered a custom multi-horizon experiment scheduler (day, week, month, quarter views) with accessible components optimized for data-heavy workflows.',
        ],
      },
      {
        company: 'FUN Token Hubs',
        title: 'Senior Frontend & Full-Stack Engineer',
        meta: 'New York, US · Remote · Jul 2024 – Feb 2026',
        bullets: [
          'Built Node.js API endpoints, authentication flows, webhook integrations, automated video/audio encoding/transcoding pipelines, CI/CD monitoring, and Wagmi/Reown wallet auth across ecosystem releases.',
          'Delivered production web apps for a Game Hub, digital storefront, 7 browser minigames, 2 internal products, and marketing sites (Vue.js, Svelte, TypeScript, Three.js) serving 100,000+ unique players with automated testing.',
          'Engineered frontend interfaces for proprietary 2D-to-3D AI asset pipelines, cutting asset creation turnaround from days to minutes.',
        ],
      },
      {
        company: 'RatherLabs',
        title: 'Senior Full-Stack & Frontend Developer',
        meta: 'US · Remote · Jan 2023 – Jul 2024',
        bullets: [
          'TestMachine: Integrated SvelteKit/TypeScript frontends with GraphQL, MongoDB, and AWS/Node.js services in Docker with automated testing, and built a 56+ base component / 1,500+ variant Storybook library still actively extended across the platform that secured $6.5M in venture funding.',
          'Omnilane & Hatom/Soul: Shipped production Next.js and Node.js applications deployed on Vercel with CI/CD pipelines across interactive and AI-integrated client products.',
        ],
      },
      {
        company: 'Tropykus Finance',
        title: 'Senior Full-Stack Developer',
        meta: 'Bogotá, Colombia · Remote · Mar 2022 – Dec 2022',
        bullets: [
          'Architected end-to-end crypto savings features across Vue.js/React frontends and AWS-hosted Python backend services with automated test suites for 50,000+ users across 17 LATAM countries.',
          'Integrated local-currency fiat OnRamp/OffRamp flows (coordinating third-party partners including LetsBit), reducing crypto-backed loan access from multi-day waits to under 1 minute.',
          'Mentored 3 engineers on full-stack architecture and supported 20+ non-technical team members.',
        ],
      },
      {
        company: 'JIBE eCommerce',
        title: 'Senior Frontend Developer (Contract)',
        meta: 'Vancouver, Canada · Remote · Jul 2021 – Mar 2022',
        bullets: [
          "Integrated headless CMS platforms and Shopify Plus storefronts (Next.js, React, TypeScript, Node.js, Vercel) with automated testing for 20+ enterprise brands including Arc'teryx, General Electric, SEGA, and UNTUCKit.",
          'Built a token-based Storybook component library cutting storefront maintenance from weeks to hours and propagating Core Web Vitals improvements across all storefronts.',
        ],
      },
      {
        company: 'Sadana Coaching Platform',
        title: 'Full-Stack Mobile Developer & Designer',
        meta: 'England, UK · Remote · Mar 2020 – Jan 2021',
        bullets: [
          'Migrated an undocumented PhoneGap app to Ionic (Angular, TypeScript) with Capacitor and a full redesign, replacing legacy Cordova plugins and rebuilding native iOS/Android projects for modern OS compatibility.',
          'Maintained Spring Framework, Oracle SQL, AWS, and Filestack services in Docker with automated testing while recovering architecture decisions and documentation asynchronously across time zones.',
        ],
      },
      {
        company: 'iVelopment, Inc.',
        title: 'Technology Consultant & Full-Stack Developer',
        meta: 'Rosario, Argentina / Los Angeles, US · Remote · Apr 2018 – Dec 2020',
        bullets: [
          'Led discovery, architecture, and full-stack delivery (Vue.js, Express.js, GraphQL, SQL Server, MongoDB, Docker) across 6 offshore client engagements, shipping on schedule and driving repeat business.',
          'Client Engagement — The MLS™ (Apr 2018 – Aug 2019, Los Angeles, US): Built Angular/TypeScript features, automated tests, and legacy integrations for VestaPlus Suite on Azure, Microsoft SQL Server, and Docker; shipped MLS Summit and Broker Caravan web platforms.',
          'Client Engagement — Europe Shuttle (Feb 2019 – Jun 2019): Delivered GraphQL/Express.js/MongoDB Atlas backend architecture, Dockerized deployment, and Stripe/PayPal payment integrations.',
          'Led the corporate website redesign from prototyping through production launch and team coordination.',
        ],
      },
    ],
    earlier: [
      {
        company: 'Plug Altermedia',
        title: 'Product Manager & Full-Stack Developer',
        period: 'Apr 2017 – Sep 2018 (part-time lead/mentor Apr–Sep 2018)',
        summary:
          'Built and managed 3 web clients and 1 mobile app using Angular, NativeScript, Express.js, Laravel (PHP), and MongoDB.',
      },
      {
        company: 'Jam Tech Corp C.A.',
        title: 'Full-Stack Developer',
        period: 'Jun 2016 – Mar 2017',
        summary:
          'Shipped SMB web apps, MVPs, and PostgreSQL/Docker production infrastructure (Angular, Vue.js, Express.js, Laravel, MongoDB, Ionic).',
      },
      {
        company: 'Freelance',
        title: 'Full-Stack Web Developer',
        period: 'Jun 2011 – Jun 2016',
        summary:
          'Built custom web applications and managed domains, web hosting, and deployments for SMB clients.',
      },
    ],
  },

  design: {
    id: 'design',
    tabLabel: 'Product / Design Engineer',
    shortLabel: 'Design Engineer',
    headline:
      'Senior Product / UI/UX Designer & Design Engineer · Design Systems & Interactive UX',
    summary:
      'Senior Product & UI/UX Designer with 10+ years of experience designing complex analytical interfaces, scalable multi-brand design systems, and high-craft interactive web and mobile products. Bridges end-to-end UX research (user interviews, moderated usability testing, heuristic audits, A/B testing) with visual identity and production design engineering (Figma, Design Tokens, Storybook, TypeScript, Vue/React) to eliminate handoff friction from discovery through shipped code.',
    skillHeading: 'Core Competencies',
    skills: [
      {
        label: 'UX Research & Strategy',
        items: [
          'User Interviews',
          'Moderated Usability Testing',
          'Heuristic Audits',
          'A/B Testing',
          'User Journey Mapping',
          'User Personas',
          'Information Taxonomy',
          'Discovery & Stakeholder Alignment',
        ],
      },
      {
        label: 'UI, Systems & Content Design',
        items: [
          'Design Systems',
          'Design Tokens',
          'Wireframing',
          'Interactive Prototyping',
          'Visual Identity & Branding',
          'Data Visualization UX',
          'Interaction & Motion Design',
          'UX Writing / Microcopy',
          'Accessibility (WCAG)',
        ],
      },
      {
        label: 'Design & Prototyping Tools',
        items: ['Figma', 'Adobe Photoshop', 'Adobe Illustrator', 'Storybook'],
      },
      {
        label: 'Design Engineering',
        items: [
          'TypeScript',
          'HTML5/CSS3',
          'Vue.js',
          'React',
          'Next.js',
          'SvelteKit',
          'Framer Motion',
          'GSAP',
          'Three.js / WebGL',
        ],
      },
    ],
    experience: [
      {
        company: 'Shoplift',
        title: 'Product UI Designer & Senior Frontend Engineer (Contract)',
        meta: 'New York, US · Remote · Apr 2026 – Jul 2026',
        bullets: [
          'Translated Bayesian A/B testing statistics (posterior distributions, credible intervals, lift probabilities) into an approachable reporting UI for 3,500+ Shopify brands ($4B+ GMV, including Liquid Death and Our Place), grounding ship decisions beyond raw conversion deltas.',
          'Designed and built a custom multi-horizon experiment scheduler (day, week, month, quarter views) that reduced cognitive load for merchants coordinating concurrent storefront tests.',
          'Established reusable, WCAG-accessible UI patterns and UX microcopy optimized for dense analytical workflows.',
        ],
      },
      {
        company: 'FUN Token Hubs',
        title: 'Senior Interaction Designer & Frontend Engineer',
        meta: 'New York, US · Remote · Jul 2024 – Feb 2026',
        bullets: [
          'Led UX research (user interviews, moderated usability testing, heuristic audits, user personas) and interactive design across a Game Hub, storefront, 7 browser minigames, 2 internal products, and marketing sites reaching 100,000+ unique players.',
          'Designed intuitive interfaces and UX microcopy for proprietary 2D-to-3D AI asset pipelines, compressing concept-to-game-ready asset turnaround from days to minutes.',
          'Crafted wallet onboarding and on-chain UX flows balancing crypto-native depth with mainstream accessibility.',
        ],
      },
      {
        company: 'RatherLabs',
        title: 'Senior UI/UX Designer & Design Engineer',
        meta: 'US · Remote · Jan 2023 – Jul 2024',
        bullets: [
          'TestMachine: Ran heuristic audits, user interviews, moderated usability testing, and information taxonomy to own end-to-end UI/UX; built a 56+ base component / 1,500+ variant Storybook design system still actively extended across the platform that secured $6.5M in venture funding.',
          'Omnilane: Owned visual branding, UX/UI architecture, and motion choreography, delivering a cohesive identity paired with an interactive WebGL/Framer Motion web experience.',
          'Hatom & Soul: Designed and implemented choreographed motion and synchronized audio interactions across flagship DeFi protocols.',
        ],
      },
      {
        company: 'Tropykus Finance',
        title: 'Senior Product Designer & Full-Stack Developer',
        meta: 'Bogotá, Colombia · Remote · Mar 2022 – Dec 2022',
        bullets: [
          'Redesigned complex DeFi and wallet operations into guided, plain-language savings journeys for 50,000+ non-technical users across 17 LATAM countries.',
          'Designed local-currency OnRamp/OffRamp flows (with partners including LetsBit) and multi-wallet usability improvements that cut loan access from multi-day waits to under 1 minute while supporting 20+ non-technical staff.',
        ],
      },
      {
        company: 'JIBE eCommerce',
        title: 'Senior Design Engineer (Contract)',
        meta: 'Vancouver, Canada · Remote · Jul 2021 – Mar 2022',
        bullets: [
          "Architected a token-based, multi-brand Storybook design system with WCAG-accessible components adopted across 20+ enterprise brands including Arc'teryx, General Electric, SEGA, and UNTUCKit.",
          'Reduced design-to-production storefront turnaround from weeks to hours while translating complex merchandising and checkout rules into clean, responsive experiences.',
        ],
      },
      {
        company: 'Sadana Coaching Platform',
        title: 'UI/UX Designer & Mobile App Developer',
        meta: 'England, UK · Remote · Mar 2020 – Jan 2021',
        bullets: [
          'Led a full visual and UX redesign of the cross-platform coaching mobile app alongside its PhoneGap-to-Ionic/Capacitor migration, introducing fluid Anime.js motion and modernized iOS/Android navigation.',
          'Coordinated asynchronously across time zones with prior designers and developers to recover original design intent, preserve core flows, and establish clear design and technical documentation.',
        ],
      },
      {
        company: 'iVelopment, Inc.',
        title: 'UX Design Lead, Strategist & Frontend Developer',
        meta: 'Rosario, Argentina / Los Angeles, US · Remote · Apr 2018 – Dec 2020',
        bullets: [
          'Owned discovery, UX strategy, user journey mapping, interactive prototyping, and stakeholder alignment across 6 offshore client engagements with ambiguous requirements, keeping delivery transparent and driving repeat business.',
          'Client Engagement — The MLS™ (Apr 2018 – Aug 2019, Los Angeles, US): Led user interviews, heuristic audits, moderated usability testing, and UX writing/microcopy for Los Angeles real estate brokerages across MLS Summit, Broker Caravan, and VestaPlus Suite.',
          'Client Engagement — Europe Shuttle (Feb 2019 – Jun 2019): Delivered UX design, interaction flows, and product strategy.',
          'Directed visual design, prototyping, validation, and team coordination for the iVelopment corporate website redesign.',
        ],
      },
    ],
    earlier: [
      {
        company: 'Plug Altermedia',
        title: 'Product Manager & UX Designer',
        period: 'Apr 2017 – Sep 2018 (part-time lead/mentor Apr–Sep 2018)',
        summary:
          'Conducted user interviews, usability testing, personas, and market research for streaming products; led visual design and prototyping across 3 web clients and 1 mobile app.',
      },
      {
        company: 'Jam Tech Corp C.A.',
        title: 'UX/UI & Web Developer',
        period: 'Jun 2016 – Mar 2017',
        summary:
          'Delivered wireframes, interactive prototypes, and user-centered MVPs for SMB clients.',
      },
      {
        company: 'Freelance',
        title: 'Graphic & Web Designer',
        period: 'Jun 2011 – Jun 2016',
        summary:
          'Created visual identities, wireframes, prototypes, and accessible websites tailored to SMB goals.',
      },
    ],
  },
}
