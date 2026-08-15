---
title: Request Binding and Validation
lang: spring-boot
summary: Convert HTTP input into typed values and reject invalid requests at the boundary.
order: 90
updated: 2026-08-15
entries:
  - name: Request body DTOs
    anchor: request-body-dtos
    summary: Deserialize JSON into boundary-specific records.
    keywords: [RequestBody, DTO, JSON, record]
  - name: Query and form binding
    anchor: query-and-form-binding
    summary: Bind request parameters into a structured model attribute.
    keywords: [ModelAttribute, query, form, binding]
  - name: Jakarta Bean Validation
    anchor: jakarta-bean-validation
    summary: Validate request objects with declarative constraints.
    keywords: [Valid, NotBlank, Positive, Jakarta Validation]
  - name: Method validation
    anchor: method-validation
    summary: Validate individual controller and service parameters.
    keywords: [Validated, method validation, constraint]
  - name: Custom validators
    anchor: custom-validators
    summary: Express domain constraints that built-in annotations cannot represent.
    keywords: [Constraint, ConstraintValidator, custom validation]
  - name: Multipart file uploads
    anchor: multipart-file-uploads
    summary: Receive files with explicit size and content checks.
    keywords: [MultipartFile, upload, multipart]
  - name: Conversion and formatting
    anchor: conversion-and-formatting
    summary: Parse dates, enums, and domain identifiers consistently.
    keywords: [DateTimeFormat, Converter, Formatter]
---

## Request body DTOs

```java
record CreateOrder(
    String customerId,
    List<LineRequest> lines
) {}

@PostMapping
OrderView create(@RequestBody CreateOrder request) {
    return service.create(request);
}
```

Keep transport DTOs separate from JPA entities. This avoids binding persistence-only fields and lets
the HTTP contract evolve independently.

## Query and form binding

```java
record OrderFilter(String status, @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate since) {}

@GetMapping
List<OrderView> list(@ModelAttribute OrderFilter filter) {
    return service.search(filter);
}
```

`@ModelAttribute` binds request parameters and form fields. It does not read a JSON request body.

:::gotcha
Sending a JSON body to an endpoint that binds with `@ModelAttribute` does not fail — it silently
produces an object with default field values, since none of the JSON keys match a request parameter.
Use `@RequestBody` for JSON, `@ModelAttribute` for query strings and form posts.
:::

## Jakarta Bean Validation

```java
record CreateOrder(
    @NotBlank String customerId,
    @NotEmpty List<@Valid LineRequest> lines
) {}

record LineRequest(@NotBlank String sku, @Positive int quantity) {}

@PostMapping
OrderView create(@Valid @RequestBody CreateOrder request) { /* ... */ }
```

Add `spring-boot-starter-validation`. Use Jakarta `jakarta.validation.*` imports in both Boot 3 and 4.

## Method validation

```java
@RestController
@Validated
class OrderController {
    @GetMapping("/{id}")
    OrderView find(@PathVariable @Positive long id) { /* ... */ }
}
```

Method validation also applies to service methods when the class is proxied. Do not call a validated
method from another method on the same instance and expect proxy interception — see Proxy self
invocation in AOP and Application Events.

## Custom validators

Define an annotation with `@Constraint(validatedBy = ...)` and implement `ConstraintValidator`.
Class-level constraints can compare several fields, such as ensuring a delivery date follows the
order date. Keep database and network lookups out of validators.

## Multipart file uploads

```java
@PostMapping(path = "/imports", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
void upload(@RequestPart MultipartFile file) throws IOException {
    if (file.isEmpty() || file.getSize() > 5_000_000) {
        throw new InvalidImportException();
    }
    importer.read(file.getInputStream());
}
```

Configure `spring.servlet.multipart.max-file-size` and request size, but still validate content type,
actual content, and filename usage in application code.

## Conversion and formatting

`@DateTimeFormat` handles common date/time inputs. Register a `Converter<String, OrderId>` for reusable
domain parsing. Conversion failures become bad requests and should be rendered by the shared error
handler.
