---
title: Application Bootstrap and Structure
lang: spring-boot
summary: Start the application, choose scan boundaries, and run code at defined lifecycle points.
order: 20
updated: 2026-08-15
entries:
  - name: SpringBootApplication
    anchor: springbootapplication
    summary: Combine configuration, component scanning, and auto-configuration on the main class.
    keywords: [SpringBootApplication, SpringApplication, main]
  - name: Main class package placement
    anchor: main-class-package-placement
    summary: Put the main class above application packages so default scanning finds components.
    keywords: [package, component scan, entity scan, repository scan]
  - name: Customize SpringApplication
    anchor: customize-springapplication
    summary: Configure startup behavior before the application context is created.
    keywords: [SpringApplicationBuilder, banner, startup]
  - name: Application arguments
    anchor: application-arguments
    summary: Read parsed option and non-option command-line arguments.
    keywords: [ApplicationArguments, command line, option]
  - name: Startup runners
    anchor: startup-runners
    summary: Execute small tasks after the application context is ready.
    keywords: [ApplicationRunner, CommandLineRunner, Order]
  - name: Application events and lifecycle
    anchor: application-events-and-lifecycle
    summary: Observe startup and readiness without guessing initialization order.
    keywords: [ApplicationReadyEvent, event listener, lifecycle]
---

## SpringBootApplication

```java
package com.example.orders;

@SpringBootApplication
public class OrdersApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrdersApplication.class, args);
    }
}
```

`@SpringBootApplication` combines `@Configuration`, `@EnableAutoConfiguration`, and
`@ComponentScan`. Use it once on the primary class; feature configuration belongs in focused
`@Configuration` classes.

## Main class package placement

```text
com.example.orders.OrdersApplication
com.example.orders.api.OrderController
com.example.orders.service.OrderService
com.example.orders.data.OrderRepository
```

Boot uses the main package as the default auto-configuration package. Prefer moving the main class
over adding broad manual scans when sibling packages are missed.

## Customize SpringApplication

```java
public static void main(String[] args) {
    new SpringApplicationBuilder(OrdersApplication.class)
        .bannerMode(Banner.Mode.OFF)
        .logStartupInfo(true)
        .run(args);
}
```

Use the builder for settings needed before the `ApplicationContext` exists. Most behavior belongs in
external configuration instead of hard-coded startup calls.

## Application arguments

```bash
java -jar orders.jar --catalog.refresh=true seed-data.json
```

```java
@Component
class ImportArguments {
    private final boolean refresh;
    private final List<String> files;

    ImportArguments(ApplicationArguments args) {
        this.refresh = args.containsOption("catalog.refresh");
        this.files = args.getNonOptionArgs();
    }

    boolean shouldRefresh() { return refresh; }
    List<String> files() { return files; }
}
```

Option arguments use `--name=value`; remaining tokens are non-option arguments.

## Startup runners

```java
@Component
@Order(10)
class CatalogWarmup implements ApplicationRunner {
    private final CatalogService catalog;

    CatalogWarmup(CatalogService catalog) {
        this.catalog = catalog;
    }

    @Override
    public void run(ApplicationArguments args) {
        catalog.warmCache();
    }
}
```

Keep runners short and idempotent. Database schema changes belong in Flyway or Liquibase.

## Application events and lifecycle

```java
@Component
class ReadyListener {
    @EventListener(ApplicationReadyEvent.class)
    void ready() {
        // The context started and runners completed.
    }
}
```

Use specific events rather than relying on bean construction order. Ready listeners are too late to
define beans and should not delay readiness indefinitely.
