import tempfile
import unittest
from pathlib import Path

from repository_health import (
    CheckLevel,
    evaluate_repository,
    format_report,
    has_required_failure,
)


class RepositoryHealthTests(unittest.TestCase):
    def test_empty_repository_has_a_required_failure(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            results = evaluate_repository(Path(temporary_directory))

        self.assertTrue(has_required_failure(results))
        self.assertIn("[REQUIRED] Project overview", format_report(results))

    def test_readme_satisfies_the_required_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            repository_root = Path(temporary_directory)
            (repository_root / "README.md").write_text(
                "# Example\n",
                encoding="utf-8",
            )
            results = evaluate_repository(repository_root)

        self.assertFalse(has_required_failure(results))
        self.assertTrue(
            any(
                not result.passed and result.level is CheckLevel.RECOMMENDED
                for result in results
            )
        )

    def test_mixed_case_readme_is_detected(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            repository_root = Path(temporary_directory)
            (repository_root / "Readme.md").write_text(
                "# Example\n",
                encoding="utf-8",
            )

            results = evaluate_repository(repository_root)

        self.assertFalse(has_required_failure(results))


if __name__ == "__main__":
    unittest.main()
