---
title: Internationalization and Email
lang: spring-boot
summary: Resolve locale-specific text and send transactional email reliably.
order: 174
updated: 2026-08-15
entries:
  - name: MessageSource and resource bundles
    anchor: messagesource-and-resource-bundles
    summary: Externalize user-facing text by locale.
    keywords: [MessageSource, messages.properties, locale, bundle]
  - name: Resolve the request locale
    anchor: resolve-the-request-locale
    summary: Decide which locale applies to a given request.
    keywords: [LocaleResolver, LocaleChangeInterceptor, Accept-Language]
  - name: Localized validation messages
    anchor: localized-validation-messages
    summary: Translate Bean Validation failures the same way as other text.
    keywords: [ValidationMessages, message interpolation, validation]
  - name: Add JavaMailSender
    anchor: add-javamailsender
    summary: Configure an outbound SMTP connection.
    keywords: [JavaMailSender, spring.mail, SMTP, starter]
  - name: Send email with attachments
    anchor: send-email-with-attachments
    summary: Build a MIME message with HTML content and file attachments.
    keywords: [MimeMessageHelper, MimeMessage, attachment, HTML email]
  - name: Test email without a real SMTP server
    anchor: test-email-without-a-real-smtp-server
    summary: Assert sent messages against a disposable local server.
    keywords: [GreenMail, JavaMailSenderImpl, test]
---

## MessageSource and resource bundles

```properties
# messages.properties
order.confirmed=Your order has been confirmed.

# messages_fr.properties
order.confirmed=Votre commande a été confirmée.
```

```java
String text = messageSource.getMessage("order.confirmed", null, locale);
```

Boot auto-configures a `MessageSource` from `messages*.properties` on the classpath (configurable via
`spring.messages.basename`). Use `{0}`-style placeholders for parameters instead of concatenating
translated fragments, which breaks in languages with different word order.

## Resolve the request locale

```java
@Bean
LocaleResolver localeResolver() {
    var resolver = new AcceptHeaderLocaleResolver();
    resolver.setSupportedLocales(List.of(Locale.US, Locale.FRANCE));
    resolver.setDefaultLocale(Locale.US);
    return resolver;
}

@Bean
LocaleChangeInterceptor localeChangeInterceptor() {
    var interceptor = new LocaleChangeInterceptor();
    interceptor.setParamName("lang");
    return interceptor;
}
```

`AcceptHeaderLocaleResolver` reads the `Accept-Language` header; `SessionLocaleResolver` or
`CookieLocaleResolver` remember an explicit choice across requests. Register the change interceptor
through `WebMvcConfigurer.addInterceptors` to let `?lang=fr` override it.

## Localized validation messages

```java
record CreateOrder(@NotBlank(message = "{order.customerId.required}") String customerId) {}
```

```properties
# ValidationMessages.properties
order.customerId.required=Customer ID is required.
```

Bean Validation resolves `{key}` message templates against `ValidationMessages.properties` on the
classpath by default, independently of Boot's `MessageSource`. Keep both bundles if the application
needs a single translation workflow for both kinds of text.

## Add JavaMailSender

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-mail</artifactId>
</dependency>
```

```yaml
spring:
  mail:
    host: smtp.example.com
    port: 587
    username: orders@example.com
    password: ${SMTP_PASSWORD}
    properties:
      mail.smtp.starttls.enable: true
```

Boot auto-configures a `JavaMailSender` bean from `spring.mail.*` once the starter and a `host` are
present.

## Send email with attachments

```java
void sendReceipt(Receipt receipt, byte[] pdf) throws MessagingException {
    MimeMessage message = mailSender.createMimeMessage();
    MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
    helper.setTo(receipt.customerEmail());
    helper.setSubject("Your receipt");
    helper.setText("<p>Thanks for your order.</p>", true);
    helper.addAttachment("receipt.pdf", new ByteArrayResource(pdf));
    mailSender.send(message);
}
```

The `true` constructor flag enables multipart mode, required for both HTML content and attachments.
Render HTML from a template engine (Thymeleaf) rather than building markup inline for anything beyond
a trivial message.

## Test email without a real SMTP server

```xml
<dependency>
    <groupId>com.icegreen</groupId>
    <artifactId>greenmail-junit5</artifactId>
    <scope>test</scope>
</dependency>
```

```java
@RegisterExtension
static GreenMailExtension smtp = new GreenMailExtension(ServerSetupTest.SMTP)
    .withConfiguration(GreenMailConfiguration.aConfig().withUser("orders", "test"));
```

Point `spring.mail.port` at GreenMail's test port and assert on the messages it received instead of
sending real email in a test run.
