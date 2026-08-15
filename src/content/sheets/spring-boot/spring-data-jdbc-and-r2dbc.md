---
title: Spring Data JDBC and R2DBC
lang: spring-boot
summary: Map simple relational aggregates without a persistence context, blocking or reactive.
order: 155
updated: 2026-08-15
entries:
  - name: Choose JDBC, Data JDBC, or JPA
    anchor: choose-jdbc-data-jdbc-or-jpa
    summary: Pick the persistence layer that matches how much the domain model needs from the ORM.
    keywords: [JdbcClient, Data JDBC, JPA, comparison]
  - name: Data JDBC entities
    anchor: data-jdbc-entities
    summary: Map an aggregate root without lazy loading or a first-level cache.
    keywords: [Table, Id, aggregate, Data JDBC]
  - name: Data JDBC repositories
    anchor: data-jdbc-repositories
    summary: Get CRUD behavior and derived queries without an entity manager.
    keywords: [CrudRepository, Query, Data JDBC]
  - name: Add R2DBC
    anchor: add-r2dbc
    summary: Connect a non-blocking driver for a fully reactive data path.
    keywords: [R2DBC, starter, reactive, driver]
  - name: R2DBC repositories and template
    anchor: r2dbc-repositories-and-template
    summary: Query reactively through a repository or an explicit template.
    keywords: [ReactiveCrudRepository, R2dbcEntityTemplate, Mono, Flux]
  - name: Reactive transactions
    anchor: reactive-transactions
    summary: Keep a multi-step reactive write atomic without blocking.
    keywords: [ReactiveTransactionManager, TransactionalOperator, Transactional]
---

## Choose JDBC, Data JDBC, or JPA

`JdbcClient`/`JdbcTemplate` give full control over SQL with no mapping layer. Data JDBC maps simple
aggregates — one root plus owned child collections — without lazy loading, a persistence context, or
dirty checking: every save writes the whole aggregate. JPA suits a richer object graph with lazy
associations and a shared identity map. Pick JPA by default for a typical domain model; drop to Data
JDBC when its simpler, more predictable write behavior matters more than convenience.

## Data JDBC entities

```java
@Table("orders")
record OrderEntity(
    @Id Long id,
    String customerId,
    @MappedCollection(idColumn = "order_id") List<LineEntity> lines
) {}

@Table("order_lines")
record LineEntity(@Id Long id, String sku, int quantity) {}
```

The aggregate root and its `@MappedCollection` children save and load together. There is no shared
identity map: two lookups of the same row return two distinct objects.

## Data JDBC repositories

```java
interface OrderEntities extends CrudRepository<OrderEntity, Long> {
    List<OrderEntity> findByCustomerId(String customerId);

    @Query("select * from orders where total > :minimum")
    List<OrderEntity> findExpensive(@Param("minimum") BigDecimal minimum);
}
```

Derived queries and `@Query` work the same way as Spring Data JPA. Every `save()` deletes and
re-inserts child collections rather than diffing them — fine for small aggregates, wasteful for large
ones.

## Add R2DBC

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-r2dbc</artifactId>
</dependency>
<dependency>
    <groupId>org.postgresql</groupId>
    <artifactId>r2dbc-postgresql</artifactId>
</dependency>
```

```yaml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/orders
    username: orders_app
    password: change-me
```

R2DBC drivers are non-blocking end to end; the JDBC driver used elsewhere in the application cannot be
reused here. Combine with WebFlux, not with a blocking MVC controller calling `.block()`.

## R2DBC repositories and template

```java
interface OrderEntities extends ReactiveCrudRepository<OrderEntity, Long> {
    Flux<OrderEntity> findByCustomerId(String customerId);
}

Mono<OrderEntity> order = template.select(OrderEntity.class)
    .matching(Query.query(Criteria.where("id").is(id)))
    .one();
```

Repositories fit CRUD and simple queries; `R2dbcEntityTemplate` supports explicit criteria queries and
bulk operations, mirroring the JDBC/`JdbcClient` split.

## Reactive transactions

```java
@Bean
TransactionalOperator transactionalOperator(ReactiveTransactionManager txManager) {
    return TransactionalOperator.create(txManager);
}

Mono<Receipt> checkout(long orderId) {
    return operator.transactional(
        orders.findById(orderId)
            .flatMap(order -> payments.charge(order).thenReturn(order))
            .map(Receipt::from));
}
```

`@Transactional` still works on a method returning `Mono`/`Flux` when a `ReactiveTransactionManager`
bean exists, but `TransactionalOperator` makes the transactional boundary explicit inside a
programmatically assembled pipeline. Neither blocks a thread while waiting on the database.
