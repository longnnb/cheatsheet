---
title: Streams
lang: java
summary: The Stream API's core pipeline — creating, transforming, and consuming a sequence of elements.
order: 160
updated: 2026-08-15
entries:
  - name: Creating a stream
    anchor: creating-a-stream
    summary: From collections, arrays, Stream.of, or ranges.
    keywords: [stream, of, iterate]
  - name: A stream is single-use
    anchor: a-stream-is-single-use
    summary: Once a terminal operation runs, that stream is spent — build a new one to reuse the pipeline.
    keywords: [IllegalStateException, reuse, terminal]
  - name: map, filter, and flatMap
    anchor: map-filter-and-flatmap
    concept: map-filter
    summary: Transform, select, and flatten elements, lazily, without mutating the source.
    keywords: [map, filter, flatMap, transform]
  - name: Primitive streams
    anchor: primitive-streams
    summary: IntStream/LongStream/DoubleStream avoid boxing overhead for numeric pipelines.
    keywords: [IntStream, boxed, summaryStatistics, range, mapToObj, average, min, max, "IntStream.of"]
  - name: distinct, limit, skip, and sorted
    anchor: distinct-limit-skip-and-sorted
    summary: Trim or reorder a stream's elements mid-pipeline.
    keywords: [distinct, limit, skip, sorted]
  - name: takeWhile, dropWhile, and iterate
    anchor: takewhile-dropwhile-and-iterate
    summary: Cut an ordered prefix/suffix by predicate, and build an infinite stream to cut with limit.
    keywords: [takeWhile, dropWhile, iterate, generate, infinite]
  - name: reduce
    anchor: reduce
    summary: Combine all elements into a single result with an accumulator function.
    keywords: [fold, accumulate, sum]
  - name: Common terminal ops
    anchor: common-terminal-ops
    summary: 'forEach, count, anyMatch, findFirst, min/max — operations that end the pipeline.'
    keywords: [terminal, anyMatch, findFirst, noneMatch, findAny, toArray, forEachOrdered]
  - name: Combining and inspecting streams
    anchor: combining-and-inspecting-streams
    summary: 'Stream.concat joins streams; peek is a debugging-only side-channel.'
    keywords: [concat, empty, ofNullable, peek, debugging]
  - name: Parallel streams
    anchor: parallel-streams
    summary: Fork a pipeline across the common ForkJoinPool — rarely a win, and unsafe with shared state.
    keywords: [parallel, parallelStream, ForkJoinPool, thread-safety]
---

## Creating a stream

```java
List.of(1, 2, 3).stream();
Arrays.stream(new int[]{1, 2, 3});
Stream.of("a", "b", "c");
IntStream.range(0, 5);        // 0..4
IntStream.rangeClosed(1, 5);  // 1..5
```

```mermaid
flowchart LR
    A["source<br/>(collection, array, Stream.of)"] --> B["intermediate ops<br/>(map, filter, sorted...)"]
    B --> C["intermediate ops"]
    C --> D["terminal op<br/>(collect, forEach, reduce...)"]
    D --> E["result"]
    B -. "nothing runs until<br/>a terminal op is called" .-> D
```

Streams are **lazy** — intermediate operations (`map`, `filter`, `sorted`, ...) just describe the
pipeline; nothing actually runs element-by-element until a terminal operation (`collect`,
`forEach`, `reduce`, ...) is called.

## A stream is single-use

```java
Stream<String> stream = List.of("a", "b").stream();
stream.forEach(System.out::println); // consumes the stream — this terminal op runs it

// stream.forEach(System.out::println); // IllegalStateException: stream has already been operated upon or closed
```

:::gotcha
A `Stream` can only be walked once — calling any operation on it after a terminal op has already
run throws `IllegalStateException`, even if the second call would be harmless (like another
`forEach`). If you need to run the same pipeline twice, re-create the stream from the source
collection each time (`list.stream()` again), rather than holding onto the `Stream` object.
:::

## map, filter, and flatMap

