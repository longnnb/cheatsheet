---
title: NoSQL and Caching
lang: spring-boot
summary: Use MongoDB and Redis integrations, then cache expensive results deliberately.
order: 170
updated: 2026-08-15
entries:
  - name: MongoDB configuration
    anchor: mongodb-configuration
    summary: Connect a Boot application to MongoDB from external configuration.
    keywords: [MongoDB, URI, spring.data.mongodb]
  - name: MongoDB repositories and template
    anchor: mongodb-repositories-and-template
    summary: Choose repository methods or explicit MongoTemplate operations.
    keywords: [MongoRepository, MongoTemplate, Document]
  - name: Redis configuration and template
    anchor: redis-configuration-and-template
    summary: Store key-value data through managed Redis connections.
    keywords: [Redis, RedisTemplate, StringRedisTemplate]
  - name: Enable caching
    anchor: enable-caching
    summary: Activate Spring cache interception and a configured provider.
    keywords: [EnableCaching, CacheManager, cache]
  - name: Cacheable CachePut and CacheEvict
    anchor: cacheable-cacheput-and-cacheevict
    summary: Read through, refresh, and invalidate cached method results.
    keywords: [Cacheable, CachePut, CacheEvict]
  - name: Cache keys TTL and serialization
    anchor: cache-keys-ttl-and-serialization
    summary: Make cache identity, expiry, and wire formats stable.
    keywords: [TTL, key, serialization, Redis cache]
  - name: Choose a cache provider
    anchor: choose-a-cache-provider
    summary: Match local or shared caching to consistency needs.
    keywords: [Caffeine, Redis, cache provider, distributed]
---

## MongoDB configuration

Add `spring-boot-starter-data-mongodb` and configure a URI:

```yaml
spring:
  mongodb:
    uri: mongodb://localhost:27017/orders
```

:::version
**Spring Boot 3.5:** the property is `spring.data.mongodb.uri`. Boot 4 moved MongoDB configuration
off the `spring.data.mongodb` namespace to `spring.mongodb`; Redis configuration was not affected and
stays under `spring.data.redis` in both lines.
:::

## MongoDB repositories and template

```java
@Document("orders")
record OrderDocument(@Id String id, String customerId, String status) {}

interface OrderDocuments extends MongoRepository<OrderDocument, String> {
    List<OrderDocument> findByCustomerId(String customerId);
}
```

Repositories fit aggregate CRUD and simple queries. `MongoTemplate` supports explicit queries,
updates, aggregation pipelines, and bulk operations.

## Redis configuration and template

Add `spring-boot-starter-data-redis`. Boot configures a connection factory and templates from the
`spring.data.redis.*` connection properties:

```yaml
spring:
  data:
    redis:
      host: localhost
      port: 6379
```

```java
stringRedisTemplate.opsForValue()
    .set("order:" + id, json, Duration.ofMinutes(5));
```

Choose serializers deliberately; changing a Java-native serialization format can make deployed cache
data unreadable.

## Enable caching

```java
@Configuration
@EnableCaching
class CacheConfiguration { }
```

Boot configures a `CacheManager` when a supported provider is present. Cache annotations work through
Spring proxies (see AOP and Application Events), so same-instance calls bypass interception.

## Cacheable CachePut and CacheEvict

```java
@Cacheable(cacheNames = "orders", key = "#id")
public OrderView find(long id) { /* load */ }

@CachePut(cacheNames = "orders", key = "#result.id")
public OrderView update(UpdateOrder request) { /* save */ }

@CacheEvict(cacheNames = "orders", key = "#id")
public void delete(long id) { /* delete */ }
```

Cache only stable, expensive results. Never cache a user-specific result without including the
authorization context in the key.

:::gotcha
`@Cacheable(key = "#id")` on a method that also depends on the caller's permissions caches across
users: the first caller's result — including any fields scoped to their access — gets served to the
next caller who requests the same `id`. Include the tenant or principal in the key whenever the
result varies by who is asking.
:::

## Cache keys TTL and serialization

Keys are part of the operational contract: include tenant and schema version when needed. Configure a
finite TTL for stale-tolerant data and explicit Redis value serialization. Prevent cache stampedes
with provider features, synchronization, or request coalescing where necessary.

## Choose a cache provider

Caffeine is fast and local to one instance; Redis is shared and survives instance replacement.
Caching is not a consistency mechanism. The database or source service remains authoritative.
