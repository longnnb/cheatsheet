---
title: Enums
lang: java
summary: Type-safe constants — with fields, methods, and switch support built in.
order: 80
updated: 2026-08-15
entries:
  - name: Basic enum
    anchor: basic-enum
    summary: A fixed, type-safe set of named constants.
    keywords: [enum, constant, values, valueOf, compareTo, ordinal order]
  - name: Enums with fields and methods
    anchor: enums-with-fields-and-methods
    summary: Each constant can carry its own data and even its own method body.
    keywords: [constructor, abstract method, per-constant, implements, interface, lookup map]
  - name: switch over an enum
    anchor: switch-over-an-enum
    summary: No qualification needed for case labels; exhaustiveness is checked like sealed types.
    keywords: [switch, case, exhaustive]
  - name: EnumMap and EnumSet
    anchor: enummap-and-enumset
    summary: Array-backed Map/Set specialized for enum keys — faster and more compact than HashMap.
    keywords: [EnumMap, EnumSet, performance, allOf, noneOf, range, complementOf]
---

## Basic enum

```java
enum Day { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY }

Day today = Day.MONDAY;
today.name();       // "MONDAY"
today.ordinal();     // 0 — position in declaration order
Day.valueOf("FRIDAY"); // Day.FRIDAY — throws IllegalArgumentException if the name doesn't exist

for (Day d : Day.values()) {
    System.out.println(d);
}

Day.MONDAY.compareTo(Day.FRIDAY); // negative — Comparable<Day> is implemented for every enum automatically,
                                     // ordering purely by declaration position (ordinal), same caveat as below
```

Every enum constant is a singleton instance of its enum type, so `==` is safe and correct to
compare them — unlike `String`, there's no `.equals()` vs `==` gotcha here.

:::gotcha
`ordinal()` reflects declaration order, not any meaning you've assigned — reordering the constants
(or inserting a new one in the middle) silently changes every ordinal. Never persist an ordinal to
a database or serialize it as the enum's identity; store `.name()` instead.
:::

:::tip
`Day.values()` allocates and returns a **fresh copy of the backing array on every call** — it's not
a cached singleton. Calling it repeatedly inside a hot loop (`for (int i = 0; i < n; i++) { for (Day d : Day.values()) ... }`)
does `n` unnecessary array allocations; cache the result in a local variable (or a `static final`
field) once instead.
:::

## Enums with fields and methods

```java
enum Planet {
    MERCURY(3.303e+23, 2.4397e6),
    VENUS(4.869e+24, 6.0518e6),
    EARTH(5.976e+24, 6.37814e6);

    private final double mass;   // each constant gets its own copy of these fields
    private final double radius;

    Planet(double mass, double radius) { // constructor runs once per constant, at class load
        this.mass = mass;
        this.radius = radius;
    }

    double surfaceGravity() {
        return 6.67300E-11 * mass / (radius * radius);
    }
}

Planet.EARTH.surfaceGravity();
```

```java
enum Operation {
    PLUS {
        @Override public int apply(int a, int b) { return a + b; } // per-constant method body
    },
    MINUS {
        @Override public int apply(int a, int b) { return a - b; }
    };

    public abstract int apply(int a, int b); // each constant must implement this
}

Operation.PLUS.apply(2, 3); // 5
```

An enum can also `implements` any number of interfaces, just like a regular class — useful for
treating a fixed set of constants polymorphically alongside other implementations of the same
contract.

```java
interface HasLabel {
    String label();
}

enum Status implements HasLabel {
    ACTIVE(1), INACTIVE(0);

    private final int code;
    Status(int code) { this.code = code; }

    @Override public String label() { return name() + " (" + code + ")"; }
}

List<HasLabel> items = List.of(Status.ACTIVE, Status.INACTIVE); // enum constants used through the interface type
```

A `static` lookup map built once from the constant array is the standard way to go from an
arbitrary field value back to the matching constant — `valueOf()` only works on the constant's
*name*, not on data like `code` above.

```java
enum Status2 {
    ACTIVE(1), INACTIVE(0);

    private final int code;
    Status2(int code) { this.code = code; }

    private static final Map<Integer, Status2> BY_CODE =
        Stream.of(values()).collect(Collectors.toMap(s -> s.code, s -> s)); // built once, at class load

    static Status2 fromCode(int code) {
        Status2 match = BY_CODE.get(code);
        if (match == null) throw new IllegalArgumentException("Unknown code: " + code);
        return match;
    }
}

Status2.fromCode(1); // Status2.ACTIVE
```

## switch over an enum

```java
Day today = Day.SATURDAY;

String type = switch (today) {
    case SATURDAY, SUNDAY -> "Weekend";   // no Day. prefix needed on case labels
    default -> "Weekday";
};
```

If every constant is covered, `default` can be omitted — the compiler checks exhaustiveness against
the enum's full constant list the same way it does for a `sealed` type's `switch`.

## EnumMap and EnumSet

```java
EnumMap<Day, String> schedule = new EnumMap<>(Day.class);
schedule.put(Day.MONDAY, "Standup");
schedule.put(Day.FRIDAY, "Retro");
schedule.keySet();   // iterates in enum declaration order, not insertion order

EnumSet<Day> weekend = EnumSet.of(Day.SATURDAY, Day.SUNDAY);
EnumSet<Day> weekdays = EnumSet.complementOf(weekend); // everything else in Day

EnumSet<Day> all = EnumSet.allOf(Day.class);              // every constant
EnumSet<Day> none = EnumSet.noneOf(Day.class);              // empty set, but still typed to Day — a starting point to build on
EnumSet<Day> midweek = EnumSet.range(Day.TUESDAY, Day.THURSDAY); // a contiguous slice, using DECLARATION order
```

Both are backed by a bitset/array sized to the enum's constant count — smaller and faster than
`HashMap`/`HashSet` for enum keys, with no hashing needed. Use them by default whenever the key or
element type is an enum.
