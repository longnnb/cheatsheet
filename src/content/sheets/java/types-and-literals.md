---
title: Types & Literals
lang: java
summary: Primitive types, wrappers, literals, var, casting.
order: 10
updated: 2026-08-14
entries:
  - name: Primitive types
    anchor: primitive-types
    summary: The 8 built-in value types and their sizes.
    keywords: [int, long, double, boolean, byte, short, float, char]
  - name: Literals
    anchor: literals
    summary: Numeric, char, and underscore-separated literal syntax.
    keywords: [hex, binary, underscore, suffix, unicode]
  - name: Wrapper classes and autoboxing
    anchor: wrapper-classes-and-autoboxing
    summary: Object versions of primitives, converted automatically in most contexts.
    keywords: [Integer, boxing, unboxing, "null"]
  - name: Numeric promotion
    anchor: numeric-promotion
    summary: byte/short/char widen to int before most arithmetic — and the result stays an int.
    keywords: [promotion, widening, byte, short, char]
  - name: var
    anchor: var
    summary: Local variable type inference (Java 10+); the type is still fixed at compile time.
    keywords: [type inference, local variable]
  - name: Casting and conversion
    anchor: casting-and-conversion
    summary: Widening is implicit; narrowing requires an explicit cast and can lose data.
    keywords: [cast, narrowing, widening]
---

## Primitive types

| Type | Size | Range / notes |
|---|---|---|
| `byte` | 8-bit | -128 to 127 |
| `short` | 16-bit | -32,768 to 32,767 |
| `int` | 32-bit | ~±2.1 billion |
| `long` | 64-bit | needs `L` suffix for literals over int range |
| `float` | 32-bit | needs `f` suffix |
| `double` | 64-bit | default for decimal literals |
| `char` | 16-bit | single UTF-16 code unit, in `'single quotes'` |
| `boolean` | 1 bit (JVM-dependent) | `true` / `false` |

:::note
There is no `unsigned` in Java — every integer type is signed. For raw byte manipulation
(hashing, binary protocols), mask with `& 0xFF` or use `Byte.toUnsignedInt()` instead of
reaching for a bigger type.
:::

## Literals

```java
int decimal = 1_000_000;    // underscores for readability, anywhere between digits — not at the
                              // very start/end, and not touching a decimal point, a 0x/0b prefix,
                              // or an L/f suffix
int hex = 0x1F;
int binary = 0b1010;
long big = 10_000_000_000L; // L suffix required — the literal overflows int otherwise
double d = 3.14;
float f = 3.14f;            // f suffix required, otherwise it's a double
char c = 'A';
char unicode = '\u0041';  // also 'A' — chars can be written as \uXXXX escapes
```

## Wrapper classes and autoboxing

```java
Integer boxed = 5;          // autoboxing: int -> Integer
int unboxed = boxed;        // auto-unboxing: Integer -> int

Integer a = 127, b = 127;
boolean cached = (a == b);        // true — Integer caches -128..127, so both point at the same object

Integer c = 200, e = 200;
boolean notCached = (c == e);     // false — outside the cache, these are two distinct objects
boolean equalValue = c.equals(e); // true — always compare wrapper objects with equals(), not ==

Integer n = null;
int x = n;                  // NullPointerException on unboxing — n has no int value to unwrap
```

:::gotcha
`==` on boxed types compares references, not values, and the `-128`–`127` cache makes small
numbers misleadingly appear to "work" with `==` while larger ones silently don't. Always use
`.equals()` (or unbox to a primitive first) when comparing `Integer`, `Long`, etc.
:::

## Numeric promotion

`byte`, `short`, and `char` are widened to `int` before almost any operator touches them — including
unary ones — so the result type is `int` even when both operands were smaller.

```java
byte b1 = 10, b2 = 20;
// byte sum = b1 + b2;      // compile error — b1 + b2 promotes to int, not byte
int sum = b1 + b2;          // fine
byte truncatedSum = (byte) (b1 + b2); // needs an explicit narrowing cast back to byte

char letter = 'a';
int next = letter + 1;      // 98 — arithmetic promotes char to int
char nextLetter = (char) (letter + 1); // 'b' — cast back to use it as a char again
```

## var

```java
var list = new ArrayList<String>(); // inferred as ArrayList<String>
var i = 10;                          // inferred as int

// var name;        // error: no initializer to infer from
// var x = null;     // error: can't infer type from null
```

`var` only affects local variables — not fields, parameters, or return types — and the inferred
type is fixed at compile time, so this is not dynamic typing.

## Casting and conversion

```java
int i = 100;
long l = i;         // widening — implicit, no data loss

double d = 3.99;
int truncated = (int) d;  // narrowing — explicit cast required, truncated to 3 (not rounded)

int overflowed = (int) 3_000_000_000L; // silently wraps to a negative int, no exception
```

:::gotcha
Narrowing casts never throw — they silently truncate or wrap. `(int) 3_000_000_000L` doesn't fail,
it produces `-1294967296`. If overflow must be caught, use `Math.toIntExact(long)`, which throws
`ArithmeticException` instead of wrapping.
:::
