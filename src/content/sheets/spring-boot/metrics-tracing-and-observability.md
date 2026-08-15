---
title: Metrics Tracing and Observability
lang: spring-boot
summary: Measure behavior with Micrometer metrics, observations, and distributed traces.
order: 250
updated: 2026-08-15
entries:
  - name: Micrometer registries
    anchor: micrometer-registries
    summary: Export Boot metrics through a selected monitoring backend.
    keywords: [Micrometer, MeterRegistry, Prometheus, registry]
  - name: Built in meters
    anchor: built-in-meters
    summary: Use automatically instrumented JVM, HTTP, database, and pool metrics.
    keywords: [JVM metrics, HTTP metrics, datasource metrics]
  - name: Custom counters and timers
    anchor: custom-counters-and-timers
    summary: Record application events and latency with bounded tags.
    keywords: [Counter, Timer, MeterRegistry, tags]
  - name: Observations
    anchor: observations
    summary: Instrument one operation for metrics and tracing.
    keywords: [Observation, ObservationRegistry, Observed]
  - name: Tracing and propagation
    anchor: tracing-and-propagation
    summary: Connect inbound, internal, and outbound work into distributed traces.
    keywords: [trace, span, propagation, W3C]
  - name: Sampling
    anchor: sampling
    summary: Control trace volume while preserving useful diagnostics.
    keywords: [sampling probability, traces]
  - name: Prometheus and OTLP export
    anchor: prometheus-and-otlp-export
    summary: Expose scrape metrics or push telemetry through OpenTelemetry protocols.
    keywords: [Prometheus, OTLP, OpenTelemetry, export]
  - name: Cardinality and sensitive data
    anchor: cardinality-and-sensitive-data
    summary: Prevent unbounded dimensions and confidential telemetry.
    keywords: [cardinality, tags, PII, URI template]
  - name: Observability tests
    anchor: observability-tests
    summary: Assert custom meters and observations without exporting telemetry.
    keywords: [SimpleMeterRegistry, TestObservationRegistry, test]
---

## Micrometer registries

```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```

Actuator integrates Micrometer. Add one registry implementation, such as Prometheus, and Boot binds
the application `MeterRegistry` to it. Avoid constructing a separate registry that bypasses common
tags and lifecycle management.

## Built in meters

Boot instruments JVM memory, garbage collection, process resources, HTTP requests, supported client
calls, connection pools, and other detected technologies. Inventory built-ins before creating a
duplicate custom meter.

## Custom counters and timers

```java
Counter accepted = Counter.builder("orders.accepted")
    .description("Accepted orders")
    .register(registry);

Timer.Sample sample = Timer.start(registry);
try {
    checkout();
} finally {
    sample.stop(registry.timer("orders.checkout", "result", "success"));
}
```

Use counters for totals and timers for duration plus count. Do not use a counter for a value that can
decrease; use a gauge.

## Observations

```java
return Observation.createNotStarted("orders.checkout", observationRegistry)
    .lowCardinalityKeyValue("channel", channel)
    .observe(() -> checkout(order));
```

An observation can produce both metrics and trace spans. Use low-cardinality key values for metrics;
high-cardinality values belong only on traces when safe.

## Tracing and propagation

```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>
<dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>
```

Boot instruments supported server and client boundaries and propagates standard W3C trace headers.
Background executors and messaging boundaries need explicit context propagation support.

## Sampling

```yaml
management:
  tracing:
    sampling:
      probability: 0.1
```

Sampling limits exported traces, not metrics. Start with a probability appropriate to traffic and
backend capacity, then use tail or rules-based sampling at the collector when error and slow traces
must be retained.

## Prometheus and OTLP export

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,prometheus
  otlp:
    metrics:
      export:
        url: http://collector:4318/v1/metrics
    tracing:
      endpoint: http://collector:4318/v1/traces
```

Prometheus scrapes the secured Actuator `prometheus` endpoint at `/actuator/prometheus`. OTLP
exporters push metrics or traces to an OpenTelemetry collector instead. Configure endpoints and
credentials externally.

## Cardinality and sensitive data

Never tag metrics with order IDs, user IDs, raw URLs, exception messages, or unbounded tenant names.
Use route templates, result categories, and a bounded set of error codes. Review span attributes and
logs for personal data.

## Observability tests

Use `SimpleMeterRegistry` to assert meter values and `TestObservationRegistry` to assert observation
names and key values. Tests should not require a real telemetry backend.
