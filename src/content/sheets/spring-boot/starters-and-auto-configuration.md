---
title: Starters and Auto-Configuration
lang: spring-boot
summary: Let Boot manage a compatible stack, understand what it configures, and replace defaults safely.
order: 40
updated: 2026-08-15
entries:
  - name: Dependency management
    anchor: dependency-management
    summary: Import a tested dependency set instead of versioning Spring libraries independently.
    keywords: [dependency management, BOM, parent, versions]
  - name: Choose starters
    anchor: choose-starters
    summary: Add coherent feature dependencies with starter artifacts.
    keywords: [starter, webmvc, data jpa, actuator]
  - name: How auto-configuration works
    anchor: how-auto-configuration-works
    summary: Create beans conditionally from the classpath, properties, and existing beans.
    keywords: [auto-configuration, conditional, classpath]
  - name: Override auto-configured beans
    anchor: override-auto-configured-beans
    summary: Supply an application bean and let conditional defaults back away.
    keywords: [ConditionalOnMissingBean, override, back off]
  - name: Conditional configuration
    anchor: conditional-configuration
    summary: Activate configuration only when explicit conditions match.
    keywords: [ConditionalOnProperty, ConditionalOnClass, Profile]
  - name: Exclude auto-configuration
    anchor: exclude-auto-configuration
    summary: Disable a specific auto-configuration when replacement is intentional.
    keywords: [exclude, spring.autoconfigure.exclude]
  - name: Condition evaluation report
    anchor: condition-evaluation-report
    summary: Explain why an auto-configuration matched or did not match.
    keywords: [debug, conditions report, actuator conditions]
  - name: Spring Boot 4 modular starters
    anchor: spring-boot-4-modular-starters
    summary: Account for focused Boot 4 main and test modules when upgrading.
    keywords: [Boot 4, modularization, classic starter, migration]
---

## Dependency management

The Boot parent or BOM pins Spring Framework and third-party libraries to a tested combination.
Declare a version only for libraries outside that managed set.

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-dependencies</artifactId>
            <version>4.1.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

Use the BOM when another parent must remain; otherwise the Boot parent also supplies plugin defaults.

## Choose starters

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-webmvc</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>
```

A starter is a dependency descriptor, not runtime magic. Inspect it with `mvn dependency:tree` or
`./gradlew dependencies` when troubleshooting.

## How auto-configuration works

```java
@AutoConfiguration
@ConditionalOnClass(DataSource.class)
class DataSourceAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    DataSource dataSource(DataSourceProperties properties) { /* ... */ }
}
```

Auto-configuration inspects available classes, properties, application type, and existing beans. For
example, JDBC support creates a `DataSource` only when the needed APIs exist and the application has
not supplied one.

## Override auto-configured beans

```java
@Bean
DataSource dataSource() {
    return new HikariDataSource(customConfig());
}
```

Prefer documented customizers and properties over replacing a large infrastructure bean. When a
replacement is required, define the documented bean type and confirm from the condition report that
the default backed away.

## Conditional configuration

```java
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "orders.audit.enabled", havingValue = "true")
class AuditConfiguration {
    @Bean
    AuditClient auditClient() { return new HttpAuditClient(); }
}
```

Conditional annotations suit reusable configuration. Ordinary application logic is often clearer
with a required typed property and an explicit bean.

## Exclude auto-configuration

```java
@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)
class OrdersApplication { }
```

Or set `spring.autoconfigure.exclude` to the fully qualified auto-configuration class name. Exclude
narrowly and document the replacement.

## Condition evaluation report

```bash
./mvnw spring-boot:run -Ddebug=true
```

Run with `--debug` or set `debug=true` to log condition matches. With Actuator, the `conditions`
endpoint exposes the same reasoning when explicitly enabled and secured. A missing class indicates a
dependency issue; a missing bean or property indicates configuration.

## Spring Boot 4 modular starters

```xml
<artifactId>spring-boot-starter-data-jpa</artifactId>
<artifactId>spring-boot-starter-data-jpa-test</artifactId>
```

Boot 4 uses technology-focused main and test modules. Prefer
`spring-boot-starter-<technology>` and `spring-boot-starter-<technology>-test` rather than relying on a
third-party library to trigger hidden configuration.

:::version
**Spring Boot 3.5:** common web and test starters are broader. During migration,
`spring-boot-starter-classic` and `spring-boot-starter-test-classic` provide a temporary compatibility
classpath; remove them after adopting focused starters.
:::
