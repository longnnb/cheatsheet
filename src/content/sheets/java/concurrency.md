---
title: Concurrency Basics
lang: java
summary: Threads, ExecutorService, synchronization, atomics, and the essentials to avoid data races.
order: 200
updated: 2026-08-15
entries:
  - name: Thread and Runnable
    anchor: thread-and-runnable
    summary: The lowest-level way to run code concurrently.
    keywords: [thread, runnable, start, join]
  - name: Thread lifecycle
    anchor: thread-lifecycle
    summary: The states a thread moves through between start() and termination.
    keywords: [state, lifecycle, blocked, waiting]
  - name: ExecutorService
    anchor: executorservice
    summary: A managed thread pool — submit tasks instead of managing threads directly.
    keywords: [executor, threadpool, submit, future, awaitTermination]
  - name: Callable, Future, and invokeAll
    anchor: callable-future-and-invokeall
    summary: A task that returns a value and can throw, plus running many tasks together.
    keywords: [Callable, Future, invokeAll, invokeAny, cancel, isDone]
  - name: ScheduledExecutorService
    anchor: scheduledexecutorservice
    summary: Run a task after a delay or repeatedly, on a managed pool instead of a raw Timer.
    keywords: [schedule, scheduleAtFixedRate, scheduleWithFixedDelay, delay, repeating]
  - name: synchronized
    anchor: synchronized
    summary: Mutual exclusion around a block or method to prevent data races.
    keywords: [lock, mutex, race condition]
  - name: Locks and coordination
    anchor: locks-and-coordination
    summary: ReentrantLock, CountDownLatch, Semaphore, CyclicBarrier, and how lock ordering causes deadlock.
    keywords: [ReentrantLock, ReadWriteLock, CountDownLatch, Semaphore, CyclicBarrier, deadlock,
      tryLock, newCondition]
  - name: Atomic variables
    anchor: atomic-variables
    summary: Lock-free thread-safe counters and references for simple cases.
    keywords: [AtomicInteger, AtomicLong, compareAndSet, lock-free]
  - name: volatile
    anchor: volatile
    summary: Guarantees visibility of a field's latest value across threads — not atomicity.
    keywords: [volatile, visibility, memory model]
  - name: Thread interruption and ThreadLocal
    anchor: thread-interruption-and-threadlocal
    summary: Cooperative cancellation via interrupt(), and a variable with one copy per thread.
    keywords: [interrupt, InterruptedException, ThreadLocal, isInterrupted]
  - name: Concurrent collections
    anchor: concurrent-collections
    summary: 'ConcurrentHashMap, BlockingQueue, and CopyOnWriteArrayList — thread-safe without a manual lock.'
    keywords: [thread-safe, map, computeIfAbsent, BlockingQueue, LinkedBlockingQueue,
      CopyOnWriteArrayList, producer-consumer]
---

## Thread and Runnable

```java
Thread t = new Thread(() -> System.out.println("running"));
t.start();   // schedules the thread — never call run() directly for this
t.join();    // blocks the calling thread until t finishes
```

Raw `Thread` is rarely the right tool in application code — prefer `ExecutorService` so thread
lifecycle is managed for you.

## Thread lifecycle

```mermaid
stateDiagram-v2
    [*] --> NEW: new Thread(...)
    NEW --> RUNNABLE: start()
    RUNNABLE --> BLOCKED: waiting for a lock
    BLOCKED --> RUNNABLE: lock acquired
    RUNNABLE --> WAITING: wait() / join() / park()
    WAITING --> RUNNABLE: notified / signaled
    RUNNABLE --> TIMED_WAITING: sleep(ms) / wait(ms)
    TIMED_WAITING --> RUNNABLE: time elapses / notified
    RUNNABLE --> TERMINATED: run() completes
    TERMINATED --> [*]
```

`Thread.getState()` returns one of these six values — useful for debugging a hung thread (stuck in
`BLOCKED` usually means lock contention; stuck in `WAITING` usually means nothing ever notified it).

## ExecutorService

```java
ExecutorService pool = Executors.newFixedThreadPool(4);

Future<Integer> future = pool.submit(() -> {
    Thread.sleep(100);
    return 42;
});

Integer result = future.get(); // blocks until done; throws ExecutionException (a checked exception
                                 // wrapping whatever the task threw) or InterruptedException

pool.shutdown();                              // stop accepting new tasks, let queued ones finish
boolean finished = pool.awaitTermination(10, TimeUnit.SECONDS); // wait for that drain, with a timeout
if (!finished) pool.shutdownNow();             // still running past the deadline — cancel forcibly
```

:::gotcha
`shutdown()` alone doesn't wait for anything — it just stops accepting new submissions and returns
immediately, so code right after it can race with tasks still running. Pair it with
`awaitTermination(timeout, unit)` when you actually need to know the pool has drained (e.g. before
your `main` method returns).
:::

Java 21+ also offers `Executors.newVirtualThreadPerTaskExecutor()` — cheap virtual threads for
high-concurrency I/O-bound workloads (see the Async & Virtual Threads sheet).

