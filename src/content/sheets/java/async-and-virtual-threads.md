---
title: Async & Virtual Threads
lang: java
summary: Composing asynchronous work with CompletableFuture, Java 21's virtual threads, and structured concurrency.
order: 210
updated: 2026-08-15
entries:
  - name: CompletableFuture basics
    anchor: completablefuture-basics
    summary: Kick off async work and transform its result without blocking.
    keywords: [async, future, supplyAsync, thenApply]
  - name: Async variants and custom executors
    anchor: async-variants-and-custom-executors
    summary: The Async-suffixed methods control which thread runs each step, instead of leaving it to chance.
    keywords: [thenApplyAsync, Executor, ForkJoinPool, commonPool]
  - name: Composing with thenCompose
    anchor: composing-with-thencompose
    summary: Chain a step that itself returns a CompletableFuture, without nesting futures.
    keywords: [thenCompose, flatMap, chaining]
  - name: Combining multiple futures
    anchor: combining-multiple-futures
    summary: allOf waits for every future; anyOf resolves as soon as one does.
    keywords: [allOf, anyOf, join, combine, thenCombine]
  - name: Error handling
    anchor: error-handling
    summary: exceptionally and handle recover from a failed future instead of throwing at get().
    keywords: [exceptionally, handle, exception, recover, whenComplete, failedFuture]
  - name: Timeouts and cancellation
    anchor: timeouts-and-cancellation
    summary: orTimeout/completeOnTimeout bound how long you'll wait; cancel() doesn't forcibly stop work.
    keywords: [orTimeout, completeOnTimeout, cancel, TimeoutException]
  - name: Virtual threads
    anchor: virtual-threads
    summary: Cheap, JVM-managed threads (Java 21+) for high-concurrency I/O-bound code.
    keywords: [virtual thread, Loom, lightweight, Thread.ofVirtual]
  - name: Pinning and throttling virtual threads
    anchor: pinning-and-throttling-virtual-threads
    summary: synchronized can pin a virtual thread to its carrier; a Semaphore still caps a limited resource.
    keywords: [pinning, synchronized, ReentrantLock, Semaphore]
  - name: Structured concurrency (preview)
    anchor: structured-concurrency-preview
    summary: Treat a group of forked subtasks as one unit that fails and cancels together.
    keywords: [StructuredTaskScope, preview, fork, join]
---

## CompletableFuture basics

```java
CompletableFuture<Integer> future = CompletableFuture
    .supplyAsync(() -> fetchValue())   // runs on a background thread (ForkJoinPool.commonPool() by default)
    .thenApply(v -> v * 2)              // transforms the result once it arrives — like Optional/Stream's map
    .thenApply(v -> v + 1);

future.thenAccept(result -> System.out.println(result)); // consume the result, return nothing
future.get();                                              // blocks and returns the value (checked exceptions)
future.join();                                              // blocks and returns the value (unchecked — easier
                                                               // to use in lambdas that can't declare throws)

CompletableFuture<Void> fireAndForget = CompletableFuture.runAsync(() -> logStartup()); // Runnable, no result
CompletableFuture<Integer> already = CompletableFuture.completedFuture(42); // pre-resolved — useful for tests/defaults
```

## Async variants and custom executors

Every stage comes in two forms: `thenApply`/`thenAccept`/`thenRun`, and their `*Async` twins
(`thenApplyAsync`, etc). The difference is *which thread* runs that stage.

```java
ExecutorService pool = Executors.newFixedThreadPool(4);

CompletableFuture<Integer> onMyPool = CompletableFuture
    .supplyAsync(() -> fetchValue(), pool)    // explicit executor — this stage runs on `pool`
    .thenApplyAsync(v -> v * 2, pool);          // pass the SAME executor to keep this stage there too
```

