---
title: Optionals
lang: java
summary: Explicit "maybe absent" values — Optional<T>, construction, and chaining.
order: 150
updated: 2026-08-15
entries:
  - name: Creating an Optional
    anchor: creating-an-optional
    concept: optional-value
    summary: 'Optional.of, Optional.empty, Optional.ofNullable.'
    keywords: [of, empty, ofNullable]
  - name: Reading a value safely
    anchor: reading-a-value-safely
    summary: 'orElse, orElseGet, orElseThrow — avoid get() without a check.'
    keywords: [orElse, orElseThrow, get]
  - name: Chaining
    anchor: chaining
    summary: map/filter compose without manual null checks; or() supplies a fallback Optional.
    keywords: [map, filter, ifPresent, or]
  - name: flatMap and Optional.stream
    anchor: flatmap-and-optionalstream
    summary: Unwrap a nested Optional, or feed an Optional into a Stream pipeline.
    keywords: [flatMap, stream, nested]
  - name: Primitive optionals
    anchor: primitive-optionals
    summary: 'OptionalInt/OptionalLong/OptionalDouble — the types Stream''s numeric terminal ops return.'
    keywords: [OptionalInt, OptionalLong, OptionalDouble, getAsInt, getAsDouble, getAsLong]
---

## Creating an Optional

```java
Optional<String> present = Optional.of("hi");        // throws NPE if the arg is null
Optional<String> empty = Optional.empty();
Optional<String> maybe = Optional.ofNullable(getNullableValue()); // null-safe wrap
```

## Reading a value safely

```java
Optional<String> opt = Optional.ofNullable(getNullableValue());

opt.get();                            // throws NoSuchElementException if empty — avoid
opt.orElse("default");                // "default" if empty
opt.orElseGet(() -> computeDefault()); // lazy — only called if empty
opt.orElseThrow(() -> new IllegalStateException("missing")); // custom exception
opt.isPresent();                      // true/false
opt.isEmpty();                        // true/false
```

:::gotcha
`opt.get()` throws `NoSuchElementException` if the `Optional` is empty — it looks like a getter but
it is not safe to call unconditionally. Prefer `orElseThrow()` (no-arg) when you want the same
"blow up if missing" behavior with a clearer name at the call site.
:::

## Chaining

```java
Optional<User> user = findUser(id);

String city = user
    .map(User::getAddress)
    .filter(a -> a.getCountry().equals("US"))
    .map(Address::getCity)
    .orElse("Unknown");

user.ifPresent(u -> System.out.println(u.getName()));
user.ifPresentOrElse(
    u -> System.out.println(u.getName()),
    () -> System.out.println("no user")
);

Optional<User> fallback = findUser(id).or(() -> findUserInCache(id)); // lazy fallback Optional
```

`Optional` is meant for return types, not fields or method parameters — it doesn't implement
`Serializable` and adds an indirection that's usually not worth it outside of "might not have a
result" return values.

## flatMap and Optional.stream

```java
// map() with a mapper that itself returns Optional<T> produces Optional<Optional<T>> — almost
// never what you want
Optional<Optional<Address>> nested = user.map(User::findPrimaryAddress); // findPrimaryAddress returns Optional<Address>

// flatMap() flattens one level, keeping it a plain Optional<Address>
Optional<Address> flat = user.flatMap(User::findPrimaryAddress);

// Optional.stream() turns present/empty into a 1- or 0-element Stream — the standard way to
// drop empties while collecting from a list of Optionals
List<User> users = List.of(u1, u2, u3);
List<Address> addresses = users.stream()
    .flatMap(u -> u.findPrimaryAddress().stream()) // empties just vanish, no filter/isPresent needed
    .toList();
```

```mermaid
flowchart TD
    A["Optional&lt;T&gt;"] --> B{present?}
    B -- yes --> C["map / filter chain runs"]
    B -- no --> D["chain short-circuits, stays empty"]
    C --> E{"terminal op"}
    D --> E
    E -- "orElse(x)" --> F["value or x"]
    E -- "orElseThrow()" --> G["value or exception"]
    E -- "ifPresent(fn)" --> H["fn runs, or nothing"]
```

## Primitive optionals

`IntStream`/`LongStream`/`DoubleStream`'s numeric terminal operations (see
[Streams](/java/streams#primitive-streams)) return `OptionalInt`/`OptionalLong`/`OptionalDouble`
instead of a boxed `Optional<Integer>` — the same avoid-boxing motivation as the primitive streams
themselves.

```java
OptionalInt max = IntStream.of(3, 1, 4).max(); // OptionalInt, not Optional<Integer>
max.isPresent();     // true
max.getAsInt();       // 4 — the primitive-typed equivalent of Optional.get()
max.orElse(0);         // 4 — orElse/orElseThrow/ifPresent all work the same as on Optional<T>

OptionalDouble avg = IntStream.of(3, 1, 4).average();
avg.orElse(0.0);       // 2.666...
```

Each primitive optional has a smaller API than `Optional<T>` — no `map`/`filter`/`flatMap`, since
there's no consistent primitive-to-primitive transformation shape to give those methods (unlike
`Function<T, R>`, which works for any `T`/`R`). Convert to a boxed `Optional<Integer>` first
(`max.stream().boxed().findFirst()`, or simply `max.isPresent() ? Optional.of(max.getAsInt()) : Optional.empty()`)
if you need to chain those.