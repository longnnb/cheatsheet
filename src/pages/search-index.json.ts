import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

export const prerender = true;

export interface SearchRecord {
	name: string;
	summary: string;
	keywords: string[];
	concept?: string;
	lang: string;
	topic: string;
	title: string;
	url: string;
}

export const GET: APIRoute = async () => {
	const sheets = await getCollection('sheets');

	const records: SearchRecord[] = sheets.flatMap((sheet) => {
		const topic = sheet.id.split('/').slice(1).join('/');
		return sheet.data.entries.map((entry) => ({
			name: entry.name,
			summary: entry.summary,
			keywords: entry.keywords,
			concept: entry.concept,
			lang: sheet.data.lang,
			topic,
			title: sheet.data.title,
			url: `/${sheet.data.lang}/${topic}#${entry.anchor}`
		}));
	});

	return new Response(JSON.stringify(records), {
		headers: { 'Content-Type': 'application/json' }
	});
};
