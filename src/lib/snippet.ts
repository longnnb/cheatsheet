// Extracts the first fenced code block from a sheet entry's Markdown section, for use on
// /concept/[slug] comparison pages. Sections match by heading text ("## HashMap" -> "HashMap"),
// which is the documented authoring convention: an entry's frontmatter `name` should equal the
// text of its "## " heading.

export interface ExtractedSnippet {
	lang: string;
	code: string;
}

export function extractEntrySnippet(body: string, entryName: string): ExtractedSnippet | null {
	const lines = body.split('\n');
	const headingIndexes: { index: number; text: string; level: number }[] = [];

	lines.forEach((line, index) => {
		const match = /^(#{1,6})\s+(.*)$/.exec(line);
		if (match) {
			headingIndexes.push({ index, text: match[2].trim(), level: match[1].length });
		}
	});

	const target = headingIndexes.find((h) => h.level === 2 && h.text.toLowerCase() === entryName.toLowerCase());
	if (!target) return null;

	const nextBoundary = headingIndexes.find((h) => h.index > target.index && h.level <= target.level);
	const sectionLines = lines.slice(target.index + 1, nextBoundary ? nextBoundary.index : lines.length);
	const section = sectionLines.join('\n');

	const fenceMatch = /```(\S*)\n([\s\S]*?)```/.exec(section);
	if (!fenceMatch) return null;

	return {
		lang: fenceMatch[1] || 'text',
		code: fenceMatch[2].replace(/\n$/, '')
	};
}
