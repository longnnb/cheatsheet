---
title: JSON and Content Negotiation
lang: spring-boot
summary: Control JSON representation and select HTTP converters by media type.
order: 100
updated: 2026-08-15
entries:
  - name: Jackson 2 and Jackson 3
    anchor: jackson-2-and-jackson-3
    summary: Use the JSON generation selected by the Spring Boot major version.
    keywords: [Jackson 2, Jackson 3, JsonMapper, ObjectMapper]
  - name: Records and property names
    anchor: records-and-property-names
    summary: Serialize records and map external field names explicitly.
    keywords: [record, JsonProperty, property]
  - name: Inclusion and unknown fields
    anchor: inclusion-and-unknown-fields
    summary: Decide how absent values and additive input fields are handled.
    keywords: [JsonInclude, JsonIgnoreProperties, unknown properties]
  - name: Date and time formats
    anchor: date-and-time-formats
    summary: Keep wire timestamps explicit and timezone-safe.
    keywords: [Instant, OffsetDateTime, JsonFormat, ISO 8601]
  - name: Customize the JSON mapper
    anchor: customize-the-json-mapper
    summary: Apply application-wide Jackson settings through supported customizers.
    keywords: [JsonMapper, customizer, Module, jackson]
  - name: Content negotiation
    anchor: content-negotiation
    summary: Select response representations with Accept and Content-Type.
    keywords: [Accept, Content-Type, produces, consumes]
  - name: HTTP message converters
    anchor: http-message-converters
    summary: Add a converter without discarding Boot defaults.
    keywords: [HttpMessageConverter, converter, extendMessageConverters]
---

## Jackson 2 and Jackson 3

```java
import tools.jackson.databind.ObjectMapper; // Boot 4 default

record OrderView(long id, String status) {}
```

Spring Boot 4 prefers Jackson 3, whose artifacts and Java packages moved from `com.fasterxml.jackson`
to `tools.jackson`. Use Boot-managed dependencies and its auto-configured mapper instead of creating a
second mapper casually.

:::version
**Spring Boot 3.5:** JSON uses Jackson 2 and `com.fasterxml.jackson.databind.ObjectMapper`. Boot 4 can
manage Jackson 2 for compatibility, but its preferred auto-configuration is Jackson 3. Libraries that
expose Jackson types in public APIs need an explicit migration plan.
:::

## Records and property names

```java
record OrderView(
    long id,
    @JsonProperty("order_status") String status
) {}
```

Records serialize through their components. Use annotations only where the wire contract truly
differs from Java naming; a global naming strategy is better for a consistent API.

## Inclusion and unknown fields

```java
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonIgnoreProperties(ignoreUnknown = true)
record CustomerView(String name, String nickname) {}
```

Ignoring unknown input fields supports additive changes but can hide misspellings. Decide at each API
boundary rather than copying permissive annotations everywhere.

## Date and time formats

Prefer `Instant` for a machine timestamp and `OffsetDateTime` when the original offset matters.
Jackson writes ISO-8601 text with Boot defaults. Avoid numeric timestamps unless the API contract
requires them.

```java
record OrderEvent(Instant occurredAt) {}
```

## Customize the JSON mapper

```yaml
spring:
  jackson:
    default-property-inclusion: non_null
    serialization:
      write-dates-as-timestamps: false
```

```java
@Bean
JsonMapperBuilderCustomizer jsonMapperBuilderCustomizer() {
    return builder -> builder.addModule(new AfterburnerModule());
}
```

Use `spring.jackson.*` properties for simple global settings and Boot-provided mapper customizers for
code-based changes. Register Jackson modules as beans so Boot can apply them to its managed mapper.
Replacing the mapper may disable Boot modules and integration customizations.

## Content negotiation

```java
@GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
OrderView find(@PathVariable long id) { /* ... */ }
```

The request `Content-Type` describes the body being sent; `Accept` describes desired responses.
Unsupported combinations produce 415 or 406 responses.

## HTTP message converters

```java
@Configuration
class WebConfiguration implements WebMvcConfigurer {
    @Override
    public void extendMessageConverters(List<HttpMessageConverter<?>> converters) {
        converters.add(new ProtobufHttpMessageConverter());
    }
}
```

Use `extendMessageConverters` to add or adjust a converter while retaining Boot defaults.

:::gotcha
`configureMessageConverters` replaces the entire list rather than extending it — using it usually
drops Boot's default JSON converter by accident.
:::
