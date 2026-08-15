import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { languageSlugs } from './data/languages';
import { hierarchies } from './data/java-type-hierarchy';

const hierarchyKeys = Object.keys(hierarchies) as [string, ...string[]];

const entrySchema = z.object({
	name: z.string(),
	anchor: z.string(),
	concept: z.string().optional(),
	summary: z.string(),
	keywords: z.array(z.string()).default([]),
	/** Java version this entry requires, only set when newer than the site's Java 21 baseline
	 *  (e.g. 22 for unnamed variables). Omit for anything already available in 21 or earlier. */
	since: z.number().optional()
});

const sheets = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/sheets' }),
	schema: z.object({
		title: z.string(),
		lang: z.enum(languageSlugs),
		summary: z.string(),
		order: z.number().default(0),
		updated: z.date(),
		entries: z.array(entrySchema).default([]),
		/** Type-hierarchy diagrams (see src/data/java-type-hierarchy.ts's `hierarchies` registry) to
		 *  render at the end of this page. */
		hierarchies: z.array(z.enum(hierarchyKeys)).default([])
	})
});

const concepts = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/concepts' }),
	schema: z.object({
		title: z.string(),
		summary: z.string(),
		related: z.array(z.string()).default([])
	})
});

export const collections = { sheets, concepts };
