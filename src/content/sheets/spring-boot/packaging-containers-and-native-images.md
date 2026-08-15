---
title: Packaging Containers and Native Images
lang: spring-boot
summary: Produce executable archives, efficient container images, and GraalVM native executables.
order: 270
updated: 2026-08-15
entries:
  - name: Boot build plugins
    anchor: boot-build-plugins
    summary: Repackage and run applications with Maven or Gradle.
    keywords: [Maven plugin, Gradle plugin, bootJar, repackage]
  - name: Executable jars and wars
    anchor: executable-jars-and-wars
    summary: Choose a self-contained jar or traditional servlet deployment.
    keywords: [executable jar, war, java -jar, servlet container]
  - name: Layered jars
    anchor: layered-jars
    summary: Separate dependencies from frequently changing application code.
    keywords: [layers, layertools, Docker cache]
  - name: Dockerfiles
    anchor: dockerfiles
    summary: Build a small non-root runtime image from a packaged application.
    keywords: [Dockerfile, container, non-root, JVM]
  - name: Cloud Native Buildpacks
    anchor: cloud-native-buildpacks
    summary: Build OCI images without maintaining a Dockerfile.
    keywords: [buildpacks, build-image, Paketo, OCI]
  - name: Container configuration and secrets
    anchor: container-configuration-and-secrets
    summary: Inject runtime settings and protect credentials.
    keywords: [container, environment, secret, memory]
  - name: Native image requirements
    anchor: native-image-requirements
    summary: Select a compatible GraalVM and native build toolchain.
    keywords: [GraalVM, native image, requirements, AOT]
  - name: Build and test native images
    anchor: build-and-test-native-images
    summary: Compile and exercise a native executable through Boot plugins.
    keywords: [native profile, nativeCompile, nativeTest]
  - name: AOT hints and constraints
    anchor: aot-hints-and-constraints
    summary: Describe reflection and resources that closed-world analysis cannot infer.
    keywords: [RuntimeHints, reflection, resources, AOT]
---

## Boot build plugins

```bash
./mvnw spring-boot:run
./mvnw package

./gradlew bootRun
./gradlew bootJar
```

The plugins select the main class, repackage dependencies, write build information, and integrate
image and AOT tasks. Keep plugin and dependency-management versions on the same Boot line.

## Executable jars and wars

Prefer an executable jar for an independently deployed service. A war is useful only when an external
servlet container is an organizational requirement; mark the embedded container dependency as
provided and extend `SpringBootServletInitializer`.

## Layered jars

```bash
java -Djarmode=tools -jar orders.jar extract --layers
```

Boot jars contain layer metadata separating dependencies, snapshot dependencies, the loader, and
application code. Container builders can reuse stable dependency layers when only application classes
change.

## Dockerfiles

```dockerfile
FROM eclipse-temurin:21-jre AS builder
WORKDIR /builder
COPY target/orders-0.0.1-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:21-jre
RUN useradd -r orders
USER orders
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]
```

Use a build stage and a minimal supported JRE runtime. Run as a non-root user, copy only the built
artifact or extracted layers, set a writable temporary directory, and use exec-form `ENTRYPOINT` so
signals reach the JVM.

## Cloud Native Buildpacks

```bash
./mvnw spring-boot:build-image
./gradlew bootBuildImage
```

Boot uses Cloud Native Buildpacks to create an OCI image with a compatible JVM, layers, non-root user,
and launch metadata. Pin the builder in controlled production pipelines.

## Container configuration and secrets

Pass ordinary configuration as environment variables or mounted files and secrets through the
platform secret mechanism. Set container memory limits and verify JVM container awareness. Never bake
environment credentials into an image layer.

## Native image requirements

Native images trade longer builds and stricter closed-world analysis for fast startup and lower idle
memory. Boot 4 requires a current GraalVM generation; verify the exact version in the
[system requirements](https://docs.spring.io/spring-boot/system-requirements.html).

:::version
**Spring Boot 4:** the 4.0 migration baseline requires GraalVM 25 or newer. **Spring Boot 3.5:**
supports older native-image toolchains documented by that release line.
:::

## Build and test native images

```bash
./mvnw -Pnative native:compile
./mvnw -Pnative test

./gradlew nativeCompile
./gradlew nativeTest
```

Run native tests in CI; JVM success does not prove reflection, proxy, resource, and serialization
reachability in a native executable.

## AOT hints and constraints

```java
class OrderRuntimeHints implements RuntimeHintsRegistrar {
    @Override
    public void registerHints(RuntimeHints hints, ClassLoader classLoader) {
        hints.resources().registerPattern("orders/*.json");
        hints.reflection().registerType(OrderView.class, MemberCategory.INVOKE_PUBLIC_METHODS);
    }
}
```

```java
@ImportRuntimeHints(OrderRuntimeHints.class)
@Configuration
class OrderConfiguration { }
```

Prefer libraries with built-in AOT support. Register application reflection, resource patterns,
serialization, and proxies through `RuntimeHintsRegistrar`. Avoid dynamic classpath scanning and
runtime code generation where an explicit configuration is possible.
