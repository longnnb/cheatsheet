---
title: Spring Data JPA and Transactions
lang: spring-boot
summary: Map entities, query repositories, and keep transaction boundaries in the service layer.
order: 150
updated: 2026-08-15
entries:
  - name: JPA entities
    anchor: jpa-entities
    summary: Map a mutable persistence type with an identifier.
    keywords: [Entity, Id, GeneratedValue, JPA]
  - name: Repository interfaces
    anchor: repository-interfaces
    summary: Get CRUD and paging behavior from a Spring Data interface.
    keywords: [JpaRepository, CrudRepository, repository]
  - name: Derived queries and Query
    anchor: derived-queries-and-query
    summary: Express simple queries by method name and complex queries explicitly.
    keywords: [query derivation, Query, JPQL]
  - name: Paging and sorting
    anchor: paging-and-sorting
    summary: Bound result sets and request stable ordering.
    keywords: [Pageable, Page, Sort, Slice]
  - name: Relationships and fetch plans
    anchor: relationships-and-fetch-plans
    summary: Load entity graphs deliberately and avoid accidental query storms.
    keywords: [OneToMany, ManyToOne, EntityGraph, N plus 1]
  - name: Transactional service boundaries
    anchor: transactional-service-boundaries
    summary: Commit one application use case atomically.
    keywords: [Transactional, transaction, service]
  - name: Rollback propagation and self invocation
    anchor: rollback-propagation-and-self-invocation
    summary: Understand proxy interception and default rollback behavior.
    keywords: [rollback, propagation, proxy, self invocation]
  - name: Auditing and Open EntityManager in View
    anchor: auditing-and-open-entitymanager-in-view
    summary: Capture persistence timestamps and avoid lazy database work in views.
    keywords: [CreatedDate, LastModifiedDate, open in view, lazy]
---

## JPA entities

```java
@Entity
@Table(name = "orders")
class OrderEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String customerId;

    protected OrderEntity() {}
}
```

Use `jakarta.persistence.*` imports. Keep API DTOs separate so clients cannot bind persistence state.

## Repository interfaces

```java
interface OrderRepository extends JpaRepository<OrderEntity, Long> {
    List<OrderEntity> findByCustomerId(String customerId);
}
```

Spring Data creates the implementation. Expose repository interfaces to services, not controllers,
so HTTP behavior does not become the transaction boundary.

## Derived queries and Query

```java
List<OrderEntity> findByStatusOrderByCreatedAtDesc(OrderStatus status);

@Query("select o from OrderEntity o where o.total > :minimum")
List<OrderEntity> findExpensive(@Param("minimum") BigDecimal minimum);
```

Use derived names for short, obvious predicates. Switch to explicit JPQL, specifications, or a custom
repository when a name becomes a sentence.

## Paging and sorting

```java
Page<OrderEntity> page = repository.findAll(
    PageRequest.of(pageNumber, 20, Sort.by("createdAt").descending())
);
```

`Page` runs a count query; use `Slice` when only the existence of another page matters. Always apply a
stable order for repeatable paging.

## Relationships and fetch plans

Default collection relationships to lazy loading and fetch what the use case needs with an entity
graph or explicit query. Do not serialize entities directly: traversing relationships can issue many
queries or recurse through cycles.

## Transactional service boundaries

```java
@Service
class CheckoutService {
    @Transactional
    public Receipt checkout(long orderId) {
        OrderEntity order = orders.findById(orderId).orElseThrow();
        order.markPaid();
        payments.record(orderId);
        return Receipt.from(order);
    }
}
```

The public service method represents one atomic use case. Keep remote calls out of long database
transactions when possible.

## Rollback propagation and self invocation

Unchecked exceptions roll back by default; checked exceptions do not unless configured. The
`@Transactional` behavior is normally applied through a proxy, so a method calling another
transactional method on `this` bypasses new interception — see Proxy self invocation in AOP and
Application Events for why, and the workarounds.

Use non-default propagation and isolation only for a documented consistency requirement.

## Auditing and Open EntityManager in View

Enable JPA auditing for `@CreatedDate` and `@LastModifiedDate` fields. Supply an `AuditorAware` when
user identity is required.

Consider `spring.jpa.open-in-view=false` for APIs. Map entities to DTOs inside the service transaction
instead of allowing lazy SQL during response rendering.

:::gotcha
`spring.jpa.open-in-view` defaults to `true`. That keeps the persistence context open for the whole
request, so a lazy association accessed while rendering the response triggers an unplanned query
outside any explicit transaction — masking N+1 problems until load reveals them.
:::
