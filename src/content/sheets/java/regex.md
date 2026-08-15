---
title: Regex
lang: java
summary: Pattern and Matcher, groups, character classes, flags, and the String-level regex shortcuts.
order: 35
updated: 2026-08-15
entries:
  - name: Pattern and Matcher basics
    anchor: pattern-and-matcher-basics
    summary: Compile a pattern once, then match, find, or check a look-ahead with it.
    keywords: [Pattern, Matcher, compile, find, matches, lookingAt]
  - name: Groups and capturing
    anchor: groups-and-capturing
    summary: Pull substrings out of a match with numbered or named capture groups.
    keywords: [group, named group, groupCount, start, end]
  - name: String-level shortcuts
    anchor: string-level-shortcuts
    summary: matches, replaceAll, replaceFirst, and split — regex without touching Pattern directly.
    keywords: [matches, replaceAll, replaceFirst, split, quote, quoteReplacement]
  - name: Character classes and quantifiers
    anchor: character-classes-and-quantifiers
    summary: The building blocks of a pattern, and greedy vs lazy vs possessive matching.
    keywords: [character class, quantifier, greedy, lazy, possessive]
  - name: Flags
    anchor: flags
    summary: Case-insensitive, multiline, and dot-matches-all matching, as constants or inline.
    keywords: [CASE_INSENSITIVE, MULTILINE, DOTALL, inline flag]
  - name: Streaming matches
    anchor: streaming-matches
    summary: Pull every match out of a string as a Stream instead of a manual find() loop.
    keywords: [results, splitAsStream, Stream]
---

## Pattern and Matcher basics

```java
Pattern pattern = Pattern.compile("\\d+");   // one or more digits — see the escaping gotcha below
Matcher matcher = pattern.matcher("Order 42, item 7");

matcher.find();       // true — advances to the next match, searches ANYWHERE in the input
matcher.group();      // "42" — the text of the match just found
matcher.find();       // true — advances again
matcher.group();      // "7"
matcher.find();       // false — no more matches

Pattern digits = Pattern.compile("\\d+");
digits.matcher("42").matches();     // true — matches() requires the ENTIRE input to match
digits.matcher("42!").matches();    // false — the trailing "!" isn't part of the pattern

digits.matcher("42abc").lookingAt(); // true — like matches(), but only anchors the START, not the end
```

:::gotcha
`matches()` requires the pattern to match the **entire** input string, while `find()` (and
`lookingAt()`, anchored only at the start) succeeds on any match **anywhere** inside it. Reaching
for `matches()` when you meant `find()` is the single most common Java regex mistake — a pattern
that works perfectly with `find()` often silently returns `false` from `matches()` the moment the
input has anything extra before or after the part you meant to match.
:::

## Groups and capturing

Parentheses in a pattern create a **capture group** — a sub-match you can pull out individually.

```java
Pattern pattern = Pattern.compile("(\\d{4})-(\\d{2})-(\\d{2})"); // a date like 2026-08-15
Matcher matcher = pattern.matcher("Created 2026-08-15");

if (matcher.find()) {
    matcher.group();     // "2026-08-15" — group(0) is always the whole match
    matcher.group(1);    // "2026" — groups are numbered by their opening parenthesis, left to right
    matcher.group(2);    // "08"
    matcher.groupCount(); // 3 — doesn't count group(0)
    matcher.start();      // 8 — index where the whole match begins in the input
    matcher.end();         // 18 — index just past the whole match
}

Pattern named = Pattern.compile("(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})");
Matcher m2 = named.matcher("2026-08-15");
if (m2.matches()) {
    m2.group("year");   // "2026" — named groups read better than a numbered index at the call site
}
```

Named groups (`(?<name>...)`) are purely a readability improvement over numbered ones — both are
captured the same way, but a name survives someone reordering the parentheses later, where a numeric
index silently shifts.

## String-level shortcuts

For a one-off check, `String` itself exposes the common regex operations without ever touching
`Pattern`/`Matcher` directly — each one compiles the pattern internally on every call.

