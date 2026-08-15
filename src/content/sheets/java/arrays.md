---
title: Arrays
lang: java
summary: Fixed-size, indexed storage — declaration, the Arrays utility class, and converting to/from List.
order: 40
updated: 2026-08-15
entries:
  - name: Declaring and initializing
    anchor: declaring-and-initializing
    summary: Fixed length, set at creation — arrays can't grow or shrink.
    keywords: [array, new, length, initializer]
  - name: Arrays utility class
    anchor: arrays-utility-class
    summary: 'Static helpers: sort, binarySearch, fill, equals, toString.'
    keywords: [Arrays, sort, toString, equals, fill, copyOf, copyOfRange, arraycopy, setAll,
      hashCode, deepEquals]
  - name: Multi-dimensional arrays
    anchor: multi-dimensional-arrays
    summary: An array of arrays — rows can even have different lengths.
    keywords: [2D, matrix, jagged, clone, shallow copy]
  - name: Converting between arrays and List
    anchor: converting-between-arrays-and-list
    summary: Arrays.asList's fixed-size view vs a real, growable List copy.
    keywords: [asList, toArray, stream]
---

## Declaring and initializing

```java
int[] nums = new int[5];             // fixed length 5, elements default to 0
int[] literal = {1, 2, 3, 4, 5};      // length inferred from the initializer
int[] alsoLiteral = new int[]{1, 2, 3}; // same thing, explicit form (needed outside a declaration)

nums[0] = 10;
int length = nums.length;             // 5 — a field, not a method (no parens, unlike List.size())

String[] names = new String[3];       // elements default to null, not ""
```

:::gotcha
An array's length is fixed forever at creation — there's no `add()`/`remove()`. Needing to grow or
shrink is exactly the signal to reach for `ArrayList` instead (see
[Collections](/java/collections#arraylist)); arrays are the right choice mainly for a known,
fixed-size block of primitives where boxing overhead matters.
:::

## Arrays utility class

```java
int[] nums = {5, 3, 1, 4, 2};

Arrays.sort(nums);                     // sorts in place: [1, 2, 3, 4, 5]
Arrays.binarySearch(nums, 3);          // 2 — index of 3 (array must already be sorted)
Arrays.fill(nums, 0);                  // every element becomes 0
Arrays.toString(nums);                 // "[0, 0, 0, 0, 0]" — for printing/debugging

int[] a = {1, 2, 3};
int[] b = {1, 2, 3};
boolean same = Arrays.equals(a, b);    // true — element-by-element; a == b would be false

int[] extended = Arrays.copyOf(a, 5);         // [1, 2, 3, 0, 0] — new array, extra slots default-filled
int[] slice = Arrays.copyOfRange(a, 1, 3);     // [2, 3] — end index exclusive, like String.substring

int[] dest = new int[5];
System.arraycopy(a, 0, dest, 1, 3); // copy 3 elements from a[0] into dest starting at index 1 — the
                                       // lower-level primitive both copyOf methods are built on

int[] toSort = {5, 3, 1, 4, 2};
Arrays.sort(toSort, 1, 4);            // sorts only indices [1, 4) in place, leaves the rest untouched

String[] names = {"Charlie", "Alice", "Bob"};
Arrays.sort(names, Comparator.reverseOrder()); // object arrays accept a Comparator; primitive arrays can't

int[] filled = new int[5];
Arrays.setAll(filled, i -> i * i); // [0, 1, 4, 9, 16] — fills each slot from its index, no manual loop

Arrays.hashCode(a);                  // combines every element into one hash — pairs with Arrays.equals
Arrays.deepEquals(new int[][]{{1, 2}}, new int[][]{{1, 2}}); // true — recurses into nested arrays,
                                                                 // unlike plain Arrays.equals
```

:::gotcha
`System.out.println(nums)` on an array prints something like `[I@1b6d3586` — the type + a hash
code, not the contents, because arrays don't override `toString()`. Always use
`Arrays.toString(nums)` (or `Arrays.deepToString` for nested arrays) to actually see the elements.
:::

## Multi-dimensional arrays

```java
int[][] grid = new int[3][3];          // 3x3, all zeros
grid[1][2] = 5;

int[][] literal = {
    {1, 2, 3},
    {4, 5, 6}
};

int[][] jagged = new int[3][];          // rows declared separately — lengths can differ
jagged[0] = new int[]{1};
jagged[1] = new int[]{1, 2, 3};

Arrays.deepToString(literal);            // "[[1, 2, 3], [4, 5, 6]]" — toString() doesn't recurse
```

A Java "2D array" is really an array of array references, not one contiguous block — that's what
makes jagged (uneven row length) arrays possible.

```java
int[] row = {1, 2, 3};
int[] rowCopy = row.clone(); // a real, independent copy for a 1D array of primitives
rowCopy[0] = 99;
System.out.println(row[0]); // 1 — unaffected, rowCopy is a separate array

int[][] grid = {{1, 2}, {3, 4}};
int[][] gridCopy = grid.clone(); // shallow — copies the OUTER array only
gridCopy[0][0] = 99;
System.out.println(grid[0][0]); // 99 — both grids still share the same inner int[] row objects
```

:::gotcha
`array.clone()` on a multi-dimensional array only copies the **outer** array — the inner row arrays
are still shared references, so mutating a row through the clone mutates the original too. This is
the array equivalent of a record's shallow-immutability gotcha (see
[Records, Sealed Types & Pattern Matching](/java/records-sealed#record)). For a true independent
copy of a 2D array, clone each row individually (or use `Arrays.stream(grid).map(int[]::clone).toArray(int[][]::new)`).
:::

## Converting between arrays and List

```java
Integer[] boxed = {1, 2, 3};

List<Integer> fixedSizeView = Arrays.asList(boxed); // backed by the array itself — a VIEW, not a copy
List<Integer> growable = new ArrayList<>(Arrays.asList(boxed)); // wrap it to get a real, resizable List

List<Integer> list = List.of(1, 2, 3);
Integer[] back = list.toArray(new Integer[0]); // List -> array

int[] primitives = {1, 2, 3};
int[] doubled = Arrays.stream(primitives).map(n -> n * 2).toArray(); // via IntStream

List<int[]> oneArray = Arrays.asList(primitives); // NOT List<Integer>: primitive arrays can't be boxed this way
Integer[] concise = list.toArray(Integer[]::new); // Java 11+ generator form, avoids a dummy zero-length array
```

:::gotcha
`Arrays.asList(array)` returns a **fixed-size list backed by the array** — `set()` writes through
to the array (and vice versa), but `add()`/`remove()` throw `UnsupportedOperationException`. It
looks like a normal mutable `List` and mostly behaves like one, right up until the first `add()`
call fails at runtime. Wrap it in `new ArrayList<>(...)` if you need a real growable list.
:::

Arrays are covariant, so `Number[] values = new Integer[2]` compiles, but storing a `Double` through
`values` throws `ArrayStoreException` at runtime. Generics deliberately avoid this hole:
`List<Integer>` is not a `List<Number>` (see [Generics](/java/generics#invariance)).
