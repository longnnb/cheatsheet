---
title: Date & Time
lang: java
summary: The java.time API — LocalDate/LocalDateTime, Instant, Duration/Period, and formatting.
order: 180
updated: 2026-08-15
entries:
  - name: Choosing a type
    anchor: choosing-a-type
    summary: Which java.time type fits — date-only, with time, with a zone, or a raw instant.
    keywords: [LocalDate, LocalDateTime, ZonedDateTime, Instant, decision, YearMonth, OffsetDateTime]
  - name: LocalDate and LocalDateTime
    anchor: localdate-and-localdatetime
    summary: A calendar date, optionally with a time-of-day — no time zone attached.
    keywords: [LocalDate, LocalDateTime, LocalTime, plusDays, isAfter, isEqual, truncatedTo, with]
  - name: Instant and ZonedDateTime
    anchor: instant-and-zoneddatetime
    summary: A precise point on the UTC timeline, vs that same point rendered in a specific zone.
    keywords: [Instant, ZonedDateTime, ZoneId, timezone, UTC]
  - name: Daylight saving gaps and overlaps
    anchor: daylight-saving-gaps-and-overlaps
    summary: Resolve local times that occur zero or twice during a daylight-saving transition.
    keywords: [DST, gap, overlap, ZoneRules, valid offsets]
  - name: TemporalAdjusters
    anchor: temporaladjusters
    summary: Named date rules like "first day of the month" or "next Monday", instead of manual math.
    keywords: [TemporalAdjusters, firstDayOfMonth, lastDayOfMonth, next, nextOrSame]
  - name: Duration and Period
    anchor: duration-and-period
    summary: An exact machine-time span vs a calendar-aware span (which knows about DST and month length).
    keywords: [Duration, Period, between, elapsed]
  - name: Formatting and parsing
    anchor: formatting-and-parsing
    summary: DateTimeFormatter converts between java.time types and Strings.
    keywords: [DateTimeFormatter, parse, format, ISO, ofLocalizedDate, FormatStyle]
  - name: Epoch conversion and ChronoUnit
    anchor: epoch-conversion-and-chronounit
    summary: Convert to/from epoch milliseconds, and measure a gap in arbitrary units.
    keywords: [epoch, ofEpochMilli, toEpochMilli, ChronoUnit, between]
  - name: Clock for testable time
    anchor: clock-for-testable-time
    summary: Inject a Clock instead of calling now() directly, so time-dependent code is testable.
    keywords: [Clock, "Clock.fixed", "Clock.systemUTC", testable time]
---

## Choosing a type

```mermaid
flowchart TD
    A{"Just a machine timestamp,<br/>no calendar fields needed?"} -- yes --> F["Instant"]
    A -- no --> G{Need a time zone?}
    G -- no --> B{Need a time of day?}
    G -- yes --> C["ZonedDateTime"]
    B -- no --> D["LocalDate"]
    B -- yes --> E["LocalDateTime"]
```

| Type | Date | Time | Zone | Typical use |
|---|---|---|---|---|
| `LocalDate` | yes | no | no | a birthday, a due date |
| `LocalTime` | no | yes | no | "opens at 09:00" |
| `LocalDateTime` | yes | yes | no | a calendar event, zone implied by context |
| `ZonedDateTime` | yes | yes | yes | a scheduled meeting across time zones |
| `OffsetDateTime` | yes | yes | fixed offset | a timestamp with a UTC offset but no DST rules, common in wire formats |
| `Instant` | — | — | UTC | a log timestamp, "when did this actually happen" |
| `YearMonth` | month-only | no | no | a credit card expiry, a billing period |

## LocalDate and LocalDateTime

