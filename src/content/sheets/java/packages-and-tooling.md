---
title: Packages & Tooling
lang: java
summary: Packages, the entry point, JDK command-line tools, and the Maven/Gradle project layouts everything else assumes.
order: 220
updated: 2026-08-15
entries:
  - name: Packages and imports
    anchor: packages-and-imports
    summary: Namespacing classes, and the directory structure the compiler expects them in.
    keywords: [package, import, namespace, static import, wildcard import]
  - name: The main method
    anchor: the-main-method
    summary: The entry point signature the JVM looks for, and single-file source launch.
    keywords: [main, entry point, args, System.exit]
  - name: Compact source files and instance main methods
    anchor: compact-source-files-and-instance-main-methods
    since: 25
    summary: An implicit class and an instance main method for small programs and scripts.
    keywords: [compact source files, instance main, "IO.println", "JEP 512", "java.lang.IO"]
  - name: Installing and switching JDKs
    anchor: installing-and-switching-jdks
    summary: JAVA_HOME, distributions, and per-project version management.
    keywords: [JAVA_HOME, Temurin, Corretto, Zulu, SDKMAN, jenv, toolchain]
  - name: Compiling with javac
    anchor: compiling-with-javac
    summary: The javac flags used every day, and what --release actually pins.
    keywords: [javac, -d, -cp, --release, -Xlint, -parameters, -encoding, argfile]
  - name: Running with java
    anchor: running-with-java
    summary: The java launcher flags for classpath, memory, assertions, and system properties.
    keywords: [java, -cp, -jar, -D, -ea, -Xmx, "JDK_JAVA_OPTIONS"]
  - name: The classpath and resources
    anchor: the-classpath-and-resources
    summary: How the JVM searches for classes, and how resources are loaded from it.
    keywords: [classpath, CLASSPATH, getResourceAsStream, ClassNotFoundException, NoClassDefFoundError]
  - name: Jar files and the manifest
    anchor: jar-files-and-the-manifest
    summary: Packaging compiled classes into a jar, and the manifest that makes one runnable.
    keywords: [jar, "MANIFEST.MF", Main-Class, Class-Path, fat jar, uber jar]
  - name: Javadoc comments
    anchor: javadoc-comments
    summary: The /** */ tags that document an API, and the javadoc tool that renders them.
    keywords: [javadoc, "@param", "@return", "@throws", "@link", "@code"]
  - name: Maven project layout and dependencies
    anchor: maven-project-layout-and-dependencies
    summary: The standard directory layout and a fully annotated pom.xml.
    keywords: [maven, "pom.xml", dependency, scope, parent, dependencyManagement]
  - name: Common Maven commands
    anchor: common-maven-commands
    summary: The build lifecycle, and the flags reached for outside a plain mvn package.
    keywords: [mvn, lifecycle, "dependency:tree", skipTests, mvnw]
  - name: Gradle build files
    anchor: gradle-build-files
    summary: settings.gradle, build.gradle, and the dependency configurations that shape a build.
    keywords: [gradle, "build.gradle", "settings.gradle", implementation, api, version catalog]
  - name: Common Gradle commands
    anchor: common-gradle-commands
    summary: The everyday gradlew tasks, plus the flags for debugging a slow or stale build.
    keywords: [gradle, gradlew, tasks, dependencyInsight, build cache, daemon]
  - name: Modules with module-info
    anchor: modules-with-module-info
    summary: module-info.java, its directives, and the module path vs the classpath.
    keywords: [module, module-info, requires, exports, opens, JPMS, module path, automatic module]
  - name: Other JDK command-line tools
    anchor: other-jdk-command-line-tools
    summary: javap, jdeps, jlink, jcmd, and the rest of the JDK's bin/ toolbox.
    keywords: [javap, jdeps, jlink, jpackage, jcmd, jstack, jfr, keytool]
  - name: jshell
    anchor: jshell
    summary: A REPL for trying out snippets without a project, a build file, or a main method.
    keywords: [jshell, repl, scratch, commands]
---

## Packages and imports

