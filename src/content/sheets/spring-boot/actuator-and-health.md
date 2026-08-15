---
title: Actuator and Health
lang: spring-boot
summary: Expose secured management information, health groups, probes, and custom diagnostics.
order: 240
updated: 2026-08-15
entries:
  - name: Add Actuator
    anchor: add-actuator
    summary: Add production-ready management features through the Actuator starter.
    keywords: [Actuator, starter, management]
  - name: Expose management endpoints
    anchor: expose-management-endpoints
    summary: Publish only the endpoints operators actually require.
    keywords: [management.endpoints.web.exposure, include, exclude]
  - name: Secure management endpoints
    anchor: secure-management-endpoints
    summary: Apply explicit authorization to sensitive operational data.
    keywords: [Actuator security, EndpointRequest, authorization]
  - name: Health details and groups
    anchor: health-details-and-groups
    summary: Compose different health views for different audiences.
    keywords: [health group, show-details, readiness]
  - name: Liveness and readiness probes
    anchor: liveness-and-readiness-probes
    summary: Tell an orchestrator whether to restart or route traffic.
    keywords: [liveness, readiness, Kubernetes, probe]
  - name: Custom health indicators
    anchor: custom-health-indicators
    summary: Report application-specific dependency health.
    keywords: [HealthIndicator, Health, status]
  - name: Info contributors
    anchor: info-contributors
    summary: Publish safe build and application metadata.
    keywords: [info endpoint, InfoContributor, build info, git info]
  - name: Custom endpoints
    anchor: custom-endpoints
    summary: Expose bounded management operations through Actuator.
    keywords: [Endpoint, ReadOperation, WriteOperation]
  - name: Separate management port
    anchor: separate-management-port
    summary: Isolate management traffic when the deployment network supports it.
    keywords: [management.server.port, address, base path]
---

## Add Actuator

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```

Actuator discovers technology integrations and contributes endpoints, health, metrics, and
observations.

## Expose management endpoints

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,prometheus
```

By default only `health` is exposed over HTTP
(`management.endpoints.web.exposure.include=health`). Never expose every endpoint with a wildcard
without evaluating the data and operations each one reveals.

:::gotcha
`management.endpoints.web.exposure.include=*` also publishes `env`, `beans`, `heapdump`, and
`shutdown` if they are on the classpath. Enumerate the endpoints you actually need instead.
:::

## Secure management endpoints

```java
@Bean
SecurityFilterChain actuatorSecurity(HttpSecurity http) throws Exception {
    return http.securityMatcher(EndpointRequest.toAnyEndpoint())
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(EndpointRequest.to("health", "info")).permitAll()
            .anyRequest().hasRole("OPERATOR"))
        .httpBasic(Customizer.withDefaults())
        .build();
}
```

Use a dedicated `SecurityFilterChain` with `EndpointRequest` matchers, network controls, and operator
credentials. Health probes may be public to the platform while configuration, environment, heap dump,
loggers, and shutdown remain restricted.

## Health details and groups

```yaml
management:
  endpoint:
    health:
      group:
        readiness:
          include: readinessState,db
      show-details: when_authorized
```

Health groups provide different component sets for routing, operators, and public status.

## Liveness and readiness probes

```yaml
management:
  endpoint:
    health:
      probes:
        enabled: true
```

```yaml
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
```

Liveness answers whether the process can recover without restart. It should not depend on a remote
database that could cause every replica to restart together. Readiness answers whether this instance
can currently receive traffic and may include essential dependencies.

## Custom health indicators

```java
@Component("catalog")
class CatalogHealth implements HealthIndicator {
    public Health health() {
        return catalog.isReachable()
            ? Health.up().build()
            : Health.down().withDetail("reason", "timeout").build();
    }
}
```

Keep checks fast, bounded by a timeout, and free of secrets.

## Info contributors

```java
@Component
class FeatureInfoContributor implements InfoContributor {
    public void contribute(Info.Builder builder) {
        builder.withDetail("features", Map.of("audit", true));
    }
}
```

The Maven or Gradle build plugin can generate build metadata (`management.info.build.enabled`); a git
plugin can add commit data. A custom `InfoContributor` may publish version or safe feature state.
Treat the public info endpoint as internet-visible unless secured.

## Custom endpoints

```java
@Component
@Endpoint(id = "catalogCache")
class CatalogCacheEndpoint {
    @ReadOperation
    Map<String, Object> cacheStats() { return catalog.cacheStats(); }

    @WriteOperation
    void evict() { catalog.evictCache(); }
}
```

Use `@Endpoint` with `@ReadOperation` and `@WriteOperation` for operator functions that should work
across HTTP and JMX. Prefer normal controllers for business APIs.

## Separate management port

```yaml
management:
  server:
    port: 9001
    address: 127.0.0.1
```

A separate port is defense in depth only when firewall or service routing actually isolates it.
