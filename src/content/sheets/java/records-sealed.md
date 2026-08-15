---
title: Records, Sealed Types & Pattern Matching
lang: java
summary: Compact data carriers, closed type hierarchies, and deconstructing both in a switch.
order: 130
updated: 2026-08-15
entries:
  - name: record
    anchor: record
    summary: Immutable data class — constructor, accessors, equals/hashCode/toString for free.
    keywords: [record, data class, immutable, implements, static factory, local record]
  - name: Compact constructor
    anchor: compact-constructor
    summary: Validate or normalize fields without repeating the parameter list.
    keywords: [validation, canonical constructor, explicit canonical constructor]
  - name: sealed interfaces and classes
    anchor: sealed-interfaces-and-classes
    summary: 'Restrict which classes may implement/extend a type, listed with permits.'
    keywords: [sealed, permits, non-sealed]
  - name: Record patterns
    anchor: record-patterns
    summary: Deconstruct a record's components directly in an instanceof or switch pattern.
    keywords: [deconstruction, pattern, record pattern]
---

## record

```java
record Point(int x, int y) {}

Point p = new Point(1, 2);
p.x();                 // 1 — accessor, not getX()
boolean same = p.equals(new Point(1, 2)); // true — structural equality, field-by-field
String text = p.toString();               // "Point[x=1, y=2]"

// records can have extra methods
record Range(int start, int end) {
    int length() { return end - start; }
}
```

A record can `implements` any number of interfaces (it just can't `extends` another class, since it
already implicitly extends the special `Record` class) and can declare static factory methods
alongside its canonical constructor:

```java
interface HasArea {
    double area();
}

record Rectangle(double width, double height) implements HasArea {
    @Override public double area() { return width * height; }

    static Rectangle square(double side) { return new Rectangle(side, side); } // named alternate constructor
}

Rectangle r = Rectangle.square(4.0);
HasArea shape = r; // used through the interface, same as any other class implementing it
```

A record can also be declared **locally**, inside a method — a quick, scoped data carrier that
doesn't need its own file:

```java
List<String> namesSortedByLength(List<String> names) {
    record Indexed(String name, int length) {} // scoped to this method only

    return names.stream()
        .map(n -> new Indexed(n, n.length()))
        .sorted(Comparator.comparingInt(Indexed::length))
        .map(Indexed::name)
        .toList();
}
```

Local records are a convenient alternative to a one-off `Map.Entry`-style pair or a private nested
class when a stream pipeline (or any method body) needs a small intermediate data shape that has no
use anywhere else.

Records are implicitly `final`, all fields are `final`, and there's no way to add mutable state —
they're for data, not behavior. `equals()`, `hashCode()`, and `toString()` are generated from every
component automatically, so a record is safe to use as a `HashMap` key as long as every component
itself is immutable (see the shallow-mutability gotcha below for what goes wrong when one isn't).

:::gotcha
A record's immutability is **shallow**: the `final` field can't be reassigned, but if its type is
itself mutable (a `List`, an array, a plain mutable class), the caller can still mutate the object
that field points at, right through the record's own accessor.

```java
record Team(String name, List<String> members) {}

List<String> mutable = new ArrayList<>(List.of("Ada"));
Team team = new Team("Core", mutable);
team.members().add("Bob"); // compiles fine — mutates the SAME list the record is holding
mutable.add("Cy");          // also visible through team.members() — no copy was ever made
```

Guard against this in the compact constructor by storing a defensive, immutable copy instead of the
reference you were handed:

```java
record Team(String name, List<String> members) {
    Team { members = List.copyOf(members); } // isolates the record from further external mutation
}
```
:::

## Compact constructor

```java
record Range(int start, int end) {
    Range {  // no parameter list repeated — it's implied
        if (start > end) {
            throw new IllegalArgumentException("start must be <= end");
        }
    }
}

new Range(5, 1); // throws IllegalArgumentException
```

:::tip
A compact constructor can also **normalize** fields, not just validate them — reassigning a
parameter inside the block (e.g. `start = Math.max(start, 0);`) changes what gets stored, since the
implicit field assignment happens after the compact constructor body runs.
:::

The compact form is shorthand for an explicit **canonical constructor**, which repeats the full
parameter list and must assign every field itself — the two are equivalent, but the compact form is
almost always preferable since it can't forget a field:

```java
record Range(int start, int end) {
    Range(int start, int end) {              // explicit canonical constructor — repeats the parameter list
        if (start > end) {
            throw new IllegalArgumentException("start must be <= end");
        }
        this.start = start;                    // must assign EVERY field explicitly — nothing is implicit here
        this.end = end;
    }
}
```

The compact form can normalize a parameter's *value* by reassigning it (as in the tip above), but it
can't change *which expression* gets stored into which field — every component is always stored under
its own declared name. Reach for the explicit form only in the rare case where a field's stored value
needs to come from a genuinely different expression than a same-named parameter reassignment can
express — the compact form covers nearly everything else and is the better default since it can't
forget to assign a field.

## sealed interfaces and classes

```java
sealed interface Shape permits Circle, Square, Triangle {}

record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}
final class Triangle implements Shape {
    // ...
}

// the compiler knows this switch is exhaustive — no default needed
double area(Shape shape) {
    return switch (shape) {
        case Circle c -> Math.PI * c.radius() * c.radius();
        case Square s -> s.side() * s.side();
        case Triangle t -> 0.0; // computed elsewhere
    };
}
```

Every class named in `permits` must be `final`, `sealed`, or `non-sealed`, and must be in the same
package (or, for a named module, the same module) as the sealed type itself — `permits` can even be
omitted entirely when every permitted subtype is declared in the same file. Sealed types pair
naturally with `record` for closed, exhaustively-matched data models.

## Record patterns

A `record`'s components can be pulled out directly in a pattern, instead of calling accessors
one by one — and patterns nest, so a record of records deconstructs in one match.

```java
record Point(int x, int y) {}
record Line(Point start, Point end) {}

if (obj instanceof Point(int x, int y)) {
    System.out.println(x + ", " + y); // x and y are bound directly, no p.x()/p.y() calls
}

String describe(Line line) {
    return switch (line) {
        case Line(Point(var x1, var y1), Point(var x2, var y2)) when x1 == x2 ->
            "vertical line at x=" + x1;
        case Line(Point s, Point e) -> "line from " + s + " to " + e;
    };
}
```

`var` inside a record pattern infers each component's declared type; a `when` clause adds an extra
boolean guard to a `switch` case beyond just matching the shape.
