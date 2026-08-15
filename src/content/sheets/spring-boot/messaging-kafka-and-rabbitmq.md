---
title: Messaging with Kafka and RabbitMQ
lang: spring-boot
summary: Produce and consume messages reliably with Kafka and RabbitMQ, including retry and dead-lettering.
order: 172
updated: 2026-08-15
entries:
  - name: Add Kafka support
    anchor: add-kafka-support
    summary: Connect to a broker and manage bootstrap servers from configuration.
    keywords: [Kafka, starter, bootstrap-servers]
  - name: Produce with KafkaTemplate
    anchor: produce-with-kafkatemplate
    summary: Send keyed records and observe delivery outcomes.
    keywords: [KafkaTemplate, send, CompletableFuture]
  - name: KafkaListener
    anchor: kafkalistener
    summary: Consume records from a topic within a named consumer group.
    keywords: [KafkaListener, consumer group, topic]
  - name: Offsets and acknowledgment
    anchor: offsets-and-acknowledgment
    summary: Choose when a consumed record is considered done.
    keywords: [ack-mode, MANUAL, offset, commit]
  - name: Kafka retry and dead letter topics
    anchor: kafka-retry-and-dead-letter-topics
    summary: Isolate records that repeatedly fail processing.
    keywords: [DefaultErrorHandler, dead letter, retry, DLT]
  - name: Add RabbitMQ support
    anchor: add-rabbitmq-support
    summary: Declare exchanges, queues, and bindings for an AMQP broker.
    keywords: [RabbitMQ, AMQP, starter, exchange]
  - name: RabbitListener
    anchor: rabbitlistener
    summary: Consume messages from a declared queue.
    keywords: [RabbitListener, queue, AMQP]
  - name: Publisher confirms and returns
    anchor: publisher-confirms-and-returns
    summary: Detect broker-side delivery failure for published messages.
    keywords: [ConfirmCallback, ReturnCallback, mandatory]
---

## Add Kafka support

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-kafka</artifactId>
</dependency>
```

```yaml
spring:
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      group-id: orders-service
```

:::version
**Spring Boot 3.5:** add `spring-kafka` directly; Boot manages its version but there is no dedicated
starter. **Spring Boot 4:** use `spring-boot-starter-kafka` — Boot 4's modular auto-configuration
expects the starter to be present, not just the library on the classpath.
:::

## Produce with KafkaTemplate

```java
@Service
class OrderEventPublisher {
    private final KafkaTemplate<String, OrderPlacedEvent> kafka;

    OrderEventPublisher(KafkaTemplate<String, OrderPlacedEvent> kafka) {
        this.kafka = kafka;
    }

    void publish(OrderPlacedEvent event) {
        kafka.send("orders.placed", String.valueOf(event.orderId()), event)
            .whenComplete((result, ex) -> {
                if (ex != null) {
                    log.error("Failed to publish order {}", event.orderId(), ex);
                }
            });
    }
}
```

Key by an ID that groups related records into the same partition, such as the order ID, so ordering
is preserved for that entity. `send` returns a `CompletableFuture`; observe it instead of discarding
delivery failures silently.

## KafkaListener

```java
@Component
class OrderEventListener {
    @KafkaListener(topics = "orders.placed", groupId = "orders-service")
    void onOrderPlaced(OrderPlacedEvent event) {
        fulfillment.schedule(event.orderId());
    }
}
```

Consumers in the same `group-id` share a topic's partitions; each partition is delivered to exactly
one consumer instance in the group. Scale consumption by adding partitions and instances together —
more instances than partitions sit idle.

## Offsets and acknowledgment

```yaml
spring:
  kafka:
    listener:
      ack-mode: manual
```

```java
@KafkaListener(topics = "orders.placed")
void onOrderPlaced(OrderPlacedEvent event, Acknowledgment ack) {
    fulfillment.schedule(event.orderId());
    ack.acknowledge();
}
```

With `ack-mode: manual`, the offset commits only after the handler explicitly acknowledges — a crash
mid-processing redelivers the record instead of silently skipping it. The default auto-commit mode
commits on a timer regardless of whether processing actually succeeded.

## Kafka retry and dead letter topics

```java
@Bean
DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<Object, Object> template) {
    var recoverer = new DeadLetterPublishingRecoverer(template);
    return new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 3));
}
```

After the configured retry attempts are exhausted, the record is published to a `<topic>.DLT` topic
instead of blocking the partition forever on one bad record. Alert on and periodically drain the dead
letter topic — it is a queue of work that still needs a human or a replay job.

## Add RabbitMQ support

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-amqp</artifactId>
</dependency>
```

```java
@Bean
Queue ordersQueue() { return new Queue("orders.placed", true); }

@Bean
DirectExchange ordersExchange() { return new DirectExchange("orders"); }

@Bean
Binding ordersBinding(Queue ordersQueue, DirectExchange ordersExchange) {
    return BindingBuilder.bind(ordersQueue).to(ordersExchange).with("placed");
}
```

Declare exchanges, queues, and bindings as beans; Boot's `AmqpAdmin` creates them on startup. Durable
queues (`true` above) survive a broker restart; messages published while no consumer is connected
still wait on the queue.

## RabbitListener

```java
@Component
class OrderEventListener {
    @RabbitListener(queues = "orders.placed")
    void onOrderPlaced(OrderPlacedEvent event) {
        fulfillment.schedule(event.orderId());
    }
}
```

RabbitMQ acknowledges automatically by default; an exception thrown from the listener triggers a
requeue (or, with retry configured, eventual rejection) rather than a silent commit — the queue model
is push-based, unlike Kafka's pull-based partitions.

## Publisher confirms and returns

```yaml
spring:
  rabbitmq:
    publisher-confirm-type: correlated
    publisher-returns: true
```

```java
rabbitTemplate.setConfirmCallback((correlation, ack, cause) -> {
    if (!ack) log.error("Broker rejected message: {}", cause);
});
rabbitTemplate.setReturnsCallback(returned ->
    log.error("Undeliverable message to {}", returned.getRoutingKey()));
```

A publish call succeeding only means the client sent the frame — confirms report whether the broker
actually accepted it, and returns report an accepted-but-unroutable message (no matching binding).
