---
title: Resilience and Retries
lang: spring-boot
summary: Retry transient failures, bound concurrency, and add circuit breakers where retry is not enough.
order: 205
updated: 2026-08-15
entries:
  - name: Enable resilient methods
    anchor: enable-resilient-methods
    summary: Turn on annotation-driven retry and concurrency limiting.
    keywords: [EnableResilientMethods, resilience, Spring Framework 7]
  - name: Retryable methods
    anchor: retryable-methods
    summary: Retry a proxied method call on a matching exception.
    keywords: [Retryable, maxRetries, includes, excludes]
  - name: Backoff and jitter
    anchor: backoff-and-jitter
    summary: Space out retries so a struggling dependency gets room to recover.
    keywords: [delay, multiplier, jitter, maxDelay, backoff]
  - name: ConcurrencyLimit
    anchor: concurrencylimit
    summary: Bound how many callers can be inside a method at once.
    keywords: [ConcurrencyLimit, concurrency, bulkhead]
  - name: RetryTemplate
    anchor: retrytemplate
    summary: Retry a block of code programmatically outside of AOP proxying.
    keywords: [RetryTemplate, RetryPolicy, programmatic retry]
  - name: Idempotency and deadlines
    anchor: idempotency-and-deadlines
    summary: Make retries safe and bound the total time a caller waits.
    keywords: [idempotency, deadline, timeout, retry]
  - name: Circuit breakers with Resilience4j
    anchor: circuit-breakers-with-resilience4j
    summary: Stop calling a dependency that is already failing instead of retrying into it.
    keywords: [Resilience4j, CircuitBreaker, fallback]
  - name: Test retry behavior
    anchor: test-retry-behavior
    summary: Assert attempt counts and eventual success or failure.
    keywords: [test, retry, Mockito, attempts]
---

## Enable resilient methods

```java
@Configuration
@EnableResilientMethods
class ResilienceConfiguration { }
```

`@Retryable` and `@ConcurrencyLimit` are part of Spring Framework 7 itself — no extra dependency is
needed on Boot 4. They still require this opt-in, the same way `@EnableAsync` and `@EnableScheduling`
do; without it, the annotations are silently ignored.

:::version
**Spring Boot 3.5** runs on Spring Framework 6.x, which has no built-in retry support. Add
`org.springframework.retry:spring-retry` plus `spring-boot-starter-aspectj`, then use
`@EnableRetry`/`@Retryable`/`@Recover` from the `org.springframework.retry.annotation` package
instead — the annotation names collide with Framework 7's, but the packages and semantics differ.
:::

## Retryable methods

```java
@Service
class CatalogClient {
    @Retryable(includes = ProductNotAvailableException.class, maxRetries = 4)
    ProductView find(String sku) {
        return remote.find(sku);
    }
}
```

Like other Spring proxy-based annotations, `@Retryable` only applies when the call arrives through
the proxy — see the self-invocation gotcha in AOP and Application Events. The default retries every
`Exception` up to 3 times with a 1 second delay; scope `includes`/`excludes` to the failures that are
actually transient.

## Backoff and jitter

```java
@Retryable(
    includes = ProductNotAvailableException.class,
    maxRetries = 4,
    delay = 100,
    multiplier = 2,
    jitter = 10,
    maxDelay = 1000)
ProductView find(String sku) { /* ... */ }
```

`delay` grows by `multiplier` on each attempt up to `maxDelay`; `jitter` randomizes each delay by up
to that many milliseconds so many clients retrying a recovering dependency do not all hit it in the
same instant.

## ConcurrencyLimit

```java
@ConcurrencyLimit(10)
ProductView find(String sku) { /* ... */ }
```

Bounds concurrent invocations of the method to 10; an 11th concurrent caller waits. This protects a
downstream dependency the way a bounded connection pool does, but at the method level rather than the
transport level.

## RetryTemplate

```java
RetryPolicy policy = RetryPolicy.builder()
    .includes(ProductNotAvailableException.class)
    .maxRetries(4)
    .delay(Duration.ofMillis(100))
    .multiplier(2)
    .maxDelay(Duration.ofSeconds(1))
    .build();

ProductView view = new RetryTemplate(policy).invoke(() -> remote.find(sku));
```

Use `RetryTemplate` for code that is not a Spring bean method — a block inside a larger method, a
batch tasklet, or anywhere AOP proxying does not reach.

## Idempotency and deadlines

```java
@PutMapping("/orders/{id}/charge")
ResponseEntity<Void> charge(@PathVariable long id, @RequestHeader("Idempotency-Key") String key) {
    if (payments.alreadyProcessed(key)) {
        return ResponseEntity.noContent().build();
    }
    payments.charge(id, key);
    return ResponseEntity.noContent().build();
}
```

Retrying a non-idempotent operation (charging a card, sending an email) can repeat its side effect.
Key the operation on a caller-supplied idempotency token and check it before acting. Separately, bound
the *total* time a caller waits: a client deadline shorter than `maxRetries × maxDelay` means the
caller gives up before retries finish, wasting the later attempts.

## Circuit breakers with Resilience4j

```xml
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot4</artifactId>
</dependency>
```

```java
@CircuitBreaker(name = "catalog", fallbackMethod = "findFallback")
ProductView find(String sku) {
    return remote.find(sku);
}

ProductView findFallback(String sku, Exception ex) {
    return ProductView.unavailable(sku);
}
```

Retry assumes the next call might succeed; a circuit breaker assumes it will not and stops sending
traffic to a dependency that is already failing, giving it room to recover and failing fast for
callers instead of queueing retries against it. Spring itself has no built-in circuit breaker —
Resilience4j (or Spring Cloud Circuit Breaker as a facade over it) remains the standard choice.

## Test retry behavior

```java
@Test
void retriesUntilSuccess() {
    when(remote.find("sku-1"))
        .thenThrow(new ProductNotAvailableException("sku-1"))
        .thenReturn(new ProductView("sku-1", "Widget"));

    ProductView result = catalogClient.find("sku-1");

    assertThat(result.name()).isEqualTo("Widget");
    verify(remote, times(2)).find("sku-1");
}
```

Assert both the eventual outcome and the number of attempts. A test that only checks the final result
can hide a retry configuration that silently retries zero times.
