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

```java
@JsonTest
class OrderViewJsonTest {
    @Autowired JacksonTester<OrderView> json;

    @Test
    void writesOrderStatus() throws IOException {
        assertThat(json.write(new OrderView(1, "PAID")))
            .extractingJsonPathStringValue("$.order_status").isEqualTo("PAID");
    }
}
```

Inject `JacksonTester<OrderView>` and assert the serialized JSON path or deserialize a fixture. This
isolates JSON modules, annotations, and custom mapper settings.

## RestClientTest

```java
@RestClientTest(CatalogClient.class)
class CatalogClientTest {
    @Autowired CatalogClient client;
    @Autowired MockRestServiceServer server;

    @Test
    void findsAProduct() {
        server.expect(requestTo("/products/sku-1")).andRespond(withSuccess());
        client.find("sku-1");
    }
}
```

A REST-client slice loads the client and mock HTTP infrastructure without the server side. Assert the
exact outgoing method, URI, headers, body, and error mapping.

## MockitoBean and MockitoSpyBean

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @MockitoBean OrderService orders;
    @MockitoSpyBean AuditClient auditClient;
}
```

`@MockitoBean` replaces a context bean; `@MockitoSpyBean` wraps the real instance. Prefer plain Mockito
outside Spring when no context is needed.

:::version
**Spring Boot 3.5:** `@MockBean` and `@SpyBean` are common but deprecated in favor of Spring
Framework's `@MockitoBean` and `@MockitoSpyBean`. Boot 4 removed the old Boot annotations.
:::

## Import collaborators

```java
@WebMvcTest(OrderController.class)
@Import(OrderMapper.class)
class OrderControllerTest { }
```

Use `@Import` or a nested `@TestConfiguration` when real focused collaborators are part of the
behavior. Avoid expanding a slice until it is indistinguishable from `@SpringBootTest`.

## Testcontainers

```java
@SpringBootTest
@Testcontainers
class OrderRepositoryIT {
    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres =
        new PostgreSQLContainer<>("postgres:17-alpine");
}
```

`@Testcontainers` on the class is what starts and stops annotated `@Container` fields; without it,
the container never launches. Pin an image version and let the test framework manage lifecycle. A
static container can be reused by all methods in one class.

## ServiceConnection

```java
@Container
@ServiceConnection
static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");
```

`@ServiceConnection` supplies JDBC URLs, credentials, and other recognized connection details
automatically from the container. It takes precedence over ordinary `spring.datasource.*` properties
for the test.

## DynamicPropertySource

```java
@DynamicPropertySource
static void properties(DynamicPropertyRegistry registry) {
    registry.add("orders.vendor.url", vendor::getEndpoint);
}
```

Use method references so values are resolved after the container starts.
