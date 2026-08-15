---
title: Collections
lang: java
summary: Lists, maps, sets, queues — construction, common ops, complexity, and which to reach for.
order: 100
updated: 2026-08-15
hierarchies: [collections, map]
entries:
  - name: Choosing a collection
    anchor: choosing-a-collection
    summary: Quick decision table for which List/Set/Map/Queue implementation to reach for.
    keywords: [decision, chooser, which collection]
  - name: HashMap
    anchor: hashmap
    concept: hash-map
    summary: Unordered key-value map, O(1) average lookup.
    keywords: [dict, map, put, get, computeIfAbsent, merge, putIfAbsent, compute, computeIfPresent,
      replaceAll, keySet, values, entrySet, "Map.of", "Map.ofEntries", "Map.entry", "Map.copyOf"]
  - name: LinkedHashMap
    anchor: linkedhashmap
    summary: HashMap that preserves insertion order (or access order, for an LRU cache).
    keywords: [ordered, insertion order, LRU]
  - name: ArrayList
    anchor: arraylist
    concept: dynamic-array
    summary: Resizable array-backed list, O(1) amortized append.
    keywords: [list, array, removeIf, size, isEmpty, contains, indexOf, set, addAll, subList, sort]
  - name: Sequenced collections
    anchor: sequenced-collections
    summary: 'Java 21''s common first/last API across List, Deque, LinkedHashSet, and LinkedHashMap.'
    keywords: [SequencedCollection, SequencedMap, getFirst, getLast, reversed]
  - name: LinkedList and ArrayDeque
    anchor: linkedlist-and-arraydeque
    summary: Deque implementations for stack/queue use — prefer ArrayDeque.
    keywords: [deque, queue, stack, push, pop]
  - name: Queue method pairs
    anchor: queue-method-pairs
    summary: Exception-throwing add/remove/element versus sentinel-returning offer/poll/peek.
    keywords: [Queue, add, offer, remove, poll, element, peek]
  - name: PriorityQueue
    anchor: priorityqueue
    summary: Binary-heap queue that always pops the smallest (or custom-ordered) element next.
    keywords: [heap, priority, poll]
  - name: HashSet
    anchor: hashset
    summary: Unordered set backed by a HashMap, O(1) average membership test.
    keywords: [set, unique]
  - name: Set operations
    anchor: set-operations
    summary: Union, intersection, and difference via addAll/retainAll/removeAll — all mutate the receiver.
    keywords: [union, intersection, difference, addAll, retainAll, removeAll, containsAll]
  - name: TreeMap and TreeSet
    anchor: treemap-and-treeset
    summary: Sorted map/set backed by a red-black tree, O(log n) operations.
    keywords: [sorted, ordered, red-black tree, floorKey, ceilingKey, higherKey, lowerKey, headMap,
      tailMap, subMap, descendingMap, pollFirstEntry]
  - name: Iterating and modifying safely
    anchor: iterating-and-modifying-safely
    summary: ConcurrentModificationException and how to avoid it.
    keywords: [iterator, ConcurrentModificationException, removeIf]
  - name: Collections utility and immutability
    anchor: collections-utility-and-immutability
    summary: 'Static helpers: sort, reverse, unmodifiableList (a view) vs List.copyOf (a copy).'
    keywords: [sort, immutable, utility, copyOf, unmodifiable, shuffle, frequency, nCopies,
      emptyList, binarySearch, swap]
  - name: Implementing Iterable
    anchor: implementing-iterable
    summary: Make a custom type work with for-each by implementing Iterable and returning an Iterator.
    keywords: [Iterable, Iterator, for-each, custom collection]
---

## Choosing a collection

| Need | Use |
|---|---|
| Indexed list, fast random access | `ArrayList` |
| Stack or queue | `ArrayDeque` |
| Fast key lookup, order doesn't matter | `HashMap` |
| Fast key lookup, preserve insertion order | `LinkedHashMap` |
| Fast key lookup, keys stay sorted | `TreeMap` |
| Unique elements, order doesn't matter | `HashSet` |
| Unique elements, kept sorted | `TreeSet` |
| Always process the smallest/highest-priority item next | `PriorityQueue` |

## HashMap

Unordered key-value store. `null` key allowed (at most one), `null` values allowed.

