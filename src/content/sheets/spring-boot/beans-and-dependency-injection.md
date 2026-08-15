---
title: Beans and Dependency Injection
lang: spring-boot
summary: Define, select, scope, and initialize Spring-managed application objects.
order: 30
updated: 2026-08-15
entries:
  - name: Component stereotypes
    anchor: component-stereotypes
    summary: Register application classes through component scanning.
    keywords: [Component, Service, Repository, Controller, bean]
  - name: Constructor injection
    anchor: constructor-injection
    summary: Make required dependencies explicit and immutable.
    keywords: [constructor injection, dependency injection, autowire]
  - name: Configuration and Bean methods
    anchor: configuration-and-bean-methods
    summary: Register third-party or explicitly constructed objects.
    keywords: [Configuration, Bean, factory method]
  - name: Qualifiers and primary beans
    anchor: qualifiers-and-primary-beans
    summary: Resolve injection when several beans share a type.
    keywords: [Qualifier, Primary, bean name]
  - name: Optional and collection injection
    anchor: optional-and-collection-injection
    summary: Inject optional collaborators or every implementation of an interface.
    keywords: [Optional, List, ObjectProvider, multiple beans]
  - name: Bean scopes
    anchor: bean-scopes
    summary: Choose singleton, prototype, request, or session lifetime.
    keywords: [scope, singleton, prototype, request, session]
  - name: Bean lifecycle
    anchor: bean-lifecycle
    summary: Initialize and clean up resources at supported lifecycle callbacks.
    keywords: [PostConstruct, PreDestroy, lifecycle]
---

## Component stereotypes

```java
@Service
class OrderService { }

@Repository
class JdbcOrderRepository implements OrderRepository { }

@RestController
class OrderController { }
```

The stereotypes specialize `@Component` and document intent. `@Repository` also enables persistence
exception translation. An annotated class outside the scan boundary is not registered.

## Constructor injection

```java
@Service
class OrderService {
    private final OrderRepository orders;
    private final Clock clock;

    OrderService(OrderRepository orders, Clock clock) {
        this.orders = orders;
        this.clock = clock;
    }
}
```

A single constructor needs no `@Autowired`. Constructor injection exposes missing dependencies at
startup, supports final fields, and keeps plain unit tests simple.

## Configuration and Bean methods

```java
@Configuration(proxyBeanMethods = false)
class OrderConfiguration {
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
```

Use `@Bean` for third-party classes or explicit construction. Independent bean methods should use
`proxyBeanMethods = false` to avoid unnecessary configuration proxies.

## Qualifiers and primary beans

```java
@Bean
@Primary
PaymentClient primaryPayments() { return new StripePaymentClient(); }

@Bean("backupPayments")
PaymentClient backupPayments() { return new OfflinePaymentClient(); }

@Service
class RefundService {
    private final PaymentClient payments;

    RefundService(@Qualifier("backupPayments") PaymentClient payments) {
        this.payments = payments;
    }
}
```

`@Primary` supplies a type-based default; `@Qualifier` makes an exceptional selection explicit.

## Optional and collection injection

```java
NotificationService(List<OrderNotifier> notifiers,
                    ObjectProvider<AuditClient> auditClient) {
    this.notifiers = List.copyOf(notifiers);
    this.auditClient = auditClient.getIfAvailable(NoOpAuditClient::new);
}
```

A collection receives all matching beans, ordered by `@Order`. `ObjectProvider` supports lazy or
optional lookup without turning the application context into a service locator.

## Bean scopes

Singleton is the default: one instance per application context. Singleton beans must be thread-safe
and should not hold request-specific mutable state.

```java
@Component
@RequestScope
class RequestAuditContext {
    private String correlationId;
}
```

Web scopes need an active request. Prototype scope creates a new instance when requested, but Spring
does not manage its full destruction lifecycle.

:::gotcha
Spring hands a prototype bean to its caller and then forgets about it — `@PreDestroy` never runs, and
nothing releases resources automatically. A prototype bean that opens a connection or a file needs an
explicit close call from whoever requested it.
:::

## Bean lifecycle

```java
@Component
class CatalogClient {
    @PostConstruct
    void connect() { /* validate and allocate resources */ }

    @PreDestroy
    void close() { /* release resources */ }
}
```

Avoid network calls in constructors. For coordinated start and stop behavior, use `SmartLifecycle`.