:::gotcha
A plain `thenApply` (no `Async` suffix) doesn't get its own thread — it runs on **whichever
thread completed the previous stage**, which can even be your own calling thread if that stage was
already done by the time you attached the callback. The `*Async` variants always submit to an
executor instead (`ForkJoinPool.commonPool()` if you don't pass one). Mixing plain and `Async`
stages without accounting for this is a common source of "why did this block my calling thread"
bugs. In a server application, pass your own `Executor` explicitly — the shared common pool is
also used by parallel streams, so unrelated code can end up contending for it.
:::

## Composing with thenCompose

```java
CompletableFuture<User> findUser(int id) { /* ... */ return null; }
CompletableFuture<Address> findAddress(User user) { /* ... */ return null; }

// thenApply would produce CompletableFuture<CompletableFuture<Address>> — a nested future
CompletableFuture<CompletableFuture<Address>> nested = findUser(1).thenApply(this::findAddress);

// thenCompose flattens it, the same way Optional.flatMap avoids a nested Optional
CompletableFuture<Address> address = findUser(1).thenCompose(this::findAddress);
```

Use `thenApply` when the next step is a plain synchronous transformation; use `thenCompose` when
the next step *itself* kicks off another asynchronous operation and returns a
`CompletableFuture` — exactly the `map` vs `flatMap` distinction from Streams and `Optional`.

## Combining multiple futures

```java
CompletableFuture<Integer> f1 = CompletableFuture.supplyAsync(() -> 1);
CompletableFuture<Integer> f2 = CompletableFuture.supplyAsync(() -> 2);

CompletableFuture.allOf(f1, f2).join();  // waits for BOTH to complete; result type is Void
int total = f1.join() + f2.join();        // read individual results afterward

CompletableFuture<Object> firstDone = CompletableFuture.anyOf(f1, f2); // resolves as soon as ONE completes

CompletableFuture<Integer> combined = f1.thenCombine(f2, Integer::sum); // waits for BOTH, like allOf, but
                                                                           // directly returns their combined
                                                                           // result instead of Void — no
                                                                           // separate f1.join()/f2.join() needed
```

Use `thenCombine` when exactly two related futures need to merge into one result; reach for
`allOf`/`anyOf` when the count is dynamic (a `List<CompletableFuture<T>>`) or when you only need to
know *that* they finished, not merge their values directly.

## Error handling

```java
CompletableFuture<Integer> risky = CompletableFuture.supplyAsync(() -> {
    if (Math.random() < 0.5) throw new RuntimeException("failed");
    return 42;
});

CompletableFuture<Integer> recovered = risky.exceptionally(ex -> -1); // -1 if risky failed, otherwise the value

CompletableFuture<String> handled = risky.handle((value, ex) ->
    ex != null ? "error: " + ex.getMessage() : "ok: " + value // runs in BOTH the success and failure case
);

risky.whenComplete((value, ex) -> {
    if (ex != null) System.err.println("failed: " + ex.getMessage());
    else System.out.println("succeeded: " + value);
}); // like handle(), sees both outcomes — but returns the SAME result/exception unchanged, for a
     // side effect (logging, metrics) rather than recovery

CompletableFuture<Integer> alreadyFailed = CompletableFuture.failedFuture(new RuntimeException("nope"));
alreadyFailed.isCompletedExceptionally(); // true — a pre-failed future, useful for tests/defaults, the
                                             // failure counterpart to completedFuture(value)
```

`exceptionally`/`handle` can replace a result; `whenComplete` cannot do that because its return value
is ignored. It normally propagates the same result or failure, but if its callback itself throws,
a previously successful dependent stage becomes failed. Reach for `whenComplete` for logging/cleanup,
`handle`/`exceptionally` when you actually need to recover.

Calling `.get()`/`.join()` on a future that completed exceptionally throws (`ExecutionException`
for `get()`, unchecked `CompletionException` for `join()`) wrapping the original exception —
`exceptionally`/`handle` let you recover *before* that point instead.

```mermaid
flowchart LR
    A["supplyAsync"] --> B{"success?"}
    B -- yes --> C["thenApply / thenCompose chain"]
    B -- no --> D["exception propagates down the chain,<br/>skipping thenApply/thenCompose steps"]
    C --> E["exceptionally / handle"]
    D --> E
    E --> F["get() / join()"]
```

## Timeouts and cancellation

```java
CompletableFuture<Integer> withTimeout = CompletableFuture.supplyAsync(() -> slowCall())
    .orTimeout(2, TimeUnit.SECONDS); // completes exceptionally with TimeoutException if not done in time

CompletableFuture<Integer> withFallback = CompletableFuture.supplyAsync(() -> slowCall())
    .completeOnTimeout(-1, 2, TimeUnit.SECONDS); // completes successfully with -1 instead of failing

CompletableFuture<Integer> cancellable = CompletableFuture.supplyAsync(() -> slowCall());
boolean wasCancelled = cancellable.cancel(true); // marks the future as cancelled; false instead if
                                                    // the task had already completed by this point
if (wasCancelled) {
    assert cancellable.isCancelled();
}
```

:::gotcha
`cancel()` on a `CompletableFuture` doesn't forcibly stop a task that's already running — there's
no thread for the future to reach in and interrupt unless the task itself periodically checks
`Thread.isInterrupted()`. The `true` argument above (`mayInterruptIfRunning`) is accepted for
`Future` interface compatibility but is **ignored** by `CompletableFuture`'s implementation; passing
`false` behaves identically. Treat `cancel()` as "stop waiting for this and treat it as failed", not
as a guaranteed way to kill in-flight work.
:::

`orTimeout` and `completeOnTimeout` complete the `CompletableFuture`; they do not normally stop the
supplier that is still running underneath. Apply timeouts at the underlying I/O/client API too when
the work itself must be bounded.

## Virtual threads

```java
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) {
        pool.submit(() -> {
            fetchFromNetwork();  // one virtual thread per task — cheap enough to have thousands live at once
            return null;
        });
    }
} // try-with-resources shuts the executor down and waits for tasks to finish

Thread vt = Thread.ofVirtual().name("worker").start(() -> doWork()); // build and start a single virtual thread
Thread unstarted = Thread.ofVirtual().unstarted(() -> doWork());       // build without starting yet
```

A virtual thread is a JVM-managed thread that's cheap to create (thousands or millions can exist
at once, unlike OS "platform" threads) and automatically yields the underlying OS thread while
blocked on I/O. Existing blocking code (`Thread.sleep`, blocking I/O, `synchronized`) works
unchanged — that's the point: write ordinary blocking-style code and get scalability without
rewriting it in `CompletableFuture`'s callback style. Use them for high-concurrency, I/O-bound
workloads (thousands of concurrent requests); a `newFixedThreadPool` is still right for CPU-bound
work, where more threads than cores just adds contention.

