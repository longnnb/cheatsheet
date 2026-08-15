---
title: Testing Spring Boot Applications
lang: spring-boot
summary: Choose the smallest useful test context and exercise complete applications when needed.
order: 210
updated: 2026-08-15
entries:
  - name: Test dependencies
    anchor: test-dependencies
    summary: Add Boot test support and the focused technology test starters.
    keywords: [starter-test, JUnit, AssertJ, test dependency]
  - name: Plain unit tests
    anchor: plain-unit-tests
    summary: Test application logic without starting Spring.
    keywords: [unit test, JUnit, Mockito, fast]
  - name: SpringBootTest
    anchor: springboottest
    summary: Load the full Boot application context.
    keywords: [SpringBootTest, integration test, context]
  - name: Test web environments
    anchor: test-web-environments
    summary: Choose mock, random-port, defined-port, or no-web startup.
    keywords: [WebEnvironment, RANDOM_PORT, MOCK, NONE]
  - name: Test properties and profiles
    anchor: test-properties-and-profiles
    summary: Override configuration explicitly for a test.
    keywords: [ActiveProfiles, properties, test configuration]
  - name: HTTP integration tests
    anchor: http-integration-tests
    summary: Call a random-port application through a real HTTP stack.
    keywords: [random port, TestRestTemplate, RestTestClient, HTTP test]
  - name: Context caching
    anchor: context-caching
    summary: Reuse equivalent test contexts and avoid unnecessary reloads.
    keywords: [context cache, DirtiesContext, test performance]
  - name: Test configuration
    anchor: test-configuration
    summary: Add test-only beans without polluting component scanning.
    keywords: [TestConfiguration, Import, test bean]
---

## Test dependencies

`spring-boot-starter-test` provides general Boot test support with JUnit Jupiter, AssertJ, and Mockito.
Boot 4 also has focused `spring-boot-starter-<technology>-test` starters; add the one matching the
feature under test.

:::version
**Spring Boot 3.5:** the broad `spring-boot-starter-test` covers most common cases. Boot 4 modular test
infrastructure can require an explicit web, security, data, or other technology test starter.
:::

## Plain unit tests

```java
class OrderServiceTest {
    private final OrderRepository repository = mock(OrderRepository.class);
    private final OrderService service = new OrderService(repository, Clock.systemUTC());

    @Test
    void rejectsAnEmptyOrder() {
        assertThatThrownBy(() -> service.create(List.of()))
            .isInstanceOf(InvalidOrderException.class);
    }
}
```

Do not start Spring for logic that can be constructed directly.

## SpringBootTest

```java
@SpringBootTest
class OrdersApplicationTests {
    @Test
    void contextLoads() { }
}
```

Use a full context for wiring, configuration, and end-to-end application behavior. A context-load test
alone is a smoke test, not a substitute for assertions.

## Test web environments

`MOCK` uses a web application context without a network server. `RANDOM_PORT` starts a real server on
an available port. `DEFINED_PORT` risks conflicts and `NONE` forces a non-web context.

## Test properties and profiles

```java
@SpringBootTest(properties = {
    "orders.audit.enabled=false",
    "orders.client.connect-timeout=100ms"
})
@ActiveProfiles("test")
class CheckoutIntegrationTest { }
```

Prefer property overrides to mutating global system state.

## HTTP integration tests

Start with `webEnvironment = RANDOM_PORT` and inject the Boot-supported HTTP test client for that
version. Assert status, headers, JSON, and persistence side effects. Stub only systems outside the
application boundary.

## Context caching

Spring reuses contexts with equivalent configuration. Excess unique profiles, mock beans, and dynamic
properties create new cache keys. Avoid `@DirtiesContext` unless a test genuinely corrupts shared
context state.

## Test configuration

```java
@TestConfiguration(proxyBeanMethods = false)
class FixedClockConfiguration {
    @Bean
    Clock clock() {
        return Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC);
    }
}
```

Import it on the test with `@Import`. `@TestConfiguration` prevents accidental production scanning.