```java
List<String> names = List.of("Ada", "Bob", "Cy", "Dan");

List<Integer> lengths = names.stream()
    .map(String::length)
    .toList();                     // [3, 3, 2, 3]

List<String> longNames = names.stream()
    .filter(n -> n.length() > 2)
    .toList();                     // [Ada, Bob, Dan]

List<List<Integer>> nested = List.of(List.of(1, 2), List.of(3, 4));
List<Integer> flat = nested.stream()
    .flatMap(List::stream)          // each inner List becomes its own stream, then they're concatenated
    .toList();                       // [1, 2, 3, 4]
```

Reach for `flatMap` whenever `map` would otherwise leave you with a `Stream<List<T>>` (or
`Stream<Optional<T>>`) and what you actually want is a flat `Stream<T>`.

## Primitive streams

```java
List<Integer> nums = List.of(3, 1, 4, 1, 5);

IntStream ints = nums.stream().mapToInt(Integer::intValue); // avoids boxing for the rest of the pipeline
ints.sum();                                                    // 14

IntSummaryStatistics stats = nums.stream()
    .mapToInt(Integer::intValue)
    .summaryStatistics();
stats.getMax();  // 5
stats.getAverage(); // 2.8

Stream<Integer> boxedBack = IntStream.rangeClosed(1, 5).boxed(); // IntStream -> Stream<Integer>

IntStream.of(3, 1, 4).max();                              // OptionalInt[4] — empty-safe, see Optionals
IntStream.rangeClosed(1, 5).average();                     // OptionalDouble[3.0]
IntStream.rangeClosed(1, 3).asLongStream();                 // IntStream -> LongStream, same widening as primitives

Stream<String> letters = IntStream.rangeClosed('a', 'c')
    .mapToObj(c -> String.valueOf((char) c));               // IntStream -> Stream<T>, the reverse of mapToInt
```

`IntStream`/`LongStream`/`DoubleStream` exist because `Stream<Integer>` boxes every element —
for numeric-heavy pipelines (sums, statistics, ranges), the primitive variants avoid that
overhead and add numeric-only terminal ops like `sum()` and `summaryStatistics()`.

## distinct, limit, skip, and sorted

```java
List<Integer> nums = List.of(3, 1, 4, 1, 5, 9, 2, 6);

nums.stream().distinct().toList();          // [3, 1, 4, 5, 9, 2, 6] — first occurrence kept, order preserved
nums.stream().sorted().limit(3).toList();    // [1, 1, 2] — three smallest
nums.stream().sorted().skip(2).toList();     // drops the two smallest, keeps the rest
```

## takeWhile, dropWhile, and iterate

```java
List<Integer> nums = List.of(1, 2, 3, 8, 4, 5);

nums.stream().takeWhile(n -> n < 5).toList(); // [1, 2, 3] — stops at the FIRST element that fails
nums.stream().dropWhile(n -> n < 5).toList();  // [8, 4, 5] — everything from the first failure onward

// contrast with filter, which checks every element regardless of position:
nums.stream().filter(n -> n < 5).toList();     // [1, 2, 3, 4] — keeps 4 too, unlike takeWhile
```

`takeWhile`/`dropWhile` stop checking as soon as the predicate first fails — unlike `filter`, which
tests every element — so they're only meaningfully different from `filter` on an already-ordered
source.

```java
// Stream.iterate builds an infinite stream from a seed + a next-value function — always pair it
// with limit() or a takeWhile-style condition, or it never terminates
Stream<Integer> powersOfTwo = Stream.iterate(1, n -> n * 2).limit(5); // [1, 2, 4, 8, 16]
Stream<Integer> bounded = Stream.iterate(1, n -> n < 100, n -> n * 2); // three-arg form: built-in stop condition

// Stream.generate takes a Supplier instead — no relationship between elements
Stream<Double> randoms = Stream.generate(Math::random).limit(3);
```

## reduce

```java
List<Integer> nums = List.of(1, 2, 3, 4);

int sum = nums.stream().reduce(0, Integer::sum);        // 10
Optional<Integer> max = nums.stream().reduce(Integer::max); // Optional[4] — no identity, so it might be empty
```

