export interface LanguageInfo {
	slug: string;
	name: string;
	tagline: string;
	color: string;
	order: number;
}

export const languages: LanguageInfo[] = [
	{
		slug: 'java',
		name: 'Java',
		tagline: 'Java 21 syntax, core APIs, collections, streams, and concurrency.',
		color: '#b07219',
		order: 10
	}
];

export const languageSlugs = languages.map((l) => l.slug) as [string, ...string[]];

export function getLanguage(slug: string): LanguageInfo | undefined {
	return languages.find((l) => l.slug === slug);
}