```java
package com.example.billing; // must match the directory: com/example/billing/

import java.util.List;              // import a single class
import java.util.*;                  // import every class directly in a package (not subpackages)
import static java.lang.Math.PI;     // static import of a field — use PI directly instead of Math.PI
import static java.util.Map.entry;   // static import of a method — use entry(...) instead of Map.entry(...)

public class Invoice { /* ... */ }
```

A source file's package must match its directory path exactly, and (with rare exceptions) each
`.java` file's path is `src/main/java/<package/as/slashes>/<ClassName>.java`. Classes in the same
package can see each other's package-private members with no `import` needed at all; classes in
`java.lang` (like `String`) are imported automatically, everywhere. A class with no `package`
statement lives in the unnamed ("default") package — it can't be `import`ed from any named package,
which is one reason real projects never leave classes there.

:::gotcha
Two on-demand imports (`import a.*; import b.*;`) compile fine right up until both packages declare a
type with the same simple name — `java.util.List` and `java.awt.List`, say. Any unqualified use of
that name is then a compile error until an explicit `import a.List;` is added; a single-type import
always wins over an on-demand one.
:::

## The main method

```java
public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, " + (args.length > 0 ? args[0] : "world"));
    }
}
```

```bash
javac HelloWorld.java   # compiles to HelloWorld.class
java HelloWorld Ada      # runs it — "Ada" arrives as args[0]; the program name itself is not in args

# Java 11+: skip the separate compile step for a single file
java HelloWorld.java Ada
```

The signature must be `public static void main(String[] args)` (a `String... args` varargs parameter
works too, and the parameter name is not fixed) — `public` so the JVM launcher can call it from
outside the class, `static` so it can be called with no instance to call it on, and a `String[]`-
compatible parameter so the JVM knows how to hand it command-line arguments. Returning from `main` (or
running off the end of it) exits with status `0`; call `System.exit(1)` (or any non-zero code) to
signal failure to whatever invoked the process — a shell script checking `$?`, or CI.

:::gotcha
The JVM looks for that exact signature — a `public void main(String[] args)` (missing `static`) or a
`public static void Main(String[] args)` (wrong case) compiles cleanly but fails at launch with
"Error: Main method not found in class X", not a compile error.
:::

## Compact source files and instance main methods

```java
// HelloWorld.java — no `class` declaration, no `public`, no `static`
void main() {
    IO.println("Hello, world");
}
```

```bash
java HelloWorld.java
```

JEP 512, final in Java 25, lets a top-level `main` method stand alone in a source file — the compiler
wraps it in an implicit, unnamed class automatically. `main` can be an instance method and takes no
`String[] args` parameter unless the program actually needs one; `java.lang.IO`'s `IO.println`,
`IO.print`, and `IO.readln` work without an `import`. It's aimed at small scripts and first lessons —
once a program grows, promoting it to a normal top-level class with the standard
`public static void main(String[] args)` is a mechanical, non-breaking change.

:::tip
The compiler accepts both `void main()` and `void main(String[] args)` in a compact source file — add
the parameter the moment a program actually needs to read arguments.
:::

## Installing and switching JDKs

```bash
java -version     # runtime version, e.g. openjdk 21.0.4 2024-...
javac -version     # compiler version — can differ from `java` if more than one JDK is on the PATH

echo $JAVA_HOME     # the JDK a build tool or IDE resolves to, macOS/Linux
echo $env:JAVA_HOME  # PowerShell
```