## Pinning and throttling virtual threads

```java
class Cache {
    private final Map<String, String> data = new HashMap<>();

    synchronized String get(String key) { // BAD on a virtual thread if the body can block
        return data.computeIfAbsent(key, this::slowLoadFromDisk);
    }

    private final ReentrantLock lock = new ReentrantLock();

    String getBetter(String key) {
        lock.lock();
        try {
            return data.computeIfAbsent(key, this::slowLoadFromDisk); // blocking here yields the carrier thread
        } finally {
            lock.unlock();
        }
    }
}
```

:::gotcha
On **JDK 21–23**, a virtual thread that blocks *inside a `synchronized` block or method* **pins** to
its carrier (OS) thread instead of releasing it — under heavy `synchronized` use with blocking calls
inside, that can exhaust the small, fixed pool of carrier threads and stall the whole application,
defeating the point of virtual threads. JDK 24 removed this limitation (JEP 491) — `synchronized` no
longer pins. Either way, prefer `java.util.concurrent.locks.ReentrantLock` over `synchronized` for
any lock held across a blocking call: it's portable across JDK versions and additionally supports
timed/interruptible acquisition that `synchronized` can't do.
:::

:::tip
Virtual threads remove the *thread-count* limit, but not limits on whatever they're calling — a
database connection pool of 20 doesn't grow just because 50,000 virtual threads are trying to use
it at once. Use a `Semaphore` (or the resource's own pool/connection limit) to cap concurrent
access to a limited downstream resource, independent of how many virtual threads happen to be alive.
```java
Semaphore dbSlots = new Semaphore(20); // matches the connection pool size

void query() throws InterruptedException {
    dbSlots.acquire();
    try {
        runQuery();
    } finally {
        dbSlots.release();
    }
}
```
:::

## Structured concurrency (preview)

`StructuredTaskScope` (a **preview API** — compile and run with `--enable-preview`) treats a group
of related virtual-thread subtasks as a single unit of work: if one fails, the scope can cancel
the rest instead of leaving them running orphaned in the background, which raw
`CompletableFuture.allOf` never does for you.

```java
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    StructuredTaskScope.Subtask<User> userTask = scope.fork(() -> findUser(id));
    StructuredTaskScope.Subtask<List<Order>> ordersTask = scope.fork(() -> findOrders(id));

    scope.join();           // waits for every fork to finish (or one to fail), each on its own virtual thread
    scope.throwIfFailed();   // rethrows the first failure — and by now, the other subtask was already cancelled

    User user = userTask.get();
    List<Order> orders = ordersTask.get();
}
```

The core idea — sometimes summarized as "the thread that starts concurrent work should also be
the one to await and own its lifetime" — is that `fork`ed subtasks can never outlive the
`try`-with-resources block: the scope's `close()` waits for (and, on failure, cancels) every
subtask before the block exits, so you can't accidentally leak a background task the way a raw
`ExecutorService.submit()` call can. The `new StructuredTaskScope.ShutdownOnFailure()` constructor
form shown above is the JDK 21–24 preview API; JDK 25 replaced it with a `StructuredTaskScope.open(Joiner...)`
factory method, so this exact snippet won't compile unchanged on 25+. Check your JDK version's
release notes for this API's current shape and preview status before relying on it beyond
experimentation.
