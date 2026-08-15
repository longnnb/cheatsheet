---
title: Runtime and Web Servers
lang: spring-boot
summary: Configure ports, servlet containers, TLS, proxies, sessions, and graceful shutdown.
order: 260
updated: 2026-08-15
entries:
  - name: Server port and address
    anchor: server-port-and-address
    summary: Bind the application to an explicit interface and port.
    keywords: [server.port, server.address, bind]
  - name: Context path
    anchor: context-path
    summary: Set a servlet application prefix when infrastructure requires one.
    keywords: [server.servlet.context-path, base path]
  - name: Choose an embedded server
    anchor: choose-an-embedded-server
    summary: Use the default server or replace it through starter dependencies.
    keywords: [Tomcat, Jetty, Undertow, embedded server]
  - name: TLS and SSL bundles
    anchor: tls-and-ssl-bundles
    summary: Configure HTTPS from reusable key and trust material.
    keywords: [TLS, SSL bundle, keystore, HTTPS]
  - name: HTTP 2 and compression
    anchor: http-2-and-compression
    summary: Enable protocol and response compression features deliberately.
    keywords: [HTTP2, compression, gzip]
  - name: Graceful shutdown
    anchor: graceful-shutdown
    summary: Stop accepting traffic and finish in-flight requests within a timeout.
    keywords: [graceful shutdown, lifecycle timeout, SIGTERM]
  - name: Forwarded headers
    anchor: forwarded-headers
    summary: Reconstruct external scheme and host safely behind trusted proxies.
    keywords: [forwarded headers, X-Forwarded, proxy]
  - name: Session cookies
    anchor: session-cookies
    summary: Harden browser session cookies and externalize shared sessions when needed.
    keywords: [session, cookie, SameSite, secure, HttpOnly]
---

## Server port and address

```yaml
server:
  port: 8080
  address: 0.0.0.0
```

Use `server.port=0` in tests to choose an available port. Binding to loopback is useful for a local
sidecar; containers normally bind all interfaces and rely on platform networking.

## Context path

```yaml
server:
  servlet:
    context-path: /orders
```

Prefixes every servlet route. Prefer routing prefixes at a gateway unless the application must
generate links and cookies relative to that path.

## Choose an embedded server

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-webmvc</artifactId>
    <exclusions>
        <exclusion>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-tomcat</artifactId>
        </exclusion>
    </exclusions>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-jetty</artifactId>
</dependency>
```

The MVC starter normally uses Tomcat. Exclude its runtime starter and add the Jetty runtime starter to
switch. Validate servlet baseline, HTTP features, metrics, and thread settings under production load.

:::version
**Spring Boot 3.5:** supports Tomcat, Jetty, and Undertow. **Spring Boot 4:** requires Servlet 6.1 and
removed Undertow support because it did not meet that baseline.
:::

## TLS and SSL bundles

```yaml
spring:
  ssl:
    bundle:
      jks:
        orders-server:
          key:
            alias: orders
          keystore:
            location: classpath:orders-keystore.p12
            password: ${KEYSTORE_PASSWORD}
server:
  ssl:
    bundle: orders-server
```

Define named key and trust stores under `spring.ssl.bundle` and apply a bundle to the server by name.
Keep passwords external and automate certificate renewal. TLS commonly terminates at a gateway, but
internal TLS may still be required.

## HTTP 2 and compression

```yaml
server:
  http2:
    enabled: true
  compression:
    enabled: true
    min-response-size: 2KB
    mime-types: application/json,text/html
```

Enable HTTP/2 when TLS and the chosen server support it. Response compression can save bandwidth for
textual payloads but costs CPU, so bound it with a minimum size and explicit MIME types.

## Graceful shutdown

```yaml
server:
  shutdown: graceful
spring:
  lifecycle:
    timeout-per-shutdown-phase: 30s
```

Boot web servers shut down gracefully by default in supported versions. Make readiness fail before
termination and ensure the platform allows enough time for in-flight requests to finish.

## Forwarded headers

```yaml
server:
  forward-headers-strategy: framework
```

Set this only behind proxies that strip untrusted incoming forwarding headers themselves. Otherwise
clients can spoof external host, scheme, and IP information by sending their own `X-Forwarded-*`
headers.

## Session cookies

```yaml
server:
  servlet:
    session:
      cookie:
        secure: true
        http-only: true
        same-site: strict
```

A load-balanced stateful application needs sticky routing or a shared Spring Session store. Stateless
bearer-token APIs should not create sessions at all.
