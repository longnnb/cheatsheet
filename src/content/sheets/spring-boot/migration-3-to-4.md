---
title: Migrating from Spring Boot 3.5 to 4.x
lang: spring-boot
summary: Upgrade requirements, dependencies, JSON, web, tests, and configuration in controlled stages.
order: 300
updated: 2026-08-15
entries:
  - name: Upgrade to latest Spring Boot 3.5
    anchor: upgrade-to-latest-spring-boot-35
    summary: Start from the final maintained 3.x baseline and remove deprecation use.
    keywords: [upgrade, Boot 3.5, deprecation, migration]
  - name: Review dependencies
    anchor: review-dependencies
    summary: Verify every managed and unmanaged integration has a Boot 4 compatible release.
    keywords: [dependency management, Spring Cloud, compatibility]
  - name: Update system requirements
    anchor: update-system-requirements
    summary: Adopt Spring Framework 7 Jakarta EE 11 Servlet 6.1 and current tooling.
    keywords: [Spring Framework 7, Jakarta EE 11, Servlet 6.1, Java 17]
  - name: Adopt modular starters
    anchor: adopt-modular-starters
    summary: Replace implicit third-party integrations with focused Boot 4 starters.
    keywords: [modularization, starter, test starter, classic]
  - name: Update package imports
    anchor: update-package-imports
    summary: Fix Boot module package moves and removed deprecated APIs.
    keywords: [package organization, imports, removed API]
  - name: Migrate Jackson 2 to Jackson 3
    anchor: migrate-jackson-2-to-jackson-3
    summary: Update JSON dependencies packages customizers and public types.
    keywords: [Jackson 3, tools.jackson, ObjectMapper, JSON migration]
  - name: Update web security and tests
    anchor: update-web-security-and-tests
    summary: Apply changed starters test modules mocks and HTTP infrastructure.
    keywords: [webmvc, security oauth2, MockitoBean, test migration]
  - name: Replace removed features
    anchor: replace-removed-features
    summary: Find alternatives for integrations no longer provided by Boot 4.
    keywords: [Undertow, removed feature, executable launch script]
  - name: Migrate configuration properties
    anchor: migrate-configuration-properties
    summary: Detect renamed and removed keys with the temporary properties migrator.
    keywords: [properties migrator, configuration changelog, renamed property]
  - name: Use classic starters temporarily
    anchor: use-classic-starters-temporarily
    summary: Restore a broad classpath while migrating module and package changes in stages.
    keywords: [starter-classic, test-classic, transition]
  - name: Verify the upgrade
    anchor: verify-the-upgrade
    summary: Prove build startup tests operations and deployment behavior before rollout.
    keywords: [verification, rollout, smoke test, canary]
---

## Upgrade to latest Spring Boot 3.5

```xml
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.5.6</version>
</parent>
```

Upgrade to the latest 3.5 maintenance release first. Compile with `-Xlint:deprecation`, remove use of
deprecated Boot and Spring APIs, run the complete test suite, and capture a production behavior
baseline before touching the Boot 4 parent version.

This follows the official [Spring Boot 4 migration guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide).

## Review dependencies

```bash
./mvnw dependency:tree > before-upgrade.txt
./gradlew dependencies > before-upgrade.txt
```

Compare the tree against Boot 4's dependency-management BOM. Inventory explicitly versioned libraries
and Spring portfolio projects such as Spring Cloud, Security, Data, Batch, Kafka, and Session. Upgrade
or remove incompatible integrations before changing the Boot parent.

## Update system requirements

```xml
<properties>
    <java.version>21</java.version>
</properties>
```

Boot 4 uses Spring Framework 7, Jakarta EE 11, and Servlet 6.1, and requires Java 17 or newer. Java 21
is the baseline here. Verify Maven or Gradle, servlet containers, Kotlin when used, and GraalVM
separately.

## Adopt modular starters

```xml
<!-- Boot 3.5 -->
<artifactId>spring-boot-starter-web</artifactId>

<!-- Boot 4 -->
<artifactId>spring-boot-starter-webmvc</artifactId>
```

Boot 4 split broad modules into focused technology modules and matching test modules. Add an explicit
Boot starter for Flyway, Liquibase, OAuth2, validation tests, security tests, and other integrations
that previously worked from a third-party dependency alone.

## Update package imports

```diff
- import org.springframework.boot.autoconfigure.web.servlet.WebMvcAutoConfiguration;
+ import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
```

Boot modules now use dedicated `org.springframework.boot.<module>` package roots. Let compilation
identify moved classes; use documented public APIs instead of importing internal auto-configuration
types. APIs deprecated in 3.x may be removed.

## Migrate Jackson 2 to Jackson 3

```diff
- import com.fasterxml.jackson.databind.ObjectMapper;
- import com.fasterxml.jackson.databind.module.SimpleModule;
+ import tools.jackson.databind.ObjectMapper;
+ import tools.jackson.databind.module.SimpleModule;
```

Jackson 3 moves most artifacts and packages from `com.fasterxml.jackson` to `tools.jackson`. Update
imports, modules, custom serializers, mapper customizers, tests, and libraries that expose mapper
types. Boot can manage Jackson 2 compatibility where a dependency still requires it, but avoid two
uncontrolled mappers.

## Update web security and tests

```xml
<!-- Boot 3.5 -->
<artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
<artifactId>spring-boot-starter-test</artifactId>

<!-- Boot 4 -->
<artifactId>spring-boot-starter-security-oauth2-resource-server</artifactId>
<artifactId>spring-boot-starter-webmvc-test</artifactId>
```

```diff
- @MockBean OrderService orders;
+ @MockitoBean OrderService orders;
```

Replace `spring-boot-starter-web` with `spring-boot-starter-webmvc` and old OAuth2 starter names with
the focused security names. Add technology test starters. Replace removed `@MockBean` and `@SpyBean`
usage with `@MockitoBean` and `@MockitoSpyBean`.

## Replace removed features

Boot 4 removed Undertow support because it does not meet Servlet 6.1, embedded executable launch
scripts, and several integrations moved to other owners or disappeared. Search the migration guide
for every technology in the application, not only direct imports — Undertow-based deployments must
move to Tomcat or Jetty before upgrading.

## Migrate configuration properties

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-properties-migrator</artifactId>
    <scope>runtime</scope>
</dependency>
```

Add it temporarily at runtime. It logs renamed and removed keys at startup and can temporarily map
some values. Fix source configuration, compare the configuration changelog, then remove the migrator
— it is diagnostic tooling, not a permanent compatibility shim.

## Use classic starters temporarily

```xml
<artifactId>spring-boot-starter-classic</artifactId>
<artifactId>spring-boot-starter-test-classic</artifactId>
```

These recreate a broad transitional classpath. Use them to separate package fixes from dependency
modularization, then replace them with focused starters. They are a migration bridge, not the desired
final state.

## Verify the upgrade

```bash
./mvnw clean verify -U
./gradlew clean check --refresh-dependencies
```

Build from a clean dependency cache; run unit, slice, integration, migration, security, and native
tests; compare Actuator health, metrics, logs, JSON contracts, and startup time; exercise graceful
shutdown and container probes; then canary the deployment with rollback available.