```java
Map<String, Integer> m = new HashMap<>();
m.put("a", 1);
m.get("a");                       // 1
m.getOrDefault("z", 0);           // 0
m.containsKey("a");               // true

Map<String, List<String>> groups = new HashMap<>();
groups.computeIfAbsent("evens", k -> new ArrayList<>()).add("2"); // create-if-missing, then use

Map<String, Integer> counts = new HashMap<>();
counts.merge("a", 1, Integer::sum); // insert 1, or add 1 to the existing value — no null checks needed

for (var e : m.entrySet()) {
    System.out.println(e.getKey() + "=" + e.getValue());
}

m.putIfAbsent("b", 2);                          // inserts if absent OR currently mapped to null
m.compute("a", (k, v) -> v == null ? 1 : v + 1); // v is null when absent OR mapped to null
m.computeIfPresent("a", (k, v) -> v + 1);        // runs only when mapped to a NON-null value
m.replaceAll((k, v) -> v * 10);                  // transforms every value in place
m.remove("a", 1);                                 // removes only if the current value is still 1
m.forEach((k, v) -> System.out.println(k + "=" + v)); // avoids the entrySet()/getKey()/getValue() dance

Map<String, Integer> fixed = Map.of("a", 1, "b", 2);            // small immutable map — no more than 10 pairs
Map<String, Integer> viaEntries = Map.ofEntries(
    Map.entry("a", 1),
    Map.entry("b", 2)
);                                                                 // no pair-count limit, unlike Map.of
Map<String, Integer> immutableCopy = Map.copyOf(m);                // isolated snapshot, not a view
```

`HashMap` permits nulls, but the immutable factories `Map.of`, `Map.ofEntries`, `Map.entry`, and
`Map.copyOf` reject null keys and values. Remapping functions also use `null` specially: returning
`null` from `compute`, `computeIfPresent`, or `merge` removes the mapping instead of storing null.

:::gotcha
`keySet()`, `values()`, and `entrySet()` return **live views** backed by the map itself, not copies —
removing from `keySet()` removes from the map too, and the view reflects any later mutation of the
map. This is often useful (`map.keySet().removeIf(...)` is a clean way to filter by key) but easy to
be surprised by if you expected a snapshot.
:::

| Op | Complexity |
|---|---|
| get/put | O(1) average |
| iteration | O(n + capacity) |

