---
title: Testing with JUnit Jupiter
lang: java
summary: Writing and organizing JUnit Jupiter tests on Java 21.
order: 230
updated: 2026-08-15
entries:
  - name: Adding JUnit to a project
    anchor: adding-junit-to-a-project
    summary: The Maven/Gradle dependency block every other example on this page assumes.
    keywords: [dependency, maven, gradle, pom, setup]
  - name: Basic test
    anchor: basic-test
    concept: unit-test
    summary: '@Test methods and the core assertion methods.'
    keywords: [JUnit, Test, assertEquals, assertArrayEquals, assertIterableEquals, assertSame,
      assertDoesNotThrow, assertTimeout, Timeout, fail, assertAll]
  - name: Setup and teardown
    anchor: setup-and-teardown
    summary: '@BeforeEach/@AfterEach run around every test; @BeforeAll/@AfterAll run once.'
    keywords: [BeforeEach, AfterEach, BeforeAll]
  - name: Organizing tests
    anchor: organizing-tests
    summary: '@DisplayName for readable output, @Nested for grouping, @Disabled to skip.'
    keywords: [DisplayName, Nested, Disabled, skip]
  - name: Parameterized tests
    anchor: parameterized-tests
    summary: Run the same test body against a table of inputs.
    keywords: [ParameterizedTest, ValueSource, CsvSource, MethodSource, EnumSource, CsvFileSource,
      RepeatedTest, Tag, TempDir]
  - name: Exception assertions
    anchor: exception-assertions
    summary: assertThrows to verify a method throws, and inspect the exception.
    keywords: [assertThrows, exception]
  - name: Mocking with Mockito
    anchor: mocking-with-mockito
    summary: Stand in a fake collaborator so a test exercises only the class under test.
    keywords: [mock, stub, verify, Mockito, ExtendWith, MockitoExtension, Mock, InjectMocks,
      ArgumentCaptor, times, never, thenThrow, any, eq]
---

## Adding JUnit to a project

```xml
<!-- Maven: pom.xml -->
<dependency>
    <groupId>org.junit.jupiter</groupId>
    <artifactId>junit-jupiter</artifactId>
    <version>5.14.3</version>
    <scope>test</scope>
</dependency>
```

```groovy
// Gradle: build.gradle
testImplementation 'org.junit.jupiter:junit-jupiter:5.14.3'
testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
```

These examples intentionally stay on the maintained JUnit 5 line and run on the site's Java 21
baseline. JUnit 6 also supports Java 21, but is a separate framework-version upgrade. Both build
tools need their test runner configured to execute JUnit Jupiter
(`useJUnitPlatform()` in Gradle's `test { }` block; Maven's `maven-surefire-plugin` picks it up
automatically from the dependency).

## Basic test

```java
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CalculatorTest {
    @Test
    void addsTwoNumbers() {
        assertEquals(4, Calculator.add(2, 2));
    }

    @Test
    void listContainsElement() {
        assertTrue(List.of(1, 2, 3).contains(2));
    }

    @Test
    void arraysAndCollectionsCompareByContent() {
        assertArrayEquals(new int[]{1, 2}, new int[]{1, 2});           // arrays: element-by-element, not ==
        assertIterableEquals(List.of(1, 2), List.of(1, 2));             // any Iterable, not just List
    }

    @Test
    void groupsRelatedAssertions() {
        Calculator calc = new Calculator();
        assertAll("calculator",
            () -> assertEquals(4, calc.add(2, 2)),
            () -> assertEquals(0, calc.add(0, 0))
        ); // BOTH run even if the first fails — a single assertEquals would stop at the first failure
    }

    @Test
    void doesNotThrowAndTimesOut() {
        assertDoesNotThrow(() -> Calculator.add(1, 1)); // documents "this must not throw" as the assertion itself
        assertTimeout(Duration.ofMillis(100), () -> Calculator.add(1, 1));
    }
}
```

Core assertions: `assertEquals`, `assertTrue`/`assertFalse`, `assertNull`/`assertNotNull`,
`assertSame`/`assertNotSame` (reference identity, not `equals`), `assertThrows`, `assertAll` (group
multiple assertions so all run even if one fails), plus `fail("reason")` to unconditionally fail a
test (useful for marking an unreachable branch). `@Timeout(1)` on a `@Test` method is the annotation
form of `assertTimeout` — fails the whole test if it runs longer than the given number of seconds.

`assertTimeout` waits for the tested code to finish and then reports an overrun; it does not abort
the work. `assertTimeoutPreemptively` runs the code on another thread and interrupts it at the
deadline, but thread-local state and framework transactions may not follow that thread. Prefer
ordinary timeouts unless preemption is genuinely required.

## Setup and teardown

```java
class ServiceTest {
    private Service service;

    @BeforeEach
    void setUp() {
        service = new Service();  // fresh instance before every test
    }

    @AfterEach
    void tearDown() {
        service.close();
    }

    @BeforeAll
    static void setUpClass() {
        // runs once before all tests in this class — must be static
    }
}
```

## Organizing tests

