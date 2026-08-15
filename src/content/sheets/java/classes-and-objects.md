---
title: Classes & Objects
lang: java
summary: Fields, constructors, access control, static, final, inheritance, and initialization order.
order: 60
updated: 2026-08-15
entries:
  - name: Fields and constructors
    anchor: fields-and-constructors
    summary: An object's state (fields) plus the code that establishes it (constructors).
    keywords: [field, constructor, new, instance]
  - name: this and constructor chaining
    anchor: this-and-constructor-chaining
    summary: Disambiguate a field from a same-named parameter, or delegate to another constructor.
    keywords: [this, constructor overloading, chaining]
  - name: Access modifiers
    anchor: access-modifiers
    summary: public, protected, package-private (default), and private — who can see a member.
    keywords: [public, private, protected, package-private, encapsulation]
  - name: static members
    anchor: static-members
    summary: Fields and methods that belong to the class itself, not to any one instance.
    keywords: [static, class variable, class method]
  - name: final
    anchor: final
    summary: An assign-once field, an unoverridable method, or an unextendable class.
    keywords: [final, immutable, constant]
  - name: Inheritance with extends and super
    anchor: inheritance-with-extends-and-super
    summary: Reuse and specialize a parent class; super reaches its constructor or overridden members.
    keywords: [extends, super, inheritance, subclass]
  - name: Overriding vs overloading
    anchor: overriding-vs-overloading
    summary: Overriding replaces a parent's method at runtime; overloading picks by argument types at compile time.
    keywords: [override, overload, polymorphism, "@Override"]
  - name: Object methods
    anchor: object-methods
    summary: 'toString, getClass, clone, and the Objects helper methods every class inherits.'
    keywords: [toString, getClass, clone, "Objects.requireNonNull", requireNonNullElse]
  - name: Varargs
    anchor: varargs
    summary: A variable-length parameter list, desugared to an array under the hood.
    keywords: [varargs, "...", array, overload ambiguity]
  - name: Initialization order
    anchor: initialization-order
    summary: The fixed sequence Java runs static blocks, instance blocks, and constructors in.
    keywords: [static initializer, instance initializer, order]
  - name: Nested and anonymous classes
    anchor: nested-and-anonymous-classes
    summary: A class scoped inside another — static nested, inner, local, or anonymous.
    keywords: [inner class, nested class, anonymous class]
---

## Fields and constructors

```java
class Account {
    private String owner;      // field — part of every instance's state
    private double balance;

    Account(String owner, double balance) { // constructor — runs once, when the object is created
        this.owner = owner;
        this.balance = balance;
    }

    double getBalance() { return balance; }
}

Account acc = new Account("Ada", 100.0); // new allocates the object and runs the constructor
```

If a class declares no constructor at all, the compiler supplies a no-arg **default constructor**
that does nothing beyond calling the superclass's — but as soon as you write *any* constructor,
that default one disappears and no-arg construction stops compiling unless you write one yourself.

```mermaid
flowchart LR
    subgraph Stack["stack (this method's frame)"]
        v["Account acc"]
    end
    subgraph Heap["heap"]
        obj["Account object<br/>owner: 'Ada'<br/>balance: 100.0"]
    end
    v -- "reference" --> obj
```

A local variable of a reference type (like `acc` above) lives on the stack and holds a
**reference** to the object, which lives on the heap — assigning `Account other = acc;` copies the
reference, not the object, so both variables point at the same `Account`.

## this and constructor chaining

```java
class Point {
    private int x, y;

    Point(int x, int y) {
        this.x = x;    // this.x is the field, x is the parameter — needed when names collide
        this.y = y;
    }

    Point() {
        this(0, 0);    // this(...) as the first statement delegates to another constructor
    }
}
```

`this(...)` must be the very first statement in a constructor, and a constructor can only
delegate to one other constructor — chains can't branch.

## Access modifiers

| Modifier | Same class | Same package | Subclass (other package) | Everywhere |
|---|---|---|---|---|
| `private` | yes | no | no | no |
| *(none — package-private)* | yes | yes | no | no |
| `protected` | yes | yes | yes | no |
| `public` | yes | yes | yes | yes |

```java
public class Account {
    private double balance;         // only Account itself can touch this directly
    protected String accountType;    // Account, subclasses, and same-package code
    public String owner;             // anyone

    public double getBalance() { return balance; } // controlled read access
}
```

:::tip
Default fields to `private` and expose behavior through methods, not raw field access — it's the
only modifier that lets you change the internal representation later without breaking callers.
:::

## static members

```java
class Counter {
    private static int instancesCreated = 0; // one copy shared by the whole class, not per-instance
    private int id;

    Counter() {
        instancesCreated++;
        id = instancesCreated;
    }

    static int getInstancesCreated() { return instancesCreated; } // no instance needed to call this
}

Counter.getInstancesCreated(); // called on the class itself, not on an object
```

A `static` method can't use `this` and can't call instance (non-static) methods or fields
directly — it has no receiving object to call them on.

## final

```java
final class Utility { /* ... */ }          // can't be subclassed

class Account {
    final String id;                        // must be assigned exactly once — in the field
                                              // initializer or every constructor, not later
    Account(String id) { this.id = id; }

    final double getBalance() { return 0; }  // subclasses can't override this method
}

static final int MAX_RETRIES = 3; // conventionally UPPER_SNAKE_CASE — `static` too, so it's one
                                     // shared constant instead of a copy per instance
```

