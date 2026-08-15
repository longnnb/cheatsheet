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
	},
	{
		slug: 'spring-boot',
		name: 'Spring Boot',
		tagline: 'Spring Boot 4.x application development with practical Spring Boot 3.5 compatibility notes.',
		baselineNote:
			'Examples target the current Spring Boot 4.1.x line on Java 21. Version callouts show ' +
			'Spring Boot 3.5 differences and migration concerns; Maven is shown first with concise ' +
			'Gradle equivalents where build configuration matters.',
		color: '#6db33f',
		order: 20
	}
];

export const languageSlugs = languages.map((l) => l.slug) as [string, ...string[]];

export function getLanguage(slug: string): LanguageInfo | undefined {
	return languages.find((l) => l.slug === slug);
}