```java
"42".matches("\\d+");                        // true — same anchoring rule as Matcher.matches()
"a1b2c3".replaceAll("\\d", "#");              // "a#b#c#" — every match replaced
"a1b2c3".replaceFirst("\\d", "#");            // "a#b2c3" — only the first match
"one, two,three".split(",\\s*");               // ["one", "two", "three"]

String literal = "3.14 (pi)";
Pattern.quote(literal);                          // "\Q3.14 (pi)\E" — treat the whole string as literal text,
                                                    // not a pattern, when building a regex from user input
Matcher.quoteReplacement("$100");                 // escapes $ and \ so a replacement string with them
                                                    // isn't misread as a group reference
```

:::tip
For anything used more than once — inside a loop, or called repeatedly — compile a `Pattern` once
into a `static final` field instead of calling `String.matches`/`replaceAll` repeatedly: each of
those String-level calls recompiles the pattern from scratch every time. `Pattern` itself is
immutable and safe to share this way, but `Matcher` is **not** thread-safe — call `pattern.matcher(s)`
to get a fresh `Matcher` for each use (or `reset()` an existing one within a single thread), rather
than sharing one `Matcher` instance across calls or threads.
:::

## Character classes and quantifiers

| Syntax | Meaning |
|---|---|
| `.` | any character except a line terminator (unless `DOTALL`) |
| `\d` / `\D` | digit / non-digit |
| `\w` / `\W` | word character (`[a-zA-Z0-9_]`) / non-word |
| `\s` / `\S` | whitespace / non-whitespace |
| `[abc]` | any one of `a`, `b`, `c` |
| `[^abc]` | any character except `a`, `b`, `c` |
| `^` / `$` | start / end of the input (or of a line, with `MULTILINE`) |
| `\b` | a word boundary |
| `*` / `+` / `?` | zero-or-more / one-or-more / zero-or-one |
| `{n}` / `{n,}` / `{n,m}` | exactly n / n-or-more / between n and m |

```java
"aaa".matches("a*");   // true — greedy: tries to match as much as possible, backtracking if needed
"aaa".matches("a*?");   // true — lazy: tries to match as little as possible first (same result here,
                          // the difference shows up when there's more pattern AFTER the quantifier)

Matcher greedy = Pattern.compile("<.+>").matcher("<a><b>");
greedy.find();
greedy.group();          // "<a><b>" — greedy matches the WHOLE span

Matcher lazy = Pattern.compile("<.+?>").matcher("<a><b>");
lazy.find();
lazy.group();             // "<a>" — lazy stops at the first ">"

Pattern.compile("a++").matcher("aaa"); // possessive — like greedy, but never backtracks even if the
                                          // overall match then fails; used to avoid catastrophic backtracking
```

:::gotcha
Nested, ambiguous quantifiers like `(a+)+` can take **exponential** time to fail against a
non-matching input (catastrophic backtracking) — a pattern that returns instantly on valid input can
hang the thread for minutes on a hostile or malformed one. Avoid nested repetition where the inner
and outer groups can match overlapping text; possessive quantifiers (`a++`) or an
atomic group avoid the backtracking that causes it.
:::

## Flags

```java
Pattern.compile("hello", Pattern.CASE_INSENSITIVE).matcher("HELLO").matches(); // true

Pattern.compile("^b", Pattern.MULTILINE).matcher("a\nb").find(); // true — ^ matches after EVERY
                                                                    // newline, not just the string start

Pattern.compile("a.b", Pattern.DOTALL).matcher("a\nb").matches(); // true — . now matches newlines too

Pattern.compile("(?i)hello").matcher("HELLO").matches(); // true — inline flag, scoped from that point on
```

Flags can be combined with `|` (`Pattern.CASE_INSENSITIVE | Pattern.MULTILINE`) when compiling, or
set inline inside the pattern text itself with `(?i)`, `(?m)`, `(?s)` — useful when the pattern
string is being built dynamically and passing a separate flags argument isn't convenient.

## Streaming matches

```java
Pattern digits = Pattern.compile("\\d+");
List<String> allMatches = digits.matcher("a1 b22 c333")
    .results()                                    // Java 9+ — Stream<MatchResult>, no manual find() loop
    .map(MatchResult::group)
    .toList();                                      // ["1", "22", "333"]

Pattern.compile(",\\s*").splitAsStream("a, b,c") // same result as String.split, but as a lazy Stream
    .map(String::trim)
    .toList();
```

`Matcher.results()` replaces the old `while (matcher.find()) { ... }` loop with a standard stream
pipeline — reach for it any time the next step after collecting matches is itself a stream operation
(`map`, `filter`, `collect`).
