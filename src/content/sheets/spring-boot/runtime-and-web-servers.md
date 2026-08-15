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

`server.servlet.context-path=/orders` prefixes servlet routes. Prefer routing prefixes at a gateway
unless the application must generate links and cookies relative to that path.

## Choose an embedded server

The MVC starter normally uses Tomcat. Exclude its runtime starter and add the Jetty runtime starter to
switch. Validate servlet baseline, HTTP features, metrics, and thread settings under production load.

:::version
**Spring Boot 3.5:** supports Tomcat, Jetty, and Undertow. **Spring Boot 4:** requires Servlet 6.1 and
removed Undertow support because it did not meet that baseline.
:::

## TLS and SSL bundles

Define named key and trust stores under `spring.ssl.bundle` and apply a bundle to the server. Keep
passwords external and automate certificate renewal. TLS commonly terminates at a gateway, but
internal TLS may still be required.

## HTTP 2 and compression

Enable `server.http2.enabled=true` when TLS and the chosen server support it. Response compression can
save bandwidth for textual payloads but costs CPU and should use minimum size and MIME-type controls.

## Graceful shutdown

Boot web servers shut down gracefully by default in supported versions. Configure
`spring.lifecycle.timeout-per-shutdown-phase`, make readiness fail before termination, and ensure the
platform allows enough termination time.

## Forwarded headers

Set a documented `server.forward-headers-strategy` only behind proxies that remove untrusted incoming
forwarding headers. Otherwise clients can spoof external host, scheme, and IP information.

## Session cookies

Use secure, HTTP-only cookies with an appropriate SameSite policy. A load-balanced stateful
application needs sticky routing or a shared Spring Session store. Stateless bearer-token APIs should
not create sessions.