`ExecutorService` has been `AutoCloseable` since Java 19, so `try (var pool = Executors.newFixedThreadPool(4)) { ... }`
works too — `close()` calls `shutdown()` and blocks until every task finishes (with no timeout),
which is convenient when you don't need the two-step `shutdown()`/`awaitTermination()` control shown
above.

## Callable, Future, and invokeAll

```java
ExecutorService pool = Executors.newFixedThreadPool(4);

Callable<Integer> task = () -> {
    if (Math.random() < 0.01) throw new IOException("flaky"); // unlike Runnable, can throw a checked exception
    return 42;
};

List<Callable<Integer>> tasks = List.of(task, task, task);
List<Future<Integer>> results = pool.invokeAll(tasks); // runs all, blocks until every one finishes
for (Future<Integer> f : results) {
    f.get(); // each individual get() still throws if that task failed
}

Integer firstDone = pool.invokeAny(tasks); // returns as soon as ONE succeeds, cancels the rest

Future<Integer> future = pool.submit(task);
future.cancel(true);   // attempts to interrupt the running task, or removes it if not yet started
future.isDone();        // true once completed, failed, or cancelled
future.isCancelled();    // true only if cancel() actually took effect
```

`Callable<T>` is `Runnable`'s counterpart for tasks that produce a result and can throw a checked
exception — use it whenever the submitted work is more than "fire and forget".

## ScheduledExecutorService

```java
ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);

scheduler.schedule(() -> System.out.println("once, later"), 5, TimeUnit.SECONDS);

scheduler.scheduleAtFixedRate(
    () -> System.out.println("tick"), 0, 1, TimeUnit.SECONDS); // every 1s, measured from each START

scheduler.scheduleWithFixedDelay(
    () -> System.out.println("tock"), 0, 1, TimeUnit.SECONDS); // every 1s, measured from each task's END
```

:::gotcha
If a scheduled task throws an uncaught exception, `scheduleAtFixedRate`/`scheduleWithFixedDelay`
**silently stop scheduling it entirely** — no further executions, no exception surfaced anywhere
unless you're holding onto the returned `ScheduledFuture` and call `.get()` on it. Wrap the task body
in its own `try`/`catch` if a single failure should never kill the whole recurring schedule.
:::

## synchronized

```java
class Counter {
    private int count = 0;

    synchronized void increment() {  // only one thread executes this at a time per instance
        count++;
    }

    void incrementBlock() {
        synchronized (this) {  // equivalent, scoped block instead of whole method
            count++;
        }
    }
}
```

Without synchronization, `count++` (read-modify-write) is not atomic and concurrent calls can
lose updates.

## Locks and coordination

`ReentrantLock` is the explicit, `java.util.concurrent.locks` equivalent of `synchronized` — same
mutual exclusion, but with extra capabilities `synchronized` doesn't have.

```java
class Counter {
    private final ReentrantLock lock = new ReentrantLock();
    private int count = 0;

    void increment() {
        lock.lock();
        try {
            count++;
        } finally {
            lock.unlock(); // MUST be in finally — an exception between lock() and unlock() would leave it held forever
        }
    }

    boolean tryIncrement() {
        if (lock.tryLock()) {          // returns immediately: true if acquired, false if already held
            try { count++; return true; } finally { lock.unlock(); }
        }
        return false;
    }
}
```

Beyond `tryLock()` (with an optional timeout — `tryLock(1, TimeUnit.SECONDS)`), `ReentrantLock` also
supports `lockInterruptibly()` (a blocked acquire that responds to `interrupt()`, unlike
`synchronized`) and `newCondition()` for the `wait()`/`notify()` equivalent scoped to one lock.

`ReadWriteLock` (`ReentrantReadWriteLock`) is a separate type built for a different access pattern: it
splits locking into a shared read lock and an exclusive write lock — any number of readers can hold it
at once, but a writer excludes everyone. Reach for it when reads vastly outnumber writes and readers
would otherwise contend needlessly over a single `ReentrantLock`.

```java
CountDownLatch startSignal = new CountDownLatch(1);
startSignal.countDown();  // decrements the count; threads waiting release once it hits 0
startSignal.await();       // blocks until the count reaches 0 — a one-shot "wait for N things to finish"

Semaphore pool = new Semaphore(3); // caps concurrent access to 3 permits
pool.acquire();
try { /* use a limited resource */ } finally { pool.release(); }

CyclicBarrier barrier = new CyclicBarrier(3); // blocks until 3 threads all reach it, then releases all at once,
                                                 // and — unlike CountDownLatch — resets for reuse
barrier.await();
```

`CountDownLatch` is single-use (once it reaches zero, it stays there); `CyclicBarrier` resets
automatically and can be awaited repeatedly, which is why it's the right tool for something like
synchronizing worker threads at the end of every round of a simulation.

