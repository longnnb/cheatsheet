---
title: HTTP Clients
lang: spring-boot
summary: Call remote HTTP services with managed builders, timeouts, TLS, and observability.
order: 120
updated: 2026-08-15
entries:
  - name: RestClient
    anchor: restclient
    summary: Make imperative HTTP calls with a fluent client.
    keywords: [RestClient, synchronous, HTTP client]
  - name: HTTP service interfaces
    anchor: http-service-interfaces
    summary: Describe a remote API as an annotated Java interface.
    keywords: [HttpExchange, HttpServiceProxyFactory, declarative client]
  - name: WebClient
    anchor: webclient
    summary: Make non-blocking and streaming HTTP calls.
    keywords: [WebClient, reactive, Mono, Flux]
  - name: RestTemplate for existing applications
    anchor: resttemplate-for-existing-applications
    summary: Maintain older imperative clients while preferring RestClient for new code.
    keywords: [RestTemplate, legacy, builder]
  - name: Timeouts
    anchor: timeouts
    summary: Bound connection and response waits explicitly.
    keywords: [timeout, connect timeout, read timeout]
  - name: SSL bundles
    anchor: ssl-bundles
    summary: Reuse named trust and key material across clients.
    keywords: [SSL bundle, TLS, truststore, keystore]
  - name: Client observability
    anchor: client-observability
    summary: Preserve Boot instrumentation by starting from managed builders.
    keywords: [metrics, tracing, observation, builder]
  - name: Mock remote services
    anchor: mock-remote-services
    summary: Test client behavior without making real network calls.
    keywords: [MockRestServiceServer, mock web server, test]
---

## RestClient

```java
@Bean
RestClient catalogClient(RestClient.Builder builder,
                         OrderClientProperties properties) {
    return builder.baseUrl(properties.baseUrl().toString()).build();
}

OrderView order = client.get()
    .uri("/orders/{id}", id)
    .retrieve()
    .body(OrderView.class);
```

Inject Boot's builder rather than calling `RestClient.create()` so shared customizers, SSL, metrics,
and tracing can apply.

## HTTP service interfaces

```java
interface CatalogApi {
    @GetExchange("/products/{sku}")
    ProductView find(@PathVariable String sku);
}
```

Create a proxy with `HttpServiceProxyFactory` backed by a `RestClientAdapter` or
`WebClientAdapter`. Interfaces centralize paths and transport types but should not leak into domain
logic.

## WebClient

```java
Mono<OrderView> order = webClient.get()
    .uri("/orders/{id}", id)
    .retrieve()
    .bodyToMono(OrderView.class);
```

Use `WebClient` for reactive pipelines or streaming. Calling `block()` on an event-loop thread can
stall the entire server; an imperative MVC application can usually use `RestClient` instead.

## RestTemplate for existing applications

`RestTemplate` remains useful in existing code but is not the preferred API for new imperative
clients. Obtain it from `RestTemplateBuilder` so Boot customization remains active, then migrate
incrementally to `RestClient`.

## Timeouts

```yaml
spring:
  http:
    client:
      connect-timeout: 2s
      read-timeout: 5s
```

Configure connection, response, and pool-acquisition timeouts for the underlying request factory.
Choose values from service-level objectives and retries, not arbitrary long defaults. A client timeout
must be shorter than the caller's overall deadline.

## SSL bundles

```java
@Bean
RestClient catalogClient(RestClient.Builder builder, RestClientSsl ssl) {
    return builder.baseUrl("https://catalog.example")
        .apply(ssl.fromBundle("catalog-client"))
        .build();
}
```

Define key and trust material under `spring.ssl.bundle` and apply a named bundle through the client
builder. This centralizes passwords, protocols, and certificate rotation instead of hand-building an
`SSLContext` in every client.

## Client observability

Managed builders attach observations that produce request duration metrics and trace propagation.
Avoid high-cardinality tags such as raw IDs in URLs; use URI templates.

## Mock remote services

```java
MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
server.expect(requestTo("/products/sku-1"))
    .andRespond(withSuccess("""
        {"sku": "sku-1", "name": "Widget"}
        """, MediaType.APPLICATION_JSON));
```

Use `MockRestServiceServer` for Spring clients when supported, or a local mock HTTP server for
transport-level behavior. Assert method, path, headers, timeout/error mapping, and response decoding.
