---
title: Null & Defensive Coding
lang: java
summary: Null checks, fail-fast validation, safe equality, defensive copies, and immutable-class basics.
order: 145
updated: 2026-08-15
entries:
  - name: Null checks and safe equality
    anchor: null-checks-and-safe-equality
    summary: Test references, compare nullable values safely, and avoid accidental unboxing failures.
    keywords: ["null", NullPointerException, Objects.equals, unboxing]
  - name: Validate at boundaries
    anchor: validate-at-boundaries
    summary: Reject invalid constructor and method inputs immediately with a useful exception.
    keywords: [requireNonNull, validation, fail fast, IllegalArgumentException]
  - name: Defensive copies and immutable classes
    anchor: defensive-copies-and-immutable-classes
    summary: Prevent callers from mutating state through shared collection references.
    keywords: [defensive copy, immutable, copyOf, encapsulation]
  - name: Optional versus null
    anchor: optional-versus-null
    summary: Use Optional primarily for return values, not as a universal replacement for null.
    keywords: [Optional, nullable, return value]
---

## Null checks and safe equality

```java
String name = findName();
if (name != null && !name.isBlank()) { // short-circuit prevents dereferencing null
    System.out.println(name.length());
}

Objects.equals(left, right);       // null-safe: true if both null, false if only one is, left.equals(right) otherwise
"ACTIVE".equals(nullableStatus);  // safe because the known non-null value is the receiver
Objects.toString(name, "unknown"); // fallback when null
```

`null instanceof Anything` is always false. Calling an instance method, reading a field, indexing a
null array, or auto-unboxing `Integer count = null` to `int` throws `NullPointerException`. Prefer
explicit invariants over scattering defensive null checks everywhere.

## Validate at boundaries

```java
final class User {
    private final String name;
    private final int age;

    User(String name, int age) {
        this.name = Objects.requireNonNull(name, "name must not be null");
        if (name.isBlank()) throw new IllegalArgumentException("name must not be blank");
        if (age < 0) throw new IllegalArgumentException("age must be non-negative");
        this.age = age;
    }
}
```

Use `NullPointerException`/`requireNonNull` for a forbidden null reference and
`IllegalArgumentException` for another invalid argument value. Validate once at the boundary so
the rest of the class can rely on its invariants.

## Defensive copies and immutable classes

```java
final class Team {
    private final List<String> members;

    Team(Collection<String> members) {
        this.members = List.copyOf(members); // unmodifiable snapshot; rejects null elements
    }

    List<String> members() {
        return members; // safe because the stored list itself is unmodifiable
    }
}
```

An immutable class is usually `final`, has private final fields, establishes valid state in its
constructor, exposes no mutators, and does not leak mutable internal objects. `List.copyOf` is a
shallow copy: mutable elements inside the list can still change, so copy those too when required.

## Optional versus null

Use `Optional<T>` mainly to make "possibly no return value" explicit. Do not routinely use it for
fields, parameters, or collection elements, and never return `null` from a method declared to return
`Optional`. See [Optionals](/java/optionals) for construction and chaining.
