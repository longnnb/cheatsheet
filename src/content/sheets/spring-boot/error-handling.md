---
title: Error Handling
lang: spring-boot
summary: Turn failures into consistent, useful, and security-safe HTTP responses.
order: 110
updated: 2026-08-15
entries:
  - name: ExceptionHandler
    anchor: exceptionhandler
    concept: exception-handling
    summary: Handle a controller exception near its source.
    keywords: [ExceptionHandler, controller, exception]
  - name: ControllerAdvice
    anchor: controlleradvice
    summary: Apply shared error handling across controllers.
    keywords: [RestControllerAdvice, ControllerAdvice, global error]
  - name: ProblemDetail
    anchor: problemdetail
    summary: Return RFC problem details with stable extensions.
    keywords: [ProblemDetail, RFC 9457, application problem json]
  - name: Validation error responses
    anchor: validation-error-responses
    summary: Convert binding failures into field-level client feedback.
    keywords: [MethodArgumentNotValidException, BindingResult, validation]
  - name: Built in error endpoint
    anchor: built-in-error-endpoint
    summary: Understand the fallback error route and ErrorAttributes.
    keywords: [BasicErrorController, ErrorAttributes, error endpoint]
  - name: Safe error details
    anchor: safe-error-details
    summary: Separate public error messages from internal diagnostics.
    keywords: [security, stack trace, message, error id]
---

## ExceptionHandler

```java
@ExceptionHandler(OrderNotFoundException.class)
ResponseEntity<ProblemDetail> notFound(OrderNotFoundException ex) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(
        HttpStatus.NOT_FOUND, ex.getMessage());
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
}
```

A handler in a controller applies locally. Match domain exceptions, not generic `Exception`, so
unexpected failures still reach central logging and a 500 response.

## ControllerAdvice

```java
@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail missing(OrderNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }
}
```

Use one or a few bounded advice classes for a stable API error contract. `@Order` controls precedence
when several advices can handle the same exception.

## ProblemDetail

```java
ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.CONFLICT);
problem.setTitle("Order state conflict");
problem.setDetail("A shipped order cannot be cancelled");
problem.setProperty("code", "ORDER_ALREADY_SHIPPED");
```

Keep extension keys stable and machine-readable. Clients should branch on a documented code or
problem type, not localized human text.

## Validation error responses

```java
@ExceptionHandler(MethodArgumentNotValidException.class)
ProblemDetail invalid(MethodArgumentNotValidException ex) {
    List<Map<String, String>> errors = ex.getBindingResult().getFieldErrors().stream()
        .map(e -> Map.of("field", e.getField(), "code", e.getCode(), "message", e.getDefaultMessage()))
        .toList();
    ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
    problem.setProperty("errors", errors);
    return problem;
}
```

Map field errors to a list such as `{field, code, message}`. Do not return the rejected value for
passwords, tokens, or other sensitive fields.

## Built in error endpoint

```yaml
server:
  error:
    include-message: never
    include-binding-errors: never
    include-stacktrace: never
```

Uncaught failures are routed through Boot error handling, backed by `ErrorAttributes` and
`BasicErrorController`. Customize expected API failures with advice; replace the fallback only when a
single application-wide contract requires it.

## Safe error details

```java
@ExceptionHandler(Exception.class)
ProblemDetail unexpected(Exception ex) {
    String correlationId = UUID.randomUUID().toString();
    log.error("Unhandled error [{}]", correlationId, ex);
    ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
    problem.setProperty("correlationId", correlationId);
    return problem;
}
```

Production responses should not expose stack traces, exception class names, SQL, or internal paths.
Log an opaque correlation ID with the exception and return that ID to the caller.
