---
title: SQL Access and Database Initialization
lang: spring-boot
summary: Configure pooled connections, execute SQL, map rows, and initialize development databases.
order: 140
updated: 2026-08-15
entries:
  - name: Configure a DataSource
    anchor: configure-a-datasource
    summary: Create a pooled JDBC DataSource from external configuration.
    keywords: [DataSource, JDBC, URL, username, password]
  - name: Connection pool settings
    anchor: connection-pool-settings
    summary: Bound pool size and acquisition time for the database capacity.
    keywords: [HikariCP, pool, maximum pool size, timeout]
  - name: JdbcClient
    anchor: jdbcclient
    summary: Execute parameterized SQL with a fluent imperative API.
    keywords: [JdbcClient, SQL, query, parameter]
  - name: JdbcTemplate
    anchor: jdbctemplate
    summary: Recognize and maintain the established JDBC helper API.
    keywords: [JdbcTemplate, queryForObject, update]
  - name: Row mapping
    anchor: row-mapping
    summary: Convert result rows into immutable application records.
    keywords: [RowMapper, BeanPropertyRowMapper, record]
  - name: SQL initialization
    anchor: sql-initialization
    summary: Run schema and seed scripts for simple databases.
    keywords: [schema.sql, data.sql, initialization]
  - name: Multiple data sources
    anchor: multiple-data-sources
    summary: Define and qualify separate pools when one is not enough.
    keywords: [multiple DataSource, Qualifier, primary]
---

## Configure a DataSource

Add the JDBC starter and a database driver, then configure the connection:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
    username: orders_app
    password: change-me
```

Boot creates a pooled `DataSource` when JDBC and a supported pool are present. Keep credentials in
environment configuration or a secret mount.

## Connection pool settings

HikariCP is the usual default. Configure it under `spring.datasource.hikari`:

```yaml
spring:
  datasource:
    hikari:
      maximum-pool-size: 20
      connection-timeout: 2s
      max-lifetime: 30m
```

The pool cannot create database capacity. Size it with database limits, application replicas, query
latency, and request concurrency in mind.

## JdbcClient

```java
Optional<Order> order = jdbcClient.sql("""
        select id, customer_id, status
        from orders
        where id = :id
        """)
    .param("id", id)
    .query(Order.class)
    .optional();
```

Named parameters keep values separate from SQL text. Never concatenate request input into a query.

## JdbcTemplate

```java
int changed = jdbcTemplate.update(
    "update orders set status = ? where id = ?",
    status, id);
```

`JdbcTemplate` remains fully supported and is common in existing applications. `JdbcClient` provides
a fluent facade over the same infrastructure.

## Row mapping

```java
RowMapper<Order> mapper = (rs, rowNum) -> new Order(
    rs.getLong("id"),
    rs.getString("customer_id"),
    OrderStatus.valueOf(rs.getString("status"))
);
```

Explicit mapping handles naming and conversions clearly. Reflection-based property mappers are
convenient for stable, direct column-to-property shapes.

## SQL initialization

Boot can execute `schema.sql` and `data.sql`. It initializes embedded databases by default; set
`spring.sql.init.mode=always` only when scripts are intentionally used for an external database.

Use Flyway or Liquibase for production schema history. Do not combine several schema owners.

:::gotcha
`spring.sql.init.mode=always` against a persistent external database re-runs `schema.sql`/`data.sql`
on every startup, not just the first one. Without `IF NOT EXISTS`/idempotent statements, a second
deployment fails on a duplicate table or corrupts seed data.
:::

## Multiple data sources

Define separate `DataSourceProperties` and `DataSource` beans with different prefixes, mark one
`@Primary`, and inject the other with `@Qualifier`. Each pool also needs the correct transaction
manager and migration configuration.