:::gotcha
Acquiring two locks in different orders on different threads is the classic **deadlock**: thread A
holds lock 1 and waits for lock 2, while thread B holds lock 2 and waits for lock 1 — neither ever
proceeds.
```java
// Thread A: synchronized(lockX) { synchronized(lockY) { ... } }
// Thread B: synchronized(lockY) { synchronized(lockX) { ... } } // opposite order — can deadlock with A
```
The fix is consistent lock ordering: every thread that needs both locks acquires them in the *same*
global order (e.g. always `lockX` before `lockY`), which makes the circular wait above impossible.
`ReentrantLock.tryLock(timeout)` is a fallback when a consistent order genuinely isn't available —
back off and retry instead of blocking forever.
:::

## Atomic variables

```java
AtomicInteger counter = new AtomicInteger(0);

counter.incrementAndGet();          // atomic ++counter — no synchronized block needed
counter.get();                       // 1
counter.addAndGet(5);                 // 6
counter.compareAndSet(6, 100);        // sets to 100 only if the current value is still 6 (CAS)

AtomicReference<String> latest = new AtomicReference<>("initial");
latest.set("updated");
```

For simple counters and single-value state, prefer `java.util.concurrent.atomic` types over
`synchronized` — they're lock-free (built on hardware compare-and-swap) and usually faster under
contention, at the cost of only protecting that one variable, not a broader invariant.

## volatile

```java
class Flag {
    private volatile boolean running = true; // writes are immediately visible to other threads

    void stop() { running = false; }          // called from one thread...
    void loop() {
        while (running) { /* ... */ }          // ...and observed promptly here on another thread;
                                                  // without volatile, this thread could cache the
                                                  // old value of `running` and loop forever
    }
}
```

`volatile` guarantees **visibility** (every thread sees the latest write) but not **atomicity** —
`volatile int count; count++;` is still a race, because `++` is read-modify-write, not a single
operation. Use `volatile` for simple flags/references read by many threads and written by one; use
`AtomicInteger`/`synchronized` when the operation itself needs to be atomic.

## Thread interruption and ThreadLocal

```java
Thread worker = new Thread(() -> {
    try {
        while (!Thread.currentThread().isInterrupted()) {
            doWork(); // must declare `throws InterruptedException` for this catch to compile —
        }              // e.g. because it calls Thread.sleep() or another blocking method
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt(); // restore the flag — a blocking call CLEARS it when it throws
    }
});
worker.start();
worker.interrupt(); // requests cancellation — cooperative, doesn't forcibly stop anything
```

`interrupt()` only sets a flag (and wakes the thread if it's blocked in `sleep`/`wait`/`join`,
throwing `InterruptedException` there); it's on the running code to actually check
`isInterrupted()` or let that exception propagate. A caught `InterruptedException` clears the flag,
which is why the standard idiom is to immediately call `Thread.currentThread().interrupt()` inside
the `catch` — restoring the flag so any outer loop or caller can still observe the cancellation
request.

```java
ThreadLocal<SimpleDateFormat> formatter = ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));

String today = formatter.get().format(new Date()); // each thread sees its OWN instance, lazily created on first get()
formatter.remove(); // release it — matters most on pooled threads, which outlive any one task
```

`ThreadLocal<T>` gives each thread its own independent copy of a variable — useful for a
non-thread-safe object (like the classic `SimpleDateFormat`) that would otherwise need a lock, or
for per-request context (a user ID, a trace ID) that different pooled threads shouldn't share.
Always `remove()` a `ThreadLocal` when done on a pooled thread — otherwise stale values leak into
whatever unrelated task that thread picks up next.

## Concurrent collections

```java
Map<String, Integer> counts = new ConcurrentHashMap<>();

counts.computeIfAbsent("a", k -> 0);
counts.merge("a", 1, Integer::sum);  // atomic read-modify-write — safe under concurrent calls

for (var e : counts.entrySet()) { /* weakly consistent iteration — never throws ConcurrentModificationException */ }
```

Unlike wrapping a `HashMap` with `Collections.synchronizedMap()` (which serializes operations on a
single mutex), `ConcurrentHashMap` allows much more concurrency among reads and updates. Its
iterators are **weakly consistent**, not snapshots, and never throw `ConcurrentModificationException`:
they may reflect some updates made after iteration began, but never expose a partially-updated entry.
Prefer it by default for any map shared across threads.

```java
BlockingQueue<String> queue = new LinkedBlockingQueue<>(100); // bounded capacity

// producer thread
queue.put("job");  // blocks if the queue is full, instead of throwing or dropping

// consumer thread
String job = queue.take(); // blocks if the queue is empty, until a producer adds something
```

`BlockingQueue` is the standard building block for a producer-consumer pipeline — `put`/`take` block
as needed so producers and consumers never need their own manual wait/notify coordination.
`CopyOnWriteArrayList` takes the opposite tradeoff from `ConcurrentHashMap`: every mutation copies
the entire backing array, which is expensive, but reads (including iteration) need no locking at all
and never throw `ConcurrentModificationException` — a good fit for a list that's read constantly and
written rarely, like a list of event listeners.
