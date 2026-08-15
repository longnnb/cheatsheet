---
title: AOP and Application Events
lang: spring-boot
summary: Add cross-cutting behavior with proxies and aspects, and decouple components with events.
order: 35
updated: 2026-08-15
entries:
  - name: Add AOP support
    anchor: add-aop-support
    summary: Bring in AspectJ annotation parsing for proxy-based aspects.
    keywords: [AOP, AspectJ, starter, Aspect]
  - name: Aspect and Around advice
    anchor: aspect-and-around-advice
    summary: Wrap method calls to measure, log, or guard behavior.
    keywords: [Aspect, Around, ProceedingJoinPoint, advice]
  - name: Pointcut expressions
    anchor: pointcut-expressions
    summary: Select which methods an aspect applies to.
    keywords: [Pointcut, execution, expression]
  - name: JDK and CGLIB proxies
    anchor: jdk-and-cglib-proxies
    summary: Understand what Boot actually wraps a bean with.
    keywords: [proxy, CGLIB, JDK proxy, proxyTargetClass]
  - name: Proxy self invocation
    anchor: proxy-self-invocation
    summary: Recognize why calling another method on the same instance skips advice.
    keywords: [self invocation, proxy, this, Transactional, Async]
  - name: Advice ordering
    anchor: advice-ordering
    summary: Control which aspect runs first when several apply to one method.
    keywords: [Order, Ordered, advice ordering]
  - name: Publish application events
    anchor: publish-application-events
    summary: Announce a domain occurrence without coupling to its listeners.
    keywords: [ApplicationEventPublisher, publishEvent, event]
  - name: EventListener
    anchor: eventlistener
    summary: React to a published event synchronously.
    keywords: [EventListener, listener, event]
  - name: TransactionalEventListener
    anchor: transactionaleventlistener
    summary: Run a listener only after the publishing transaction commits.
    keywords: [TransactionalEventListener, AFTER_COMMIT, transaction]
  - name: Asynchronous event listeners
    anchor: asynchronous-event-listeners
    summary: Move listener work off the publishing thread.
    keywords: [Async, EventListener, background]
---

## Add AOP support

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-aspectj</artifactId>
</dependency>
```

Boot auto-configures proxy creation for `@Aspect` beans as soon as Spring AOP is on the classpath —
no `@EnableAspectJAutoProxy` needed. The starter mainly brings in AspectJ's pointcut-expression
parser; execution stays proxy-based, not AspectJ compile/load-time weaving.

:::version
**Spring Boot 3.5:** this starter is `spring-boot-starter-aop`. Boot 4 renamed it to
`spring-boot-starter-aspectj` to clarify that it is about annotation parsing, not full AspectJ
weaving — skip it if nothing in the application declares an `@Aspect`.
:::

## Aspect and Around advice

```java
@Aspect
@Component
class TimingAspect {
    private static final Logger log = LoggerFactory.getLogger(TimingAspect.class);

    @Around("execution(* com.example.orders.service.*.*(..))")
    Object logDuration(ProceedingJoinPoint call) throws Throwable {
        long start = System.nanoTime();
        try {
            return call.proceed();
        } finally {
            log.info("{} took {}ms", call.getSignature(), (System.nanoTime() - start) / 1_000_000);
        }
    }
}
```

`@Around` advice controls whether and how the original method runs; `@Before`, `@After`, and
`@AfterThrowing` cannot skip or replace the call. Keep aspects narrow — logging, timing, and
authorization checks fit; business logic belongs in the service itself.

## Pointcut expressions

```java
@Pointcut("execution(* com.example.orders.service.*.*(..))")
void serviceLayer() {}

@Pointcut("@annotation(org.springframework.transaction.annotation.Transactional)")
void transactional() {}
```

A named `@Pointcut` method can be reused across several advice annotations by referencing its method
name. Match by package and type for a layer, or by annotation for a cross-cutting cause, rather than
enumerating individual methods.

## JDK and CGLIB proxies

```yaml
spring:
  aop:
    proxy-target-class: true # Boot's default
```

A bean implementing an interface can still get a CGLIB subclass proxy, because Boot defaults
`proxy-target-class` to `true`. Set it to `false` to prefer JDK dynamic proxies when every advised
bean is injected only by interface type.

## Proxy self invocation

```java
@Service
class OrderService {
    private final OrderService self;

    OrderService(@Lazy OrderService self) {
        this.self = self; // injects the proxy, not the raw bean
    }

    void placeOrder(Order order) {
        self.chargeCustomer(order); // goes through the proxy: advice applies
    }

    @Transactional
    void chargeCustomer(Order order) { /* ... */ }
}
```

`this.chargeCustomer(order)` from inside `placeOrder` would bypass the proxy entirely — no
transaction, no `@Async`, no `@Cacheable`, no custom aspect. Advice only runs when a call arrives
through the proxy from *outside* the bean. Injecting a `@Lazy` self-reference works but is a code
smell; splitting the advised method into a separate collaborator bean is usually clearer.

:::gotcha
Self-invocation is the single most common Spring AOP bug. Any warning elsewhere in this section about
`@Transactional`, `@Async`, `@Cacheable`, or `@Validated` "not applying" traces back to this: the
call came from `this`, not from a caller holding the proxy.
:::

## Advice ordering

```java
@Aspect
@Component
@Order(1)
class SecurityAspect { }

@Aspect
@Component
@Order(2)
class LoggingAspect { }
```

Lower `@Order` values run earlier on the way in and later on the way out, wrapping like nested
layers. Order aspects explicitly whenever more than one can match the same join point — default
ordering between aspects is otherwise unspecified.

## Publish application events

```java
record OrderPlacedEvent(long orderId) {}

@Component
class OrderEvents {
    private final ApplicationEventPublisher publisher;

    OrderEvents(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    void orderPlaced(Order order) {
        publisher.publishEvent(new OrderPlacedEvent(order.id()));
    }
}
```

Events decouple a publisher from however many listeners react to it. Prefer a plain record over
extending `ApplicationEvent`; Boot's event infrastructure supports arbitrary event objects.

## EventListener

```java
@Component
class OrderPlacedNotifier {
    @EventListener
    void onOrderPlaced(OrderPlacedEvent event) {
        notifications.send(event.orderId());
    }
}
```

Listeners run synchronously on the publishing thread by default, in the same call stack as
`publishEvent`. An exception in a listener propagates back to the publisher unless handled.

## TransactionalEventListener

```java
@Component
class OrderPlacedAuditor {
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onOrderPlaced(OrderPlacedEvent event) {
        audit.record(event.orderId());
    }
}
```

Use this to react only to state that actually persisted — sending a confirmation email before a
rollback would otherwise notify customers about an order that never happened.

:::gotcha
If no transaction is active when the event publishes, a `@TransactionalEventListener` does not run
by default. Set `fallbackExecution = true` on the annotation when the listener must also handle the
non-transactional case.
:::

## Asynchronous event listeners

```java
@Configuration
@EnableAsync
class AsyncConfiguration { }

@Async
@EventListener
void onOrderPlaced(OrderPlacedEvent event) {
    slowIntegration.notify(event.orderId());
}
```

Requires `@EnableAsync` and a configured executor (see Async Tasks and Scheduling). The publisher
does not wait for an async listener and does not observe its exceptions — log failures explicitly
inside the listener.