```java
LocalDate today = LocalDate.now();
LocalDate birthday = LocalDate.of(1990, Month.APRIL, 15);
LocalDate nextWeek = today.plusDays(7);          // immutable — returns a new LocalDate
LocalDate lastMonth = today.minusMonths(1);

today.getDayOfWeek();     // DayOfWeek.MONDAY, etc.
today.isBefore(birthday); // false (assuming today is after 1990)
today.isAfter(birthday);   // true
today.isEqual(today);       // true — like equals(), but only compares the date/time value, not the type

LocalDateTime meeting = LocalDateTime.of(2026, 8, 14, 14, 30); // 2026-08-14T14:30
LocalDateTime combined = today.atTime(9, 0);                    // LocalDate + a time-of-day

LocalDate specificDay = today.withDayOfMonth(1);   // jump to a specific field, same as plus/minus but absolute
LocalDate specificMonth = today.with(Month.JANUARY); // withMonth(int) also exists, but takes 1-12, not a Month

LocalDateTime truncated = meeting.truncatedTo(ChronoUnit.HOURS); // 2026-08-14T14:00 — zeroes out anything
                                                                     // smaller than the given unit
```

Every `java.time` type is immutable — every `plus*`/`minus*`/`with*` method returns a **new**
instance rather than mutating the receiver, the same design as `String`.

## Instant and ZonedDateTime

```java
Instant now = Instant.now();          // a point on the UTC timeline, no calendar fields at all
Instant later = now.plusSeconds(60);

ZonedDateTime nyTime = ZonedDateTime.now(ZoneId.of("America/New_York"));
ZonedDateTime tokyoTime = nyTime.withZoneSameInstant(ZoneId.of("Asia/Tokyo")); // same instant, different clock reading

ZonedDateTime.now().toInstant(); // ZonedDateTime -> Instant, dropping the zone/calendar fields

OffsetDateTime offset = OffsetDateTime.now(ZoneOffset.of("+02:00")); // a fixed UTC offset, no DST rules
                                                                        // attached — common in API/log timestamps

YearMonth expiry = YearMonth.of(2027, 12);
expiry.atEndOfMonth();  // LocalDate 2027-12-31 — resolves the actual last day, leap years included
```

`OffsetDateTime` differs from `ZonedDateTime` the same way a fixed UTC offset differs from a named
time zone: `+02:00` never changes, while `Europe/Berlin` shifts between `+01:00`/`+02:00` across DST —
prefer `OffsetDateTime` for a wire format where the offset alone is enough, `ZonedDateTime` when you
need actual calendar-aware zone rules (e.g. "add one day" correctly spanning a DST transition).

:::gotcha
`LocalDateTime` has no time zone at all — two people in different zones reading the same
`LocalDateTime` value are looking at different actual moments. Use `Instant` for a
zone-independent timestamp (logging, storage) and `ZonedDateTime` when you need to *display* a
moment in a specific zone; don't use `LocalDateTime` for anything that crosses zones or gets
compared across machines.
:::

## Daylight saving gaps and overlaps

A local clock reading is not always one unique moment. When clocks jump forward, some local times
do not exist; when clocks move backward, some occur twice.

```java
ZoneId zone = ZoneId.of("America/New_York");

LocalDateTime gap = LocalDateTime.of(2026, 3, 8, 2, 30);
ZonedDateTime adjusted = gap.atZone(zone); // gap: adjusted forward to 03:30

LocalDateTime overlap = LocalDateTime.of(2026, 11, 1, 1, 30);
List<ZoneOffset> offsets = zone.getRules().getValidOffsets(overlap); // two valid offsets
ZonedDateTime earlier = overlap.atZone(zone); // earlier offset chosen by default
ZonedDateTime later = earlier.withLaterOffsetAtOverlap();
```

For a user-entered appointment, decide explicitly whether automatic gap adjustment and the earlier
overlap offset match the product rule. Store an `Instant` for a resolved occurrence and retain the
`ZoneId` when future recurrences must follow that region's changing rules.

## TemporalAdjusters

`TemporalAdjusters` provides named date rules for the common "which day is that" questions, instead
of hand-rolling the field arithmetic every time.

```java
LocalDate today = LocalDate.of(2026, 8, 14);

today.with(TemporalAdjusters.firstDayOfMonth());        // 2026-08-01
today.with(TemporalAdjusters.lastDayOfMonth());          // 2026-08-31 — correctly handles month length
today.with(TemporalAdjusters.firstDayOfNextMonth());     // 2026-09-01
today.with(TemporalAdjusters.next(DayOfWeek.MONDAY));      // the next Monday AFTER today, strictly
today.with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY)); // today itself, if today already is a Monday
today.with(TemporalAdjusters.lastDayOfYear());             // 2026-12-31
```

