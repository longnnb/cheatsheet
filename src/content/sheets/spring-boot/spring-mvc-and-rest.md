---
title: Spring MVC and REST
lang: spring-boot
summary: Build servlet-based HTTP endpoints, responses, views, and static resources.
order: 80
updated: 2026-08-15
entries:
  - name: Add Spring MVC
    anchor: add-spring-mvc
    summary: Add the MVC starter and use the auto-configured embedded server.
    keywords: [webmvc, starter, Tomcat, servlet]
  - name: RestController
    anchor: restcontroller
    summary: Return values directly as HTTP response bodies.
    keywords: [RestController, ResponseBody, REST]
  - name: Request mappings
    anchor: request-mappings
    summary: Map HTTP methods and paths to controller methods.
    keywords: [GetMapping, PostMapping, RequestMapping]
  - name: Path query and header values
    anchor: path-query-and-header-values
    summary: Bind common request inputs to typed method parameters.
    keywords: [PathVariable, RequestParam, RequestHeader]
  - name: ResponseEntity and status codes
    anchor: responseentity-and-status-codes
    summary: Control response status and headers explicitly.
    keywords: [ResponseEntity, HttpStatus, Location]
  - name: Templates and static resources
    anchor: templates-and-static-resources
    summary: Render server-side views and serve packaged browser assets.
    keywords: [Thymeleaf, templates, static, Model]
---

## Add Spring MVC

Add `spring-boot-starter-webmvc`. Boot configures Spring MVC, JSON conversion, validation integration,
an embedded servlet server, and sensible error handling.

:::version
**Spring Boot 3.5:** use `spring-boot-starter-web`. The controller APIs below are otherwise the same.
:::

## RestController

```java
@RestController
@RequestMapping("/orders")
class OrderController {
    @GetMapping("/{id}")
    OrderView find(@PathVariable long id) {
        return new OrderView(id, "PAID");
    }
}
```

`@RestController` combines `@Controller` and `@ResponseBody`. The returned record is serialized by an
HTTP message converter, normally Jackson for JSON.

## Request mappings

```java
@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
ResponseEntity<OrderView> create(@RequestBody CreateOrder request) { /* ... */ }

@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)
void delete(@PathVariable long id) { /* ... */ }
```

Use HTTP-specific composed annotations. Put a shared path on the class and keep method paths short.

## Path query and header values

```java
@GetMapping
List<OrderView> list(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size,
    @RequestHeader(name = "X-Tenant-Id") String tenantId) {
    return service.list(tenantId, page, size);
}
```

Missing required inputs produce a 400 response. For a large set of related query parameters, bind a
dedicated object instead of growing the method signature indefinitely.

:::gotcha
`@RequestParam(defaultValue = ...)` implicitly makes the parameter optional — a caller that misspells
`?page=1` as `?pge=1` gets a silently defaulted result instead of a 400. Reserve `defaultValue` for
inputs where a missing value is genuinely a valid, expected case.
:::

## ResponseEntity and status codes

```java
URI location = URI.create("/orders/" + created.id());
return ResponseEntity.created(location).body(created);

return ResponseEntity.notFound().build();
```

Return `ResponseEntity` when status or headers vary. Use `@ResponseStatus` for a fixed status.

## Templates and static resources

With a template starter such as Thymeleaf, a `@Controller` returns a view name:

```java
@Controller
class OrderPageController {
    @GetMapping("/orders-page")
    String page(Model model) {
        model.addAttribute("orders", service.list());
        return "orders";
    }
}
```

Templates live under `src/main/resources/templates`. Static files under
`src/main/resources/static` are served from the application root.
