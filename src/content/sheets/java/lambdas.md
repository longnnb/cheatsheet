---
title: Lambdas & Functional Interfaces
lang: java
summary: Passing behavior as a value — lambda syntax, the built-in functional interfaces, and method references.
order: 90
updated: 2026-08-15
entries:
  - name: Lambda syntax and functional interfaces
    anchor: lambda-syntax-and-functional-interfaces
    summary: A lambda is shorthand for implementing an interface with exactly one abstract method.
    keywords: [lambda, "@FunctionalInterface", SAM]
  - name: Built-in functional interfaces
    anchor: built-in-functional-interfaces
    summary: 'Function, Supplier, Consumer, Predicate, BiFunction — java.util.function''s core shapes.'
    keywords: [Function, Supplier, Consumer, Predicate, BiFunction, UnaryOperator, BinaryOperator,
      BiConsumer, BiPredicate, IntPredicate, IntFunction, ToIntFunction, IntUnaryOperator,
      IntBinaryOperator, IntSupplier, IntConsumer]
  - name: Method references
    anchor: method-references
    summary: A shorter lambda when the body is just "call this existing method".
    keywords: [method reference, "::", constructor reference]
  - name: Composing functions and predicates
    anchor: composing-functions-and-predicates
    summary: 'compose vs andThen order, Function.identity, and Predicate.and/or/negate/not.'
    keywords: [compose, andThen, identity, and, or, negate, "Predicate.not"]
  - name: Variable capture
    anchor: variable-capture
    summary: A lambda can read local variables from its enclosing scope, but never reassign them.
    keywords: [closure, effectively final, capture]
---

## Lambda syntax and functional interfaces

