---
title: File I/O
lang: java
summary: Reading and writing files with java.nio.file.
order: 190
updated: 2026-08-15
entries:
  - name: Reading a file
    anchor: reading-a-file
    concept: file-read
    summary: Files.readString and Files.readAllLines for whole-file reads.
    keywords: [read, Files, Path, newBufferedReader, newInputStream]
  - name: Writing a file
    anchor: writing-a-file
    concept: file-write
    summary: Files.writeString and Files.write, with open options.
    keywords: [write, Files, append, newBufferedWriter, newOutputStream]
  - name: Path
    anchor: path
    summary: The type-safe, filesystem-agnostic way to reference a location.
    keywords: [Path, Paths, resolve, normalize, relativize, createDirectories, createFile,
      createTempFile, size, notExists, toFile, "File.toPath"]
  - name: Streaming large files
    anchor: streaming-large-files
    summary: Files.lines for line-by-line processing without loading everything into memory.
    keywords: [lines, stream, buffered]
  - name: Listing and walking a directory
    anchor: listing-and-walking-a-directory
    summary: Files.list for one directory level, Files.walk to recurse, plus copy/move/delete.
    keywords: [list, walk, copy, move, delete, directory, find]
---

## Reading a file

```java
String content = Files.readString(Path.of("data.txt"));       // whole file as one String
List<String> lines = Files.readAllLines(Path.of("data.txt"));  // one String per line
byte[] bytes = Files.readAllBytes(Path.of("image.png"));       // binary data

try (BufferedReader reader = Files.newBufferedReader(Path.of("data.txt"))) { // shorthand for the
    reader.readLine();                                                        // FileReader+BufferedReader
}                                                                               // chain from I/O Streams

try (InputStream in = Files.newInputStream(Path.of("image.png"))) { // a raw, unbuffered byte stream —
    in.read();                                                        // for streaming instead of a whole-file read
}
```

## Writing a file

```java
Files.writeString(Path.of("out.txt"), "hello world");

Files.writeString(
    Path.of("out.txt"),
    "appended line\n",
    StandardOpenOption.CREATE,
    StandardOpenOption.APPEND
);

Files.write(Path.of("out.bin"), byteArray);

try (BufferedWriter writer = Files.newBufferedWriter(Path.of("out.txt"))) { // shorthand for the
    writer.write("hello");                                                    // FileWriter+BufferedWriter chain
}

try (OutputStream out = Files.newOutputStream(Path.of("out.bin"))) { // a raw, unbuffered byte stream —
    out.write(new byte[]{1, 2, 3});                                    // for streaming instead of one big write
}
```

## Path

```java
Path p = Path.of("data", "input.txt");   // "data/input.txt", OS-appropriate separator
p.toAbsolutePath();
p.getFileName();        // "input.txt"
p.getParent();           // "data"

Path dir = Path.of("data");
dir.resolve("nested.txt"); // "data/nested.txt" — resolve() joins onto a directory, not a file

p.resolve("nested.txt");    // "data/input.txt/nested.txt" — nonsensical, because p is a FILE path;
                              // see the resolve() gotcha below

Files.exists(p);
Files.isDirectory(p);
Files.notExists(p);        // NOT the same as !Files.exists(p) — see the gotcha below

Path messy = Path.of("data/./nested/../input.txt");
messy.normalize();          // "data/input.txt" — collapses "." and ".." segments without touching the filesystem

Path base = Path.of("/home/ada/project");
Path target = Path.of("/home/ada/project/src/Main.java");
base.relativize(target);     // "src/Main.java" — the relative path FROM base TO target

Files.createDirectories(Path.of("data/nested")); // creates every missing parent directory too, no error if it
                                                     // already exists (unlike createDirectory, which is one level
                                                     // and DOES throw FileAlreadyExistsException)
Files.createFile(Path.of("data/new.txt"));          // creates an empty file, throws if it already exists
Path temp = Files.createTempFile("prefix", ".tmp");  // a unique file in the system temp directory

Files.size(p);              // file size in bytes

File legacy = p.toFile();       // Path -> the older java.io.File, for APIs that still expect it
Path fromLegacy = legacy.toPath(); // and back
```

:::gotcha
`Files.notExists(path)` is **not** simply the negation of `Files.exists(path)` — both can return
`false` at the same time, when the file's existence can't be determined at all (e.g. a permissions
error walking the path). Treat "unknown" as its own outcome rather than assuming
`!exists(p) == notExists(p)`.
:::

:::gotcha
`resolve()` joins its argument onto whatever `Path` you call it on — it doesn't know or care
whether that path currently points at a file or a directory. Calling it on a *file* path (`p` above,
`"data/input.txt"`) produces a nonsensical combined path; call it on the directory
(`p.getParent()`, or a `Path` you know is a directory) instead.
:::

## Streaming large files

```java
try (Stream<String> lines = Files.lines(Path.of("big.log"))) {
    long errorCount = lines.filter(l -> l.contains("ERROR")).count();
}
// try-with-resources matters here — Files.lines() opens a file handle that must be closed
```

## Listing and walking a directory

```java
try (Stream<Path> entries = Files.list(Path.of("data"))) {   // one level only, not recursive
    List<Path> files = entries.filter(Files::isRegularFile).toList();
}

try (Stream<Path> allFiles = Files.walk(Path.of("data"))) {  // recurses into every subdirectory
    allFiles.filter(p -> p.toString().endsWith(".txt")).forEach(System.out::println);
}

try (Stream<Path> shallow = Files.walk(Path.of("data"), 2)) { // recurses at most 2 levels deep, not unlimited
    shallow.forEach(System.out::println);
}

try (Stream<Path> matched = Files.find(Path.of("data"), Integer.MAX_VALUE,
        (path, attrs) -> path.toString().endsWith(".txt") && attrs.size() > 1024)) {
    // like walk() + filter(), but the BasicFileAttributes are already fetched for you — avoids a
    // separate Files.size()/isDirectory() call per path when the filter needs file metadata
    matched.forEach(System.out::println);
}

Files.copy(Path.of("a.txt"), Path.of("b.txt"), StandardCopyOption.REPLACE_EXISTING);
Files.move(Path.of("b.txt"), Path.of("archive/b.txt"));
Files.delete(Path.of("temp.txt"));           // throws NoSuchFileException if it doesn't exist
Files.deleteIfExists(Path.of("temp.txt"));   // no exception either way
```

:::gotcha
Both `Files.list` and `Files.walk` return a `Stream<Path>` backed by an **open directory handle**
that must be closed — always use try-with-resources (or call `.close()` explicitly), the same
requirement as `Files.lines`. Forgetting it leaks file descriptors, which is easy to miss in a short
script but shows up as "too many open files" under load.
:::