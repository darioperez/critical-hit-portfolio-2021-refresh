import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      subtitle: z.string(),
      year: z.string(),
      role: z.string(),
      client: z.string(),
      short: z.string(),
      tags: z.array(z.string()),
      heroImage: image(),
      heroBgColor: z.string(),
      thumbnail: image(),
      order: z.number(),
      featured: z.boolean().default(true),
    }),
})

export const collections = { projects }
