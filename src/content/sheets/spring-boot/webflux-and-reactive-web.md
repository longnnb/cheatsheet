---
title: WebFlux and Reactive Web
lang: spring-boot
summary: Build non-blocking HTTP endpoints and know when reactive execution is appropriate.
order: 130
updated: 2026-08-15
entries:
  - name: Choose MVC or WebFlux
    anchor: choose-mvc-or-webflux
    summary: Select an execution model based on the complete dependency chain.
    keywords: [MVC, WebFlux, reactive, blocking]
  - name: Add WebFlux
    anchor: add-webflux
    summary: Configure a reactive web application and server.
    keywords: [starter-webflux, Reactor Netty, reactive server]
  - name: Annotated reactive controllers
    anchor: annotated-reactive-controllers
    summary: Return Mono and Flux from familiar controller annotations.
    keywords: [Mono, Flux, RestController, reactive controller]
  - name: Functional routes
    anchor: functional-routes
    summary: Define routes and handlers as composable functions.
    keywords: [RouterFunction, ServerRequest, ServerResponse]
  - name: Reactive error handling
    anchor: reactive-error-handling
    summary: Map failures inside a reactive pipeline.
    keywords: [onErrorResume, WebExceptionHandler, error]
  - name: Blocking boundaries
    anchor: blocking-boundaries
    summary: Isolate unavoidable blocking work from event-loop threads.
    keywords: [boundedElastic, blocking, event loop]
  - name: Reactive tests
    anchor: reactive-tests
    summary: Test endpoints and publishers without starting a production server.
    keywords: [WebTestClient, StepVerifier, test]
---

## Choose MVC or WebFlux

Choose WebFlux when request processing can remain non-blocking end to end or requires many concurrent
streams. A blocking database driver inside a reactive controller removes most benefits and adds
complexity. MVC with virtual threads is often simpler for blocking application stacks.

## Add WebFlux

Add `spring-boot-starter-webflux`. Reactor Netty is the default server. When both MVC and WebFlux
starters are present, Boot normally selects MVC; set the application type only when the mixed
classpath is intentional.

## Annotated reactive controllers

```java
@RestController
@RequestMapping("/orders")
class ReactiveOrderController {
    @GetMapping("/{id}")
    Mono<OrderView> find(@PathVariable long id) {
        return orders.find(id);
    }

    @GetMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<OrderEvent> events() {
        return orders.events();
    }
}
```

Do not call `subscribe()` in a controller. Return the publisher so the web runtime controls demand,
cancellation, errors, and request completion.

## Functional routes

```java
@Bean
RouterFunction<ServerResponse> orderRoutes(OrderHandler handler) {
    return RouterFunctions.route()
        .GET("/orders/{id}", handler::find)
        .POST("/orders", handler::create)
        .build();
}
```

Functional and annotated endpoints can coexist. Pick one dominant style per feature.

## Reactive error handling

```java
return repository.findById(id)
    .switchIfEmpty(Mono.error(new OrderNotFoundException(id)))
    .onErrorResume(RemoteTimeoutException.class, ex -> fallback(id));
```

Use local operators for recoverable domain behavior and a global WebFlux error handler for the public
HTTP error contract.

## Blocking boundaries

```java
Mono.fromCallable(() -> legacyClient.load(id))
    .subscribeOn(Schedulers.boundedElastic());
```

This protects event-loop threads but does not make the underlying call non-blocking. Bound concurrency
and prefer a native reactive driver when sustained scale requires it.

## Reactive tests

`WebTestClient` exercises routes and response bodies. `StepVerifier` tests publisher values, errors,
completion, and virtual time without sleeps.