## Common terminal ops

```java
List<Integer> nums = List.of(3, 1, 4, 1, 5);

nums.stream().forEach(System.out::println);
nums.stream().count();                       // 5
nums.stream().anyMatch(n -> n > 4);          // true
nums.stream().allMatch(n -> n > 0);          // true
nums.stream().noneMatch(n -> n < 0);         // true — the negation of anyMatch
nums.stream().findFirst();                   // Optional[3] — the first element, order matters
nums.stream().findAny();                     // Optional[3] on a sequential stream, but any element on a parallel one
nums.stream().max(Integer::compareTo);       // Optional[5]
nums.stream().forEachOrdered(System.out::println); // like forEach, but preserves encounter order even if parallel
Integer[] arr = nums.stream().toArray(Integer[]::new); // Object[] with plain toArray(); pass a generator for a typed array
List<Integer> result = nums.stream().filter(n -> n > 1).toList(); // unmodifiable List in Java 16+
```

For gathering results into a `List`/`Map`/`String`/grouped structure, see the Collectors sheet —
`collect(Collectors.toList())` and friends are terminal ops too, just substantial enough to
deserve their own page.

`findFirst` respects encounter order and can restrict parallel execution; `findAny` permits any
matching element and may scale better in a parallel pipeline. `Stream.toList()` returns an
**unmodifiable** list and may contain nulls. `Collectors.toList()` makes no mutability guarantee;
use `toCollection(ArrayList::new)` when a mutable result is required.

## Combining and inspecting streams

```java
Stream<Integer> combined = Stream.concat(Stream.of(1, 2), Stream.of(3, 4)); // [1, 2, 3, 4]
Stream<String> nothing = Stream.empty();                                     // a valid, immediately-exhausted stream
Stream<String> maybe = Stream.ofNullable(getNullableValue());                // 0- or 1-element stream, never NPEs

List<String> sorted = List.of("banana", "apple", "cherry").stream()
    .sorted(Comparator.comparing(String::length))
    .toList(); // sorted(Comparator) for custom order, sorted() alone uses natural order

List<Integer> traced = List.of(1, 2, 3).stream()
    .peek(n -> System.out.println("saw: " + n)) // runs the side effect, passes the element through unchanged
    .map(n -> n * 2)
    .toList();
```

:::gotcha
`peek()` is meant for debugging a pipeline, not for doing real work — its side effects can be
skipped entirely if the JVM determines the elements it would touch aren't needed for the terminal
operation's result (e.g. `peek(...).findFirst()` on a stream where the first element alone
satisfies the pipeline). Never rely on `peek()` running for every element; use `map`/`forEach` for
anything the program's correctness depends on.
:::

## Parallel streams

```java
List<Integer> nums = List.of(3, 1, 4, 1, 5, 9, 2, 6);

int sum = nums.parallelStream()
    .mapToInt(Integer::intValue)
    .sum();                          // same result as sequential, split across the common ForkJoinPool

Stream<Integer> alsoParallel = nums.stream().parallel(); // convert an existing sequential stream instead
```

:::gotcha
Parallel streams share the JVM-wide `ForkJoinPool.commonPool()` with every other parallel stream
(and, by default, `CompletableFuture`'s async stages too — see
[Async & Virtual Threads](/java/async-and-virtual-threads#async-variants-and-custom-executors)) —
there's no per-call isolation, so
unrelated code can contend for the same pool. They also only pay off for large element counts with
genuinely CPU-heavy work per element; for small collections or I/O-bound work (network calls, file
reads), the overhead of splitting and merging usually costs more than sequential execution saves.
Never share **mutable** state across a parallel pipeline's lambdas (e.g. appending to an
`ArrayList` from inside `forEach`) — elements process on multiple threads at once, so an
unsynchronized shared collection silently corrupts or loses data. Default to sequential streams;
reach for `parallelStream()` only after profiling shows it actually helps.
:::
