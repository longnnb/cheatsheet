---
title: Collectors
lang: java
summary: Gathering a stream into a List, Map, grouped structure, or String with java.util.stream.Collectors.
order: 170
updated: 2026-08-15
entries:
  - name: Basic collectors
    anchor: basic-collectors
    summary: 'toList, toSet, toMap, and joining — the everyday four.'
    keywords: [toList, toSet, toMap, joining, collect, toCollection, toUnmodifiableList,
      toUnmodifiableSet, toUnmodifiableMap, collectingAndThen]
  - name: groupingBy
    anchor: groupingby
    summary: Bucket elements by a classifier function into a Map of Lists.
    keywords: [groupingBy, bucket, group]
  - name: groupingBy with a downstream collector
    anchor: groupingby-with-a-downstream-collector
    summary: Combine grouping with counting, summing, or mapping each group's elements.
    keywords: [downstream, counting, summingInt, mapping, averagingInt, summarizingInt, reducing,
      filtering, flatMapping, map factory]
  - name: partitioningBy
    anchor: partitioningby
    summary: A specialized two-way groupingBy — always produces exactly a true/false split.
    keywords: [partitioningBy, boolean, split]
  - name: toMap with a merge function
    anchor: tomap-with-a-merge-function
    summary: Handle duplicate keys explicitly instead of letting toMap throw.
    keywords: [toMap, merge, duplicate key, IllegalStateException]
  - name: teeing
    anchor: teeing
    summary: Run two collectors over the same stream in one pass and combine their results.
    keywords: [teeing, combine, two collectors]
---

## Basic collectors

```java
List<String> names = List.of("Ada", "Bob", "Cy");

names.stream().collect(Collectors.toList());
names.stream().toList();                                            // shorter, but returns an UNMODIFIABLE list —
                                                                       // Collectors.toList() makes NO mutability
                                                                       // guarantee at all (it happens to return a
                                                                       // mutable ArrayList today, but don't rely on
                                                                       // that); use toCollection(ArrayList::new)
                                                                       // below when mutability is required
names.stream().collect(Collectors.toSet());
names.stream().collect(Collectors.joining());                         // "AdaBobCy" — no-arg, just concatenates
names.stream().collect(Collectors.joining(", "));                    // "Ada, Bob, Cy"
names.stream().collect(Collectors.joining(", ", "[", "]"));           // "[Ada, Bob, Cy]" — prefix/suffix

names.stream().collect(Collectors.toMap(n -> n, String::length));    // {Ada=3, Bob=3, Cy=2}

names.stream().collect(Collectors.toCollection(TreeSet::new));        // collect into a specific mutable type
names.stream().collect(Collectors.toUnmodifiableList());               // like toList(), but the result rejects mutation

int longestNameLength = names.stream()
    .collect(Collectors.collectingAndThen(
        Collectors.toList(),
        list -> list.stream().mapToInt(String::length).max().orElse(0))); // post-process the collected result
```

`collectingAndThen` wraps another collector and runs a finishing function over its result — the
standard way to get an immutable result from a collector that has no `toUnmodifiable*` variant of
its own (e.g. `collectingAndThen(toList(), Collections::unmodifiableList)`), or, as above, to derive
one final value from an intermediate collection without a separate statement.

## groupingBy

```java
List<String> words = List.of("apple", "banana", "avocado", "blueberry", "cherry");

Map<Character, List<String>> byFirstLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0)));
// {a=[apple, avocado], b=[banana, blueberry], c=[cherry]}
```

`groupingBy` always produces a `Map` from the classifier's result to a `List` of the elements that
mapped to it — every element goes into exactly one bucket.

## groupingBy with a downstream collector

A second argument tells `groupingBy` what to do with each bucket's elements, instead of just
collecting them into a `List`.

```java
Map<Character, Long> countByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.counting()));
// {a=2, b=2, c=1}

Map<Character, Integer> totalLengthByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.summingInt(String::length)));

Map<Character, List<Integer>> lengthsByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.mapping(String::length, Collectors.toList())));

Map<Character, Double> avgLengthByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.averagingInt(String::length)));

Map<Character, IntSummaryStatistics> statsByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.summarizingInt(String::length)));
// each value exposes getMin/getMax/getAverage/getSum/getCount — one pass instead of five

Map<Character, Optional<String>> longestByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0),
        Collectors.reducing((a, b) -> a.length() >= b.length() ? a : b))); // fold each bucket to one element

Map<Character, List<String>> longWordsByLetter = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.filtering(w -> w.length() > 7, Collectors.toList())));
// {a=[], b=[blueberry], c=[]} — filtering happens INSIDE each bucket, so 'a' and 'c' still appear
// as keys with an empty list (every word starting with them is 7 characters or fewer); a plain
// .filter() BEFORE groupingBy would have dropped those keys entirely instead of keeping them empty

// map factory: control which Map implementation groupingBy builds, as a middle argument
Map<Character, Long> sortedCounts = words.stream()
    .collect(Collectors.groupingBy(w -> w.charAt(0), TreeMap::new, Collectors.counting())); // keys come out sorted
```

`flatMapping(fn, downstream)` is `mapping`'s counterpart for a function that itself returns a
stream — the same relationship `flatMap` has to `map` (see
[Streams](/java/streams#map-filter-and-flatmap)).

## partitioningBy

```java
Map<Boolean, List<String>> partitioned = words.stream()
    .collect(Collectors.partitioningBy(w -> w.length() > 6));
// {false=[apple, banana, cherry], true=[avocado, blueberry]}
```

Unlike `groupingBy`, the result always has exactly two keys (`true` and `false`) — even if one
side is empty — since the classifier is a `Predicate`, not an arbitrary function.

## toMap with a merge function

```java
List<String> names = List.of("Ada", "Bob", "Amy", "Ben");

// Collectors.toMap(n -> n.charAt(0), n -> n) // throws IllegalStateException — 'A' and 'B' each collide

Map<Character, String> lastByLetter = names.stream()
    .collect(Collectors.toMap(n -> n.charAt(0), n -> n, (existing, incoming) -> incoming)); // last write wins
```

:::gotcha
The two-argument `Collectors.toMap(keyFn, valueFn)` throws `IllegalStateException` the moment two
elements produce the same key — it has no default merge strategy. Any time keys might collide, use
the three-argument overload with an explicit merge function, even if that function is just
"keep the first" (`(a, b) -> a`) or "keep the last" (`(a, b) -> b`).
:::

## teeing

```java
record MinMax(int min, int max) {}

MinMax result = List.of(3, 1, 4, 1, 5).stream()
    .collect(Collectors.teeing(
        Collectors.minBy(Integer::compareTo),
        Collectors.maxBy(Integer::compareTo),
        (min, max) -> new MinMax(min.orElseThrow(), max.orElseThrow())
    ));
```

`teeing` runs two collectors over the same stream in a single pass and merges their results with a
combiner function — useful whenever you'd otherwise have to stream the same source twice (once per
collector) to compute two related aggregates.
