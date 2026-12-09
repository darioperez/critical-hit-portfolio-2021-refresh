# Darío Pérez — Portfolio (`darioperez.me`)

Personal portfolio and 3-track interactive resume for **Darío Pérez** (Senior Design Engineer · Frontend Architecture & Full-Stack Product Builder), built with **Astro 5**, **Tailwind CSS v4**, and **TypeScript**.

## Commands

```bash
npm install      # Install dependencies
npm run dev      # Start local dev server
npm run check    # Run Astro & TypeScript diagnostics
npm run lint     # Run ESLint & Prettier checks
npm run lintfix  # Auto-format and fix lint issues
npm run build    # Build static site to ./dist
npm run preview  # Preview the production build locally
```

## Content & Configuration

- **Site config & hero availability toggle:** Edit `src/data/site.ts` (`availability.open`) to switch between the active role-seeking badge and the evergreen timezone badge.
- **2020–2026 Experience & Resume tracks:** Edit `src/data/experience.ts` and `src/data/resume.ts`.
- **Visual case studies:** Add `.mdx` files under `src/content/projects/` matching the Zod schema in `src/content.config.ts`, with images stored in `src/assets/projects/<slug>/` for automatic WebP/AVIF optimization.
- **Optional static PDFs:** Drop redacted PDF files into `public/cv/` and wire their paths in `src/data/resume.ts`.

## Phase 2 WebGL / 3D Hook

The Hero already mounts `<WebGLStage id="hero-stage" />` and provides `registerWebGLScene()` in `src/scripts/webgl-lifecycle.ts`, wired to `astro:page-load`, `astro:before-swap` disposal, and `prefers-reduced-motion` opt-out.
