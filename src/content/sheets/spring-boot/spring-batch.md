---
title: Spring Batch
lang: spring-boot
summary: Process large datasets as restartable jobs built from chunked or tasklet steps.
order: 176
updated: 2026-08-15
entries:
  - name: Add Spring Batch
    anchor: add-spring-batch
    summary: Choose the in-memory or JDBC-backed job repository.
    keywords: [Batch, starter, job repository, JDBC]
  - name: Jobs and steps
    anchor: jobs-and-steps
    summary: Compose a job from one or more ordered steps.
    keywords: [Job, Step, JobBuilder, StepBuilder]
  - name: Chunk oriented steps
    anchor: chunk-oriented-steps
    summary: Read, process, and write records in bounded, committed batches.
    keywords: [ItemReader, ItemProcessor, ItemWriter, chunk]
  - name: Tasklet steps
    anchor: tasklet-steps
    summary: Run a single unit of work that does not fit the chunk model.
    keywords: [Tasklet, RepeatStatus, step]
  - name: Job parameters and launching
    anchor: job-parameters-and-launching
    summary: Start a job with identifying parameters from code or a schedule.
    keywords: [JobParameters, JobLauncher, JobParametersBuilder]
  - name: Restartability
    anchor: restartability
    summary: Resume a failed job from its last committed chunk.
    keywords: [restart, ExecutionContext, failed job]
  - name: Test a batch job
    anchor: test-a-batch-job
    summary: Launch a job in a test and assert its exit status.
    keywords: [JobLauncherTestUtils, SpringBatchTest, test]
---

## Add Spring Batch

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-batch-jdbc</artifactId>
</dependency>
```

```yaml
spring:
  batch:
    jdbc:
      initialize-schema: always
```

:::version
**Spring Boot 4:** the plain `spring-boot-starter-batch` runs an in-memory job repository with no
database at all. Use `spring-boot-starter-batch-jdbc` for the traditional durable, restartable job
repository backed by the Batch metadata tables. **Spring Boot 3.5:** `spring-boot-starter-batch`
always required and auto-configured a JDBC-backed repository.
:::

## Jobs and steps

```java
@Bean
Job importCatalogJob(JobRepository jobRepository, Step importStep) {
    return new JobBuilder("importCatalogJob", jobRepository)
        .start(importStep)
        .build();
}
```

A job is an ordered graph of steps; most jobs are a simple linear sequence. Give jobs and steps stable
names — they identify job executions in the repository and in restarts.

## Chunk oriented steps

```java
@Bean
Step importStep(JobRepository jobRepository, PlatformTransactionManager txManager,
                 ItemReader<ProductCsvRow> reader, ItemProcessor<ProductCsvRow, Product> processor,
                 ItemWriter<Product> writer) {
    return new StepBuilder("importStep", jobRepository)
        .<ProductCsvRow, Product>chunk(500, txManager)
        .reader(reader)
        .processor(processor)
        .writer(writer)
        .build();
}
```

Each chunk reads up to 500 items, processes them, writes them, and commits as one transaction. A
failure mid-chunk rolls back only that chunk, not the whole step — tune the chunk size against
transaction cost and how much reprocessing a failure should cost.

## Tasklet steps

```java
@Bean
Step cleanupStep(JobRepository jobRepository, PlatformTransactionManager txManager) {
    return new StepBuilder("cleanupStep", jobRepository)
        .tasklet((contribution, context) -> {
            archiveService.purgeExpired();
            return RepeatStatus.FINISHED;
        }, txManager)
        .build();
}
```

Use a tasklet for a step that is not naturally read-process-write — a single SQL statement, a file
move, or a call to an external system.

## Job parameters and launching

```java
JobParameters params = new JobParametersBuilder()
    .addString("catalogFile", file.getAbsolutePath())
    .addLocalDateTime("runAt", LocalDateTime.now())
    .toJobParameters();

jobLauncher.run(importCatalogJob, params);
```

Job parameters identify a specific job execution and are recorded in the repository. Two launches
with identical parameters for a completed job are rejected by default — include a timestamp or run ID
when the same logical job must run more than once.

## Restartability

```java
@Bean
ItemReader<ProductCsvRow> reader(@Value("#{jobParameters['catalogFile']}") String path) {
    return new FlatFileItemReaderBuilder<ProductCsvRow>()
        .name("catalogReader")
        .resource(new FileSystemResource(path))
        .saveState(true)
        .build();
}
```

With `saveState(true)`, a reader persists its position in the step's `ExecutionContext`. Relaunching a
failed execution with the same job parameters resumes from the last committed chunk instead of
reprocessing the whole file.

## Test a batch job

```java
@SpringBootTest
@SpringBatchTest
class ImportCatalogJobTest {
    @Autowired JobLauncherTestUtils jobLauncherTestUtils;

    @Test
    void completesSuccessfully() throws Exception {
        JobExecution execution = jobLauncherTestUtils.launchJob();
        assertThat(execution.getExitStatus()).isEqualTo(ExitStatus.COMPLETED);
    }
}
```

`@SpringBatchTest` provides `JobLauncherTestUtils` and `JobRepositoryTestUtils`, letting a test launch
a job or an individual step and assert on its exit status without a real scheduler.
