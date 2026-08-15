---
title: Custom Auto-Configuration and Starters
lang: spring-boot
summary: Package reusable conditional configuration and a dependency-only starter.
order: 280
updated: 2026-08-15
entries:
  - name: AutoConfiguration
    anchor: autoconfiguration
    summary: Define reusable configuration that is separate from application component scanning.
    keywords: [AutoConfiguration, reusable library, configuration]
  - name: Conditional annotations
    anchor: conditional-annotations
    summary: Activate defaults only when classes, properties, and beans permit them.
    keywords: [ConditionalOnClass, ConditionalOnMissingBean, ConditionalOnProperty]
  - name: AutoConfiguration imports
    anchor: autoconfiguration-imports
    summary: Register auto-configuration candidates through metadata.
    keywords: [AutoConfiguration.imports, META-INF, registration]
  - name: Auto-configuration properties
    anchor: auto-configuration-properties
    summary: Expose a typed and documented namespace for library settings.
    keywords: [ConfigurationProperties, EnableConfigurationProperties]
  - name: Build a starter
    anchor: build-a-starter
    summary: Separate runtime configuration from convenient dependency selection.
    keywords: [starter, autoconfigure module, dependency]
  - name: Generate metadata
    anchor: generate-metadata
    summary: Publish property and auto-configuration metadata for tools.
    keywords: [configuration processor, metadata, IDE]
  - name: ApplicationContextRunner
    anchor: applicationcontextrunner
    summary: Test conditional outcomes with a small programmatic context.
    keywords: [ApplicationContextRunner, AutoConfigurations, test]
  - name: Test optional classpaths
    anchor: test-optional-classpaths
    summary: Verify behavior when optional technology dependencies are absent.
    keywords: [FilteredClassLoader, optional dependency, classpath test]
  - name: Support Boot 3 and Boot 4
    anchor: support-boot-3-and-boot-4
    summary: Publish separate artifacts when major-line internals diverge.
    keywords: [Boot 3, Boot 4, compatibility, artifact]
---

## AutoConfiguration

```java
@AutoConfiguration
@EnableConfigurationProperties(AuditProperties.class)
public class AuditAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    AuditClient auditClient(AuditProperties properties) {
        return new HttpAuditClient(properties.baseUrl());
    }
}
```

Auto-configuration must not rely on the consuming application's component scan. Keep it focused and
ordered only when a real dependency between configurations exists.

## Conditional annotations

```java
@AutoConfiguration
@ConditionalOnClass(AuditClient.class)
@ConditionalOnProperty(prefix = "acme.audit", name = "enabled", matchIfMissing = true)
class AuditAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    AuditClient auditClient(AuditProperties properties) {
        return new HttpAuditClient(properties.baseUrl());
    }
}
```

Use `@ConditionalOnClass` around optional technology, `@ConditionalOnMissingBean` to let applications
replace defaults, and `@ConditionalOnProperty` for an explicit feature switch. Put class conditions
on nested configuration when method signatures mention optional types.

## AutoConfiguration imports

List candidates one per line:

```text
# META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.example.audit.autoconfigure.AuditAutoConfiguration
```

Do not register auto-configuration through component scanning.

## Auto-configuration properties

```java
@ConfigurationProperties("acme.audit")
public record AuditProperties(URI baseUrl, boolean enabled) {
    public AuditProperties {
        enabled = baseUrl != null;
    }
}
```

Use a unique, company-owned prefix and immutable `@ConfigurationProperties`. Validate required values
only when the feature is active. Publish safe defaults and document every property.

## Build a starter

```text
acme-audit-spring-boot-autoconfigure/   # code: AuditAutoConfiguration, AuditProperties
acme-audit-spring-boot-starter/         # pom.xml depends on the autoconfigure module + audit-client
```

Create an `autoconfigure` module containing code and a starter module containing only dependency
declarations. A third-party starter should be named `acme-audit-spring-boot-starter`, not
`spring-boot-*`, which is reserved for official artifacts.

## Generate metadata

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-configuration-processor</artifactId>
    <optional>true</optional>
</dependency>
```

Add the configuration processor to generate property completion. Boot also supports metadata that
helps tools identify auto-configurations and their ordering. Keep generated files in the published
artifact.

## ApplicationContextRunner

```java
private final ApplicationContextRunner context = new ApplicationContextRunner()
    .withConfiguration(AutoConfigurations.of(AuditAutoConfiguration.class));

@Test
void backsOffForUserBean() {
    context.withBean(AuditClient.class, FakeAuditClient::new)
        .run(result -> assertThat(result).hasSingleBean(AuditClient.class));
}
```

Test enabled, disabled, configured, defaulted, and user-override states.

## Test optional classpaths

```java
@Test
void backsOffWithoutTheAuditClientOnTheClasspath() {
    context.withClassLoader(new FilteredClassLoader(AuditClient.class))
        .run(result -> assertThat(result).doesNotHaveBean(AuditClient.class));
}
```

Use `FilteredClassLoader` to hide an optional class and prove the context still starts without it.
Test invalid properties and condition reports, not only the successful path.

## Support Boot 3 and Boot 4

:::version
Boot 4 modularization changed module and package organization. Spring strongly discourages one
auto-configuration artifact that supports both Boot 3 and 4. Publish separate major-compatible
artifacts from shared framework-neutral code.
:::
