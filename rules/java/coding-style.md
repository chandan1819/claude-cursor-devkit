---
description: Java style and tooling.
paths:
  - "**/*.java"
  - "**/pom.xml"
  - "**/build.gradle"
  - "**/build.gradle.kts"
---
# Java Style

- Java **17+** (21 LTS for new projects). Build with the project's wrapper (`./mvnw`,
  `./gradlew`); never rely on a globally installed Maven/Gradle version.
- Format with the project's formatter (Spotless / google-java-format) and keep Checkstyle,
  SpotBugs or PMD green when configured. Do not reformat files you are not changing.
- Prefer immutable data: `record` for value types, `final` fields, `List.of` / `Map.of`,
  return unmodifiable collections.
- Constructor injection only (no field `@Autowired`); one public top-level class per file;
  package by feature, not by layer.
- `java.time` for dates (`Instant` for storage, `ZoneId.of("Asia/Kolkata")` for display);
  `BigDecimal` for money.
- Never return `null` collections; use `Optional` only as a return type.
- try-with-resources for anything `AutoCloseable`.
- SLF4J logging with placeholders (`log.info("Saved {}", id)`), never `System.out` or
  `printStackTrace` outside a CLI `main`.
- Catch specific exceptions; when rethrowing, pass the cause (`throw new X("context", e)`).
- Read text with an explicit charset (`StandardCharsets.UTF_8`).
