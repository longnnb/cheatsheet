---
title: Developer Tools and Dev Services
lang: spring-boot
summary: Shorten the local feedback loop and connect reproducible development services.
order: 70
updated: 2026-08-15
entries:
  - name: Add DevTools
    anchor: add-devtools
    summary: Enable development-time restart without packaging DevTools in production.
    keywords: [DevTools, dependency, developmentOnly, optional]
  - name: Automatic restart and LiveReload
    anchor: automatic-restart-and-livereload
    summary: Restart when classpath files change and refresh browser assets.
    keywords: [restart, LiveReload, trigger file]
  - name: Development only defaults
    anchor: development-only-defaults
    summary: Keep convenient local behavior from leaking into production.
    keywords: [development, defaults, devtools properties]
  - name: Docker Compose support
    anchor: docker-compose-support
    summary: Start and stop services from compose.yaml with the application.
    keywords: [Docker Compose, compose.yaml, lifecycle]
  - name: Testcontainers as development services
    anchor: testcontainers-as-development-services
    summary: Launch real infrastructure from a development-only Java entrypoint.
    keywords: [Testcontainers, development, container, SpringApplication.from]
  - name: Service connections
    anchor: service-connections
    summary: Derive connection details from recognized containers.
    keywords: [ServiceConnection, ConnectionDetails, Testcontainers]
  - name: Safe local overrides
    anchor: safe-local-overrides
    summary: Keep personal paths and credentials outside version control.
    keywords: [local configuration, gitignore, secrets, override]
---

## Add DevTools

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-devtools</artifactId>
    <optional>true</optional>
</dependency>
```

```groovy
developmentOnly 'org.springframework.boot:spring-boot-devtools'
```

Boot excludes DevTools from repackaged production archives. Never enable remote DevTools on an
untrusted network.

## Automatic restart and LiveReload

DevTools watches classpath directories and restarts after compiled classes change. IDEs must actually
compile saved files. Use `spring.devtools.restart.trigger-file=.reloadtrigger` when large projects
restart too often.

## Development only defaults

DevTools adjusts caching and logging for feedback, not production performance. Make required behavior
explicit instead of relying on development defaults.

## Docker Compose support

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-docker-compose</artifactId>
    <scope>runtime</scope>
</dependency>
```

With `compose.yaml` in the project root, Boot can start services, create supported connection details,
and stop them at shutdown. Configure lifecycle management when applications share a stack.

## Testcontainers as development services

```java
public class TestOrdersApplication {
    public static void main(String[] args) {
        SpringApplication.from(OrdersApplication::main)
            .with(Containers.class)
            .run(args);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Containers {
        @Bean
        @ServiceConnection
        PostgreSQLContainer<?> postgres() {
            return new PostgreSQLContainer<>("postgres:17-alpine");
        }
    }
}
```

Keep this launcher under test sources so container libraries stay out of production.

## Service connections

`@ServiceConnection` creates technology-specific `ConnectionDetails` from a recognized container,
including its random mapped port. Use `@DynamicPropertySource` for unsupported services.

## Safe local overrides

```yaml
spring:
  config:
    import: optional:file:./application-local.yaml
```

Gitignore the local file and commit a non-secret example. Prefer a local secret manager or mounted
configuration tree for credentials.
