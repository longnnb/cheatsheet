export type TypeKind = 'interface' | 'class' | 'abstract-class';

export interface HierarchyMeta {
	label: string;
	node: TypeNode;
}

export interface TypeNode {
	name: string;
	kind: TypeKind;
	note?: string;
	/** Anchor of this type's own entry section further down the same page, if it has one. */
	anchor?: string;
	children?: TypeNode[];
}

export const collectionsHierarchy: TypeNode = {
	name: 'Iterable<E>',
	kind: 'interface',
	children: [
		{
			name: 'Collection<E>',
			kind: 'interface',
			children: [
				{
					name: 'List<E>',
					kind: 'interface',
					children: [
						{ name: 'ArrayList<E>', kind: 'class', anchor: 'arraylist' },
						{ name: 'LinkedList<E>', kind: 'class', note: 'also implements Deque<E>', anchor: 'linkedlist-and-arraydeque' },
						{ name: 'Vector<E>', kind: 'class', note: 'legacy, synchronized' }
					]
				},
				{
					name: 'Set<E>',
					kind: 'interface',
					children: [
						{ name: 'HashSet<E>', kind: 'class', anchor: 'hashset', children: [{ name: 'LinkedHashSet<E>', kind: 'class', note: 'HashSet + insertion order' }] },
						{
							name: 'SortedSet<E>',
							kind: 'interface',
							children: [
									{
										name: 'NavigableSet<E>',
										kind: 'interface',
										children: [{ name: 'TreeSet<E>', kind: 'class', anchor: 'treemap-and-treeset' }]
									}
								]
						}
					]
				},
				{
					name: 'Queue<E>',
					kind: 'interface',
					children: [
						{ name: 'PriorityQueue<E>', kind: 'class', anchor: 'priorityqueue' },
						{
							name: 'Deque<E>',
							kind: 'interface',
							children: [{ name: 'ArrayDeque<E>', kind: 'class', anchor: 'linkedlist-and-arraydeque' }]
						}
					]
				}
			]
		}
	]
};

export const mapHierarchy: TypeNode = {
	name: 'Map<K, V>',
	kind: 'interface',
	note: 'does not extend Collection<E>',
	children: [
		{ name: 'HashMap<K, V>', kind: 'class', anchor: 'hashmap', children: [{ name: 'LinkedHashMap<K, V>', kind: 'class', anchor: 'linkedhashmap' }] },
		{
			name: 'SortedMap<K, V>',
			kind: 'interface',
			children: [
					{
						name: 'NavigableMap<K, V>',
						kind: 'interface',
						children: [{ name: 'TreeMap<K, V>', kind: 'class', anchor: 'treemap-and-treeset' }]
					}
				]
		}
	]
};

export const exceptionHierarchy: TypeNode = {
	name: 'Throwable',
	kind: 'class',
	children: [
		{
			name: 'Error',
			kind: 'class',
			note: 'unchecked, not meant to be caught',
			children: [{ name: 'OutOfMemoryError', kind: 'class' }, { name: 'StackOverflowError', kind: 'class' }]
		},
		{
			name: 'Exception',
			kind: 'class',
			children: [
				{
					name: 'IOException',
					kind: 'class',
					note: 'checked',
					children: [{ name: 'FileNotFoundException', kind: 'class' }]
				},
				{
					name: 'RuntimeException',
					kind: 'class',
					note: 'unchecked',
					children: [
						{ name: 'NullPointerException', kind: 'class' },
						{ name: 'IllegalArgumentException', kind: 'class', children: [{ name: 'NumberFormatException', kind: 'class' }] },
						{ name: 'IllegalStateException', kind: 'class' },
						{ name: 'IndexOutOfBoundsException', kind: 'class' },
						{ name: 'ArithmeticException', kind: 'class' },
						{ name: 'ClassCastException', kind: 'class' },
						{ name: 'UnsupportedOperationException', kind: 'class' },
						{ name: 'UncheckedIOException', kind: 'class', note: 'wraps a checked IOException' }
					]
				}
			]
		}
	]
};

export const ioInputHierarchy: TypeNode = {
	name: 'InputStream',
	kind: 'abstract-class',
	children: [
		{ name: 'FileInputStream', kind: 'class', anchor: 'byte-streams' },
		{ name: 'ByteArrayInputStream', kind: 'class', anchor: 'byte-streams' },
		{ name: 'ObjectInputStream', kind: 'class', anchor: 'object-serialization' },
		{
			name: 'FilterInputStream',
			kind: 'class',
			note: 'base class for every decorator wrapper below',
			children: [
				{ name: 'BufferedInputStream', kind: 'class', anchor: 'buffering' },
				{ name: 'DataInputStream', kind: 'class', anchor: 'byte-streams' }
			]
		}
	]
};

export const ioOutputHierarchy: TypeNode = {
	name: 'OutputStream',
	kind: 'abstract-class',
	children: [
		{ name: 'FileOutputStream', kind: 'class', anchor: 'byte-streams' },
		{ name: 'ByteArrayOutputStream', kind: 'class', anchor: 'byte-streams' },
		{ name: 'ObjectOutputStream', kind: 'class', anchor: 'object-serialization' },
		{
			name: 'FilterOutputStream',
			kind: 'class',
			note: 'base class for every decorator wrapper below',
			children: [
				{ name: 'BufferedOutputStream', kind: 'class', anchor: 'buffering' },
				{ name: 'DataOutputStream', kind: 'class', anchor: 'byte-streams' }
			]
		}
	]
};

// Single source of truth for renderable type-hierarchy diagrams: a sheet's frontmatter
// `hierarchies` field references a key here, content.config.ts derives its Zod enum from these
// keys, and src/pages/[lang]/[topic].astro reads this map directly to render each one — so
// adding a new hierarchy is a one-file edit instead of three.
export const hierarchies = {
	collections: { label: 'Collections Framework', node: collectionsHierarchy },
	map: { label: 'Map', node: mapHierarchy },
	exceptions: { label: 'Exceptions', node: exceptionHierarchy },
	ioInput: { label: 'InputStream', node: ioInputHierarchy },
	ioOutput: { label: 'OutputStream', node: ioOutputHierarchy }
} as const satisfies Record<string, HierarchyMeta>;

export type HierarchyKey = keyof typeof hierarchies;
