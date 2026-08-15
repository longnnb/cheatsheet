---
title: Generics
lang: java
summary: Type parameters, bounded and recursive bounds, wildcards, raw types, and erasure.
order: 120
updated: 2026-08-15
entries:
  - name: Generic class and method
    anchor: generic-class-and-method
    summary: Parameterize a class or method over one or more types, checked at compile time.
    keywords: [type parameter, "<T>", multiple type parameters]
  - name: Bounded type parameters
    anchor: bounded-type-parameters
    summary: Restrict a type parameter to a subtype, enabling calls to its methods.
    keywords: [extends, bound]
  - name: Recursive type bounds
    anchor: recursive-type-bounds
    summary: 'A type parameter bounded by itself — the pattern behind typed fluent builders.'
    keywords: [self-type, CRTP, builder, fluent]
  - name: Invariance
    anchor: invariance
    summary: 'List<String> is not a List<Object> — generics don''t follow subtype relationships.'
    keywords: [invariant, covariance, subtype]
  - name: Wildcards
    anchor: wildcards
    summary: '? extends (producer, read-only), ? super (consumer, write-only), and wildcard capture.'
    keywords: [PECS, extends, super, wildcard, capture]
  - name: Raw types
    anchor: raw-types
    summary: A generic type used with no type argument at all — legal, unsafe, and only for legacy code.
    keywords: [raw type, unchecked, legacy]
  - name: Type erasure
    anchor: type-erasure
    summary: Generic type info exists only at compile time; it's erased in bytecode, via bridge methods.
    keywords: [erasure, reflection, runtime, bridge method]
  - name: Generic arrays and varargs
    anchor: generic-arrays-and-varargs
    summary: Why T[] doesn't compile, and how @SafeVarargs papers over the same issue for varargs.
    keywords: [generic array, varargs, "@SafeVarargs", unchecked]
---

## Generic class and method

```java
class Box<T> {
    private T value;
    void set(T value) { this.value = value; }
    T get() { return value; }
}

Box<String> box = new Box<>();
box.set("hello");

static <T> T firstOf(List<T> list) {
    return list.get(0);
}

// multiple type parameters — order matches how they're written between the angle brackets
class Pair<K, V> {
    private final K key;
    private final V value;
    Pair(K key, V value) { this.key = key; this.value = value; }
    K getKey() { return key; }
    V getValue() { return value; }
}

static <K, V> Pair<K, V> pairOf(K key, V value) {
    return new Pair<>(key, value);
}

Pair<String, Integer> p = pairOf("age", 30); // both type args inferred from the arguments
```

## Bounded type parameters

```java
static <T extends Comparable<T>> T max(List<T> list) {
    T best = list.get(0);
    for (T item : list) {
        if (item.compareTo(best) > 0) best = item;
    }
    return best;
}

// multiple bounds: class first, then interfaces
class NumericBox<T extends Number & Comparable<T>> { /* ... */ }
```

## Recursive type bounds

A type parameter can be bounded by an expression that mentions itself — `T extends Something<T>`.
This "self-type" pattern is how a fluent builder keeps its chain typed as the actual subclass,
instead of losing it to the base class's declared return type.

```java
abstract class Builder<T extends Builder<T>> {
    private String name;

    @SuppressWarnings("unchecked")
    protected T name(String name) {
        this.name = name;
        return (T) this; // the compiler can't prove `this` is a T — that's on us to guarantee
    }
}

class CarBuilder extends Builder<CarBuilder> {
    private String color;
    CarBuilder color(String color) { this.color = color; return this; }
}

new CarBuilder().name("Tesla").color("red"); // .name(...) still returns CarBuilder, not Builder<CarBuilder>
```

Without the self-type bound, `Builder.name(...)` would have to return `Builder<T>`, and
`.color(...)` wouldn't exist on that return type — the chain would break after the first
base-class method. The `@SuppressWarnings("unchecked")` cast is safe *only* because every real
subclass is required (by convention, not the compiler) to declare itself as its own `T`.

## Invariance

Unlike arrays, generic types are **invariant**: even though `String` is a subtype of `Object`,
`List<String>` is not a subtype of `List<Object>`.

```java
List<String> strings = new ArrayList<>();
// List<Object> objects = strings; // compile error — List<String> is not a List<Object>

Object[] arr = new String[3];  // arrays ARE covariant — this compiles...
arr[0] = 42;                    // ...and blows up at runtime: ArrayStoreException

void addObject(List<Object> list) { list.add(42); }
// addObject(strings); // if this compiled, addObject could put an Integer into a List<String>
```

This is exactly the hole wildcards below exist to close safely — `? extends`/`? super` let a
method accept `List<String>` where a `List<Object>`-shaped read or write is needed, without
allowing the unsound `add(42)` above.

## Wildcards

PECS: **P**roducer **E**xtends, **C**onsumer **S**uper.