A **functional interface** is any interface with exactly one abstract method (default/static
methods don't count) — a lambda is just a compact way to write an implementation of one inline.

```java
@FunctionalInterface
interface Greeter {
    String greet(String name);
}

Greeter formal = (String name) -> "Good day, " + name;   // full form, explicit parameter type
Greeter casual = name -> "Hey " + name;                    // type inferred, single param needs no parens
Greeter multiLine = (name) -> {
    String trimmed = name.trim();
    return "Hi, " + trimmed;                                // explicit return required inside a { } body
};

formal.greet("Ada"); // "Good day, Ada"
```

`@FunctionalInterface` isn't required — the compiler checks the single-abstract-method rule
regardless — but it documents intent and fails the *build* if someone later adds a second abstract
method, instead of failing mysteriously wherever a lambda was being assigned to it.

## Built-in functional interfaces

Before writing a custom functional interface, check whether `java.util.function` already has the
shape you need — almost everything fits one of these.

| Interface | Method | Shape | Typical use |
|---|---|---|---|
| `Supplier<T>` | `T get()` | `() -> T` | lazily produce a value |
| `Consumer<T>` | `void accept(T t)` | `T -> void` | do something with a value, return nothing |
| `Function<T, R>` | `R apply(T t)` | `T -> R` | transform a value |
| `BiFunction<T, U, R>` | `R apply(T t, U u)` | `(T, U) -> R` | combine two values |
| `Predicate<T>` | `boolean test(T t)` | `T -> boolean` | yes/no check, e.g. for `filter` |
| `UnaryOperator<T>` | `T apply(T t)` | `T -> T` | `Function<T, T>` — same type in and out |
| `BinaryOperator<T>` | `T apply(T t, T u)` | `(T, T) -> T` | `BiFunction<T, T, T>` — combine two of the same type, e.g. `reduce` |
| `BiConsumer<T, U>` | `void accept(T t, U u)` | `(T, U) -> void` | act on a pair, e.g. `map.forEach` |
| `BiPredicate<T, U>` | `boolean test(T t, U u)` | `(T, U) -> boolean` | yes/no check on a pair |
| `Runnable` | `void run()` | `() -> void` | no input, no output |

```java
Supplier<Double> random = Math::random;
Consumer<String> log = System.out::println;
Function<String, Integer> length = String::length;
Predicate<String> isEmpty = String::isEmpty;

Function<Integer, Integer> doubler = x -> x * 2;
Function<Integer, Integer> doublePlusOne = doubler.andThen(x -> x + 1); // chain: run doubler, then feed the result in
doublePlusOne.apply(5); // 11
```

Every interface above also has a primitive-specialized twin (`IntPredicate`, `IntFunction<R>`,
`ToIntFunction<T>`, `IntUnaryOperator`, `IntBinaryOperator`, `IntSupplier`, `IntConsumer`, and the
`Long`/`Double` equivalents) that trades the generic `T`/`R` for a primitive — the same anti-boxing
motivation as `IntStream` (see [Streams](/java/streams#primitive-streams)). Reach for one whenever a
lambda's input or output is already a primitive, to avoid boxing on every call.

```java
IntPredicate isEven = n -> n % 2 == 0;      // Predicate<Integer> would box every int checked
ToIntFunction<String> len = String::length;  // Function<String, Integer> would box every result
IntBinaryOperator add = Integer::sum;
```

## Method references

Four forms, all shorthand for a lambda whose body is just "call this method":

```java
// 1. static method reference
Function<String, Integer> parse = Integer::parseInt;          // s -> Integer.parseInt(s)

// 2. instance method reference on a particular object
String prefix = "Hello, ";
Function<String, String> greet = prefix::concat;                // s -> prefix.concat(s)

// 3. instance method reference on an arbitrary object of a type (the object becomes the first arg)
Function<String, Integer> len = String::length;                 // s -> s.length()

// 4. constructor reference
Supplier<ArrayList<String>> factory = ArrayList::new;            // () -> new ArrayList<String>()
```

Use whichever form is shortest and clearest — a method reference is never *more* capable than the
equivalent lambda, just terser when the body is a single existing method call with matching
parameters.

## Composing functions and predicates

```java
Function<Integer, Integer> times2 = x -> x * 2;
Function<Integer, Integer> plus1 = x -> x + 1;

times2.andThen(plus1).apply(5);  // 11 — times2 runs first, then plus1 on its result: (5*2)+1
times2.compose(plus1).apply(5);   // 12 — plus1 runs first, then times2 on its result: (5+1)*2

Function<String, String> identity = Function.identity(); // x -> x, useful as a no-op key/value mapper

Predicate<String> isLong = s -> s.length() > 5;
Predicate<String> isEmpty = String::isEmpty;

isLong.and(s -> s.startsWith("A")).test("Alexander"); // true — both must pass
isLong.or(isEmpty).test("");                            // true — either may pass
isLong.negate().test("hi");                              // true — flips the result

Predicate<String> notEmpty = Predicate.not(String::isEmpty); // clearer than isEmpty.negate() on a method reference

Consumer<String> print = System.out::println;
Consumer<String> printTwice = print.andThen(print); // runs both consumers in sequence on the same input
```

`andThen` and `compose` both chain two functions, just in opposite order — `f.andThen(g)` runs `f`
then `g`, `f.compose(g)` runs `g` then `f`. Both work by feeding one function's *output* into the
next function's input, which is exactly what `Predicate` has no use for: its output is always a
`boolean`, not a value meant to feed onward into another predicate. `Predicate` only has `and`/`or`/
`negate` plus the static `Predicate.not(...)`, which reads better than `.negate()` when the predicate
itself is a bare method reference.

## Variable capture

```java
int threshold = 10;
List<Integer> nums = List.of(5, 15, 25);

List<Integer> above = nums.stream()
    .filter(n -> n > threshold) // reads threshold from the enclosing scope
    .toList();

// threshold = 20; // compile error if uncommented — threshold must stay effectively final
```

A lambda can read any local variable from its enclosing scope, but that variable must be
**effectively final** — never reassigned after initialization, even if not literally marked
`final`. This is because the lambda may run later or on another thread, after the enclosing
method has already returned; Java captures the *value* at creation time, not a live reference to
the variable. To accumulate state across lambda calls, capture a mutable *object* instead (an
array, an `AtomicInteger`, a field) — its reference stays unchanged even though its contents do.
