"""Unit tests for the BIS retrieval evaluation metrics."""

import unittest

from scripts.eval_script import calculate_metrics


class RetrievalMetricTests(unittest.TestCase):
    def test_calculates_hit_rate_mrr_recall_precision_and_latency(self):
        metrics = calculate_metrics([
            {
                "expected_standards": ["IS 1: 2000", "IS 2: 2001"],
                "retrieved_standards": ["IS 2: 2001", "IS 9: 2009", "IS 1: 2000"],
                "latency_seconds": 1.0,
            },
            {
                "expected_standards": ["IS 3: 2002"],
                "retrieved_standards": ["IS 8: 2008", "IS 3: 2002"],
                "latency_seconds": 3.0,
            },
        ])
        self.assertEqual(metrics["total_queries"], 2)
        self.assertAlmostEqual(metrics["hit_rate_at_3"], 100.0)
        self.assertAlmostEqual(metrics["mrr_at_5"], 0.75)
        self.assertAlmostEqual(metrics["recall_at_10"], 1.0)
        self.assertAlmostEqual(metrics["precision_at_5"], 0.3)
        self.assertAlmostEqual(metrics["average_latency"], 2.0)

    def test_normalizes_spacing_and_case_in_standard_ids(self):
        metrics = calculate_metrics([{
            "expected_standards": ["IS 269: 1989"],
            "retrieved_standards": ["is269:1989"],
        }])
        self.assertEqual(metrics["hit_rate_at_3"], 100.0)
        self.assertEqual(metrics["recall_at_10"], 1.0)

    def test_normalizes_all_whitespace_and_rejects_non_string_ids(self):
        metrics = calculate_metrics([{
            "expected_standards": ["IS\t269:\n1989"],
            "retrieved_standards": ["is269:1989"],
        }])
        self.assertEqual(metrics["recall_at_10"], 1.0)
        for invalid in (None, "", "   ", 269):
            with self.subTest(invalid=invalid):
                with self.assertRaisesRegex(ValueError, "non-empty strings"):
                    calculate_metrics([{
                        "expected_standards": [invalid],
                        "retrieved_standards": [],
                    }])

    def test_rejects_non_finite_and_negative_latency(self):
        for latency in (-0.1, float("nan"), float("inf"), float("-inf"), True):
            with self.subTest(latency=latency):
                with self.assertRaisesRegex(ValueError, "finite non-negative"):
                    calculate_metrics([{
                        "expected_standards": ["IS 269: 1989"],
                        "retrieved_standards": [],
                        "latency_seconds": latency,
                    }])

    def test_rejects_empty_evaluation_set(self):
        with self.assertRaisesRegex(ValueError, "No queries"):
            calculate_metrics([])

    def test_rejects_missing_expected_standards(self):
        with self.assertRaisesRegex(ValueError, "at least one expected"):
            calculate_metrics([{"retrieved_standards": []}])


if __name__ == "__main__":
    unittest.main()