```java
// reading from a producer — use ? extends
void printAll(List<? extends Number> list) {
    for (Number n : list) System.out.println(n);
}

// writing into a consumer — use ? super
void addIntegers(List<? super Integer> list) {
    list.add(1);
    list.add(2);
}

printAll(List.of(1, 2, 3));       // List<Integer> accepted
printAll(List.of(1.0, 2.0));      // List<Double> accepted too

List<Number> numbers = new ArrayList<>();
addIntegers(numbers);              // List<Number> accepted — Number is a supertype of Integer
List<Object> objects = new ArrayList<>();
addIntegers(objects);               // List<Object> accepted too — any supertype of Integer works
// List<Double> doubles = new ArrayList<>();
// addIntegers(doubles);            // compile error — Double is not a supertype of Integer
```

A plain `List<?>` (an "unbounded wildcard") is stricter than both: you can read elements out as
`Object`, but you can't `add()` anything except `null`, because the compiler has no idea what `?`
actually is from one call to the next.

```java
void swapFirstTwo(List<?> list) {
    // list.set(0, list.get(1)); // compile error — can't put an Object into a List<?>
    swapHelper(list); // delegate to a helper that captures the real type
}

private static <T> void swapHelper(List<T> list) {
    T first = list.get(0);
    list.set(0, list.get(1)); // legal here — T is a concrete (if unknown) type for this call
    list.set(1, first);
}
```

This "wildcard capture" trick — delegating to a private generic helper method — is the standard
way to write to a `List<?>` you were handed: the helper's own `<T>` lets the compiler bind `?` to
one consistent type for the duration of that call, which a bare `List<?>` never promises on its own.

## Raw types

A generic type used with **no type argument at all** — legal for backward compatibility with
pre-Java-5 code, but it disables generic type checking entirely for that variable.

```java
List raw = new ArrayList();   // raw type — no <...> at all, not even <?>
raw.add("a");
raw.add(42);                   // compiles! raw types skip ALL generic type checking

List<String> withGenerics = raw; // "unchecked conversion" warning, not an error — the compiler trusts you
String s = withGenerics.get(1);   // compiles fine, throws ClassCastException at RUNTIME — element 1 is an Integer
```

:::gotcha
A raw type isn't the same as `List<Object>` or `List<?>` — it's the *absence* of generics, and it
silences the compiler's type checking for every call on that variable. It exists only so
pre-generics Java 1.4 code still compiles; never write one deliberately in new code. If you see an
"uses unchecked or unsafe operations" javac warning, it almost always means a raw type snuck in
somewhere.
:::

## Type erasure

```java
List<String> strings = new ArrayList<>();
List<Integer> ints = new ArrayList<>();
boolean sameRuntimeClass = (strings.getClass() == ints.getClass()); // true — both just List at runtime

// can't do this — no runtime type to check against
// if (strings instanceof List<String>) { }
```

Because generics are erased, overloads that differ only by type parameter (`foo(List<String>)`
vs `foo(List<Integer>)`) don't compile — they have the same erased signature.

```java
class NumberBox<T extends Number> {
    void set(T value) { /* ... */ }
}

class IntBox extends NumberBox<Integer> {
    @Override
    void set(Integer value) { /* ... */ } // looks like it overrides set(T), but erasure makes the
                                            // parent's erased signature set(Number), not set(Integer)
}
```

To make that override actually work polymorphically, the compiler silently generates a hidden
**bridge method** — `IntBox.set(Number)` — that casts its argument and forwards to
`set(Integer)`. You never write this yourself; it's invisible in source and only shows up via
reflection (`IntBox.class.getDeclaredMethods()` lists both `set(Integer)` and the synthetic
`set(Number)`). This is also the mechanism that makes the erasure-based overload restriction above
necessary in the first place. Bridge methods are also exactly what shows up when inspecting a class
with `getDeclaredMethods()` at runtime — see
[Annotations & Reflection](/java/annotations-and-reflection#class-objects-and-inspection) for the
rest of that API.

## Generic arrays and varargs

```java
// T[] arr = new T[10]; // compile error — the JVM has no runtime type for T to build the array from

@SuppressWarnings("unchecked")
T[] arr = (T[]) new Object[10]; // the escape hatch — unchecked, and unsafe if it ever escapes this scope

static <T> List<T> listOf(T... items) { // varargs desugars to a T[] parameter — same erasure problem
    return Arrays.asList(items);
}
```

:::gotcha
A generic varargs method like `listOf(T... items)` triggers an "unchecked generic array creation"
warning, because varargs parameters are just sugar for an array parameter, and creating an array
of an erased type is unsafe for the same reason `new T[10]` doesn't compile. `@SafeVarargs` on a
`static`, `final`, or `private` method suppresses that warning — but only add it once you've
verified the method doesn't store anything unsafe into that array or let a reference to it escape;
the annotation is a promise to the compiler, not a fix.
:::
