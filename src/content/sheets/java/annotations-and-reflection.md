---
title: Annotations & Reflection
lang: java
summary: Built-in and custom annotations, and inspecting/invoking code at runtime via java.lang.reflect.
order: 135
updated: 2026-08-15
entries:
  - name: Built-in annotations
    anchor: built-in-annotations
    summary: '@Override, @Deprecated, @SuppressWarnings, @FunctionalInterface, @SafeVarargs.'
    keywords: ["@Override", "@Deprecated", "@SuppressWarnings", "@FunctionalInterface", "@SafeVarargs"]
  - name: Defining an annotation
    anchor: defining-an-annotation
    summary: '@interface, elements with defaults, and the meta-annotations that control how it behaves.'
    keywords: ["@interface", "@Retention", "@Target", "@Inherited", "@Repeatable", element]
  - name: Reading annotations at runtime
    anchor: reading-annotations-at-runtime
    summary: isAnnotationPresent and getAnnotation — and why RetentionPolicy.RUNTIME is required for this.
    keywords: [isAnnotationPresent, getAnnotation, RetentionPolicy, RUNTIME]
  - name: Class objects and inspection
    anchor: class-objects-and-inspection
    summary: 'getClass(), X.class, Class.forName, and listing a class''s fields/methods/constructors.'
    keywords: [getClass, "Class.forName", getDeclaredFields, getDeclaredMethods, getDeclaredConstructors,
      getSimpleName]
  - name: Invoking reflectively
    anchor: invoking-reflectively
    summary: Call a method or construct an object whose exact type wasn't known at compile time.
    keywords: [invoke, newInstance, setAccessible, InaccessibleObjectException]
---

## Built-in annotations

```java
class Animal {
    String speak() { return "..."; }
}

class Dog extends Animal {
    @Override                        // documents intent to override — see Classes & Objects for what
    String speak() { return "Woof"; } // breaks if the signature doesn't actually match a parent method

    @Deprecated(since = "2.0", forRemoval = true) // flags a member as obsolete; javac warns every call site
    void oldMethod() { }

    @SuppressWarnings("unchecked")    // silences a specific compiler warning for the annotated element
    void legacyCast(Object o) {
        List<String> list = (List<String>) o;
    }
}

@FunctionalInterface // see Lambdas & Functional Interfaces — fails the BUILD if a second abstract method is added
interface Greeter {
    String greet(String name);
}

class Utility {
    @SafeVarargs // see Generics#generic-arrays-and-varargs — a promise, not a fix, for varargs of a generic type
    static <T> List<T> listOf(T... items) {
        return Arrays.asList(items);
    }
}
```

