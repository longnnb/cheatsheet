---
title: I/O Streams
lang: java
summary: java.io's byte and character streams — InputStream/OutputStream, Reader/Writer, buffering, and console I/O.
order: 195
updated: 2026-08-15
hierarchies: [ioInput, ioOutput]
entries:
  - name: Byte streams
    anchor: byte-streams
    summary: InputStream and OutputStream — the raw, unbuffered byte-at-a-time API everything else builds on.
    keywords: [InputStream, OutputStream, FileInputStream, FileOutputStream, transferTo,
      ByteArrayInputStream, ByteArrayOutputStream, DataInputStream, DataOutputStream]
  - name: Character streams
    anchor: character-streams
    summary: Reader and Writer decode/encode text, with InputStreamReader/OutputStreamWriter as the bytes-to-chars bridge.
    keywords: [Reader, Writer, InputStreamReader, OutputStreamWriter, charset]
  - name: Buffering
    anchor: buffering
    summary: Wrap a raw stream to batch reads/writes instead of hitting the OS on every single byte or char.
    keywords: [BufferedInputStream, BufferedOutputStream, BufferedReader, BufferedWriter, readLine]
  - name: Wrapping and chaining streams
    anchor: wrapping-and-chaining-streams
    summary: java.io's core idiom — every stream constructor takes another stream, building a pipeline by nesting.
    keywords: [decorator, chain, constructor, layering]
  - name: Object serialization
    anchor: object-serialization
    summary: Legacy Java-only serialization, compatibility rules, and why to avoid it for new formats.
    keywords: [Serializable, ObjectOutputStream, ObjectInputStream, serialVersionUID, transient]
  - name: Console input and output
    anchor: console-input-and-output
    summary: Reading System.in with Scanner or BufferedReader, and writing with System.out/PrintWriter.
    keywords: [System.in, System.out, Scanner, PrintWriter, PrintStream, System.err]
---

## Byte streams

`InputStream`/`OutputStream` are the abstract base classes for raw, unbuffered binary I/O — every
other `java.io` stream type either extends one of these directly or wraps one.

```java
try (InputStream in = new FileInputStream("image.png")) {
    int oneByte = in.read();              // one byte (0-255), or -1 at end of stream
    byte[] chunk = new byte[1024];
    int n = in.read(chunk);                // fills as much of chunk as available, returns count read (or -1)
}

try (OutputStream out = new FileOutputStream("out.bin")) {
    out.write(65);                          // writes a single byte
    out.write(new byte[]{1, 2, 3});          // writes a byte array
}

try (InputStream in = new FileInputStream("a.bin"); OutputStream out = new FileOutputStream("b.bin")) {
    in.transferTo(out); // Java 9+ — copies everything from in to out without a manual read/write loop
}

ByteArrayOutputStream buffer = new ByteArrayOutputStream(); // an in-memory sink — no file or socket involved
buffer.write(new byte[]{1, 2, 3});
byte[] collected = buffer.toByteArray();                      // read out everything written so far

try (InputStream in = new ByteArrayInputStream(collected)) { // read back from an in-memory byte[] as a stream
    in.read();
}

try (DataOutputStream out = new DataOutputStream(new FileOutputStream("data.bin"))) {
    out.writeInt(42);       // writes primitives in a fixed, portable binary encoding
    out.writeUTF("hello");   // length-prefixed UTF-8 string
}
try (DataInputStream in = new DataInputStream(new FileInputStream("data.bin"))) {
    int n = in.readInt();     // must read back in the SAME order they were written
    String s = in.readUTF();
}
```

`ByteArrayInputStream`/`ByteArrayOutputStream` are useful whenever an API insists on a `Stream`
but the actual data already lives in memory (testing a method that only accepts an `InputStream`,
building up bytes before writing them somewhere in one shot). `DataInputStream`/`DataOutputStream`
wrap another stream to add typed primitive read/write methods — the binary equivalent of
`ObjectOutputStream` below, but for individual primitives instead of whole objects.