```java
@DisplayName("Calculator")
class CalculatorTest {

    @Nested
    @DisplayName("when adding")
    class Add {
        @Test
        @DisplayName("returns the sum of two positive numbers")
        void addsPositives() {
            assertEquals(4, Calculator.add(2, 2));
        }
    }

    @Test
    @Disabled("flaky pending JDK-XXXX, re-enable once fixed")
    void divisionEdgeCase() {
        // ...
    }
}
```

`@Nested` groups related tests into inner classes that share `@BeforeEach` setup from the outer
class, and shows up as a nested block in test-runner output; `@DisplayName` overrides the method
name in reports; `@Disabled` skips a test while leaving a record of why.

## Parameterized tests

```java
@ParameterizedTest
@ValueSource(ints = {1, 2, 3, 4})
void isPositive(int number) {
    assertTrue(number > 0);
}

@ParameterizedTest
@CsvSource({
    "2, 3, 5",
    "0, 0, 0",
    "-1, 1, 0"
})
void addsPairs(int a, int b, int expected) {
    assertEquals(expected, Calculator.add(a, b));
}

@ParameterizedTest
@MethodSource("provideOperands")   // name of a static method in this class supplying the arguments
void addsFromMethodSource(int a, int b, int expected) {
    assertEquals(expected, Calculator.add(a, b));
}
static Stream<Arguments> provideOperands() {
    return Stream.of(Arguments.of(1, 2, 3), Arguments.of(-1, -1, -2));
}

@ParameterizedTest
@EnumSource(DayOfWeek.class)       // runs once per enum constant
void everyDayHasAName(DayOfWeek day) {
    assertNotNull(day.name());
}

@RepeatedTest(3)                    // runs the same body 3 times — useful for flaky/randomized checks
void repeatsThreeTimes() { /* ... */ }

@Test
void writesToATemporaryDirectory(@TempDir Path tempDir) { // JUnit creates and cleans up the directory itself
    Path file = tempDir.resolve("out.txt");
}
```

`@Tag("slow")` on a test or class lets a build filter which tests run (`mvn test -Dgroups=slow`,
or the equivalent Gradle `useJUnitPlatform { includeTags "slow" }`) — useful for separating a
fast everyday suite from a slower integration one without deleting either.

## Exception assertions

```java
@Test
void throwsOnDivideByZero() {
    ArithmeticException ex = assertThrows(
        ArithmeticException.class,
        () -> Calculator.divide(1, 0)
    );
    assertEquals("/ by zero", ex.getMessage());
}
```

## Mocking with Mockito

JUnit alone only runs assertions — it doesn't fake out a class's dependencies. That's what
[Mockito](https://site.mockito.org/) is for, and it's the de facto standard pairing with JUnit 5
(add `org.mockito:mockito-junit-jupiter` alongside the JUnit dependency above).

```java
import org.mockito.Mockito;
import static org.mockito.Mockito.*;

@Test
void sendsWelcomeEmailOnSignup() {
    EmailClient emailClient = mock(EmailClient.class);   // fake collaborator, not a real network call
    UserService service = new UserService(emailClient);

    service.signUp("ada@example.com");

    verify(emailClient).send("ada@example.com", "Welcome!"); // asserts the call happened
}

@Test
void usesFallbackWhenLookupFails() {
    Repository repo = mock(Repository.class);
    when(repo.find(1)).thenReturn(Optional.empty()); // stub a specific return value

    assertEquals("default", new Service(repo).lookupOrDefault(1));
}
```

The `@ExtendWith`/`@Mock`/`@InjectMocks` style is the more common one in real codebases — it removes
the manual `mock(X.class)` calls and wiring:

```java
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    @Mock
    private EmailClient emailClient;   // Mockito creates and injects this automatically

    @InjectMocks
    private UserService service;        // Mockito constructs this, passing in the @Mock fields above

    @Test
    void sendsWelcomeEmailOnSignup() {
        service.signUp("ada@example.com");

        verify(emailClient, times(1)).send(eq("ada@example.com"), anyString()); // exact call count + matchers
        verify(emailClient, never()).send(eq("bob@example.com"), anyString());   // asserts a call did NOT happen
    }

    @Test
    void capturesTheActualArgument() {
        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);

        service.signUp("ada@example.com");

        verify(emailClient).send(captor.capture(), anyString());
        assertTrue(captor.getValue().contains("@")); // inspect what was actually passed, not just that it was called
    }

    @Test
    void propagatesFailureFromTheClient() {
        doThrow(new RuntimeException("SMTP down"))
            .when(emailClient)
            .send(anyString(), anyString()); // void methods use doThrow(...).when(...)

        assertThrows(RuntimeException.class, () -> service.signUp("ada@example.com"));
    }
}
```

:::gotcha
Once a call uses **any** Mockito matcher (`any()`, `eq()`, `anyString()`, ...), **every** argument in
that same call must also be a matcher — you can't mix a raw value like `"ada@example.com"` with
`anyString()` in one call. Use `eq("ada@example.com")` instead of the bare literal to satisfy this.
:::
