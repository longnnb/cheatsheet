---
title: Strings
lang: java
summary: Construction, formatting, common operations, StringBuilder.
order: 30
updated: 2026-08-15
entries:
  - name: String.format and formatted
    anchor: stringformat-and-formatted
    concept: string-formatting
    summary: printf-style formatted strings, as a static call or an instance method.
    keywords: [format, printf, sprintf, formatted]
  - name: StringBuilder
    anchor: stringbuilder
    summary: Mutable string buffer for efficient concatenation in loops.
    keywords: [buffer, concat, mutable, insert, reverse, deleteCharAt, setLength, StringBuffer]
  - name: Comparing strings
    anchor: comparing-strings
    summary: '== compares references; equals() compares content; compareTo() orders them.'
    keywords: [equality, compare, reference, compareTo, equalsIgnoreCase]
  - name: Common methods
    anchor: common-methods
    summary: substring, split, trim, replace, contains, indexOf, repeat.
    keywords: [substring, split, trim, join, repeat, charAt, length, startsWith, endsWith,
      lastIndexOf, toCharArray, chars, valueOf, lines, isEmpty, isBlank, compareToIgnoreCase]
  - name: Text blocks
    anchor: text-blocks
    summary: 'Multi-line string literals (Java 15+), delimited by """.'
    keywords: [multiline, heredoc, triple quote]
---

## String.format and formatted

```java
String s = String.format("%s is %d years old", "Ada", 36);
String padded = String.format("%5d", 42);   // "   42"
String hex = String.format("%08x", 255);    // "000000ff"

// formatted() is the same thing as an instance method — often reads better at the end of a
// text block or a long literal, since the template comes first
String s2 = "%s is %d years old".formatted("Ada", 36);
```

Common specifiers: `%s` string, `%d` int, `%f` floating-point (6 decimal places by default), `%b`
boolean, `%n` platform newline.

## StringBuilder

Avoid `+` concatenation inside loops — each `+` allocates a new `String`.

```java
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 5; i++) {
    sb.append(i).append(",");
}
String result = sb.toString();

sb.insert(0, "start:");        // insert at an index — shifts everything after it
sb.deleteCharAt(0);             // removes one character at an index
sb.reverse();                   // reverses the buffer in place
sb.setLength(0);                 // clears the buffer without allocating a new one
sb.length();                     // current character count, like String.length()
sb.charAt(0);                    // read a single character, like String.charAt()
```

`StringBuffer` is the same API, predating `StringBuilder` — every method is `synchronized`, which
only matters if the buffer is shared across threads and costs performance the rest of the time.
Prefer `StringBuilder` unless you specifically need that thread safety.

## Comparing strings

`String` is a reference type. `==` compares identity, `.equals()` compares character content.

```java
String a = new String("hi");
String b = new String("hi");
boolean identity = (a == b);       // false — different objects, even though the content matches
boolean content = a.equals(b);     // true — same content
boolean literals = ("hi" == "hi"); // true — string literals are interned, so both point at one object

String c = "h";
String runtime = c + "i";
boolean runtimeInterned = (runtime == "hi"); // false — built at runtime, NOT automatically interned

"hello".equalsIgnoreCase("HELLO"); // true
"apple".compareTo("banana");        // negative — "apple" sorts before "banana"
```

:::gotcha
Only compile-time constant strings are interned automatically. A string built at runtime via
concatenation, `substring()`, `StringBuilder.toString()`, etc. is a distinct object even if its
content matches an interned literal — `==` will say `false`. Always use `.equals()` to compare
string *content*; reserve `==` for the rare case where you specifically need identity.
:::

## Common methods

```java
String s = "  Hello, World  ";
s.trim();                        // "Hello, World" — trims ASCII whitespace only
s.strip();                       // "Hello, World" — Unicode-aware, preferred over trim()
s.toLowerCase();                 // "  hello, world  "
s.contains("World");             // true
s.indexOf("World");              // 9
s.lastIndexOf("l");              // 12 — last occurrence instead of first
s.replace("World", "Java");      // "  Hello, Java  "
s.trim().split(",\\s*");         // ["Hello", "World"]
"a,b,,c".split(",");             // ["a", "b", "", "c"] — INNER empties are always kept
"a,b,,".split(",");              // ["a", "b"] — trailing empties are dropped by default
"a,b,,".split(",", -1);          // ["a", "b", "", ""] — limit -1 keeps trailing empties too
String.join("-", "a", "b", "c"); // "a-b-c"
s.isBlank();                     // false — only true if every character is whitespace
"".isEmpty();                    // true — length is 0, distinct from isBlank's "whitespace only"
"ab".repeat(3);                  // "ababab"

String name = "Ada Lovelace";
name.length();                   // 12
name.charAt(0);                  // 'A'
name.substring(4);                // "Lovelace" — from index 4 to the end
name.substring(0, 3);             // "Ada" — end index is exclusive
name.startsWith("Ada");           // true
name.endsWith("lace");            // true
name.toCharArray();                // char['A', 'd', 'a', ' ', ...]
name.chars().filter(c -> c == 'a').count(); // 2 — an IntStream of UTF-16 code UNITS, not code points
                                              // (use codePoints() instead for full Unicode characters
                                              // outside the Basic Multilingual Plane)

String.valueOf(42);               // "42" — any type to String, including null-safe for Object
"line1\nline2".lines().count();   // 2 — splits on line terminators into a Stream<String>
"apple".compareToIgnoreCase("APPLE"); // 0 — like compareTo, but case-insensitive
```

`replace(CharSequence, CharSequence)` performs a **literal** replacement. In contrast, `split`,
`matches`, `replaceAll`, and `replaceFirst` take a regular expression — see
[Regex](/java/regex) for pattern syntax, groups, escaping, and the `Pattern`/`Matcher` API.

## Text blocks

```java
String json = """
    {
      "name": "Ada",
      "lang": "Java"
    }
    """;

String noTrailingNewline = """
    one line, no trailing newline""";

String continued = """
    this is one long line \
    that wraps in the source \
    but not in the resulting string""";
```

The common leading whitespace stripped from every line is the *minimum* indentation found across all
non-blank content lines and the closing `"""` line together — so indenting the closing delimiter less
than the content (or not at all) is what keeps that content indented in the result. `"` doesn't need
escaping inside a text block, and a trailing `\` before the closing newline suppresses that newline in
the resulting string, which is how the wrapped example above stays a single line.
