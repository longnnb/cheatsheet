---
title: Logging and Diagnostics
lang: spring-boot
summary: Configure useful logs, structured output, correlation, and startup diagnostics.
order: 230
updated: 2026-08-15
entries:
  - name: Default logging
    anchor: default-logging
    summary: Use Boot managed logging without manual framework wiring.
    keywords: [logging, Logback, SLF4J, starter]
  - name: Log levels and groups
    anchor: log-levels-and-groups
    summary: Change verbosity by logger or named group.
    keywords: [logging.level, logging.group, debug, trace]
  - name: Log files and rotation
    anchor: log-files-and-rotation
    summary: Write bounded local files when platform collection is unavailable.
    keywords: [logging.file.name, rotation, max file size]
  - name: Structured JSON logging
    anchor: structured-json-logging
    summary: Emit machine-readable events for centralized collection.
    keywords: [structured logging, JSON, ECS, GELF, Logstash]
  - name: Logback Spring configuration
    anchor: logback-spring-configuration
    summary: Customize appenders while retaining Spring-aware features.
    keywords: [logback-spring.xml, appender, SpringProfile]
  - name: MDC and correlation IDs
    anchor: mdc-and-correlation-ids
    summary: Connect related log events without leaking request data.
    keywords: [MDC, correlation ID, trace ID]
  - name: Startup banners and failure reports
    anchor: startup-banners-and-failure-reports
    summary: Control cosmetic banners and use actionable startup analysis.
    keywords: [banner, FailureAnalyzer, startup failure]
---

## Default logging

Boot starters normally include SLF4J with Logback. Log through the SLF4J API:

```java
private static final Logger log = LoggerFactory.getLogger(CheckoutService.class);

log.info("Order {} checked out", orderId);
```

Use parameter placeholders so formatting is skipped when a level is disabled. Never log access
tokens, passwords, payment data, or full request bodies by default.

## Log levels and groups

```yaml
logging:
  level:
    root: INFO
    com.example.orders: DEBUG
    org.hibernate.SQL: WARN
  group:
    checkout:
      - com.example.orders.checkout
      - com.example.orders.payment
```

Operational level changes should be temporary and narrowly scoped. Trace logging can expose sensitive
values and create high volume.

## Log files and rotation

```yaml
logging:
  file:
    name: logs/orders.log
  logback:
    rollingpolicy:
      max-file-size: 20MB
      max-history: 14
```

Containers usually log to stdout for platform collection. Local rotating files suit traditional
hosts when an agent tails them.

## Structured JSON logging

```yaml
logging:
  structured:
    format:
      console: ecs
```

Use a documented format such as ECS, GELF, or Logstash JSON. Put searchable attributes in structured
fields, not inside a preformatted message.

## Logback Spring configuration

Use `logback-spring.xml` rather than `logback.xml` to access Boot extensions such as
`<springProfile>` and `<springProperty>`. Include Boot defaults before replacing patterns or appenders,
and test the configuration in both local and production profiles.

## MDC and correlation IDs

Add a request filter that accepts or creates a safe correlation ID, places it in MDC, returns it in a
response header, and clears MDC in a `finally` block. Tracing libraries already expose trace and span
IDs; reuse those when possible.

## Startup banners and failure reports

Set `spring.main.banner-mode=off` or provide `banner.txt` for cosmetic control. More importantly, read
the first Boot failure analysis: it often identifies a missing bean, invalid property, occupied port,
or suggested action directly.
