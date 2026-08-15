---
title: Security Basics
lang: spring-boot
summary: Configure authentication, authorization, CSRF, CORS, and session behavior explicitly.
order: 180
updated: 2026-08-15
entries:
  - name: Default security behavior
    anchor: default-security-behavior
    summary: Recognize the generated login and secure-all default.
    keywords: [Spring Security, default password, secure by default]
  - name: SecurityFilterChain
    anchor: securityfilterchain
    summary: Define the HTTP security rules as a bean.
    keywords: [SecurityFilterChain, HttpSecurity, filter chain]
  - name: Request authorization
    anchor: request-authorization
    summary: Permit public routes and protect everything else.
    keywords: [authorizeHttpRequests, requestMatchers, authenticated]
  - name: Users and password encoding
    anchor: users-and-password-encoding
    summary: Store one-way password hashes through a PasswordEncoder.
    keywords: [UserDetailsService, PasswordEncoder, bcrypt]
  - name: Form login and HTTP Basic
    anchor: form-login-and-http-basic
    summary: Choose browser or simple protocol authentication deliberately.
    keywords: [formLogin, httpBasic, authentication]
  - name: CSRF
    anchor: csrf
    summary: Keep browser sessions protected and disable CSRF only for appropriate stateless APIs.
    keywords: [CSRF, token, cookie, stateless]
  - name: CORS
    anchor: cors
    summary: Allow known browser origins without weakening authentication.
    keywords: [CORS, CorsConfigurationSource, origin]
  - name: Method security
    anchor: method-security
    summary: Enforce business authorization at service boundaries.
    keywords: [EnableMethodSecurity, PreAuthorize, roles]
  - name: Sessions and stateless APIs
    anchor: sessions-and-stateless-apis
    summary: Align security context storage with the authentication mechanism.
    keywords: [session, STATELESS, SessionCreationPolicy]
---

## Default security behavior

Adding the security starter protects every request, creates a development user, and prints a generated
password. This is a safety net, not a production configuration.

## SecurityFilterChain

```java
@Bean
SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/actuator/health").permitAll()
            .anyRequest().authenticated())
        .httpBasic(Customizer.withDefaults())
        .build();
}
```

Modern Spring Security uses bean-based configuration; `WebSecurityConfigurerAdapter` is obsolete.

## Request authorization

Order matchers from specific to general. Prefer `permitAll` to ignoring a route: permitted requests
still receive security headers and other filter-chain protections.

## Users and password encoding

```java
@Bean
PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
}
```

Store encoded hashes, never plaintext or reversible encrypted passwords. A production
`UserDetailsService` should load users from an authoritative identity store.

## Form login and HTTP Basic

```java
http.formLogin(Customizer.withDefaults());
http.httpBasic(Customizer.withDefaults());
```

Form login fits browser sessions and redirects. HTTP Basic is simple but sends credentials on every
request and must use TLS. Token-based APIs normally use OAuth2 resource-server support instead.

## CSRF

```java
http.csrf(csrf -> csrf
    .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()));

// stateless bearer-token API only:
http.csrf(CsrfConfigurer::disable);
```

CSRF protection should remain enabled for cookie-authenticated browser applications. A stateless API
that never authenticates through browser-managed credentials can disable it for that chain.

:::gotcha
CORS and CSRF solve different problems. Allowing an origin does not make a state-changing
cookie-authenticated request safe from CSRF.
:::

## CORS

```java
@Bean
CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("https://orders.example"));
    config.setAllowedMethods(List.of("GET", "POST"));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", config);
    return source;
}
```

Provide exact allowed origins, methods, and headers, then enable `http.cors(...)` on the filter
chain. Avoid wildcard origins combined with credentials.

## Method security

```java
@EnableMethodSecurity
@Configuration
class MethodSecurityConfiguration { }

@PreAuthorize("hasAuthority('orders:write')")
public OrderView cancel(long id) { /* ... */ }
```

HTTP rules protect routes; method rules protect business operations invoked through other adapters.

## Sessions and stateless APIs

```java
http.sessionManagement(session ->
    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
```

Use `SessionCreationPolicy.STATELESS` for bearer-token APIs. Browser applications can use sessions,
secure and HTTP-only cookies, session fixation protection, and an external session store when
instances must share state.
