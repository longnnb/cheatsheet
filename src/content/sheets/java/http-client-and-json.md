---
title: HTTP Client & JSON
lang: java
summary: java.net.http.HttpClient for sync/async requests, plus a JSON library — the JDK ships neither a JSON parser.
order: 215
updated: 2026-08-15
entries:
  - name: Building an HttpClient
    anchor: building-an-httpclient
    summary: A thread-safe, reusable client — build it once, not per request.
    keywords: [HttpClient, newHttpClient, builder, connectTimeout, HTTP/2]
  - name: GET and reading a response
    anchor: get-and-reading-a-response
    summary: HttpRequest/HttpResponse, and the BodyHandlers that decide how the response body is read.
    keywords: [HttpRequest, HttpResponse, BodyHandlers, statusCode, headers, send]
  - name: POST with a body
    anchor: post-with-a-body
    summary: BodyPublishers for sending a request body, and setting Content-Type.
    keywords: [BodyPublishers, POST, Content-Type, form data]
  - name: Async requests
    anchor: async-requests
    summary: sendAsync returns a CompletableFuture instead of blocking the calling thread.
    keywords: [sendAsync, CompletableFuture, non-blocking]
  - name: JSON with Jackson
    anchor: json-with-jackson
    summary: ObjectMapper for converting between JSON and records/objects — a third-party dependency.
    keywords: [Jackson, ObjectMapper, readValue, writeValueAsString, TypeReference, JsonProperty, Gson]
---

## Building an HttpClient

```java
HttpClient client = HttpClient.newHttpClient(); // sensible defaults, thread-safe, reusable across requests

HttpClient configured = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(10))
    .followRedirects(HttpClient.Redirect.NORMAL)
    .version(HttpClient.Version.HTTP_2)          // HTTP/2 by default already; falls back to 1.1 if unsupported
    .build();
```

:::tip
An `HttpClient` is expensive to set up (connection pool, thread resources) but safe to share and
reuse across any number of requests and threads — build one per application (or per logical
destination), not one per call. This mirrors the same "build once, reuse" advice as
`ExecutorService` (see [Concurrency Basics](/java/concurrency#executorservice)).
:::

## GET and reading a response

```java
HttpClient client = HttpClient.newHttpClient();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.example.com/users/1"))
    .header("Accept", "application/json")
    .GET() // the default method — this call is optional for a GET
    .build();

HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

response.statusCode();          // 200
response.body();                 // the response body as a String
response.headers().firstValue("Content-Type"); // Optional<String>

// other BodyHandlers for different response shapes:
client.send(request, HttpResponse.BodyHandlers.ofInputStream()); // stream large bodies instead of buffering
client.send(request, HttpResponse.BodyHandlers.ofFile(Path.of("out.json"))); // write straight to disk
```

`send()` throws checked `IOException` (network failure) and `InterruptedException` — both must be
caught or declared, same as any blocking I/O call (see
[Exceptions](/java/exceptions#checked-vs-unchecked)).

## POST with a body

```java
HttpRequest post = HttpRequest.newBuilder()
    .uri(URI.create("https://api.example.com/users"))
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString("{\"name\":\"Ada\"}"))
    .build();

HttpResponse<String> response = client.send(post, HttpResponse.BodyHandlers.ofString());

HttpRequest formPost = HttpRequest.newBuilder()
    .uri(URI.create("https://api.example.com/login"))
    .header("Content-Type", "application/x-www-form-urlencoded")
    .POST(HttpRequest.BodyPublishers.ofString("user=ada&pass=secret"))
    .build();
```

`BodyPublishers` has the same shape as `BodyHandlers` but for the outgoing side — `ofString`,
`ofByteArray`, `ofFile`, and `noBody()` for a request with no body at all (used for `DELETE`, or a
`GET` built via `.method("GET", BodyPublishers.noBody())`).

## Async requests

```java
CompletableFuture<HttpResponse<String>> future =
    client.sendAsync(request, HttpResponse.BodyHandlers.ofString());

future
    .thenApply(HttpResponse::body)
    .thenAccept(System.out::println);

// combining several concurrent requests — see Async & Virtual Threads for the general CompletableFuture API
CompletableFuture<HttpResponse<String>> f1 = client.sendAsync(request1, HttpResponse.BodyHandlers.ofString());
CompletableFuture<HttpResponse<String>> f2 = client.sendAsync(request2, HttpResponse.BodyHandlers.ofString());
CompletableFuture.allOf(f1, f2).join();
```

`sendAsync` returns immediately with a `CompletableFuture` instead of blocking the calling thread —
reach for it in the same situations `CompletableFuture` is already the right tool (see
[Async & Virtual Threads](/java/async-and-virtual-threads#completablefuture-basics)): issuing several
independent requests concurrently, or keeping a server request-handling thread free while waiting on
a downstream call.

## JSON with Jackson

The JDK's standard library has no built-in JSON parser — `HttpResponse<String>` above hands back raw
text, and turning it into/from an object needs a dependency. [Jackson](https://github.com/FasterXML/jackson)
is the most common choice (add `com.fasterxml.jackson.core:jackson-databind`), the same kind of
third-party addition as Mockito on the [Testing](/java/testing#mocking-with-mockito) sheet.

```java
record User(String name, int age) {} // records work directly as Jackson DTOs, no extra annotations needed

ObjectMapper mapper = new ObjectMapper();

User user = mapper.readValue("{\"name\":\"Ada\",\"age\":36}", User.class);
String json = mapper.writeValueAsString(user); // {"name":"Ada","age":36}

// List<User>.class isn't expressible (see Generics#type-erasure) — TypeReference captures the full
// generic type instead, via an anonymous subclass Jackson inspects with reflection
List<User> users = mapper.readValue(jsonArray, new TypeReference<List<User>>() {});

record Product(@JsonProperty("product_name") String name, double price) {} // map a differently-named JSON key
```

[Gson](https://github.com/google/gson) is a lighter-weight alternative with a similar API
(`new Gson().fromJson(json, User.class)` / `.toJson(user)`) — Jackson is more configurable and the
more common default in Spring-based projects, Gson is simpler to drop into a small project with no
other dependencies.
