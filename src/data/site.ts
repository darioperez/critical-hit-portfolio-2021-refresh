export const siteConfig = {
  name: 'Darío Pérez',
  shortRole: 'Senior Design Engineer · Frontend & Full-Stack Builder',
  siteUrl: 'https://darioperez.me',
  email: 'hi@darioperez.me',
  location: 'Remote (UTC-4 / EST-Aligned)',
  availability: {
    // Flip `open` to false to display the evergreen timezone badge instead
    open: true,
    openLabel: 'Open to Senior & Staff Remote Roles · UTC-4',
    neutralLabel: 'Remote · UTC-4 / EST-Aligned',
  },
  socials: {
    linkedin: 'https://www.linkedin.com/in/darioperezzz/',
    github: 'https://github.com/darioperez/',
  },
  seo: {
    defaultTitle: 'Darío Pérez — Senior Design Engineer & Full-Stack Builder',
    defaultDescription:
      'Senior Design Engineer, Frontend Architect, and Full-Stack Builder with 10+ years shipping scalable design systems, data-intensive UIs, interactive WebGL experiences, and cloud products.',
    ogImage: '/og-default.png',
  },
  trustBrands: [
    'Shoplift',
    'FUN Token Hubs',
    'RatherLabs',
    "Arc'teryx",
    'General Electric',
    'SEGA',
    'Tropykus',
    'The MLS™',
  ],
} as const

export function getAvailabilityLabel(): string {
  return siteConfig.availability.open
    ? siteConfig.availability.openLabel
    : siteConfig.availability.neutralLabel
}