Any OpenJDK-based distribution (Temurin, Amazon Corretto, Azul Zulu, Oracle's own build, ...)
implements the same language and API spec — they differ in support windows, licensing terms, and
which platforms get a build, not in the code they run. A version manager (SDKMAN on macOS/Linux,
`jenv`, or an installer/`winget`/`choco` package on Windows) makes switching the active JDK a one-line
command instead of hand-editing `JAVA_HOME` and the `PATH`.

:::tip
Prefer a build tool's own JDK pin — Maven's `maven.compiler.release` (or the toolchains plugin) and
Gradle's `java { toolchain { ... } }` (see below) — over relying on whatever `JAVA_HOME` happens to
point at. The pin travels with the project in version control, so every teammate and CI both build
with the same JDK automatically.
:::

## Compiling with javac

```bash
javac -d out -cp lib/dep.jar Main.java                       # -d: where .class files go; -cp: classpath for dependencies
javac -d out --release 17 Main.java                            # compile targeting an older JDK's API + bytecode version
javac -d out -Xlint:all -Werror $(find src -name "*.java")      # enable every warning, and fail the build on any
javac -d out -parameters Main.java                              # keep parameter names in .class files (reflection)
javac -d out @sources.txt                                        # @file — read the list of source files from sources.txt
```

| Flag | Does |
|---|---|
| `-d <dir>` | Where compiled `.class` files go |
| `-cp` / `-classpath` | Classpath to compile against |
| `--release N` | Compile for JDK N's API **and** bytecode version together |
| `-source` / `-target` | Older, separate pair — prefer `--release` (see below) |
| `-Xlint:all` | Enable every recommended compiler warning |
| `-Werror` | Treat every warning as an error |
| `-parameters` | Store parameter names in the class file for reflection |
| `-g` | Include debug info (line numbers, local variable names) — on by default |
| `-encoding` | Source file charset, e.g. `UTF-8` |
| `--enable-preview` | Allow this compile to use a preview-stage language feature |

:::gotcha
`-source`/`-target` alone don't stop code from calling an API added after the target version — only
`--release` cross-checks against that version's actual API surface, so a `-source 17` build can
silently compile against a Java 21-only method and only fail once it actually runs on Java 17.
:::

## Running with java

```bash
java -cp out HelloWorld                       # -cp points at a directory of compiled .class files
java -cp "lib/dep.jar:out" HelloWorld          # multiple entries, ':' separated (';' on Windows) — quote to stop shell globbing
java -jar app.jar                                # needs a Main-Class entry in its manifest, see below
java -m com.example.billing/com.example.billing.Main  # run a module by name, see Modules below
java -Dapp.env=prod -ea -Xmx512m HelloWorld       # -D system property, -ea enable assertions, -Xmx max heap
```

| Flag | Does |
|---|---|
| `-cp` / `-classpath` | Classpath to run against |
| `-jar` | Run an executable jar (ignores `-cp`) |
| `-m <module>/<mainclass>` | Run a class from the module path |
| `-D<name>=<value>` | Set a system property, read with `System.getProperty` |
| `-ea` / `-enableassertions` | Turn on `assert` statements (off by default) |
| `-Xmx` / `-Xms` | Max / initial heap size |
| `--enable-preview` | Allow running a class compiled with a preview feature |

The `JDK_JAVA_OPTIONS` environment variable prepends flags to every `java` invocation without editing
a single command line — useful for a project-wide default like `-Xmx`. The older `JAVA_TOOL_OPTIONS`
does the same but prints a banner announcing it picked up options, which most CI logs would rather not
see.

:::gotcha
`-jar` ignores `-cp` entirely — a jar's own classpath comes only from its manifest's `Class-Path`
entry (see below). Passing both `-jar app.jar -cp lib/dep.jar` silently drops the `-cp`.
:::

## The classpath and resources

```bash
java -cp "out:lib/*" HelloWorld     # ':' separated, ';' on Windows; lib/* expands to every .jar directly in lib/
```

```java
InputStream a = HelloWorld.class.getResourceAsStream("/config/app.properties"); // leading '/': from the classpath root
InputStream b = HelloWorld.class.getResourceAsStream("app.properties");          // no leading '/': relative to HelloWorld's package
```

Classpath entries are searched in order, and the JVM stops at the first match for a given class name —
if two jars ship the same class, whichever comes first on the classpath wins, silently. Files under
`src/main/resources` land at the jar's root alongside the compiled packages, which is why
`getResourceAsStream` reads them the same way it reads a `.class` file's neighbors. A class missing
from the classpath and looked up explicitly (`Class.forName`, a JDBC driver, reflection) throws
`ClassNotFoundException`; a class that compiled fine but is missing at runtime — present when the code
was compiled, absent from the run classpath — surfaces as `NoClassDefFoundError` instead, thrown the
first time the JVM tries to load it.

:::gotcha
`lib/*` matches only `.jar` files directly inside `lib/` — not loose `.class` files, and not jars in
subdirectories. It must also be quoted (`"lib/*"`) on a shell that would otherwise expand the glob
itself before `java` ever sees it.
:::

## Jar files and the manifest

```bash
jar --create --file app.jar --main-class HelloWorld -C out .   # bundle out/ into a runnable app.jar
jar --list --file app.jar                                        # show the entries inside a jar
jar --extract --file app.jar                                     # unpack a jar into the current directory
jar --update --file app.jar -C out NewClass.class                  # add/replace a single entry without rebuilding
```

```text
META-INF/MANIFEST.MF
com/example/billing/Invoice.class
com/example/billing/InvoiceService.class
```

```
Manifest-Version: 1.0
Main-Class: com.example.billing.Main
Class-Path: lib/dep.jar lib/other.jar
Automatic-Module-Name: com.example.billing
Multi-Release: true
```

A runnable jar needs a `Main-Class` entry in its manifest, either added at packaging time
(`jar --create ... --main-class HelloWorld`, as above) or declared once in a build tool (Maven's
`maven-jar-plugin`, Gradle's `jar { manifest { attributes 'Main-Class': ... } }`) so every subsequent
build produces it automatically. `Class-Path` lists other jars, space-separated, to add to the
runtime classpath automatically — but only when this jar is launched with `-jar`; a "fat"/"uber" jar
(Maven Shade or Assembly, Gradle's Shadow plugin) sidesteps `Class-Path` entirely by bundling every
dependency's classes directly inside the one jar instead. `Automatic-Module-Name` gives a plain,
non-modular jar a stable name if it's ever placed on the module path (see Modules below).

:::gotcha
Paths in a manifest's `Class-Path` resolve relative to the jar file's own location, not the working
directory `java` is invoked from — moving the jar without its dependencies (or the reverse) breaks it
even though the command line didn't change.
:::

## Javadoc comments

```java
/**
 * Applies a percentage discount to every line item on the invoice.
 *
 * @param invoice the invoice to discount; must not be {@code null}
 * @param percent a value between 0 and 100
 * @return a new {@link Invoice} with the discount applied
 * @throws IllegalArgumentException if {@code percent} is out of range
 * @see Invoice#total()
 * @since 1.2
 * @deprecated use {@link #applyDiscount(Invoice, java.math.BigDecimal)} instead
 */
@Deprecated
public static Invoice applyPercentDiscount(Invoice invoice, int percent) { /* ... */ }
```

```bash
javadoc -d docs -sourcepath src/main/java com.example.billing   # generates HTML API docs into docs/
```

Block tags (`@param`, `@return`, `@throws`, `@see`, `@since`, `@deprecated`) document the surrounding
member; inline tags go inside `{}` within the description text. `{@code}` renders as monospace without
hand-escaping HTML characters, `{@link}` cross-references another member or type with a live
hyperlink, `{@inheritDoc}` copies the overridden method's doc text at that point, and `{@snippet}`
(Java 18+) embeds and syntax-highlights an example directly in the comment. IDEs and
`javac -Xlint:all` both understand these tags well enough to warn on a `@param` that doesn't match a
real parameter name.

## Maven project layout and dependencies

```text
myapp/
├── pom.xml
├── mvnw, mvnw.cmd            # wrapper scripts — pin the Maven version so every machine builds the same way
├── .mvn/wrapper/              # wrapper config the scripts above read
├── src/main/java/...          # application code
├── src/main/resources/...     # non-code files bundled into the jar
├── src/test/java/...          # test code (see Testing with JUnit Jupiter)
└── target/                    # build output — safe to delete, regenerated every build
```

```xml
<!-- Maven: pom.xml -->
<project>
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.example</groupId>
    <artifactId>billing</artifactId>
    <version>1.0.0-SNAPSHOT</version>   <!-- SNAPSHOT: a mutable in-progress build; drop the suffix to cut a release -->
    <packaging>jar</packaging>            <!-- jar (default), war, or pom (a parent/aggregator with no code of its own) -->

    <parent>                               <!-- optional: inherit managed versions/plugins from a parent POM -->
        <groupId>com.example</groupId>
        <artifactId>billing-parent</artifactId>
        <version>1.0.0</version>
    </parent>

    <properties>
        <maven.compiler.release>21</maven.compiler.release>
    </properties>

    <dependencyManagement>                 <!-- pins versions for children/imports without adding the dependency itself -->
        <dependencies>
            <dependency>
                <groupId>com.example</groupId>
                <artifactId>bom</artifactId>
                <version>1.0.0</version>
                <type>pom</type>
                <scope>import</scope>
            </dependency>
        </dependencies>
    </dependencyManagement>

    <dependencies>
        <dependency>
            <groupId>com.google.guava</groupId>
            <artifactId>guava</artifactId>
            <version>33.0.0-jre</version>
            <scope>compile</scope>          <!-- default — on the compile, test, and runtime classpaths, and packaged -->
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-jar-plugin</artifactId>
                <configuration>
                    <archive>
                        <manifest>
                            <mainClass>com.example.billing.Main</mainClass>
                        </manifest>
                    </archive>
                </configuration>
            </plugin>
        </plugins>
    </build>

    <profiles>                              <!-- optional, activated by -P, an env var, or a detected condition -->
        <profile>
            <id>integration-test</id>
        </profile>
    </profiles>

    <modules>                               <!-- only on a packaging=pom parent: the sub-projects it aggregates -->
        <module>billing-api</module>
        <module>billing-service</module>
    </modules>
</project>
```

| Scope | On the classpath for |
|---|---|
| `compile` (default) | compile, test, and runtime — and packaged into the artifact |
| `provided` | compile and test — supplied by the runtime environment, not packaged (e.g. a servlet API) |
| `runtime` | test and runtime — not needed to compile against |
| `test` | test only |
| `import` | `dependencyManagement` only — pulls in another POM's managed versions |

Dependencies resolve from Maven Central by default and cache into `~/.m2/repository`, shared across
every project on the machine (see [Testing with JUnit Jupiter](/java/testing#adding-junit-to-a-project)
for a minimal dependency block in context).

## Common Maven commands

| Phase | Runs |
|---|---|
| `validate` | project is correct and all info is available |
| `compile` | compiles `src/main/java` |
| `test` | runs unit tests |
| `package` | produces `target/*.jar` (or `.war`) |
| `verify` | runs integration checks against the package |
| `install` | copies the artifact into `~/.m2/repository` for other local projects |
| `deploy` | uploads the artifact to a remote repository |

Each phase runs every phase before it too — `mvn install` also compiles, tests, and packages first.
Naming a phase, not a goal, is almost always what's wanted.

```bash
mvn compile
mvn test
mvn package                        # target/*.jar
mvn install                         # + copies it into ~/.m2 for sibling projects

mvn dependency:tree                  # print the resolved dependency graph, including transitives
mvn help:effective-pom                # print the POM after parent/profile inheritance is applied
mvn test -Dtest=InvoiceTest            # run a single test class
mvn package -DskipTests                 # compile tests but don't run them
mvn package -Dmaven.test.skip=true       # skip compiling AND running tests
mvn install -pl billing-api -am           # build one module and everything it depends on (multi-module)
mvn package -P integration-test            # activate a named profile
mvn package -o                              # offline — fail rather than reach the network
mvn package -T 1C                            # build modules in parallel, 1 thread per CPU core

./mvnw package                                # use the wrapper so CI and every machine use the same Maven version
```

:::gotcha
`-DskipTests` still *compiles* the test sources — a test class that fails to compile still fails the
build. `-Dmaven.test.skip=true` skips compiling them too, which is faster but also means a test that
no longer even compiles goes unnoticed.
:::

## Gradle build files

```text
myapp/
├── settings.gradle              # module list + repository/plugin management for the whole build
├── build.gradle                 # this module's plugins, dependencies, and tasks
├── gradle.properties             # key=value build properties (org.gradle.jvmargs, project properties)
├── gradlew, gradlew.bat          # wrapper scripts — pin the Gradle version
└── gradle/
    ├── wrapper/                  # wrapper config the scripts above read
    └── libs.versions.toml        # optional version catalog — shared dependency versions/aliases
```

```groovy
// Gradle: settings.gradle
rootProject.name = 'billing'
include 'billing-api', 'billing-service'   // multi-module: each becomes a build target
```

```groovy
// Gradle: build.gradle
plugins {
    id 'java'
    id 'application'
}

repositories {
    mavenCentral()
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }  // pins the JDK this module builds with
}

application {
    mainClass = 'com.example.billing.Main'
}

dependencies {
    implementation 'com.google.guava:guava:33.0.0-jre'       // needed to compile AND run this module; hidden from consumers
    api 'com.example:billing-api:1.0.0'                         // like implementation, but also exposed to modules depending on this one
    compileOnly 'org.projectlombok:lombok:1.18.34'               // compile-time only, e.g. annotation processors
    runtimeOnly 'com.h2database:h2:2.2.224'                       // not needed to compile, only to run
    testImplementation 'org.junit.jupiter:junit-jupiter:5.14.3'
    annotationProcessor 'org.projectlombok:lombok:1.18.34'        // runs during compilation, generates code
}

tasks.named('test') {
    useJUnitPlatform()
}
```

| Configuration | Visible to consumers? | Needed to |
|---|---|---|
| `implementation` | no | compile and run this module |
| `api` | yes | compile and run this module and anything depending on it |
| `compileOnly` | no | compile only (not packaged, not on the runtime classpath) |
| `runtimeOnly` | no | run only |
| `testImplementation` | no | compile and run tests |
| `annotationProcessor` | no | run an annotation processor during compilation |

`implementation` vs `api` matters most in a multi-module build: a dependency declared `api` leaks onto
the compile classpath of every module depending on this one, while `implementation` stays private,
which keeps a change to it from forcing an unrelated module to rebuild. `build.gradle` here is the
Groovy DSL; `build.gradle.kts` (Kotlin DSL) is the statically-typed alternative — same concepts,
different syntax, and generally better IDE autocomplete.

## Common Gradle commands

```bash
./gradlew build                            # compile, test, and package in one command
./gradlew test                              # run tests only
./gradlew test --tests "InvoiceTest"          # run a single test class
./gradlew build -x test                        # skip the test task
./gradlew run                                   # requires the 'application' plugin
./gradlew tasks                                  # list the tasks available in this project
./gradlew dependencies                            # print the resolved dependency graph
./gradlew dependencyInsight --dependency guava     # why is this version of guava on the classpath?
./gradlew build --offline                            # fail rather than reach the network
./gradlew build --refresh-dependencies                 # ignore the cache and re-resolve dependency versions
./gradlew :billing-api:build                             # build a single module in a multi-module project
./gradlew wrapper --gradle-version 8.11                   # bump the version the wrapper downloads and pins
./gradlew build --continuous                                # rebuild automatically on source changes
```

Gradle keeps a background daemon between invocations and caches task outputs, so a second
`./gradlew build` with nothing changed finishes almost instantly (`UP-TO-DATE` next to every task). If
a build seems to be using stale output, `--refresh-dependencies` (or, as a last resort,
`./gradlew --stop` to kill the daemon) rules that out before debugging further.

## Modules with module-info

The Java Platform Module System (JPMS, Java 9+) is an optional layer above packages — a module
declares which of its packages it exposes and which other modules it needs, checked at compile and
launch time.

```java
// module-info.java, at the root of the module's source tree
module com.example.billing {
    requires java.sql;                       // this module needs java.sql's exported packages
    requires transitive com.example.core;      // "transitive" — anyone requiring billing also gets core
    requires static com.example.tools;          // compile-time only — not required at runtime if absent

    exports com.example.billing.api;             // visible to every module that requires this one
    exports com.example.billing.internal to com.example.billing.tests; // visible ONLY to the named module(s)

    opens com.example.billing.model;               // reflection access for every module (e.g. a serialization framework)
    opens com.example.billing.config to com.fasterxml.jackson.databind; // reflection access for named module(s) only

    uses com.example.billing.spi.PaymentProvider;                    // this module consumes a service via ServiceLoader
    provides com.example.billing.spi.PaymentProvider                  // this module supplies an implementation
        with com.example.billing.internal.StripePaymentProvider;
}
```

```bash
javac -d out --module-source-path src $(find src -name "*.java")
java --module-path out --module com.example.billing/com.example.billing.Main

# escape hatch: force-open a package a module didn't `opens`, e.g. for an older library's reflection
java --add-opens com.example.billing/com.example.billing.model=ALL-UNNAMED -jar app.jar
```

A module gets strong encapsulation the classpath never had — a package that isn't `exports`ed is
completely inaccessible from outside the module, not just discouraged by convention. A plain jar with
no `module-info.class` placed on the module path becomes an *automatic module* instead: every one of
its packages is exported and it may `requires` anything, trading strong encapsulation for
interoperability with code that isn't modularized yet. Its name comes from the jar's
`Automatic-Module-Name` manifest entry (see Jar files above) if present, or is otherwise derived from
the filename — pin one explicitly rather than relying on the guessed name, since that changes if the
jar is ever renamed. In practice, most application code still runs unmodularized on the plain
classpath, in what's called the unnamed module — the module system is mainly visible today through the
JDK's own internal modules (`java.base`, `java.sql`, ...) and in libraries that specifically ship a
`module-info.class`; treat this section as what to recognize, not something every project needs to
adopt.

:::gotcha
`exports` only affects compile-time and normal (public API) access — it does not grant reflection into
non-public members. A framework that reflects into private fields (Jackson, Hibernate, JUnit) needs
the package `opens`ed too, or it fails at runtime with an `InaccessibleObjectException` even though
the code compiles and the package is `export`ed (see
[Annotations & Reflection](/java/annotations-and-reflection#invoking-reflectively)).
:::

## Other JDK command-line tools

| Tool | Purpose |
|---|---|
| `javap` | Disassemble a `.class` file — inspect bytecode, signatures, constant pool |
| `jdeps` | Analyze the dependencies between a jar's packages/modules |
| `jlink` | Assemble a custom, minimal runtime image from a set of modules |
| `jpackage` | Package a jar (and a jlink image) into a native installer/executable |
| `jcmd` | Send diagnostic commands to a running JVM by process id |
| `jps` | List running JVM processes and their main class |
| `jstack` | Dump the stack traces of every thread in a running JVM |
| `jmap` | Dump heap contents/histograms of a running JVM |
| `jfr` | Record and inspect JDK Flight Recorder profiling data |
| `keytool` | Manage keys and certificates in a keystore (TLS, code signing) |

```bash
javap -c -p HelloWorld.class                                # -c: bytecode, -p: include private members
jdeps --print-module-deps app.jar                             # list the JDK modules a jar actually needs — feeds jlink below
jlink --add-modules java.base,java.sql --output myruntime       # a runtime image with only the modules listed
jcmd 12345 Thread.print                                           # dump thread stacks for process 12345 (see jps for the id)
```

`jps` first to find a process id, then `jcmd`/`jstack`/`jmap` to inspect it — all four ship with the
JDK and need no extra agent or flag on the target process, unlike most external profilers. `jlink` plus
`jdeps --print-module-deps` is the standard way to ship an application with its own trimmed JVM instead
of assuming one is already installed; `jpackage` goes one step further into an OS-native installer.

## jshell

```bash
jshell
jshell --class-path lib/dep.jar    # add a jar to the REPL's classpath
jshell --enable-preview             # allow preview-stage language features
jshell script.jsh                    # run a script of jshell input non-interactively
```

```
jshell> int x = 5
x ==> 5
jshell> x * 2
$2 ==> 10
jshell> List.of(1, 2, 3).stream().map(n -> n * n).toList()
$3 ==> [1, 4, 9]
jshell> /vars
|    int x = 5
jshell> /imports
|    import java.io.*
|    import java.util.*
    ...
jshell> /save session.jsh
jshell> /exit
```

`jshell` (bundled with the JDK since Java 9) is a REPL — it evaluates statements and expressions one
at a time, prints their result automatically (assigning an unnamed result to an auto-generated `$N`
variable), and needs no class, `main` method, or build file at all — useful for trying out an API or a
regex before committing it to a real file. A trailing `;` is optional on a single expression; ordinary
multi-statement code still needs it as normal. Its own `/`-prefixed commands manage the session rather
than evaluate Java: `/vars`, `/methods`, `/imports` list everything currently defined; `/list` shows
history so far; `/edit` opens the session in an editor; `/save`/`/open` write out or replay a `.jsh`
script; `/drop` removes a definition; `/reset` clears all state; `/env` shows or changes the session's
classpath and compiler flags.
