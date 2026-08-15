export interface LanguageInfo {
	slug: string;
	name: string;
	tagline: string;
	color: string;
	order: number;
	/** Optional version-policy note shown on this language's /[lang] index page. */
	baselineNote?: string;
}

export const languages: LanguageInfo[] = [
	{
		slug: 'java',
		name: 'Java',
		tagline: 'Java 21 syntax, core APIs, collections, streams, and concurrency.',
		baselineNote:
			'Examples target Java 21 unless explicitly labeled otherwise. Preview APIs are marked ' +
			'because they can change; later Java improvements are notes, not requirements for the ' +
			'main examples.',
		color: '#b07219',
		order: 10
	}
];

export const languageSlugs = languages.map((l) => l.slug) as [string, ...string[]];

export function getLanguage(slug: string): LanguageInfo | undefined {
	return languages.find((l) => l.slug === slug);
}
