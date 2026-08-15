---
title: Exceptions
lang: java
summary: try/catch/finally, checked vs unchecked, try-with-resources, chaining, custom exceptions.
order: 140
updated: 2026-08-15
hierarchies: [exceptions]
entries:
  - name: try, catch, and finally
    anchor: try-catch-and-finally
    concept: exception-handling
    summary: Basic exception handling and guaranteed cleanup.
    keywords: [try, catch, finally, throw, "Objects.requireNonNull", fail-fast]
  - name: Checked vs unchecked
    anchor: checked-vs-unchecked
    summary: Checked exceptions must be declared or caught; unchecked (RuntimeException) don't.
    keywords: [checked, unchecked, RuntimeException, Error, throws narrowing, override]
  - name: try-with-resources
    anchor: try-with-resources
    summary: Auto-closes any AutoCloseable resource, even on exception.
    keywords: [AutoCloseable, close, resource, suppressed, effectively final]
  - name: Exception chaining
    anchor: exception-chaining
    summary: Wrap a low-level exception in a higher-level one without losing the original cause.
    keywords: [cause, chaining, wrap, getCause, getStackTrace, printStackTrace]
  - name: Custom exceptions
    anchor: custom-exceptions
    summary: Extend Exception (checked) or RuntimeException (unchecked).
    keywords: [custom, extends, throw]
---

## try, catch, and finally

```java
try {
    riskyOperation();
} catch (IOException e) {
    System.err.println("IO failed: " + e.getMessage());
} catch (IllegalArgumentException | IllegalStateException e) {
    // multi-catch — handle several types the same way
    System.err.println("bad input: " + e.getMessage());
} finally {
    // always runs, even if a catch block returns or rethrows
    cleanup();
}
```

:::gotcha
A `return` inside `finally` silently swallows any exception (or any `return` value) from the `try`
or `catch` block — the `finally` block's `return` always wins. This is almost always a bug; use
`finally` for cleanup only, never for producing a result.
```java
static int broken() {
    try {
        throw new RuntimeException("boom");
    } finally {
        return 42; // the exception above is discarded — broken() returns 42, throws nothing
    }
}
```
:::

```java
void withdraw(String accountId, double amount) {
    Objects.requireNonNull(accountId, "accountId must not be null"); // fail fast, with a clear message,
                                                                        // instead of an NPE deep inside the method
    if (amount <= 0) {
        throw new IllegalArgumentException("amount must be positive: " + amount);
    }
    // ...
}
```

Validating arguments at the very start of a method — throwing immediately with a message that names
the actual problem — is far easier to debug than letting a `NullPointerException` surface later,
from whatever line happens to first dereference the bad value.

Catch the narrowest exception you can actually handle. A blanket `catch (Exception e)` easily hides
unrelated programming failures; catching `Throwable` also captures JVM `Error`s and is almost never
appropriate. If the method cannot recover, add context and preserve the cause or let the exception
propagate instead of logging it and continuing with invalid state.

## Checked vs unchecked

```java
// Checked: must be caught or declared with `throws` — the compiler enforces it
void readFile() throws IOException {
    Files.readString(Path.of("data.txt"));
}

// Unchecked (RuntimeException subclasses): no compiler enforcement
void divide(int a, int b) {
    if (b == 0) throw new ArithmeticException("divide by zero");
}
```

Common unchecked: `NullPointerException`, `IllegalArgumentException`, `IllegalStateException`,
`IndexOutOfBoundsException`, `ArithmeticException`.

| | Checked (extends `Exception`) | Unchecked (extends `RuntimeException`) |
|---|---|---|
| Must declare with `throws` or catch | yes | no |
| Typical use | recoverable, expected conditions (missing file, network failure) | programming errors, invariant violations |
| Caller reaction | usually handle or retry | usually a bug to fix, not catch |

As the hierarchy above shows, both `Exception` and `Error` extend `Throwable`, but they mean very
different things: `Exception` is for conditions application code is meant to handle (or at least
knows about), while `Error` (`OutOfMemoryError`, `StackOverflowError`) signals something the JVM
itself is in trouble with — these are unchecked, but unlike `RuntimeException` they're not meant to
be caught and handled either, since the program usually can't meaningfully recover from them.

```java
class Animal {
    void makeSound() throws IOException { /* ... */ }
}

class Dog extends Animal {
    @Override
    void makeSound() throws FileNotFoundException { /* ... */ } // OK — narrower than the parent's IOException

    // @Override
    // void makeSound() throws Exception { } // compile error — broader than the parent's throws is not allowed
}
```

An override may declare the **same or fewer/narrower** checked exceptions than the method it
overrides, never more or broader ones — otherwise code written against the parent type
(`Animal a = new Dog(); a.makeSound();`) would compile against whatever `Animal` declares in its
`throws` clause, yet could still throw something at runtime that call site never agreed to handle.
Unchecked exceptions aren't constrained by this rule at all, since the compiler was never enforcing
them in the first place.

## try-with-resources

```java
try (BufferedReader reader = new BufferedReader(new FileReader("data.txt"))) {
    String line = reader.readLine();
} catch (IOException e) {
    System.err.println(e.getMessage());
}
// reader.close() is called automatically, even if an exception is thrown

// multiple resources close in reverse declaration order
try (var in = new FileInputStream("a"); var out = new FileOutputStream("b")) {
    in.transferTo(out);
}

// Java 9+: an already-declared effectively-final variable can be used directly, no rebinding needed
FileInputStream existing = new FileInputStream("data.txt");
try (existing) {
    existing.read();
} // still closed automatically on the way out, exactly as if it had been declared inside the parentheses
```

:::gotcha
If the `try` body throws **and** `close()` also throws while cleaning up, the body's exception is
the one propagated — `close()`'s exception isn't lost, it's attached as a **suppressed exception**,
retrievable via `e.getSuppressed()`. You don't need to do anything to get this behavior; it's
automatic for any resource declared in the `try (...)` parentheses.
:::

## Exception chaining

Wrapping a low-level exception in a more meaningful one is common at API boundaries — pass the
original as the `cause` so nothing about the root failure is lost.

```java
try {
    Files.readString(Path.of("config.json"));
} catch (IOException e) {
    throw new ConfigLoadException("Failed to load configuration", e); // e becomes the cause
}

try {
    loadConfig();
} catch (ConfigLoadException e) {
    e.getMessage();       // "Failed to load configuration"
    e.getCause();          // the original IOException
    e.printStackTrace();   // prints both: "Caused by: java.io.IOException: ..." follows

    StackTraceElement[] frames = e.getStackTrace(); // the raw frames printStackTrace() formats — inspect
                                                        // this directly for logging into something other
                                                        // than stderr, e.g. a structured log line
    frames[0].getMethodName(); // the method where the exception was constructed
}
```

## Custom exceptions

```java
class InsufficientFundsException extends RuntimeException {
    private final double shortfall;

    InsufficientFundsException(double shortfall) {
        super("Short by " + shortfall);
        this.shortfall = shortfall;
    }

    double getShortfall() { return shortfall; }
}

if (balance < amount) {
    throw new InsufficientFundsException(amount - balance);
}
```
