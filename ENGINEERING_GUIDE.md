# Engineering Guide

This guide defines a practical quality bar for changes in this repository. Use it when planning work, implementing a feature, reviewing a pull request, fixing a defect, or preparing a release. Project-specific documentation takes precedence where it is more restrictive.

## Working Agreement

A strong change is focused, understandable, testable, and reversible. Preserve existing behavior unless the task explicitly changes it. Prefer a direct implementation over a new abstraction until real callers demonstrate the need.

Before editing:

1. Read the README and the documentation nearest to the affected code.
2. Check the current branch and working tree.
3. State the expected behavior, inputs, outputs, and failure modes.
4. Select the smallest verification command that proves the change.
5. Keep unrelated formatting and refactoring out of the patch.

## Repository Health Tool

Run the dependency-free health report from the repository root:

```bash
python3 tools/repository_health.py
```

Run its tests with:

```bash
python3 tools/test_repository_health.py
```

Required findings return a nonzero exit code. Recommendations remain visible without blocking educational or exploratory work. They are review prompts and do not override the repository's own standards.

## Design and Implementation

- Give each module, class, and function one clear responsibility.
- Keep domain rules separate from files, networks, databases, user interfaces, and model runtimes.
- Use descriptive names and explicit types where the language supports them.
- Replace unexplained literals with named constants or validated configuration.
- Prefer immutable values when mutation is unnecessary.
- Validate untrusted input at the boundary and return predictable errors.
- Add an interface only when multiple implementations or a genuine testing seam requires one.
- Remove dead code instead of keeping commented-out alternatives.
- Keep public APIs small and document compatibility expectations.

For data, model, and agent workflows, record the dataset or prompt version, deterministic seed, model identifier, evaluation method, and relevant environment details. A result that cannot be reproduced is an experiment, not a release artifact.

## Configuration and Secrets

Configuration belongs in documented files or environment variables. Secrets never belong in source control, notebooks, logs, fixtures, screenshots, generated reports, or example commands.

Unless the project defines another policy, use this precedence:

1. Process environment
2. Private local environment file
3. Versioned nonsecret configuration
4. Typed defaults

Commit a placeholder example for required variables. Fail early when required configuration is absent. Error messages should explain remediation without revealing credentials or sensitive values.

## Testing Strategy

Test observable behavior rather than implementation details.

- Unit tests cover deterministic rules and edge cases.
- Integration tests cover storage, APIs, queues, framework adapters, and model boundaries.
- End-to-end tests cover a small number of critical user journeys.
- Regression tests reproduce a confirmed defect before the fix.
- Slow, live, GPU, hardware, or paid-service tests must be explicitly marked.

Every reproducible defect fix should include a test. Keep fixtures minimal, deterministic, licensed for use, and free of sensitive data. Assert meaningful outputs and error contracts; avoid snapshots that change because of incidental formatting.

## Reliability and Observability

External calls need explicit timeouts, bounded retries, and actionable errors. Retry only transient failures and use backoff with jitter. Make writes idempotent when an operation may be repeated.

Use structured logs at system boundaries. Include correlation identifiers, operation names, and safe resource identifiers. Do not log credentials, personal data, private prompts, access tokens, or complete model responses by default.

Define how partial failures behave. Preserve the last known-good artifact or transaction when publication fails. Document recovery for stateful components and verify backups before relying on them.

## Security Review

Consider these risks for every change:

- input validation and output encoding;
- authorization at the resource boundary;
- dependency and build-artifact provenance;
- path traversal, command injection, and unsafe deserialization;
- prompt injection and tool authorization in agentic systems;
- data retention and accidental disclosure;
- least-privilege credentials and network access;
- denial-of-service risks from unbounded input or retries.

Security controls need negative tests. A successful-path test does not prove forbidden access is rejected.

## Documentation

Update documentation in the same commit as behavior. The README should explain purpose, setup, usage, and the fastest successful verification. Architecture records should capture durable decisions and tradeoffs. Operational instructions should include prerequisites, verification, rollback, and recovery.

Examples must be executable, use placeholders for secrets, and match the current API. Prefer linking to one authoritative explanation over duplicating guidance across several files.

## Git and Review

Use a focused branch and cohesive commits. A useful commit message describes intent and outcome rather than listing edited files.

Before committing:

1. Review the diff for accidental files, generated output, and secrets.
2. Run focused tests for changed behavior.
3. Run configured formatters, linters, and type checkers.
4. Run broader tests when the change crosses module boundaries.
5. Confirm documentation and examples match the implementation.

A reviewer should be able to answer: What changed? Why is this design appropriate? How was it verified? What can fail? How is the change recovered or rolled back?

## Definition of Done

A change is complete when:

- the requested behavior works;
- edge cases and failure paths are handled;
- tests demonstrate the important behavior;
- configured formatting, linting, and typing checks pass;
- documentation is accurate;
- secrets and generated artifacts are absent;
- the diff contains no unrelated changes;
- the commit message clearly describes the outcome.