Each adjuster is a small `TemporalAdjuster` function passed to the generic `.with(...)` method
(the same `with*` family as `withDayOfMonth` above, but for a rule rather than a literal field
value) — reach for one whenever the desired date is described by a *rule* ("first of next month")
rather than a fixed offset from today ("today plus 30 days", which is just `plusDays(30)`).

## Duration and Period

```java
Instant start = Instant.now();
Duration d = Duration.between(start, start.plusSeconds(90));
d.toMinutes();      // 1
d.getSeconds();      // 90

Period p = Period.between(LocalDate.of(2020, 1, 1), LocalDate.of(2023, 6, 15));
p.getYears();         // 3
p.getMonths();         // 5
```

`Duration` is an exact span of machine time (seconds + nanoseconds) — use it with `Instant`/
`LocalTime`. `Period` is a calendar-aware span (years/months/days) that accounts for variable
month lengths and DST — use it with `LocalDate`. Mixing them up compiles for some combinations but
gives the wrong answer: a `Period` of "1 month" isn't a fixed number of seconds.

## Formatting and parsing

```java
DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
LocalDate date = LocalDate.of(2026, 8, 14);

String formatted = date.format(fmt);              // "14/08/2026"
LocalDate parsed = LocalDate.parse("14/08/2026", fmt);

// no-arg parse()/toString() use ISO-8601 by default
LocalDate.parse("2026-08-14");        // works without a formatter
date.toString();                       // "2026-08-14"

date.format(DateTimeFormatter.ISO_DATE);           // "2026-08-14" — the same ISO-8601 default, as a named constant
LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME); // includes the time portion too

DateTimeFormatter localized = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM);
date.format(localized.withLocale(Locale.US));       // "Aug 14, 2026" — locale-aware, unlike a fixed ofPattern string
```

`parse()` throws `DateTimeParseException` (not `NumberFormatException`) on malformed input — catch
that specifically, not a generic runtime exception.

## Epoch conversion and ChronoUnit

```java
Instant now = Instant.now();
long millis = now.toEpochMilli();               // milliseconds since 1970-01-01T00:00:00Z
Instant fromMillis = Instant.ofEpochMilli(millis); // and back

long epochSeconds = now.getEpochSecond();
Instant fromSeconds = Instant.ofEpochSecond(epochSeconds);

// interop with legacy java.util.Date / long-millis APIs
Date legacy = Date.from(now);
Instant back = legacy.toInstant();

LocalDate start = LocalDate.of(2026, 1, 1);
LocalDate end = LocalDate.of(2026, 8, 14);
long daysBetween = ChronoUnit.DAYS.between(start, end); // 225 — works on any Temporal, not just LocalDate
long hoursBetween = ChronoUnit.HOURS.between(Instant.EPOCH, now);
```

`ChronoUnit.X.between(a, b)` is the general-purpose alternative to `Duration.between`/
`Period.between` — it works on any pair of `Temporal` values (two `Instant`s, two `LocalDate`s, a
`LocalDateTime` pair, ...) and lets you ask for the gap in a specific unit directly, instead of
extracting it from a `Duration`/`Period` afterward.

## Clock for testable time

```java
class SubscriptionService {
    private final Clock clock;

    SubscriptionService(Clock clock) { this.clock = clock; } // default constructor could use Clock.systemUTC()

    boolean isExpired(LocalDate expiry) {
        return LocalDate.now(clock).isAfter(expiry); // now(clock) instead of the zero-arg now()
    }
}

Clock fixed = Clock.fixed(Instant.parse("2026-08-14T00:00:00Z"), ZoneOffset.UTC);
new SubscriptionService(fixed).isExpired(LocalDate.of(2026, 8, 1)); // true — deterministic, no real clock involved

SubscriptionService production = new SubscriptionService(Clock.systemUTC()); // real time in production
```

:::tip
Code that calls `LocalDate.now()`/`Instant.now()` directly is hard to unit test — "today" is
whatever day the test happens to run. Every `now()` overload in `java.time` accepts an optional
`Clock` argument for exactly this reason: inject a `Clock` (via constructor or parameter) instead of
calling the zero-arg `now()`, and tests can pass `Clock.fixed(...)` to pin time to an exact,
repeatable instant.
:::
