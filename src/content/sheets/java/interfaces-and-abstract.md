---
title: Interfaces & Abstract Classes
lang: java
summary: Two ways to define a contract without a full implementation, and when to reach for each.
order: 70
updated: 2026-08-15
entries:
  - name: interface basics
    anchor: interface-basics
    summary: A contract of method signatures any implementing class must fulfill.
    keywords: [interface, implements, contract, constants, marker interface]
  - name: default and static interface methods
    anchor: default-and-static-interface-methods
    summary: Interfaces can carry real method bodies, not just signatures.
    keywords: [default, static, interface method, private interface method]
  - name: abstract class
    anchor: abstract-class
    summary: A partially-implemented base class that can't be instantiated on its own.
    keywords: [abstract, extends, template method]
  - name: Interface vs abstract class
    anchor: interface-vs-abstract-class
    summary: When each is the right tool, and what each one gives up.
    keywords: [comparison, multiple inheritance, decision]
---

## interface basics

```java
interface Shape {
    double area();          // no body — implicitly public and abstract
    double perimeter();
}

class Circle implements Shape {
    private final double radius;
    Circle(double radius) { this.radius = radius; }

    @Override public double area() { return Math.PI * radius * radius; }
    @Override public double perimeter() { return 2 * Math.PI * radius; }
}

Shape s = new Circle(2.0); // program to the interface type, not the concrete class
```

A class can `implements` any number of interfaces (unlike `extends`, which is limited to one
class) — this is how Java gets most of the benefit of multiple inheritance without its problems.

```java
interface Constants {
    double PI_APPROX = 3.14159; // implicitly public static final — no modifiers needed or conventionally written
}

Constants.PI_APPROX; // referenced on the interface itself, like any other static field

interface Auditable { } // a MARKER interface — no methods at all, just a type tag

class Order implements Auditable { } // "is-Auditable" can now be checked with instanceof, e.g. by a framework
                                        // that logs every object of a marked type — Serializable works this way too
```

Every field declared in an interface is implicitly `public static final`, whether or not those
modifiers are written out — there's no way to declare instance (per-object) state on an interface,
only shared constants. A marker interface (no methods or constants at all) exists purely so
`instanceof` can test for it — `Serializable` (see
[I/O Streams](/java/io-streams#object-serialization)) and `Cloneable` are the two best-known
examples in the JDK itself.

## default and static interface methods

```java
interface Shape {
    double area();

    default String describe() {              // has a body — implementing classes get it for free
        return "Shape with area " + area();    // can call other interface methods (like area())
    }

    static Shape unitCircle() {                // static — called on the interface itself
        return new Circle(1.0);
    }
}

new Circle(2.0).describe(); // "Shape with area 12.566..." — Circle never wrote describe() itself
Shape.unitCircle();
```

```java
interface Shape {
    double area();
    double perimeter();

    default String summary() {
        return describeInternal("Summary");   // default methods can call a private one to share logic
    }

    default String fullReport() {
        return describeInternal("Full report");
    }

    private String describeInternal(String label) { // Java 9+ — NOT part of the public contract,
        return label + ": area=" + area() + ", perimeter=" + perimeter(); // just shared code between defaults
    }
}
```

A `private` interface method (Java 9+) exists purely to let two or more `default` methods share code
without exposing that shared logic as part of the interface's public contract — implementing classes
can't see or override it, the same way a `private` method on a regular class is invisible outside it.

:::gotcha
If a class implements two interfaces that both declare the *same* default method, it doesn't
compile until the class overrides that method itself to resolve the conflict — Java refuses to
guess which default should win.
:::

## abstract class

```java
abstract class Shape {
    protected final String name;
    Shape(String name) { this.name = name; } // abstract classes CAN have constructors and fields

    abstract double area();                   // no body — subclasses must implement this

    String describe() {                       // regular method — shared by every subclass as-is
        return name + " has area " + area();
    }
}

class Circle extends Shape {
    private final double radius;
    Circle(double radius) { super("Circle"); this.radius = radius; }

    @Override double area() { return Math.PI * radius * radius; }
}

// Shape s = new Shape("x"); // compile error — can't instantiate an abstract class directly
```

## Interface vs abstract class

| | `interface` | `abstract class` |
|---|---|---|
| Multiple inheritance | yes — implement many | no — extend only one |
| Constructors / instance fields with state | no (constants only, implicitly `public static final`) | yes |
| Access modifiers on members | implicitly `public` (except `private` default methods, Java 9+) | any — `private`, `protected`, etc. |
| Typical use | a capability unrelated types can share (`Comparable`, `Runnable`) | a base with shared state and behavior for closely related types |

:::tip
Default to an interface — it's more flexible since a class can implement several. Reach for an
abstract class specifically when subclasses need to **share mutable state or a constructor**, not
just a method contract; sealed interfaces/abstract classes (see
[Records, Sealed Types & Pattern Matching](/java/records-sealed#sealed-interfaces-and-classes)) add
a third option when you also want to close off exactly which types are allowed.
:::
