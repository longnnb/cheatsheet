---
title: Numbers & Math
lang: java
summary: Math utilities, integer division/overflow behavior, and exact decimal arithmetic.
order: 20
updated: 2026-08-15
entries:
  - name: Math utility methods
    anchor: math-utility-methods
    summary: 'abs, max/min, pow, sqrt, round, floor/ceil.'
    keywords: [Math, pow, sqrt, round, abs, floorMod, signum, hypot]
  - name: Integer division and modulo
    anchor: integer-division-and-modulo
    summary: Division truncates toward zero; % keeps the dividend's sign, not always positive.
    keywords: [division, modulo, remainder, truncation]
  - name: Overflow
    anchor: overflow
    summary: int and long arithmetic silently wraps around instead of throwing.
    keywords: [overflow, wraparound, Math.addExact, MAX_VALUE, MIN_VALUE]
  - name: Parsing and formatting numbers
    anchor: parsing-and-formatting-numbers
    summary: String to number and back, plus NumberFormatException.
    keywords: [parseInt, parseDouble, NumberFormatException, valueOf, radix, toBinaryString,
      "Integer.compare", "String.format"]
  - name: Random values
    anchor: random-values
    summary: 'Math.random, Random, ThreadLocalRandom, and UUID.randomUUID.'
    keywords: [Random, ThreadLocalRandom, "Math.random", UUID, nextInt, seed]
  - name: BigDecimal and BigInteger for exact arithmetic
    anchor: bigdecimal-and-biginteger-for-exact-arithmetic
    summary: double can't represent most decimals exactly — use BigDecimal for money, BigInteger beyond long.
    keywords: [BigDecimal, BigInteger, money, precision, floating point]
---

## Math utility methods

```java
Math.abs(-5);        // 5
Math.max(3, 7);       // 7
Math.min(3, 7);       // 3
Math.pow(2, 10);      // 1024.0 — always returns a double
Math.sqrt(16);         // 4.0
Math.round(2.5);       // 3 — half rounds up (toward positive infinity)
Math.round(-2.5);      // -2 — NOT -3; "up" means toward +infinity, not away from zero
Math.floor(2.7);       // 2.0
Math.ceil(2.1);        // 3.0

Math.floorMod(-7, 3);   // 2 — always non-negative for a positive divisor, unlike % (see below)
Math.signum(-5.0);       // -1.0 — the sign as -1.0/0.0/1.0 (double in, double out)
Math.hypot(3, 4);         // 5.0 — sqrt(x*x + y*y), computed without intermediate overflow
```

:::gotcha
`Double.NaN == Double.NaN` is `false` — by IEEE 754 definition, `NaN` compares unequal to
*everything*, including itself, which breaks naive `==` checks and `if (x == Double.NaN)` (always
false; use `Double.isNaN(x)` instead). Confusingly, the **boxed** and **collection** APIs disagree:
`Double.compare(Double.NaN, Double.NaN)` returns `0` (equal), and `Double.valueOf(Double.NaN).equals(Double.valueOf(Double.NaN))`
is `true` — so a `List<Double>` or `TreeSet<Double>` containing `NaN` will find/sort/dedupe it
consistently even though the primitive `==` never would. Use `Double.isNaN(x)` for a primitive
check, and don't mix primitive `==` with boxed `.equals()`/`compareTo()` reasoning about `NaN`.
:::

## Integer division and modulo

```java
int a = 7 / 2;     // 3 — integer division truncates the fractional part, doesn't round
double b = 7.0 / 2; // 3.5 — at least one operand must be floating-point to get a fractional result

int r1 = 7 % 3;     // 1
int r2 = -7 % 3;    // -1 — result takes the SIGN OF THE DIVIDEND, not always positive
int r3 = 7 % -3;    // 1
```

:::gotcha
Java's `%` is a **remainder** operator, not the mathematical modulo — for a negative dividend, the
result is negative (or zero), which trips up code expecting a value in `[0, n)` (e.g. wrapping an
array index). Use `Math.floorMod(a, b)` when you specifically need a always-non-negative result for
a positive divisor.
:::

## Overflow

```java
int max = Integer.MAX_VALUE;   // 2147483647
int wrapped = max + 1;          // -2147483648 — silently wraps, no exception, no warning

long safe = (long) max + 1;     // 2147483648 — cast one operand to long BEFORE the overflow happens

int caught = Math.addExact(max, 1); // throws ArithmeticException instead of wrapping

Integer.MAX_VALUE; // 2147483647
Integer.MIN_VALUE; // -2147483648 — note there's no matching +2147483648, which is exactly why...
Math.abs(Integer.MIN_VALUE); // -2147483648 — STILL NEGATIVE. abs() overflows on this one specific input,
                                // because the positive equivalent doesn't fit in an int
```

