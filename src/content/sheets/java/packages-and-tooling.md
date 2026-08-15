---
title: Packages & Tooling
lang: java
summary: Packages, imports, running a program, and the Maven/Gradle project layouts everything else assumes.
order: 220
updated: 2026-08-15
entries:
  - name: Packages and imports
    anchor: packages-and-imports
    summary: Namespacing classes, and the directory structure the compiler expects them in.
    keywords: [package, import, namespace, static import]
  - name: The main method
    anchor: the-main-method
    summary: The entry point signature the JVM looks for, and compiling/running from the command line.
    keywords: [main, javac, java, entry point, -cp, -jar, manifest, Main-Class, javadoc, --release]
  - name: Maven and Gradle project layout
    anchor: maven-and-gradle-project-layout
    summary: The standard directory layout and minimal build file both tools expect.
    keywords: [maven, gradle, pom.xml, build.gradle, src/main/java]
  - name: Modules with module-info
    anchor: modules-with-module-info
    summary: module-info.java, requires/exports, and the module path vs the classpath.
    keywords: [module, module-info, requires, exports, JPMS, module path]
  - name: jshell
    anchor: jshell
    summary: A REPL for trying out snippets without a project, a build file, or a main method.
    keywords: [jshell, repl, scratch]
---

## Packages and imports

```java
package com.example.billing; // must match the directory: com/example/billing/

import java.util.List;             // import a single class
import java.util.*;                 // import every class in a package (not subpackages)
import static java.lang.Math.PI;    // static import — use PI directly instead of Math.PI

public class Invoice { /* ... */ }
```

A source file's package must match its directory path exactly, and (with rare exceptions) each
`.java` file's path is `src/main/java/<package/as/slashes>/<ClassName>.java`. Classes in the same
package can see each other's package-private members with no `import` needed at all; classes in
`java.lang` (like `String`) are imported automatically, everywhere.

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
java HelloWorld Ada      # runs it, passing "Ada" as args[0]

# Java 11+: skip the separate compile step for a single file
java HelloWorld.java Ada

javac --release 17 HelloWorld.java  # compile targeting an older JDK's API + bytecode version

java -cp out HelloWorld              # -cp (classpath) points at a directory of compiled .class files
java -cp lib/dep.jar:out HelloWorld  # multiple classpath entries, ':' separated (';' on Windows)

java -jar app.jar                    # run a jar — needs a Main-Class entry in its manifest, see below

javadoc -d docs HelloWorld.java      # generates HTML API docs from /** ... */ comments into docs/
```

The signature must be `public static void main(String[] args)` (a `String... args` varargs parameter
works too, and the parameter name is not fixed) — `public` so the JVM launcher can call it from
outside the class, `static` so it can be called with no instance to call it on, and a `String[]`-
compatible parameter so the JVM knows how to hand it command-line arguments.

A runnable jar needs a `Main-Class` entry in its manifest, either added at packaging time
(`jar --create --file app.jar --main-class HelloWorld -C out .`) or declared once in a build tool
(Maven's `maven-jar-plugin`, Gradle's `jar { manifest { attributes 'Main-Class': ... } }`) so every
subsequent build produces it automatically.

## Maven and Gradle project layout

Both tools expect the same standard directory layout:

```
src/main/java/...     # application code
src/main/resources/... # non-code files bundled into the build
src/test/java/...      # test code (see the Testing sheet)
```

```xml
<!-- Maven: pom.xml -->
<project>
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.example</groupId>
    <artifactId>billing</artifactId>
    <version>1.0.0</version>
    <properties>
        <maven.compiler.release>21</maven.compiler.release>
    </properties>
    <dependencies>
        <!-- <dependency>...</dependency> entries go here -->
    </dependencies>
</project>
```

```groovy
// Gradle: build.gradle
plugins {
    id 'java'
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}

dependencies {
    // implementation '...' entries go here
}
```

```bash
mvn compile          # Maven
mvn test
mvn package           # produces a .jar in target/

./gradlew build       # Gradle — build, test, and package in one command
./gradlew test
```

## Modules with module-info

The Java Platform Module System (JPMS, Java 9+) is an optional layer above packages — a module
declares which of its packages it exposes and which other modules it needs, checked at compile and
launch time.

```java
// module-info.java, at the root of the module's source tree
module com.example.billing {
    requires java.sql;                   // this module needs java.sql's exported packages
    requires transitive com.example.core;  // "transitive" — anyone requiring billing also gets core

    exports com.example.billing.api;      // only this package is visible outside the module...
    // com.example.billing.internal stays hidden from every other module, unconditionally
}
```

```bash
javac -d out --module-source-path src $(find src -name "*.java")
java --module-path out --module com.example.billing/com.example.billing.Main
```

A module gets strong encapsulation the classpath never had — a package that isn't `exports`ed is
completely inaccessible from outside the module, not just discouraged by convention, and reflection
into it is blocked by default (see
[Annotations & Reflection](/java/annotations-and-reflection#invoking-reflectively)). In practice,
most application code still runs unmodularized on the plain classpath — the module system is mainly
visible today through the JDK's own internal modules (`java.base`, `java.sql`, ...) and in libraries
that specifically ship a `module-info.class`; treat this section as what to recognize, not something
every project needs to adopt.

## jshell

```bash
jshell
```

```
jshell> int x = 5
x ==> 5
jshell> x * 2
$2 ==> 10
jshell> List.of(1, 2, 3).stream().map(n -> n * n).toList()
$3 ==> [1, 4, 9]
```

`jshell` (bundled with the JDK since Java 9) is a REPL — it evaluates statements and expressions
one at a time, prints their result automatically, and needs no class, `main` method, or build file
at all. Useful for trying out an API or a regex before committing it to a real file.
