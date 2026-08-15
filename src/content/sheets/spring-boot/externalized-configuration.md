---
title: Externalized Configuration
lang: spring-boot
summary: Supply environment-specific settings without rebuilding the application.
order: 50
updated: 2026-08-15
entries:
  - name: Properties and YAML
    anchor: properties-and-yaml
    summary: Express hierarchical configuration in properties or YAML.
    keywords: [application.properties, application.yaml, YAML, configuration]
  - name: Configuration precedence
    anchor: configuration-precedence
    summary: Understand which source wins when a property is declared more than once.
    keywords: [precedence, property source, override, Environment]
  - name: Environment variables and command line arguments
    anchor: environment-variables-and-command-line-arguments
    summary: Override configuration in containers and one-off launches.
    keywords: [environment variable, command line, relaxed binding]
  - name: Placeholders and defaults
    anchor: placeholders-and-defaults
    summary: Compose values and provide explicit fallbacks.
    keywords: [placeholder, default, interpolation]
  - name: Value injection
    anchor: value-injection
    summary: Inject a single property or SpEL expression directly into a field or constructor.
    keywords: [Value, SpEL, property injection]
  - name: Import configuration
    anchor: import-configuration
    summary: Load additional local or remote configuration with spring config import.
    keywords: [spring.config.import, optional, config data]
  - name: Configuration trees and secrets
    anchor: configuration-trees-and-secrets
    summary: Map mounted files to properties without embedding secrets in images.
    keywords: [configtree, secrets, Kubernetes, Docker]
  - name: Multi-document configuration
    anchor: multi-document-configuration
    summary: Activate several configuration documents from one file.
    keywords: [multi-document, activate, on-profile, YAML]
---

## Properties and YAML

These files are equivalent:

```properties
server.port=8081
orders.client.base-url=https://catalog.example
orders.client.connect-timeout=2s
```

```yaml
server:
  port: 8081
orders:
  client:
    base-url: https://catalog.example
    connect-timeout: 2s
```

Use one format consistently. YAML is compact for hierarchy; properties make every final key explicit.

## Configuration precedence

Packaged defaults are commonly overridden by external files, environment variables, system
properties, and command-line arguments. Tests and developer tools can add higher-priority sources.
Read the full [property-source order](https://docs.spring.io/spring-boot/reference/features/external-config.html)
when precedence is central to deployment.

Avoid obscure ordering: use packaged defaults plus one clear environment override mechanism.

## Environment variables and command line arguments

```bash
SERVER_PORT=9090 java -jar orders.jar
java -jar orders.jar --server.port=9090
```

Relaxed binding maps `SERVER_PORT` to `server.port`. Environment names use uppercase words and
underscores because they cannot contain dots.

## Placeholders and defaults

```yaml
orders:
  region: ${ORDERS_REGION:eu-west-1}
  catalog-url: ${CATALOG_URL:https://catalog.example}
  display-name: Orders in ${orders.region}
```

Text after `:` is a default. A placeholder without a default fails when resolved, which is useful for
required secrets and endpoints.

## Value injection

```java
@Component
class CatalogClient {
    private final String region;

    CatalogClient(@Value("${orders.region:eu-west-1}") String region) {
        this.region = region;
    }
}
```

`@Value` reads one property or SpEL expression (`@Value("#{systemProperties['user.timezone']}")`) at
injection time. It resolves once, has no validation, and does not appear in the configuration
metadata Boot generates for IDEs. Prefer `@ConfigurationProperties` for anything with more than one
or two related settings; reach for `@Value` only for a single ad hoc value.

## Import configuration

```yaml
spring:
  config:
    import:
      - optional:file:./local-overrides.yaml
      - classpath:catalog-defaults.yaml
```

Imports are inserted into the declaring document. Use `optional:` only when absence is acceptable.

## Configuration trees and secrets

```yaml
spring:
  config:
    import: configtree:/run/secrets/orders/
```

A file named `db.password` becomes the `db.password` property. Mount secrets at runtime, restrict
permissions, and avoid logging bound configuration wholesale.

## Multi-document configuration

```yaml
orders:
  audit-enabled: false
---
spring:
  config:
    activate:
      on-profile: production
orders:
  audit-enabled: true
```

Documents are processed top to bottom; activated documents override earlier values.
