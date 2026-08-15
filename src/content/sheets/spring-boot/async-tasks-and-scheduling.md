---
title: Async Tasks and Scheduling
lang: spring-boot
summary: Configure background execution, virtual threads, schedules, and graceful task shutdown.
order: 200
updated: 2026-08-15
entries:
  - name: Configure a task executor
    anchor: configure-a-task-executor
    summary: Bound asynchronous work with an application executor.
    keywords: [TaskExecutor, thread pool, queue, executor]
  - name: Async methods
    anchor: async-methods
    summary: Run a proxied method on the configured executor.
    keywords: [EnableAsync, Async, CompletableFuture]
  - name: Async errors
    anchor: async-errors
    summary: Observe failures from returned and void asynchronous work.
    keywords: [AsyncUncaughtExceptionHandler, CompletableFuture, exception]
  - name: Context propagation
    anchor: context-propagation
    summary: Carry tracing and selected request context into background tasks.
    keywords: [TaskDecorator, context propagation, MDC, security context]
  - name: Virtual threads
    anchor: virtual-threads
    summary: Use Java virtual threads for blocking workloads when supported.
    keywords: [virtual threads, spring.threads.virtual.enabled, Java 21]
  - name: Enable scheduling
    anchor: enable-scheduling
    summary: Activate scheduled method processing.
    keywords: [EnableScheduling, Scheduled]
  - name: Fixed and cron schedules
    anchor: fixed-and-cron-schedules
    summary: Run work at intervals or calendar times.
    keywords: [fixedDelay, fixedRate, cron, zone]
  - name: Graceful task shutdown
    anchor: graceful-task-shutdown
    summary: Stop accepting work and allow bounded completion during shutdown.
    keywords: [shutdown, await termination, graceful]
---

## Configure a task executor

```yaml
spring:
  task:
    execution:
      pool:
        core-size: 8
        max-size: 32
        queue-capacity: 200
```

Bound the executor and queue. An unbounded queue hides overload until memory is exhausted; define
what happens when capacity is reached.

## Async methods

```java
@Configuration
@EnableAsync
class AsyncConfiguration { }

@Async
public CompletableFuture<Receipt> emailReceipt(long orderId) {
    return CompletableFuture.completedFuture(sender.send(orderId));
}
```

`@Async` is proxy-based, the same mechanism covered in AOP and Application Events: calls from another
bean are intercepted, same-instance calls are not. Return `CompletableFuture` when the caller must
observe completion.

## Async errors

Exceptions complete a returned future exceptionally. A `void` async method has no caller-visible
result, so configure an `AsyncUncaughtExceptionHandler` and log enough task identity to investigate.
Do not silently discard background failures.

## Context propagation

Thread-local logging, tracing, locale, and security context do not move automatically to a pool
thread. Use Spring context-propagation support or a narrow `TaskDecorator` and always clear copied
state after execution.

## Virtual threads

```yaml
spring:
  threads:
    virtual:
      enabled: true
```

Virtual threads suit high-concurrency blocking I/O. They do not make database pools or remote systems
unbounded, and CPU-heavy work still needs ordinary concurrency limits.

:::gotcha
Virtual threads are daemon threads. A non-web application that relies on scheduled work may exit when
no platform thread remains; set `spring.main.keep-alive=true` when the application must stay alive.
:::

## Enable scheduling

```java
@Configuration
@EnableScheduling
class SchedulingConfiguration { }
```

Scheduled work runs in every application replica. Use a distributed lock or external scheduler when
exactly one execution is required across the deployment.

## Fixed and cron schedules

```java
@Scheduled(fixedDelayString = "${orders.cleanup.delay:5m}")
void removeExpiredOrders() { /* ... */ }

@Scheduled(cron = "0 0 2 * * *", zone = "UTC")
void nightlyReport() { /* ... */ }
```

Fixed delay waits after completion; fixed rate measures from start times. Specify a timezone for cron
schedules.

## Graceful task shutdown

Configure the executor and scheduler to await termination for a bounded duration. Tasks must respond
to interruption and be idempotent because process termination can still occur before completion.