For whole-file reads/writes, `java.nio.file.Files.readAllBytes`/`writeString` (see
[File I/O](/java/file-io)) are usually shorter — reach for raw `InputStream`/`OutputStream`
directly when you need to *stream* data (network sockets, large files, piping between processes)
without loading it all into memory at once.

## Character streams

`Reader`/`Writer` are the text equivalents of `InputStream`/`OutputStream` — they work in `char`s,
not bytes, and every conversion between the two goes through an explicit or implicit character
encoding.

```java
try (Reader r = new InputStreamReader(new FileInputStream("data.txt"), StandardCharsets.UTF_8)) {
    int c = r.read();                       // one char (as an int), or -1 at end of stream
}

try (Writer w = new OutputStreamWriter(new FileOutputStream("out.txt"), StandardCharsets.UTF_8)) {
    w.write("hello world");
}
```

`InputStreamReader`/`OutputStreamWriter` are the bridge between the byte world and the char
world — every `Reader` that ultimately reads from a file or socket is really an `InputStreamReader`
wrapping a byte stream underneath. Always pass the `Charset` explicitly (`StandardCharsets.UTF_8`);
the no-charset constructors silently fall back to the JVM's platform default, which differs across
machines.

```java
Reader r2 = new FileReader("data.txt", StandardCharsets.UTF_8);  // shorthand for FileInputStream + InputStreamReader
Writer w2 = new FileWriter("out.txt", StandardCharsets.UTF_8);
```

`FileReader`/`FileWriter` are convenience subclasses that skip writing out the
`FileInputStream`/`FileOutputStream` wrapping yourself — but their original no-`Charset`
constructors have the exact same platform-default trap as a bare `InputStreamReader`. Java 11 added
the `Charset`-taking overloads used above; on anything older than 11, `FileReader`/`FileWriter`
can't specify an encoding at all, which is the main reason to reach for `InputStreamReader`/
`OutputStreamWriter` directly instead.

## Buffering

```java
try (BufferedReader br = new BufferedReader(new FileReader("data.txt", StandardCharsets.UTF_8))) {
    String line;
    while ((line = br.readLine()) != null) { // readLine() only exists on BufferedReader, not plain Reader
        System.out.println(line);
    }
}

try (BufferedWriter bw = new BufferedWriter(new FileWriter("out.txt", StandardCharsets.UTF_8))) {
    bw.write("line one");
    bw.newLine();          // platform-appropriate line separator, unlike a literal "\n"
}
```

:::gotcha
An unbuffered stream does a system call (or an encoding pass, for `Reader`/`Writer`) on **every
single** `read()`/`write()` call — reading a file one byte at a time via a raw `FileInputStream` is
dramatically slower than the same loop wrapped in a `BufferedInputStream`, which batches many bytes
per underlying read. Always wrap a raw file/socket stream in the matching `Buffered*` type before
looping over individual bytes/chars/lines; `Files.readString`/`Files.lines` (see
[File I/O](/java/file-io)) already do this internally, so it only matters when constructing streams
by hand.
:::

## Wrapping and chaining streams

Every `java.io` stream constructor takes another stream (or a raw source like a file or `byte[]`),
so functionality is composed by **nesting constructors**, not by calling methods on one object:

```java
try (BufferedReader br = new BufferedReader(          // adds readLine() + buffering
        new InputStreamReader(                          // decodes bytes -> chars
            new FileInputStream("data.txt"),              // raw byte source
            StandardCharsets.UTF_8))) {
    br.lines().forEach(System.out::println);           // BufferedReader also exposes a Stream<String>
}
```

