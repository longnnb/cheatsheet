---
title: Operators & Expressions
lang: java
summary: Arithmetic, comparison, boolean, bitwise, shift, assignment, and evaluation rules.
order: 25
updated: 2026-08-15
entries:
  - name: Arithmetic and assignment
    anchor: arithmetic-and-assignment
    summary: Numeric operators, compound assignment, and prefix versus postfix increment.
    keywords: [operator, arithmetic, assignment, increment, decrement, compound]
  - name: Comparison and boolean operators
    anchor: comparison-and-boolean-operators
    summary: Relational operators, equality, negation, and short-circuit boolean evaluation.
    keywords: [comparison, boolean, short-circuit, logical, equality]
  - name: Bitwise and shift operators
    anchor: bitwise-and-shift-operators
    summary: Manipulate integer bits with AND, OR, XOR, complement, and signed or unsigned shifts.
    keywords: [bitwise, shift, mask, xor, unsigned]
  - name: Precedence and evaluation
    anchor: precedence-and-evaluation
    summary: Which operators bind first, left-to-right operand evaluation, and when to add parentheses.
    keywords: [precedence, associativity, evaluation order, parentheses]
---

## Arithmetic and assignment

```java
int a = 7, b = 3;
int sum = a + b;        // 10
int difference = a - b; // 4
int product = a * b;    // 21
int quotient = a / b;   // 2 — integer division truncates toward zero
int remainder = a % b;  // 1 — see Numbers & Math for negative values

int n = 5;
n += 2;  // n = 7; also -=, *=, /=, %=, &=, |=, ^=, <<=, >>=, >>>=

int x = 10;
int before = x++; // before = 10, then x = 11
int after = ++x;  // x = 12 first, then after = 12
```

Compound assignment includes an implicit cast that plain assignment does not:

```java
byte small = 1;
small += 1;          // compiles: equivalent to small = (byte) (small + 1)
// small = small + 1; // doesn't compile: small + 1 has type int
```

## Comparison and boolean operators

```java
int age = 21;
boolean exactly21 = age == 21; // true
boolean not18 = age != 18;     // true
boolean adult = age >= 18;     // true; also <, <=, >

boolean admitted = age >= 18 && hasTicket(); // hasTicket runs only if the left side is true
boolean free = age < 5 || hasVoucher();       // hasVoucher runs only if the left side is false
boolean denied = !admitted;
```

`&&` and `||` short-circuit; `&` and `|` with boolean operands always evaluate both sides. Use the
short-circuit forms for ordinary conditions. For references, `==` compares identity, not content;
use `equals` for value equality (see [Equality & Comparison](/java/equality-and-comparison)).

## Bitwise and shift operators

```java
int flags = 0b0101;
int masked = flags & 0b0001;  // 1 — AND: bits set in both
int enabled = flags | 0b0010; // 7 — OR: bits set in either
int toggled = flags ^ 0b0100; // 1 — XOR: bits set in exactly one
int inverted = ~flags;        // flips every bit

int left = 8 << 1;               // 16 — shift left, fills with zeroes
int signedRight = -8 >> 1;       // -4 — signed right shift, preserves the sign
int unsignedRight = -8 >>> 1;    // 2147483644 — unsigned right shift, fills with zeroes
```

Bitwise operators work on integral types (`byte`, `short`, `char`, `int`, `long`), after numeric
promotion. Prefer `Integer`/`Long` helpers such as `bitCount`, `rotateLeft`, and
`toUnsignedString` when they state the intent more clearly.

## Precedence and evaluation

Useful order from tighter to looser binding: postfix, unary, multiplication, addition, shifts,
relational/`instanceof`, equality, bitwise, `&&`, `||`, ternary, assignment. You rarely need to
memorize the entire table — parenthesize mixed operators when the grouping is not immediately clear.

```java
int result = 2 + 3 * 4;       // 14: multiplication first
int grouped = (2 + 3) * 4;    // 20
boolean ok = ready && (admin || owner);
```

Java evaluates operands left to right, but operator precedence controls grouping. Avoid expressions
that combine multiple increments or other side effects; split them into named statements.