:::gotcha
A key's `hashCode()` and `equals()` must be consistent, or lookups silently fail — `put`ting with
one instance and `get`ting with an "equal" instance can return `null` if `hashCode()` wasn't
overridden. `String`, boxed types, and `record`s already do this correctly; a plain hand-written
class does not unless you add both methods (see
[Equality & Comparison](/java/equality-and-comparison#the-equals-and-hashcode-contract)).
:::

## LinkedHashMap

```java
Map<String, Integer> insertionOrdered = new LinkedHashMap<>();
insertionOrdered.put("z", 1);
insertionOrdered.put("a", 2);
insertionOrdered.keySet();   // [z, a] — insertion order, not sorted

// access-order mode + a size cap turns it into a simple LRU cache
Map<String, Integer> lru = new LinkedHashMap<>(16, 0.75f, true) {
    protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
        return size() > 100;
    }
};
```

## ArrayList

Backed by a resizable array. Random access is O(1); inserts/removes in the middle are O(n).

```java
List<String> list = new ArrayList<>();
list.add("x");
list.add(0, "y");           // insert at index — shifts everything after it
list.get(0);                 // "y"
list.remove("x");            // removes by value (first match), not by index here
list.removeIf(s -> s.isEmpty()); // removes every element matching the predicate

List<Integer> nums = List.of(1, 2, 3); // immutable — add/remove throws UnsupportedOperationException

List<String> more = new ArrayList<>(List.of("a", "b"));
more.size();                       // 2
more.isEmpty();                     // false
more.contains("a");                 // true
more.indexOf("b");                  // 1 — first matching index, or -1 if not found
more.set(0, "z");                   // overwrite the element at an index, returns the old value
more.addAll(List.of("c", "d"));     // appends every element of another collection
more.sort(Comparator.naturalOrder()); // in-place sort (see Equality & Comparison for Comparator)

List<Integer> big = new ArrayList<>(List.of(1, 2, 3, 4, 5));
List<Integer> middle = big.subList(1, 4); // [2, 3, 4] — a VIEW into big, not a copy
```

:::gotcha
`subList(from, to)` returns a **view** backed by the original list — writes through the view mutate
the source list too, and structurally modifying the source list directly (not through the view)
makes the view throw `ConcurrentModificationException` on next use. Wrap it in
`new ArrayList<>(list.subList(from, to))` if you need an isolated copy.
:::

:::gotcha
`list.remove(1)` and `list.remove(Integer.valueOf(1))` do **different things** — the `int` overload
removes by **index**, the `Object` overload removes by **value** (first match). On a
`List<Integer>`, `remove(1)` always picks the `int` overload and removes whatever is at index 1,
which silently does the wrong thing if you meant "remove the value 1". Box explicitly
(`Integer.valueOf(1)`, or just `(Integer) 1`) when you need remove-by-value on a `List<Integer>`.
:::

## Sequenced collections

Java 21 retrofitted a common `SequencedCollection`/`SequencedMap` interface onto every type that
already had a well-defined encounter order — `List`, `Deque`, `LinkedHashSet`, and
`LinkedHashMap` — giving them all the same first/last vocabulary instead of each having its own
ad hoc subset (`get(0)` vs `getFirst()` vs `peekFirst()`, ...).

```java
List<Integer> list = new ArrayList<>(List.of(1, 2, 3));
list.getFirst();     // 1 — no more list.get(0)
list.getLast();       // 3 — no more list.get(list.size() - 1)
list.addFirst(0);     // [0, 1, 2, 3]
list.removeLast();    // removes 3

List<Integer> backwards = list.reversed(); // a reversed VIEW, not a copy — no manual Collections.reverse()

LinkedHashMap<String, Integer> map = new LinkedHashMap<>();
map.put("a", 1);
map.put("b", 2);
map.firstEntry();     // a=1
map.pollLastEntry();   // removes and returns b=2
```

`Set` itself isn't sequenced (plain `HashSet` has no defined order), but `LinkedHashSet` is, since
it already maintains insertion order.

## LinkedList and ArrayDeque

Both implement `Deque` (double-ended queue), so both can act as a stack or a FIFO queue with the
same method names.

```java
Deque<Integer> stack = new ArrayDeque<>();
stack.push(1);
stack.push(2);
stack.pop();          // 2 — LIFO

Deque<Integer> queue = new ArrayDeque<>();
queue.offer(1);
queue.offer(2);
queue.poll();         // 1 — FIFO
```

:::tip
Prefer `ArrayDeque` over `LinkedList` for stack/queue use — better cache locality (backed by an
array, not individually-allocated nodes) and no per-element object overhead. `LinkedList` is
rarely the right default; reach for it only when you need cheap insertion in the *middle* of a
list via an existing `Iterator`, which `ArrayDeque` can't do.
:::

## Queue method pairs

`Queue` offers two versions of each fundamental operation. The exception-throwing forms are useful
when failure indicates a programming error; the sentinel forms are convenient for normal empty/full
conditions:

| Operation | Throws on failure | Returns a sentinel |
|---|---|---|
| insert | `add(e)` | `offer(e)` returns `false` |
| remove head | `remove()` | `poll()` returns `null` |
| inspect head | `element()` | `peek()` returns `null` |

```java
Queue<String> jobs = new ArrayDeque<>();
jobs.offer("compile");
String next = jobs.peek(); // "compile", still in the queue
jobs.poll();               // "compile", removed
jobs.poll();               // null — empty, no exception
```

`ArrayDeque` and `PriorityQueue` reject null elements so the `poll`/`peek` null sentinel remains
unambiguous.

## PriorityQueue

A binary heap — not sorted overall, but `poll()` always returns the smallest element (or the one
`Comparator` ranks first).

```java
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
minHeap.addAll(List.of(5, 1, 3));
minHeap.poll();   // 1 — smallest first
minHeap.poll();   // 3

PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Comparator.reverseOrder());
```

## HashSet

```java
Set<String> seen = new HashSet<>();
seen.add("a");
seen.contains("a");   // true
seen.add("a");        // no-op, returns false — sets don't allow duplicates
```

Backed by a `HashMap` internally, so it has the same `equals`/`hashCode` requirement as HashMap keys.

## Set operations

`Set` has no `union`/`intersect`/`subtract` methods of its own — the standard `Collection` methods do
the job, but every one of them **mutates the receiver in place** rather than returning a new set.

```java
Set<Integer> a = new HashSet<>(Set.of(1, 2, 3));
Set<Integer> b = Set.of(2, 3, 4);

Set<Integer> union = new HashSet<>(a);
union.addAll(b);                  // {1, 2, 3, 4} — union, built on a COPY so `a` stays untouched

Set<Integer> intersection = new HashSet<>(a);
intersection.retainAll(b);        // {2, 3} — keeps only elements also present in b

Set<Integer> difference = new HashSet<>(a);
difference.removeAll(b);          // {1} — elements in a that aren't in b

a.containsAll(Set.of(1, 2));      // true — are all requested elements contained in a?
```

:::gotcha
`addAll`/`retainAll`/`removeAll` all mutate the set they're called on and return `boolean` (whether
the set changed), not the resulting set. Call them on a fresh copy (as above), never directly on a
set you still need in its original form.
:::

## TreeMap and TreeSet

```java
TreeMap<String, Integer> scores = new TreeMap<>();
scores.put("b", 2);
scores.put("a", 1);
scores.keySet();       // [a, b] — always sorted
scores.firstKey();     // "a"

TreeSet<Integer> sorted = new TreeSet<>(List.of(5, 1, 3));
sorted.first();         // 1
sorted.ceiling(2);      // 3 — smallest element >= 2

scores.floorKey("az");     // "a" — largest key <= "az"
scores.ceilingKey("aa");   // "b" — smallest key >= "aa"
scores.higherKey("a");     // "b" — smallest key > "a" (strictly)
scores.lowerKey("b");      // "a" — largest key < "b" (strictly)
scores.headMap("b");       // {a=1} — all keys strictly less than "b", a VIEW
scores.tailMap("b");       // {b=2} — "b" and everything after it, a VIEW
scores.pollFirstEntry();   // removes and returns a=1

TreeMap<String, Integer> byLengthDesc = new TreeMap<>(
    Comparator.comparing(String::length).reversed()); // custom order instead of natural order
```

`TreeMap`/`TreeSet` order by `compareTo` (or a supplied `Comparator`), **not** `equals` — two keys
where `compareTo` returns `0` are treated as the same key even if `equals` says otherwise.
`NavigableMap`/`NavigableSet` (the interfaces `TreeMap`/`TreeSet` implement — see the rendered
hierarchy above) add the `floor*`/`ceiling*`/`higher*`/`lower*` neighbor lookups and `headMap`/
`tailMap`/`subMap`/`descendingMap` range views shown here, on top of the plain `SortedMap`/`SortedSet`
methods (`firstKey`, `keySet`, ...).

## Iterating and modifying safely

```java
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));

for (Integer n : nums) {
    if (n == 2) nums.remove(n); // ConcurrentModificationException — structural change mid-iteration
}

nums.removeIf(n -> n == 2);     // correct — the collection handles this safely internally

Iterator<Integer> it = nums.iterator();
while (it.hasNext()) {
    if (it.next() == 3) it.remove(); // also correct — remove through the iterator itself
}
```

## Collections utility and immutability

```java
List<Integer> nums = new ArrayList<>(List.of(3, 1, 2));
Collections.sort(nums);              // [1, 2, 3]
Collections.reverse(nums);           // [3, 2, 1]
Collections.max(nums);               // 3

List<Integer> view = Collections.unmodifiableList(nums); // a live VIEW, not a copy
nums.add(4);
view.get(3);                          // 4 — the view sees the mutation, it isn't isolated
// view.add(5);                       // throws UnsupportedOperationException — the view itself is read-only

List<Integer> copy = List.copyOf(nums); // an actual immutable COPY, isolated from further changes

Collections.shuffle(nums);            // randomizes order in place
Collections.frequency(nums, 2);        // how many times 2 appears
Collections.nCopies(3, "x");           // ["x", "x", "x"] — immutable list of the same element repeated
Collections.emptyList();                // an immutable, shared empty List — no allocation
Collections.binarySearch(List.of(1, 2, 3, 5), 3); // 2 — index of 3 (list must already be sorted)
Collections.swap(nums, 0, 1);           // swaps two elements by index, in place
```

:::gotcha
`Collections.unmodifiableList(list)` (and its `unmodifiableMap`/`unmodifiableSet` siblings) return
a **view** backed by the original collection — mutating `list` still shows up through the wrapper,
it just can't be mutated *through the wrapper itself*. If you need real isolation, use
`List.copyOf(list)` / `Map.copyOf(map)` / `Set.copyOf(set)` instead.
:::

## Implementing Iterable

Implementing `Iterable<T>` is what makes a custom type work in a for-each loop — the enhanced `for`
is just sugar for calling `iterator()` and driving it manually.

```java
class Range implements Iterable<Integer> {
    private final int start, end;
    Range(int start, int end) { this.start = start; this.end = end; }

    @Override
    public Iterator<Integer> iterator() {
        return new Iterator<>() {
            private int current = start;

            @Override public boolean hasNext() { return current < end; }
            @Override public Integer next() { return current++; }
        };
    }
}

for (int i : new Range(1, 4)) {
    System.out.println(i); // 1, 2, 3
}
```

Every built-in collection already implements `Iterable` (it's the root of the hierarchy diagram
above), which is why `List`, `Set`, and `Deque` all work in a for-each loop with no extra code —
implementing it yourself is only needed for a custom data structure that isn't already backed by one
of them.
