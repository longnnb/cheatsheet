---
title: Test Slices and Testcontainers
lang: spring-boot
summary: Test focused framework layers and connect them to disposable real infrastructure.
order: 220
updated: 2026-08-15
entries:
  - name: WebMvcTest
    anchor: webmvctest
    summary: Load MVC infrastructure and selected controllers.
    keywords: [WebMvcTest, MockMvc, controller slice]
  - name: DataJpaTest
    anchor: datajpatest
    summary: Test JPA mappings and repositories in a transactional slice.
    keywords: [DataJpaTest, repository test, entity]
  - name: JsonTest
    anchor: jsontest
    summary: Test JSON serialization without a web server.
    keywords: [JsonTest, JacksonTester, serialization]
  - name: RestClientTest
    anchor: restclienttest
    summary: Test an outbound HTTP client with mocked responses.
    keywords: [RestClientTest, MockRestServiceServer, client slice]
  - name: MockitoBean and MockitoSpyBean
    anchor: mockitobean-and-mockitospybean
    summary: Replace or wrap a bean inside a Spring test context.
    keywords: [MockitoBean, MockitoSpyBean, MockBean, SpyBean]
  - name: Import collaborators
    anchor: import-collaborators
    summary: Add explicit application beans to a focused slice.
    keywords: [Import, slice, collaborator]
  - name: Testcontainers
    anchor: testcontainers
    summary: Run disposable real services for integration tests.
    keywords: [Testcontainers, PostgreSQLContainer, container]
  - name: ServiceConnection
    anchor: serviceconnection
    summary: Let Boot derive connection properties from containers.
    keywords: [ServiceConnection, ConnectionDetails]
  - name: DynamicPropertySource
    anchor: dynamicpropertysource
    summary: Register dynamic endpoints for unsupported containers.
    keywords: [DynamicPropertySource, DynamicPropertyRegistry]
---

## WebMvcTest

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orders;
}
```

The slice loads MVC infrastructure, not repositories or arbitrary services. Mock or import the
controller's direct collaborators.

## DataJpaTest

```java
@DataJpaTest
class OrderRepositoryTest {
    @Autowired OrderRepository orders;
    @Test void findsByCustomer() { /* persist and query */ }
}
```

Tests are transactional and normally roll back. Use a database container when production-specific SQL
or types matter.

## JsonTest

Inject `JacksonTester<OrderView>` and assert the serialized JSON path or deserialize a fixture. This
isolates JSON modules, annotations, and custom mapper settings.

## RestClientTest

A REST-client slice loads the client and mock HTTP infrastructure without the server side. Assert the
exact outgoing method, URI, headers, body, and error mapping.

## MockitoBean and MockitoSpyBean

`@MockitoBean` replaces a context bean; `@MockitoSpyBean` wraps the real instance. Prefer plain Mockito
outside Spring when no context is needed.

:::version
**Spring Boot 3.5:** `@MockBean` and `@SpyBean` are common but deprecated in favor of Spring
Framework's `@MockitoBean` and `@MockitoSpyBean`. Boot 4 removed the old Boot annotations.
:::

## Import collaborators

Use `@Import(OrderMapper.class)` or a nested `@TestConfiguration` when real focused collaborators are
part of the behavior. Avoid expanding a slice until it is indistinguishable from `@SpringBootTest`.

## Testcontainers

```java
@Container
@ServiceConnection
static PostgreSQLContainer<?> postgres =
    new PostgreSQLContainer<>("postgres:17-alpine");
```

Pin an image version and let the test framework manage lifecycle. A static container can be reused by
all methods in one class.

## ServiceConnection

`@ServiceConnection` supplies JDBC URLs, credentials, and other recognized connection details
automatically. It takes precedence over ordinary connection properties for the test.

## DynamicPropertySource

```java
@DynamicPropertySource
static void properties(DynamicPropertyRegistry registry) {
    registry.add("orders.vendor.url", vendor::getEndpoint);
}
```

Use method references so values are resolved after the container starts.
