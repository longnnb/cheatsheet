// Maps remark-directive container directives (:::gotcha ... :::) to <aside class="callout ...">
// elements via mdast-to-hast's data.hName/hProperties escape hatch, so plain .md files can author
// callouts without needing .mdx or an inline component. See src/styles/global.css for the styling.
import { visit } from 'unist-util-visit';
import type { Root, Paragraph } from 'mdast';

const LABELS: Record<string, string> = {
	note: 'Note',
	gotcha: 'Gotcha',
	tip: 'Tip',
	perf: 'Performance',
	version: 'Version'
};

export function remarkCallouts() {
	return (tree: Root) => {
		visit(tree, (node) => {
			if (node.type !== 'containerDirective') return;
			const name = (node as { name: string }).name;
			const label = LABELS[name];
			if (!label) return;

			const directive = node as typeof node & { data?: Record<string, unknown>; children: Paragraph[] };
			directive.data = {
				...directive.data,
				hName: 'aside',
				hProperties: { className: ['callout', `callout-${name}`] }
			};

			directive.children.unshift({
				type: 'paragraph',
				data: { hName: 'p', hProperties: { className: ['callout-label'] } },
				children: [{ type: 'text', value: label }]
			} as Paragraph);
		});
	};
}