:::gotcha
`int` and `long` arithmetic never throws on overflow — it wraps silently, which is a frequent
source of subtle bugs in size/sum calculations that quietly work for small inputs. When
correctness matters more than speed, use the `Math.*Exact` family (`addExact`, `multiplyExact`,
`toIntExact`, `absExact`, ...) — they throw `ArithmeticException` on overflow instead of wrapping.
:::

:::gotcha
`Math.abs(Integer.MIN_VALUE)` above still returns a negative number, because `int` overflow bites
`abs()` too: two's-complement `int` has one more negative value than positive, so `-MIN_VALUE` itself
overflows back to `MIN_VALUE`. Widening the *result* after the fact can't fix this — the overflow
already happened inside `abs()`. If you need the correct positive magnitude, cast to `long` *before*
calling `abs` (or reach for `Math.absExact(int)`, which throws instead of wrapping on this input).
:::

## Parsing and formatting numbers

```java
int i = Integer.parseInt("42");
double d = Double.parseDouble("3.14");
Integer boxed = Integer.valueOf("42"); // like parseInt, but returns the wrapper (uses the -128..127 cache)

Integer.parseInt("not a number"); // throws NumberFormatException

String s = Integer.toString(42);       // "42"
String hex = Integer.toHexString(255); // "ff"
String binary = Integer.toBinaryString(10); // "1010"

int fromBase = Integer.parseInt("1010", 2); // 10 — parse in an arbitrary radix, base 2 here
int fromHex = Integer.parseInt("ff", 16);    // 255

Integer.compare(3, 7);   // negative — like a.compareTo(b), without boxing either argument to Integer
Integer.max(3, 7);        // 7 — a primitive-friendly alternative to Math.max for this exact type

String formatted = String.format("%,d", 1234567); // "1,234,567" — grouping separator via the format specifier
```

## Random values

```java
Math.random();                          // double in [0.0, 1.0) — fine for a one-off, not seedable

Random seeded = new Random(42);          // same seed -> same sequence every run, useful for reproducible tests
seeded.nextInt(100);                      // int in [0, 100)
seeded.nextDouble();                       // double in [0.0, 1.0)
seeded.nextBoolean();

ThreadLocalRandom.current().nextInt(1, 7); // [1, 7) — the concurrency-friendly default for everyday random ints

List<Integer> tenRandoms = ThreadLocalRandom.current()
    .ints(10, 0, 100)                       // a Stream/IntStream of random values, bounded and sized
    .boxed()
    .toList();

UUID id = UUID.randomUUID();                // a 128-bit universally-unique identifier, e.g. for a database key
```

:::gotcha
A single `java.util.Random` instance is **not thread-safe to share without synchronization** — its
internal seed is mutated on every call, and concurrent access can both corrupt that state and produce
correlated (not independent) sequences across threads. Use `ThreadLocalRandom.current()` for
concurrent code (each thread gets its own generator, no sharing at all); reach for `new Random(seed)`
specifically when you need a reproducible sequence, such as in a test.
:::

## BigDecimal and BigInteger for exact arithmetic

```java
double d = 0.1 + 0.2;                 // 0.30000000000000004 — binary floating point can't represent 0.1 exactly

BigDecimal a = new BigDecimal("0.1"); // construct from a String, not a double literal
BigDecimal b = new BigDecimal("0.2"); // new BigDecimal(0.2) would inherit the same binary imprecision
BigDecimal sum = a.add(b);             // 0.3 — exact

BigDecimal price = new BigDecimal("19.99");
BigDecimal withTax = price.multiply(new BigDecimal("1.08"))
    .setScale(2, RoundingMode.HALF_UP); // round explicitly — BigDecimal never rounds on its own

BigInteger factorial21 = BigInteger.ONE;
for (int i = 2; i <= 21; i++) {
    factorial21 = factorial21.multiply(BigInteger.valueOf(i)); // 21! overflows long — BigInteger has no upper bound
}

BigInteger big = new BigInteger("123456789012345678901234567890");
BigInteger two = BigInteger.TWO;                                  // BigInteger.ZERO/ONE/TWO/TEN are pre-built constants
big.add(two);
big.mod(two);            // always non-negative for a positive modulus, unlike primitive %
big.isProbablePrime(100); // probabilistic primality check, used e.g. in cryptographic key generation
```

`BigInteger` is `BigDecimal`'s counterpart for whole numbers that can exceed `long`'s range (large
combinatorics, cryptography) — both are immutable (every operation returns a new instance, the same
convention as `String` and `java.time`) and both trade raw arithmetic speed for either exactness
(`BigDecimal`) or unbounded size (`BigInteger`).

:::gotcha
`new BigDecimal(0.2)` (a `double` argument) captures `0.2`'s actual imprecise binary
representation, not the decimal value you meant — always construct from a `String` (or use
`BigDecimal.valueOf(double)`, which round-trips through `Double.toString()` first). Use
`BigDecimal` for money and anywhere exact decimal arithmetic matters; `double`/`float` are for
scientific/graphics work where small rounding error is acceptable.
:::
