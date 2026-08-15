---
title: Methods & Parameters
lang: java
summary: Declaring, calling, and returning from methods, including Java's pass-by-value behavior.
order: 55
updated: 2026-08-15
entries:
  - name: Declaring and calling methods
    anchor: declaring-and-calling-methods
    summary: Access, static or instance context, return type, name, parameters, and method body.
    keywords: [method, parameter, argument, return, void, signature]
  - name: Return values and early return
    anchor: return-values-and-early-return
    summary: Return a compatible value or exit a void method early with a guard clause.
    keywords: [return, void, guard clause]
  - name: Java is pass by value
    anchor: java-is-pass-by-value
    summary: Methods receive copies of primitive values and copies of object references.
    keywords: [pass by value, reference, mutation, parameter reassignment]
  - name: Method scope and overloading
    anchor: method-scope-and-overloading
    summary: Local-variable lifetime and compile-time selection between overloads.
    keywords: [scope, overload, shadowing, local variable]
---

## Declaring and calling methods

```java
class Calculator {
    int add(int left, int right) { // package-private instance method returning int
        return left + right;
    }

    static int square(int value) { // belongs to Calculator itself
        return value * value;
    }

    void reset() {                 // void returns no value
        // change this object's state
    }
}

Calculator calculator = new Calculator();
int sum = calculator.add(2, 3); // arguments 2 and 3 initialize parameters left and right
int squared = Calculator.square(4);
```

A declaration is `modifiers returnType name(parameters) { body }`. The method signature used for
overloading is its name plus parameter types — not its return type, parameter names, or `throws`
list.

## Return values and early return

```java
static String labelFor(int score) {
    if (score < 0) {
        throw new IllegalArgumentException("score must be non-negative");
    }
    if (score == 0) return "none"; // guard clause / early return
    return "score=" + score;       // every reachable path returns a String
}

static void printIfPresent(String value) {
    if (value == null) return;      // return; exits a void method
    System.out.println(value);
}
```

## Java is pass by value

Java always copies the argument value into the parameter. For an object, that value is a reference:

```java
static void update(List<String> names) {
    names.add("Ada");              // mutates the object the copied reference points to
    names = new ArrayList<>();      // reassigns only the local parameter; caller is unchanged
}

List<String> original = new ArrayList<>();
update(original);
System.out.println(original);       // [Ada]
```

Reassigning a parameter never changes the caller's variable. Mutating a shared mutable object can
change what the caller observes, so copy inputs when a method must not modify caller-owned state.

## Method scope and overloading

```java
static String format(int value) { return Integer.toString(value); }
static String format(double value) { return "%.2f".formatted(value); }

format(2);   // selects format(int) at compile time
format(2.0); // selects format(double)
```

Parameters and local variables exist only inside their declaring block. An inner block can read
outer locals, but it can't declare a new local with the same name as one already in scope around it
— unlike some languages, Java has no shadowing for local variables, only a compile error.
Overload resolution uses the compile-time argument types; it does not dynamically choose an
overload based on an object's runtime class.
