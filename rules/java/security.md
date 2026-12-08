---
description: Java-specific security checks.
paths:
  - "**/*.java"
  - "**/pom.xml"
  - "**/build.gradle"
  - "**/build.gradle.kts"
---
# Java Security

- SQL through `PreparedStatement`, JPA/JPQL parameters or Spring Data methods, never string
  concatenation.
- Processes via `ProcessBuilder` with an argument list, never `Runtime.exec(String)`.
- No Java serialization (`ObjectInputStream`) of untrusted data; disable external entities
  in XML parsers (XXE).
- Keep TLS verification on; never install a trust-all `TrustManager` or `HostnameVerifier`.
- Resolve user-supplied paths with `normalize()` and confirm `startsWith(baseDir)`.
- Secrets come from env / a secret store, not `application.yml` or `application.properties`
  in git.
- Spring Security: deny by default, validate request bodies with `@Valid`, keep CSRF on for
  browser sessions.
- Scan dependencies in `/security-scan` (OWASP `dependency-check` or `mvn`/`gradle`
  dependency audit) and pin versions; no `LATEST`, `RELEASE` or `+` ranges.
