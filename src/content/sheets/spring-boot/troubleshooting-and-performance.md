---
title: Troubleshooting and Performance
lang: spring-boot
summary: Diagnose startup, dependency, configuration, thread, connection, and latency problems.
order: 290
updated: 2026-08-15
entries:
  - name: Enable debug diagnostics
    anchor: enable-debug-diagnostics
    summary: Request Boot startup diagnostics without enabling every logger.
    keywords: [debug, startup, diagnostics]
  - name: Read condition reports
    anchor: read-condition-reports
    summary: Find the first condition that prevented or enabled configuration.
    keywords: [condition report, auto-configuration, match]
  - name: Inspect beans and configuration
    anchor: inspect-beans-and-configuration
    summary: Use secured Actuator endpoints to see effective wiring and properties.
    keywords: [actuator beans, configprops, env, mappings]
  - name: Resolve dependency versions
    anchor: resolve-dependency-versions
    summary: Explain class and method failures from the resolved graph.
    keywords: [dependency tree, dependencyInsight, NoSuchMethodError]
  - name: Diagnose startup failures
    anchor: diagnose-startup-failures
    summary: Work from the first relevant cause and Boot failure analysis.
    keywords: [startup failure, port in use, bean cycle, binding]
  - name: Measure startup steps
    anchor: measure-startup-steps
    summary: Record which initialization phases consume startup time.
    keywords: [ApplicationStartup, BufferingApplicationStartup, startup endpoint]
  - name: Lazy initialization
    anchor: lazy-initialization
    summary: Trade startup time for delayed failure and first-use latency.
    keywords: [lazy initialization, startup performance]
  - name: Thread and connection pool exhaustion
    anchor: thread-and-connection-pool-exhaustion
    summary: Correlate queues, pools, timeouts, and downstream capacity.
    keywords: [thread dump, connection pool, timeout, saturation]
---

## Enable debug diagnostics

Run with `--debug` or set `debug=true`. This enables selected core loggers and the condition evaluation
report; it is different from setting the root logger to DEBUG.

## Read condition reports

```text
   DataSourceAutoConfiguration matched:
      - AnyNestedCondition 0 matched 1 did not; NestedCondition on
        DataSourceAutoConfiguration.EmbeddedDatabaseCondition ...

   CacheAutoConfiguration#cacheManager did not match:
      - @ConditionalOnMissingBean (types: CacheManager) found bean 'orders' (OnBeanCondition)
```

For a missing bean, locate its auto-configuration and read negative matches from top to bottom.
Typical causes are a missing class, a disabled property, the wrong application type, or an existing
bean that caused the default to back off.

## Inspect beans and configuration

```bash
curl localhost:8080/actuator/beans
curl localhost:8080/actuator/configprops
curl localhost:8080/actuator/mappings
```

The secured Actuator `beans`, `conditions`, `configprops`, `env`, and `mappings` endpoints reveal
effective runtime state. Sanitize secrets and do not expose them publicly. Compare effective values,
not only checked-in YAML.

## Resolve dependency versions

```bash
./mvnw dependency:tree
./gradlew dependencyInsight --dependency jackson
```

`NoSuchMethodError` and `ClassNotFoundException` often mean a manually overridden or transitively
conflicting dependency. Return to Boot-managed versions unless a documented compatibility reason
requires an override.

## Diagnose startup failures

Read the first useful `Caused by` and Boot failure analysis. Common categories are an occupied port,
invalid configuration binding, missing bean, circular dependency, inaccessible database, or failed
migration. Fix the root cause rather than excluding its auto-configuration blindly.

## Measure startup steps

```java
SpringApplication app = new SpringApplication(OrdersApplication.class);
app.setApplicationStartup(new BufferingApplicationStartup(2048));
app.run(args);
```

Expose the secured startup endpoint briefly or consume the recorded steps in diagnostics. Measure
before changing scan boundaries or initialization.

## Lazy initialization

```yaml
spring:
  main:
    lazy-initialization: true
```

This can reduce startup work, but errors move to first use and the first request becomes slower.
Prefer correcting unnecessary eager work; use lazy initialization only with readiness warmup and
tests.

## Thread and connection pool exhaustion

Capture thread dumps, executor queue depth, server threads, database pool active/pending counts,
downstream latency, and timeouts at the same time. Increasing one pool can overload the next resource.
Apply deadlines, bounded queues, bulkheads, and backpressure from measured capacity.