These five are the annotations used elsewhere throughout this cheatsheet without ever being defined.
`@Override` and `@SuppressWarnings` are meta-annotated `@Retention(SOURCE)` (see
[Defining an annotation](#defining-an-annotation)), so they exist purely for the compiler and for
readers and are gone by runtime; `@Deprecated`, `@FunctionalInterface`, and `@SafeVarargs` are all
`RUNTIME`-retained and could in principle be read reflectively, though nothing in the JDK does so.

## Defining an annotation

```java
@Retention(RetentionPolicy.RUNTIME) // see Reading annotations at runtime — required to inspect this later
@Target(ElementType.METHOD)          // restricts where this annotation is legal to place
public @interface Timed {
    String label() default "";        // an element with a default — callers can omit it
    int warnThresholdMs() default 100;
}

class Service {
    @Timed(label = "lookup", warnThresholdMs = 50)
    void lookup() { /* ... */ }

    @Timed // label defaults to "", warnThresholdMs defaults to 100
    void save() { /* ... */ }
}
```

`@Target` restricts which kinds of declaration the annotation is legal on (`TYPE`, `METHOD`, `FIELD`,
`PARAMETER`, ...); omit it and the annotation is legal almost everywhere.

`@Inherited` makes a *class-level* annotation (not method/field) automatically apply to subclasses
too; without it, a subclass doesn't see its parent's annotations at all.

`@Repeatable` lets the same annotation be placed more than once on one element, wrapped in an
implicit container annotation you also declare.

## Reading annotations at runtime

```java
class Service {
    @Timed(label = "lookup")
    void lookup() { }
}

Method method = Service.class.getDeclaredMethod("lookup"); // getMethod() only finds public members —
                                                              // lookup() here is package-private
method.isAnnotationPresent(Timed.class); // true

Timed timed = method.getAnnotation(Timed.class);
timed.label();             // "lookup"
timed.warnThresholdMs();    // 100 — the default, since it wasn't specified above
```

:::gotcha
An annotation is only visible to `isAnnotationPresent`/`getAnnotation` if it's meta-annotated
`@Retention(RetentionPolicy.RUNTIME)` — the other two policies, `SOURCE` (compiler-only, discarded
after compilation — `@Override`, `@SuppressWarnings`) and `CLASS` (kept in the `.class` file but not
loaded into the running JVM, the default if `@Retention` is omitted), make an annotation invisible to
reflection even though it compiles and looks identical in source. Frameworks that scan annotations at
runtime (dependency injection, ORMs, test runners) all rely on their annotations being `RUNTIME`.
:::

## Class objects and inspection

Every type has exactly one `Class` object describing it at runtime — the entry point for everything
else on this page.

```java
String s = "hi";
Class<?> fromInstance = s.getClass();       // via an instance — gives the RUNTIME type, useful for polymorphism
Class<?> fromLiteral = String.class;         // via the class literal — known at compile time, no instance needed
Class<?> fromName = Class.forName("java.lang.String"); // via a fully-qualified name string — e.g. loading a plugin

fromLiteral.getSimpleName();                  // "String" — just the class name
fromLiteral.getName();                         // "java.lang.String" — fully qualified

class Point { private int x; void move() {} Point() {} }
Point.class.getDeclaredFields();                // Field[] — every field, regardless of access modifier
Point.class.getDeclaredMethods();                // Method[] — every method declared directly on this class
Point.class.getDeclaredConstructors();            // Constructor<?>[]
```

`getDeclared*` returns only members declared directly on that class (any access level, but not
inherited ones); the non-`Declared` variants (`getFields`, `getMethods`) return only `public`
members, but *do* include inherited ones. This is also the mechanism behind the synthetic bridge
methods mentioned in [Generics](/java/generics#type-erasure) — `getDeclaredMethods()` is how you'd
actually see one.

## Invoking reflectively

```java
class Point {
    private int x;
    private Point(int x) { this.x = x; }
    private int doubled() { return x * 2; }
}

Constructor<Point> ctor = Point.class.getDeclaredConstructor(int.class);
ctor.setAccessible(true);              // required — the constructor is private
Point p = ctor.newInstance(21);

Method method = Point.class.getDeclaredMethod("doubled");
method.setAccessible(true);
int result = (int) method.invoke(p);   // 42 — invoke() always returns Object, cast to the real type
```

:::gotcha
`setAccessible(true)` bypasses `private`/`protected`/package-private access checks — but since
JDK 16 (JEP 396), the JDK's own internal modules are **strongly encapsulated by default**, so calling
it on a member from `java.*`/`jdk.*` throws `InaccessibleObjectException` unless the module explicitly
opens that package (or the JVM is launched with `--add-opens`). It still works unrestricted on your
own application's classes; only reflection *into the JDK itself* is affected.
:::

:::tip
Reflection trades compile-time safety for runtime flexibility: a typo in `getDeclaredMethod("doubled")`
compiles fine and only fails at runtime (as a `NoSuchMethodException`), and string-based lookups
like that one aren't tracked by IDE rename-refactoring the way a normal method call is. It's also
measurably slower than a direct call. Reach for it only when there's no compile-time-checked
alternative — frameworks, serializers, plugin systems — not as a shortcut in ordinary application code.
:::
