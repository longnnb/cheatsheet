---
title: Getting Started and Build Systems
lang: spring-boot
summary: Create, run, and package a Spring Boot 4 application, with Spring Boot 3.5 build equivalents.
order: 10
updated: 2026-08-15
entries:
  - name: Supported versions and Java baseline
    anchor: supported-versions-and-java-baseline
    summary: Choose a supported Spring Boot line and JDK before creating the project.
    keywords: [Spring Boot 4, Spring Boot 3.5, Java 21, system requirements]
  - name: Create a project with Spring Initializr
    anchor: create-a-project-with-spring-initializr
    summary: Generate a correctly managed Maven or Gradle project at start.spring.io.
    keywords: [Initializr, start.spring.io, generate, project]
  - name: Maven project
    anchor: maven-project
    summary: Use the Boot parent and plugin so dependency versions and executable packaging are managed.
    keywords: [Maven, pom.xml, parent, spring-boot-maven-plugin]
  - name: Gradle project
    anchor: gradle-project
    summary: Apply the Spring Boot plugin and managed dependencies in Gradle.
    keywords: [Gradle, build.gradle, plugin, bootRun]
  - name: Standard project layout
    anchor: standard-project-layout
    summary: Place application, resources, and tests where Maven and Gradle expect them.
    keywords: [src main java, resources, test, layout]
  - name: Run in development
    anchor: run-in-development
    summary: Start the application from Maven or Gradle with the generated wrapper.
    keywords: [spring-boot run, bootRun, development, server]
  - name: Build and run an executable jar
    anchor: build-and-run-an-executable-jar
    summary: Package a self-contained application and launch it with java jar.
    keywords: [jar, package, build, java -jar, executable]
---

## Supported versions and Java baseline

Use Java 21 for this section. Spring Boot 4 requires Java 17 or newer and is based on Spring
Framework 7 and Jakarta EE 11. Spring Boot 3.5 also runs on Java 21, so one JDK can build both lines.
Check the official [system requirements](https://docs.spring.io/spring-boot/system-requirements.html)
before changing build tools or servlet containers.

:::version
**Spring Boot 3.5:** use the latest 3.5 maintenance release for a 3.x application. Spring recommends
reaching 3.5 before migrating to 4.x.
:::

:::gotcha
Never mix a Boot 4 parent or plugin version with Boot 3 starter artifact names (or the reverse). The
build resolves without complaint, but the classpath is a hybrid of two incompatible module layouts —
failures surface at runtime as missing classes or duplicate auto-configuration, not at build time.
:::

## Create a project with Spring Initializr

Open [start.spring.io](https://start.spring.io), select Java 21, Maven or Gradle, and the current
stable Boot release. For a first HTTP API, add Spring Web and Validation. The archive includes wrapper
scripts, a build file, the application class, configuration, and a context-load test.

## Maven project

```xml
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.1.0</version>
    <relativePath/>
</parent>
<properties>
    <java.version>21</java.version>
</properties>
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
</dependencies>
<build>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
        </plugin>
    </plugins>
</build>
```

The parent manages compatible dependency and plugin versions. Omit versions for managed
dependencies; overriding one library independently can create an incompatible stack.

:::version
**Spring Boot 3.5:** the common MVC starter is `spring-boot-starter-web`. Boot 4 uses the more
explicit `spring-boot-starter-webmvc` as part of its modularized distribution.
:::

## Gradle project

```groovy
plugins {
    id 'java'
    id 'org.springframework.boot' version '4.1.0'
}
apply plugin: 'io.spring.dependency-management'

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}
repositories { mavenCentral() }
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
}
```

The Boot plugin creates `bootRun` and `bootJar`; the dependency-management plugin imports the matching
Boot BOM. Gradle's native `platform` support is an alternative. Use the generated `gradlew` wrapper
so local and CI builds use the same Gradle version.

## Standard project layout

```text
src/main/java/com/example/orders/OrdersApplication.java
src/main/java/com/example/orders/api/OrderController.java
src/main/resources/application.yaml
src/main/resources/static/
src/main/resources/templates/
src/test/java/com/example/orders/OrdersApplicationTests.java
```

Keep the application class in the root package (`com.example.orders` here). Its package becomes the
default component, entity, and repository scanning boundary.

## Run in development

```bash
./mvnw spring-boot:run
./gradlew bootRun
```

The application starts on port 8080 by default. Stop it with Ctrl+C.

## Build and run an executable jar

```bash
./mvnw clean package
java -jar target/orders-0.0.1-SNAPSHOT.jar

./gradlew clean bootJar
java -jar build/libs/orders-0.0.1-SNAPSHOT.jar
```

Promote the same jar between environments and supply configuration at startup instead of rebuilding.
