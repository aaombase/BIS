"""Evaluate ranked BIS standard retrieval results with top-k metrics."""

import argparse
import json
import math
import re
import sys


def normalize_std(std_string):
    """Normalize a non-empty standard identifier for exact matching."""
    if not isinstance(std_string, str) or not std_string.strip():
        raise ValueError("Standard identifiers must be non-empty strings.")
    return re.sub(r"\s+", "", std_string).casefold()


def calculate_metrics(data):
    """Return retrieval metrics for a list of expected/retrieved result records."""
    if not isinstance(data, list):
        raise ValueError("Results must be a JSON array.")
    if not data:
        raise ValueError("No queries found in the result file.")

    hits_at_3 = 0
    reciprocal_rank_sum = 0.0
    recall_at_10_sum = 0.0
    precision_at_5_sum = 0.0
    total_latency = 0.0

    for index, item in enumerate(data):
        if not isinstance(item, dict):
            raise ValueError(f"Result at index {index} must be an object.")
        expected_values = item.get("expected_standards", [])
        retrieved_values = item.get("retrieved_standards", [])
        if not isinstance(expected_values, list) or not isinstance(retrieved_values, list):
            raise ValueError(f"Expected and retrieved standards at index {index} must be arrays.")
        if not expected_values:
            raise ValueError(f"Result at index {index} must contain at least one expected standard.")

        expected = {normalize_std(value) for value in expected_values}
        retrieved = [normalize_std(value) for value in retrieved_values]
        top_3 = retrieved[:3]
        top_5 = retrieved[:5]
        top_10 = retrieved[:10]

        if any(value in expected for value in top_3):
            hits_at_3 += 1

        first_rank = next(
            (rank for rank, value in enumerate(top_5, start=1) if value in expected),
            None,
        )
        if first_rank is not None:
            reciprocal_rank_sum += 1.0 / first_rank

        recall_at_10_sum += len(set(top_10) & expected) / len(expected)
        precision_at_5_sum += len(set(top_5) & expected) / 5

        latency = item.get("latency_seconds", 0.0)
        if (
            isinstance(latency, bool)
            or not isinstance(latency, (int, float))
            or not math.isfinite(latency)
            or latency < 0
        ):
            raise ValueError(
                f"latency_seconds at index {index} must be a finite non-negative number."
            )
        total_latency += latency

    count = len(data)
    return {
        "total_queries": count,
        "hit_rate_at_3": hits_at_3 / count * 100,
        "mrr_at_5": reciprocal_rank_sum / count,
        "recall_at_10": recall_at_10_sum / count,
        "precision_at_5": precision_at_5_sum / count,
        "average_latency": total_latency / count,
    }


def evaluate_results(results_file):
    try:
        with open(results_file, "r", encoding="utf-8") as result_file:
            data = json.load(result_file)
        metrics = calculate_metrics(data)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"Error evaluating results: {error}", file=sys.stderr)
        return 1

    print("=" * 40)
    print("   BIS HACKATHON EVALUATION RESULTS")
    print("=" * 40)
    print(f"Total Queries Evaluated : {metrics['total_queries']}")
    print(f"Hit Rate @3             : {metrics['hit_rate_at_3']:.2f}%")
    print(f"MRR @5                  : {metrics['mrr_at_5']:.4f}")
    print(f"Recall @10              : {metrics['recall_at_10']:.4f}")
    print(f"Precision @5            : {metrics['precision_at_5']:.4f}")
    print(f"Avg Latency             : {metrics['average_latency']:.2f} sec")
    print("=" * 40)
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Evaluate BIS hybrid retrieval results with top-k metrics"
    )
    parser.add_argument(
        "--results",
        type=str,
        required=True,
        help="Path to the retrieval output JSON file",
    )
    args = parser.parse_args()
    raise SystemExit(evaluate_results(args.results))
