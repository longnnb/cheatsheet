---
title: Equality & Comparison
lang: java
summary: The equals/hashCode contract, and ordering objects with Comparable and Comparator.
order: 110
updated: 2026-08-15
entries:
  - name: The equals and hashCode contract
    anchor: the-equals-and-hashcode-contract
    summary: Override both together, or not at all — HashMap/HashSet depend on getting this right.
    keywords: [equals, hashCode, contract, Objects.equals]
  - name: Comparable
    anchor: comparable
    summary: A type's single, natural sort order, defined on the type itself.
    keywords: [Comparable, compareTo, natural order]
  - name: Comparator
    anchor: comparator
    summary: An external, swappable ordering — including multi-key sorts built by chaining.
    keywords: [Comparator, comparing, thenComparing, reversed, comparingInt, comparingLong,
      comparingDouble, naturalOrder, reverseOrder, nullsFirst, nullsLast]
---

## The equals and hashCode contract

```java
class Point {
    private final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;                 // fast path — same reference
        if (!(o instanceof Point p)) return false;    // also handles null (instanceof is false for null)
        return x == p.x && y == p.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y); // combines both fields into one hash — must match equals's fields
    }
}
```

The rule: **if two objects are `equals()`, they must return the same `hashCode()`.** The reverse
isn't required (unequal objects may collide on hash), but breaking the forward rule breaks every
hash-based collection.

```mermaid
flowchart LR
    A["map.get(key)"] --> B["hashCode() picks a bucket"]
    B --> C{"bucket has entries?"}
    C -- no --> D["not found"]
    C -- yes --> E["equals() checks each entry in that bucket"]
    E -- match --> F["found"]
    E -- no match --> D
```

`HashMap`/`HashSet` use `hashCode()` to jump straight to the right bucket, then `equals()` to find
the exact match inside it — if `hashCode()` isn't overridden to match `equals()`, an object can
land in the wrong bucket and `get()`/`contains()` will report "not found" even when an "equal"
element is sitting in the map.

:::tip
`record`s and `String` already implement both correctly. For a hand-written class, most IDEs
generate a correct pair automatically — always generate or write both together, never just one.
`Objects.equals(a, b)` (null-safe) and `Objects.hash(...)` are the standard building blocks.
:::

## Comparable

```java
record Employee(String name, double salary) implements Comparable<Employee> {
    @Override
    public int compareTo(Employee other) {
        return Double.compare(this.salary, other.salary); // ascending by salary — the ONE natural order
    }
}

List<Employee> employees = new ArrayList<>(List.of(/* ... */));
Collections.sort(employees);          // uses compareTo — works because Employee implements Comparable
```

`compareTo` returns negative/zero/positive for less-than/equal/greater-than — implement a type's
single, canonical ordering this way; use `Comparator` (below) for anything else.

## Comparator

```java
Comparator<Employee> bySalary = Comparator.comparing(Employee::salary);
Comparator<Employee> bySalaryDesc = bySalary.reversed();

Comparator<Employee> byNameThenSalary = Comparator
    .comparing(Employee::name)
    .thenComparing(Employee::salary); // tiebreaker when names are equal

employees.sort(byNameThenSalary);
employees.stream().sorted(bySalaryDesc).toList();

// nullsFirst/nullsLast guard against a null EMPLOYEE reference in the list being sorted — not
// a null name field — sorting that null to one end instead of comparing into it and throwing
Comparator<Employee> nullsSafe = Comparator.nullsFirst(Comparator.comparing(Employee::name));
Comparator<Employee> nullsToEnd = Comparator.nullsLast(Comparator.comparing(Employee::name));

Comparator<Employee> bySalaryFast = Comparator.comparingDouble(Employee::salary); // no boxing to Double
Comparator<String> byLength = Comparator.comparingInt(String::length);            // int key, no boxing to Integer

Comparator<String> natural = Comparator.naturalOrder();   // same order as Comparable.compareTo
Comparator<String> reverse = Comparator.reverseOrder();     // the reverse of naturalOrder()

Comparator<Employee> byNameThenSalaryDesc = Comparator
    .comparing(Employee::name)
    .thenComparing(Employee::salary, Comparator.reverseOrder()); // two-arg form: tiebreaker with its OWN comparator
```

Unlike `Comparable`, a type can have any number of `Comparator`s — pass the one you need to
`sort()`/`sorted()` without touching the class itself. `.comparing()` accepts a key-extractor
method reference; `.thenComparing()` chains a tiebreaker; `.reversed()` flips the order.
`Comparator.comparing(Employee::salary)` above quietly boxes every `double` it compares — prefer
`comparingInt`/`comparingLong`/`comparingDouble` when the key extractor returns a primitive, the
same avoid-boxing motivation as `IntStream` and the primitive functional interfaces (see
[Lambdas & Functional Interfaces](/java/lambdas#built-in-functional-interfaces)). A type's
`compareTo` should stay consistent with its `equals` (see
[Comparable](#comparable)) — `TreeMap`/`TreeSet` (see
[Collections](/java/collections#treemap-and-treeset)) order by `compareTo` alone and silently treat
two "equal by comparison" keys as the same entry even when `equals` disagrees.

:::gotcha
`.reversed()` flips the **entire chain built so far**, not just the comparator it's called on last —
`Comparator.comparing(Employee::name).thenComparing(Employee::salary).reversed()` reverses both keys
together (name descending, then salary descending within a name), not just salary. To reverse only
one key in a multi-key sort, reverse that individual comparator before chaining it in, e.g.
`.thenComparing(Comparator.comparing(Employee::salary).reversed())`.
:::
