---
title: WebSocket, SSE, and GraphQL
lang: spring-boot
summary: Push updates to clients over WebSocket and server-sent events, and serve a GraphQL schema.
order: 135
updated: 2026-08-15
entries:
  - name: Add WebSocket support
    anchor: add-websocket-support
    summary: Register STOMP endpoints over a WebSocket connection.
    keywords: [WebSocket, starter, STOMP, endpoint]
  - name: STOMP message mappings
    anchor: stomp-message-mappings
    summary: Route inbound STOMP frames to handler methods and broadcast to subscribers.
    keywords: [MessageMapping, SendTo, STOMP, broker]
  - name: Server sent events with MVC
    anchor: server-sent-events-with-mvc
    summary: Stream incremental updates over plain HTTP from a servlet controller.
    keywords: [SseEmitter, text event-stream, MVC]
  - name: Server sent events with WebFlux
    anchor: server-sent-events-with-webflux
    summary: Stream a Flux directly as an event source.
    keywords: [Flux, TEXT_EVENT_STREAM, WebFlux]
  - name: Add Spring for GraphQL
    anchor: add-spring-for-graphql
    summary: Serve a schema-first GraphQL API over HTTP.
    keywords: [GraphQL, starter, schema, graphql-java]
  - name: Query and mutation mappings
    anchor: query-and-mutation-mappings
    summary: Resolve schema fields with typed controller methods.
    keywords: [QueryMapping, MutationMapping, SchemaMapping, Argument]
  - name: GraphQL error handling
    anchor: graphql-error-handling
    summary: Map domain exceptions to typed GraphQL errors.
    keywords: [DataFetcherExceptionResolver, GraphQLError, error]
---

## Add WebSocket support

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```

```java
@Configuration
@EnableWebSocketMessageBroker
class WebSocketConfiguration implements WebSocketMessageBrokerConfigurer {
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").withSockJS();
    }

    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }
}
```

The simple in-memory broker suits development and single-instance deployments. Multi-instance
deployments need a STOMP relay to an external broker (RabbitMQ or ActiveMQ) so subscribers on other
instances receive the same messages.

## STOMP message mappings

```java
@Controller
class OrderStatusController {
    @MessageMapping("/orders/{id}/watch")
    @SendTo("/topic/orders/{id}")
    OrderStatusUpdate watch(@DestinationVariable long id) {
        return orders.currentStatus(id);
    }
}
```

A client sends to `/app/orders/{id}/watch`; the return value broadcasts to everyone subscribed to
`/topic/orders/{id}`. Use `SimpMessagingTemplate` to push updates from outside a message-handling
method, such as from a service reacting to a database change.

## Server sent events with MVC

```java
@GetMapping(path = "/orders/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
SseEmitter watch(@PathVariable long id) {
    SseEmitter emitter = new SseEmitter(Duration.ofMinutes(5).toMillis());
    orders.onStatusChange(id, status -> {
        try {
            emitter.send(status);
        } catch (IOException ex) {
            emitter.completeWithError(ex);
        }
    });
    return emitter;
}
```

`SseEmitter` works on a servlet (MVC) stack without adding WebFlux. Complete or time out the emitter
explicitly — a forgotten one leaks a request thread and a client connection.

## Server sent events with WebFlux

```java
@GetMapping(path = "/orders/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
Flux<OrderStatusUpdate> watch(@PathVariable long id) {
    return orders.statusUpdates(id);
}
```

Returning a `Flux` with `TEXT_EVENT_STREAM_VALUE` is enough — WebFlux handles chunked encoding,
backpressure, and client disconnects without an emitter object.

## Add Spring for GraphQL

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-graphql</artifactId>
</dependency>
```

```graphql
# src/main/resources/graphql/orders.graphqls
type Order {
    id: ID!
    status: String!
}

type Query {
    order(id: ID!): Order
}
```

Boot serves the schema at `/graphql` and auto-configures GraphiQL for local exploration when the
`spring.graphql.graphiql.enabled` property is set.

## Query and mutation mappings

```java
@Controller
class OrderGraphQlController {
    @QueryMapping
    OrderView order(@Argument long id) {
        return orders.find(id);
    }

    @MutationMapping
    OrderView cancelOrder(@Argument long id) {
        return orders.cancel(id);
    }
}
```

`@QueryMapping` and `@MutationMapping` bind to the field name matching the method name by default;
`@SchemaMapping` resolves a field on a specific type, including nested and computed fields.

## GraphQL error handling

```java
@Component
class OrderExceptionResolver implements DataFetcherExceptionResolver {
    public Mono<List<GraphQLError>> resolveException(Throwable ex, DataFetchingEnvironment env) {
        if (ex instanceof OrderNotFoundException) {
            return Mono.just(List.of(GraphqlErrorBuilder.newError(env)
                .errorType(ErrorType.NOT_FOUND)
                .message(ex.getMessage())
                .build()));
        }
        return Mono.empty();
    }
}
```

Unmapped exceptions become a generic `INTERNAL_ERROR` with the message suppressed by default. Map
expected domain exceptions explicitly rather than letting internal details leak into error responses.