Each layer only adds its own behavior and delegates everything else to the stream it wraps — this
is why `Files.newBufferedReader(path)` (see [File I/O](/java/file-io)) exists: it's shorthand for
exactly the three-constructor chain above, and `new BufferedReader(new FileReader("data.txt", StandardCharsets.UTF_8))`
collapses the inner two layers into one, using the convenience class from
[Character streams](#character-streams). Streams close in the order you'd expect from
try-with-resources regardless of how many are nested — see
[try-with-resources](/java/exceptions#try-with-resources) for the general multi-resource
closing/suppressed-exception rules, which apply here unchanged.

## Object serialization

`ObjectOutputStream`/`ObjectInputStream` wrap another stream (following the same nesting idiom as
above) to write/read an entire object graph as bytes, provided every class in that graph implements
the marker interface `Serializable`.

```java
class User implements Serializable {
    private static final long serialVersionUID = 1L; // pins the format version — see the gotcha below

    private final String name;
    private transient String sessionToken; // transient fields are SKIPPED entirely by serialization

    User(String name, String sessionToken) {
        this.name = name;
        this.sessionToken = sessionToken;
    }

    String sessionToken() { return sessionToken; }
}

try (ObjectOutputStream out = new ObjectOutputStream(new FileOutputStream("user.ser"))) {
    out.writeObject(new User("Ada", "secret-token"));
}

try (ObjectInputStream in = new ObjectInputStream(new FileInputStream("user.ser"))) {
    User loaded = (User) in.readObject(); // readObject() returns Object; cast to the real type — and
                                             // declares checked ClassNotFoundException on top of IOException
    System.out.println(loaded.sessionToken()); // null — transient fields never round-trip, by design
}
```

`serialVersionUID` is an explicit version stamp for the serialized format — omitting it lets the JVM
compute one from the class's current shape, which then silently changes (breaking deserialization of
already-serialized data) the moment a field is added, removed, or reordered. Declare it explicitly
once a class is ever actually serialized anywhere persistent.

:::gotcha
**Never call `readObject()` on data from an untrusted source.** Deserialization reconstructs
arbitrary object graphs *without* running the class's normal constructor or any setters — it builds
objects directly from the byte stream and relies on side effects that fire during that reconstruction
(`readObject`/`readResolve` methods, `hashCode()`/`equals()` running as objects are reinserted into
a `HashMap`, ...) to do its work. Chaining those side effects across classes already present on the
classpath is exactly what a deserialization gadget chain exploits, and has been the root cause of
numerous remote-code-execution vulnerabilities in the Java ecosystem. Native Java serialization is
also a legacy, Java-only
format — prefer JSON (see [JSON with Jackson](/java/json-with-jackson)) or another explicit,
schema-checked format for anything crossing a trust boundary or for any new persistent/network
protocol — reserve `ObjectOutputStream` for genuinely trusted, same-application data (e.g. a local
cache file only your own process writes), and treat this section as maintenance knowledge for
existing code.
:::

## Console input and output

```java
Scanner scanner = new Scanner(System.in);
String line = scanner.nextLine();
int number = scanner.nextInt();             // throws InputMismatchException on non-numeric input

BufferedReader stdin = new BufferedReader(new InputStreamReader(System.in));
String rawLine = stdin.readLine();          // simpler line-at-a-time reading, no type-parsing helpers

System.out.println("hello");                // System.out is a PrintStream — never throws checked IOException
System.err.println("something went wrong"); // a separate PrintStream for errors/diagnostics, unbuffered by
                                                // default so messages appear immediately, even if out is redirected
PrintWriter pw = new PrintWriter(System.out, true); // autoFlush=true — flushes after every println
pw.printf("%s is %d%n", "Ada", 36);
```

`Scanner` is convenient for parsing typed tokens (`nextInt`, `nextDouble`) but is noticeably slower
than `BufferedReader` for large input; prefer `BufferedReader.readLine()` plus manual parsing
(`Integer.parseInt`, etc.) when reading a lot of data, such as in a competitive-programming or
log-processing context.

:::gotcha
Don't wrap `System.in`/`System.out` in a try-with-resources block — closing them closes the
process's standard streams for good, and a second attempt to read/write later in the same program
will fail. Let the JVM close them on exit instead.
:::
