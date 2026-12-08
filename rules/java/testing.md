---
description: Java testing with JUnit 5.
paths:
  - "**/*.java"
  - "**/src/test/**"
---
# Java Testing

- **JUnit 5** with **AssertJ** assertions; **Mockito** for collaborators at the boundary.
- Name tests after behaviour: `retriesUploadOn429()`, or `@DisplayName` for long phrases.
- `@TempDir` for files; inject a `Clock` instead of calling `Instant.now()` so time is fixed.
- Prefer plain unit tests; use `@SpringBootTest` only for wiring, and slices
  (`@WebMvcTest`, `@DataJpaTest`) for one layer.
- Databases and brokers in integration tests via **Testcontainers**, never a shared dev DB.
- Mock HTTP with WireMock or MockWebServer; no real network in tests.
- Coverage with JaCoCo (`mvn verify` / `gradle jacocoTestReport`); aim for 80% on changed code.
