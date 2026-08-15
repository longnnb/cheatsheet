---
title: Control Flow
lang: java
summary: Conditionals, loops, classic and arrow-form switch, pattern matching.
order: 50
updated: 2026-08-15
entries:
  - name: if and ternary
    anchor: if-and-ternary
    concept: conditional
    summary: Standard conditional branching and the ternary shorthand.
    keywords: [if, else, ternary]
  - name: for and while
    anchor: for-and-while
    concept: loop
    summary: Classic, enhanced (for-each), and while/do-while loops.
    keywords: [for, while, do-while, foreach]
  - name: Labeled break and continue
    anchor: labeled-break-and-continue
    summary: Name an outer loop to break or continue past more than one level of nesting.
    keywords: [label, break, continue, nested loop]
  - name: switch expression
    anchor: switch-expression
    summary: 'Arrow-form switch (Java 14+) that returns a value, no fallthrough.'
    keywords: [switch, case, arrow, yield, String switch, "case null"]
  - name: Classic switch statement
    anchor: classic-switch-statement
    summary: 'The original colon-form switch — falls through unless every case ends in break.'
    keywords: [switch, case, break, fallthrough]
  - name: Pattern matching
    anchor: pattern-matching
    summary: instanceof and switch patterns that bind a variable on match, with optional when guards.
    keywords: [instanceof, sealed, record pattern, when, guard]
  - name: assert statement
    anchor: assert-statement
    summary: A disabled-by-default sanity check for invariants — never for input validation.
    keywords: [assert, "-ea", AssertionError, invariant]
---

## if and ternary

```java
int x = 5;
if (x > 0) {
    System.out.println("positive");
} else if (x < 0) {
    System.out.println("negative");
} else {
    System.out.println("zero");
}

String label = x > 0 ? "positive" : "non-positive";
```

## for and while

```java
for (int i = 0; i < 5; i++) { /* ... */ }

for (String s : List.of("a", "b", "c")) { /* enhanced for-each */ }

int i = 0;
while (i < 5) { i++; }

int j = 0;
do { j++; } while (j < 5); // body runs at least once
```

## Labeled break and continue

A label on a loop lets `break`/`continue` target that specific loop from inside a nested one —
without a label, both only ever affect the innermost loop.

```java
outer:
for (int row = 0; row < 3; row++) {
    for (int col = 0; col < 3; col++) {
        if (row == col) continue outer; // skips to the next row, not just the next col
        if (row == 2 && col == 0) break outer; // exits both loops entirely
        System.out.println(row + "," + col);
    }
}
```

## switch expression

```java
String name = switch (dayOfWeek) {
    case 1, 7 -> "Weekend";
    case 2, 3, 4, 5, 6 -> "Weekday";
    default -> throw new IllegalArgumentException("Invalid day: " + dayOfWeek);
};

// yield is needed when a case body needs a block
int size = switch (list.size()) {
    case 0 -> 0;
    default -> {
        int computed = list.size() * 2;
        yield computed;
    }
};

// switch works on String too, matched by content (.equals()), not reference
String status = switch (httpMethod) {
    case "GET", "HEAD" -> "safe";
    case "POST", "PUT", "DELETE" -> "mutating";
    default -> "unknown";
};

// Java 21+: case null is legal directly in a switch, instead of needing a separate null check before it
String describe(String input) {
    return switch (input) {
        case null -> "no input";                 // without this, switching on a null input throws NullPointerException
        case "" -> "empty";
        case String s when s.isBlank() -> "blank"; // a when-guard composes with any type pattern, not just Integer
        default -> "has content: " + input;
    };
}
```

Arrow-form cases don't fall through — no `break` needed, unlike the classic `case X:` form below.

## Classic switch statement

The original `switch` — still common in older code and when a case needs to intentionally fall
into the next one.

```java
switch (dayOfWeek) {
    case 1:
    case 7:
        System.out.println("Weekend");
        break;
    case 2:
    case 3:
        System.out.println("Early week");
        break; // omitting this would fall through into the next case
    default:
        System.out.println("Later week");
}
```

:::gotcha
Forgetting `break` is the classic footgun — execution falls through into the next case's body
instead of exiting the switch. Prefer the arrow form (`case X ->`) in new code; it fixes this by
never falling through.
:::

## Pattern matching

```java
Object obj = "hello";
if (obj instanceof String s && s.length() > 3) {
    System.out.println(s.toUpperCase()); // s is bound and scoped to this branch
}

// switch pattern matching on a type that ISN'T sealed — the compiler can't prove every case is
// covered, so `default` is required here (contrast with an exhaustive sealed-type switch, which
// doesn't need one — see the Records, Sealed Types & Pattern Matching sheet).
String describe(Object obj) {
    return switch (obj) {
        case Integer i when i < 0 -> "negative int";  // `when` adds a guard beyond the type match
        case Integer i -> "int: " + i;
        case String s -> "string: " + s;
        default -> "unknown";
    };
}
```

## assert statement

```java
int computeAge(int birthYear, int currentYear) {
    int age = currentYear - birthYear;
    assert age >= 0 : "age should never be negative: " + age; // message after ':' is optional but recommended
    return age;
}
```

```bash
java MyApp              # assertions are DISABLED by default — the assert line above is a no-op
java -ea MyApp           # -ea (enable assertions) — now assert actually checks and can throw AssertionError
```

:::gotcha
Assertions are **disabled by default** in a normal `java` run — `assert` statements are silently
skipped entirely unless the JVM is launched with `-ea`, which makes `assert` unsuitable for anything
that must always run, like validating a public method's arguments (use
`Objects.requireNonNull`/an explicit `if` + throw for that instead — see
[Exceptions](/java/exceptions#custom-exceptions)). Reserve `assert` for internal invariants a
developer wants to catch during testing/development — conditions that indicate a bug in the code
itself, not bad external input, since production code typically runs without `-ea`.
:::
