---
title: OAuth2 and JWT
lang: spring-boot
summary: Protect APIs with validated bearer tokens and configure login or outbound OAuth2 clients.
order: 190
updated: 2026-08-15
entries:
  - name: Resource server dependency
    anchor: resource-server-dependency
    summary: Add the focused starter for bearer-token validation.
    keywords: [OAuth2 resource server, starter, bearer token]
  - name: Validate JWTs
    anchor: validate-jwts
    summary: Verify issuer, signature, timestamps, and audience before trusting claims.
    keywords: [JWT, issuer-uri, jwk-set-uri, audience]
  - name: Map claims to authorities
    anchor: map-claims-to-authorities
    summary: Convert provider-specific claims into application permissions.
    keywords: [JwtAuthenticationConverter, authorities, scope, claims]
  - name: OAuth2 login
    anchor: oauth2-login
    summary: Sign browser users in through an external identity provider.
    keywords: [oauth2Login, OIDC, client registration]
  - name: OAuth2 client
    anchor: oauth2-client
    summary: Acquire and attach tokens for outbound requests.
    keywords: [OAuth2AuthorizedClientManager, client credentials, WebClient]
  - name: Method authorization
    anchor: method-authorization
    summary: Authorize decoded scopes and claims at service methods.
    keywords: [PreAuthorize, scope, authority]
  - name: Security tests with JWT
    anchor: security-tests-with-jwt
    summary: Test authorization without contacting an identity provider.
    keywords: [jwt, spring security test, mock JWT]
---

## Resource server dependency

Use `spring-boot-starter-security-oauth2-resource-server` in Boot 4.

:::version
**Spring Boot 3.5:** the artifact is `spring-boot-starter-oauth2-resource-server`. Boot 4 renamed
OAuth2 starters under the security namespace and provides matching focused test starters.
:::

## Validate JWTs

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://id.example.com/realms/orders
```

Issuer discovery supplies signing keys and validates `iss` and token timestamps. Configure audience
validation when tokens for several APIs share an issuer. Never decode a JWT without signature
verification.

## Map claims to authorities

```java
JwtGrantedAuthoritiesConverter scopes = new JwtGrantedAuthoritiesConverter();
scopes.setAuthoritiesClaimName("permissions");
scopes.setAuthorityPrefix("");

JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
converter.setJwtGrantedAuthoritiesConverter(scopes);
```

Map external claims once at the security boundary. Application methods should depend on stable
authorities such as `orders:write`, not provider-specific JSON shapes.

## OAuth2 login

Configure a client registration and enable `oauth2Login` for browser sign-in. OpenID Connect adds an
ID token and user-info claims. Keep client secrets outside source control and use exact redirect URIs.

:::version
**Spring Boot 3.5:** use `spring-boot-starter-oauth2-client`. Boot 4 uses
`spring-boot-starter-security-oauth2-client`.
:::

## OAuth2 client

Use an `OAuth2AuthorizedClientManager` for client-credentials or delegated outbound calls. Integrate
it with `RestClient` or `WebClient` so token acquisition, refresh, and attachment are centralized.

## Method authorization

```java
@PreAuthorize("hasAuthority('orders:write')")
public OrderView cancel(long id) { /* ... */ }
```

Route checks provide coarse protection; method checks guard the business capability.

## Security tests with JWT

```java
mockMvc.perform(get("/orders/42")
        .with(jwt().authorities(new SimpleGrantedAuthority("orders:read"))))
    .andExpect(status().isOk());
```

Mock the authenticated principal and authorities, then separately test real token decoding against a
controlled issuer or decoder configuration.