`final` means three different things depending on where it's used: an assign-once **field**, a
non-overridable **method**, or a non-subclassable **class** — it never means the object itself is
immutable (a `final List<String> names` can still have elements added to it; only the `names`
reference can't be reassigned).

## Inheritance with extends and super

```java
class Animal {
    protected String name;
    Animal(String name) { this.name = name; }
    String speak() { return name + " makes a sound"; }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);  // must be the first statement — calls Animal's constructor
    }

    @Override
    String speak() {
        return super.speak() + " (specifically, barks)"; // super.method() reaches the parent's version
    }
}
```

Java supports only **single inheritance** for classes — `extends` takes exactly one class — but a
class can `implements` any number of interfaces.

## Overriding vs overloading

```java
class Animal {
    String speak() { return "..."; }
}

class Dog extends Animal {
    @Override
    String speak() { return "Woof"; } // OVERRIDING — same signature, replaces the parent's version,
                                        // resolved at runtime based on the actual object's type
}

class Calculator {
    int add(int a, int b) { return a + b; }
    double add(double a, double b) { return a + b; } // OVERLOADING — different parameter types,
                                                        // resolved at compile time by argument types
}
```

`@Override` isn't required, but always use it on an intended override — without it, a typo'd
signature (wrong parameter type, wrong name) silently becomes a new overload instead of an error,
and the parent's version keeps running unchanged.

## Object methods

Every class implicitly extends `Object` (see
[Inheritance with extends and super](#inheritance-with-extends-and-super)), so every class inherits
these whether it overrides them or not.

```java
class Point {
    int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public String toString() { return "Point(" + x + ", " + y + ")"; } // used by println, string concat, debuggers
}

Point p = new Point(1, 2);
System.out.println(p);          // "Point(1, 2)" — println calls toString() automatically
p.toString();                     // same, called explicitly
p.getClass();                     // the runtime Class object — see Annotations & Reflection
p.getClass().getSimpleName();     // "Point"
```

`equals()`/`hashCode()` are also `Object` methods, covered in depth on
[Equality & Comparison](/java/equality-and-comparison#the-equals-and-hashcode-contract) since
getting them right matters enough to deserve their own page.

```java
Objects.requireNonNull(p, "point must not be null");        // throws NullPointerException with that message if null
String label = Objects.requireNonNullElse(null, "default"); // "default" — null-coalescing, no ternary needed
Objects.toString(null, "N/A");                                 // "N/A" — null-safe toString with a fallback
```

:::tip
Avoid `Object.clone()` — it's notoriously easy to get wrong (requires implementing the empty marker
interface `Cloneable`, still does a *shallow* copy by default just like the array `clone()` covered
in [Arrays](/java/arrays#multi-dimensional-arrays), and throws a checked `CloneNotSupportedException`
if `Cloneable` is missing). A copy constructor (`Point(Point other) { this(other.x, other.y); }`) or
a static factory method is almost always clearer and safer than overriding `clone()`.
:::

## Varargs

```java
static int sum(int... numbers) { // numbers is really an int[] inside the method body
    int total = 0;
    for (int n : numbers) total += n;
    return total;
}

sum();           // 0 — zero arguments is legal, numbers is an empty array, not null
sum(1);           // 1
sum(1, 2, 3);      // 6
sum(new int[]{1, 2, 3}); // 6 — an actual array can be passed directly too, since that's what it is underneath

void log(String label, Object... details) { // varargs must be the LAST parameter
    System.out.println(label + ": " + Arrays.toString(details));
}
```

:::gotcha
A varargs parameter and an overload taking the same type as a plain array can create ambiguity, and
mixing a varargs method with regular overloads of the same name can pick a surprising one — the
compiler prefers the most specific non-varargs match first. Keep at most one varargs overload per
method name, and see
[Generic arrays and varargs](/java/generics#generic-arrays-and-varargs) for the extra unchecked-array
warning that appears when the varargs type itself is generic.
:::

## Initialization order

When `new Dog("Rex")` runs, Java executes, in this exact order: the superclass's static
initializers, then this class's static initializers (once ever, on class load) — then, per
instance, the superclass's instance initializers and constructor, then this class's instance
initializers, then this class's constructor body.

```mermaid
flowchart TD
    A["Superclass static fields + static blocks<br/>(once, on class load)"] --> B["Subclass static fields + static blocks<br/>(once, on class load)"]
    B --> C["Superclass instance fields + instance blocks"]
    C --> D["Superclass constructor body"]
    D --> E["Subclass instance fields + instance blocks"]
    E --> F["Subclass constructor body"]
```

```java
class Animal {
    static { System.out.println("Animal static block"); }
    { System.out.println("Animal instance block"); }
    Animal() { System.out.println("Animal constructor"); }
}

class Dog extends Animal {
    static { System.out.println("Dog static block"); }
    { System.out.println("Dog instance block"); }
    Dog() { System.out.println("Dog constructor"); }
}

new Dog();
// Animal static block, Dog static block, Animal instance block, Animal constructor,
// Dog instance block, Dog constructor
```

## Nested and anonymous classes

```java
class Outer {
    private int x = 10;

    static class StaticNested {          // no reference to an Outer instance — just scoped inside it
        void show() { System.out.println("nested"); }
    }

    class Inner {                         // holds an implicit reference to its enclosing Outer
        void show() { System.out.println("x = " + x); } // can read Outer's fields directly
    }

    void localExample() {
        class Local { /* scoped to this method only */ }
    }
}

Runnable r = new Runnable() {             // anonymous class — one-off implementation, no name
    @Override
    public void run() { System.out.println("running"); }
};
```

:::tip
Prefer a `static` nested class unless the nested class genuinely needs access to the enclosing
instance's fields — a non-static inner class holds a hidden reference back to its outer instance,
which can leak memory (the outer object can't be garbage-collected while the inner one is alive)
and adds a constructor parameter you didn't write. For a one-method interface, a lambda is usually
shorter than an anonymous class (see [Lambdas & Functional Interfaces](/java/lambdas)).
:::
