---
title: Configuration Properties and Profiles
lang: spring-boot
summary: Bind configuration into validated Java types and activate coherent environment variants.
order: 60
updated: 2026-08-15
entries:
  - name: ConfigurationProperties
    anchor: configurationproperties
    summary: Bind a property namespace into one typed application object.
    keywords: [ConfigurationProperties, binding, prefix, typed configuration]
  - name: Record based configuration
    anchor: record-based-configuration
    summary: Model immutable configuration with a Java record.
    keywords: [record, constructor binding, immutable]
  - name: Validate configuration
    anchor: validate-configuration
    summary: Fail startup when required settings are missing or invalid.
    keywords: [Validated, NotBlank, Min, validation]
  - name: Duration and data size conversion
    anchor: duration-and-data-size-conversion
    summary: Bind human-readable units into Duration and DataSize.
    keywords: [Duration, DataSize, unit, conversion]
  - name: Configuration metadata
    anchor: configuration-metadata
    summary: Generate IDE completion for custom properties.
    keywords: [configuration processor, metadata, IDE]
  - name: Activate profiles
    anchor: activate-profiles
    summary: Select named groups of configuration at startup.
    keywords: [profile, spring.profiles.active, active]
  - name: Profile specific files
    anchor: profile-specific-files
    summary: Override defaults from application profile files.
    keywords: [application-production.yaml, profile, override]
  - name: Profile groups and conditional beans
    anchor: profile-groups-and-conditional-beans
    summary: Compose related profiles and register environment-specific implementations.
    keywords: [profile group, Profile, conditional bean]
---

## ConfigurationProperties

```java
@ConfigurationProperties("orders.client")
public record OrderClientProperties(
    URI baseUrl,
    Duration connectTimeout,
    int maxConnections
) {}
```

Register it with `@ConfigurationPropertiesScan` or
`@EnableConfigurationProperties(OrderClientProperties.class)`. Prefer one typed object over scattered
`@Value` strings.

## Record based configuration

```yaml
orders:
  client:
    base-url: https://catalog.example
    connect-timeout: 2s
    max-connections: 20
```

Records bind through their canonical constructor and make configuration immutable. Relaxed binding
maps kebab-case keys to Java component names.

## Validate configuration

```java
@Validated
@ConfigurationProperties("orders.client")
public record OrderClientProperties(
    @NotNull URI baseUrl,
    @NotNull Duration connectTimeout,
    @Min(1) int maxConnections
) {
    public OrderClientProperties {
        if (connectTimeout != null && (connectTimeout.isNegative() || connectTimeout.isZero())) {
            throw new IllegalArgumentException("orders.client.connect-timeout must be positive");
        }
    }
}
```

With the Validation starter, `@NotNull` and `@Min` failures fail startup with their property path
and rejected value.

:::gotcha
Bean Validation constraints like `@Positive` and `@Min` do not have a registered validator for
`Duration` or `DataSize` — annotating one throws `UnexpectedTypeException` at startup, not a
validation failure. Check ranges on those types in the record's compact constructor instead.
:::

## Duration and data size conversion

```yaml
orders:
  timeout: 750ms
  cache-size: 64MB
```

```java
@ConfigurationProperties("orders")
public record ResourceLimits(Duration timeout, DataSize cacheSize) {}
```

Always include units; bare numbers have annotation-dependent defaults and are easy to misread.

## Configuration metadata

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-configuration-processor</artifactId>
    <optional>true</optional>
</dependency>
```

The processor generates IDE metadata. Javadoc on fields or record components becomes property help.

## Activate profiles

```bash
java -jar orders.jar --spring.profiles.active=production,eu-west
```

Profiles are named configuration switches. Keep secrets and deployment-specific addresses outside
profile files.

## Profile specific files

`application.yaml` loads before `application-production.yaml` when `production` is active. Put safe
shared defaults in the base file and only differences in profile files.

:::gotcha
Do not set `spring.profiles.active` inside a profile-specific document. Activation must be decided
before that document is selected.
:::

## Profile groups and conditional beans

```yaml
spring:
  profiles:
    group:
      production: [metrics, hardened-security]
```

```java
@Bean
@Profile("production")
PaymentClient livePayments() { return new StripePaymentClient(); }
```

Groups let one public profile activate internal concerns. Use `@Profile` for different bean
implementations and normal properties for values.
