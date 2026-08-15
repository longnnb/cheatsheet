---
title: JSON with Jackson
lang: java
summary: Parse and generate JSON with Jackson, an external library rather than part of Java 21.
order: 217
updated: 2026-08-15
entries:
  - name: Adding Jackson
    anchor: adding-jackson
    summary: Add the external jackson-databind dependency; Java 21 has no standard JSON object mapper.
    keywords: [Jackson, dependency, jackson-databind, Maven, Gradle]
  - name: Objects and records
    anchor: objects-and-records
    summary: Convert JSON to records or objects and serialize values back to JSON text.
    keywords: [ObjectMapper, readValue, writeValueAsString, record, JsonProperty]
  - name: Generic collections
    anchor: generic-collections
    summary: Preserve a generic type such as List User with TypeReference.
    keywords: [TypeReference, List, generics, type erasure]
  - name: Unknown fields and mapper reuse
    anchor: unknown-fields-and-mapper-reuse
    summary: Decide how schema changes are handled and reuse the thread-safe configured mapper.
    keywords: [FAIL_ON_UNKNOWN_PROPERTIES, ObjectMapper, ObjectReader, ObjectWriter]
---

## Adding Jackson

Java 21 has no standard JSON object mapper. Jackson is a third-party dependency, separate from the
built-in [HTTP Client](/java/http-client):

```xml
<dependency>
    <groupId>com.fasterxml.jackson.core</groupId>
    <artifactId>jackson-databind</artifactId>
    <version><!-- choose and centrally manage a current compatible version --></version>
</dependency>
```

Use a dependency-management BOM in a real application rather than copying an old version from a
cheatsheet. Do not deserialize untrusted input into arbitrary polymorphic types.

## Objects and records

```java
record User(String name, int age) {}

ObjectMapper mapper = new ObjectMapper();

User user = mapper.readValue("{\"name\":\"Ada\",\"age\":36}", User.class);
String json = mapper.writeValueAsString(user); // {"name":"Ada","age":36}

record Product(@JsonProperty("product_name") String name, double price) {}
Product product = mapper.readValue("{\"product_name\":\"Book\",\"price\":12.5}", Product.class);
```

`readValue` and `writeValueAsString` throw Jackson processing exceptions. Handle them at the I/O or
application boundary rather than swallowing malformed input and continuing with partial state.

## Generic collections

`List<User>.class` cannot exist because of type erasure. An anonymous `TypeReference` captures the
full generic type in its superclass metadata:

```java
String jsonArray = "[{\"name\":\"Ada\",\"age\":36}]";
List<User> users = mapper.readValue(
    jsonArray,
    new TypeReference<List<User>>() {}
);
```

## Unknown fields and mapper reuse

```java
ObjectMapper mapper = new ObjectMapper()
    .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

ObjectReader userReader = mapper.readerFor(User.class);
ObjectWriter userWriter = mapper.writerFor(User.class);
```

Configure an `ObjectMapper` once and reuse it; normal reads and writes are thread-safe after
configuration. Decide unknown-field behavior deliberately: ignoring fields supports additive API
changes, while failing fast catches misspellings and unexpected schemas. `ObjectReader` and
`ObjectWriter` are immutable configured views that make per-type intent explicit.
