"""Inspect a repository's maintainability baseline without changing files."""

from dataclasses import dataclass
from enum import Enum
from pathlib import Path

PROJECT_MARKERS: tuple[str, ...] = (
    "pyproject.toml",
    "requirements.txt",
    "pom.xml",
    "build.gradle",
    "build.gradle.kts",
    "package.json",
    "Cargo.toml",
    "go.mod",
    "CMakeLists.txt",
    "Makefile",
)
TEST_PATTERNS: tuple[str, ...] = (
    "tests",
    "test",
    "spec",
    "src/test",
)


class CheckLevel(Enum):
    REQUIRED = "required"
    RECOMMENDED = "recommended"


@dataclass(frozen=True)
class CheckResult:
    name: str
    passed: bool
    level: CheckLevel
    guidance: str


def _has_readme(repository_root: Path) -> bool:
    return any(
        candidate.is_file() and candidate.name.lower().startswith("readme")
        for candidate in repository_root.iterdir()
    )


def _has_project_marker(repository_root: Path) -> bool:
    search_patterns = ("{marker}", "*/{marker}", "*/*/{marker}")
    return any(
        any(repository_root.glob(pattern.format(marker=marker)))
        for marker in PROJECT_MARKERS
        for pattern in search_patterns
    )


def _has_tests(repository_root: Path) -> bool:
    return any(
        (repository_root / pattern).exists()
        for pattern in TEST_PATTERNS
    )


def evaluate_repository(repository_root: Path) -> tuple[CheckResult, ...]:
    """Return deterministic checks for documentation and project hygiene."""
    return (
        CheckResult(
            name="Project overview",
            passed=_has_readme(repository_root),
            level=CheckLevel.REQUIRED,
            guidance="Add a README with purpose, setup, usage, and verification.",
        ),
        CheckResult(
            name="Project metadata",
            passed=_has_project_marker(repository_root),
            level=CheckLevel.RECOMMENDED,
            guidance="Add the standard build or dependency manifest for this stack.",
        ),
        CheckResult(
            name="Automated tests",
            passed=_has_tests(repository_root),
            level=CheckLevel.RECOMMENDED,
            guidance="Add focused tests for behavior, edge cases, and failures.",
        ),
        CheckResult(
            name="Ignore rules",
            passed=(repository_root / ".gitignore").is_file(),
            level=CheckLevel.RECOMMENDED,
            guidance="Ignore secrets, local environments, caches, and build output.",
        ),
        CheckResult(
            name="Engineering guide",
            passed=(repository_root / "ENGINEERING_GUIDE.md").is_file(),
            level=CheckLevel.RECOMMENDED,
            guidance="Document implementation, review, security, and release practices.",
        ),
    )


def format_report(results: tuple[CheckResult, ...]) -> str:
    """Format results for local use and continuous integration logs."""
    lines: list[str] = []
    for result in results:
        status = "PASS" if result.passed else result.level.value.upper()
        lines.append(f"[{status}] {result.name}")
        if not result.passed:
            lines.append(f"       {result.guidance}")
    return "\n".join(lines)


def has_required_failure(results: tuple[CheckResult, ...]) -> bool:
    """Return True only when a required repository property is missing."""
    return any(
        not result.passed and result.level is CheckLevel.REQUIRED
        for result in results
    )


def main() -> int:
    repository_root = Path(__file__).resolve().parents[1]
    results = evaluate_repository(repository_root)
    print(format_report(results))
    return 1 if has_required_failure(results) else 0


if __name__ == "__main__":
    raise SystemExit(main())
