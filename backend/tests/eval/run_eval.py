"""
FinTrust AI - Standalone RAG Evaluation Runner
===============================================
Rich console report with per-metric scores + latency table.

Run from backend/ directory:
    python tests/eval/run_eval.py

Or pass a different doc_id:
    python tests/eval/run_eval.py --doc-id 2
"""
import sys
import os
import time
import argparse
import io

# Force UTF-8 output on Windows (avoids cp1252 UnicodeEncodeError)
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from deepeval.test_case import LLMTestCase
from deepeval.metrics import (
    ContextualPrecisionMetric,
    ContextualRecallMetric,
    ContextualRelevancyMetric,
    FaithfulnessMetric,
    AnswerRelevancyMetric,
)
from tests.eval.judge import FinTrustJudge

from tests.eval.test_cases import TEST_DOC_ID, TEST_CASES


def run_evaluation(doc_id: int):
    from app.core.config import get_settings
    from app.services import rag as rag_service
    from app.services import llm as llm_service
    from app.db.database import SessionLocal
    from app.db import models

    settings = get_settings()

    # Judge model — uses our existing _safe_generate with multi-model fallback.
    # Avoids the 429/404 issues from DeepEval's built-in GeminiModel.
    judge = FinTrustJudge()

    THRESHOLD = 0.5
    metrics = [
        ContextualPrecisionMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        ContextualRecallMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        ContextualRelevancyMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        FaithfulnessMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        AnswerRelevancyMetric(threshold=THRESHOLD, model=judge, include_reason=True),
    ]
    metric_names = [
        "ContextualPrecision",
        "ContextualRecall",
        "ContextualRelevancy",
        "Faithfulness",
        "AnswerRelevancy",
    ]

    # Resolve filename
    db = SessionLocal()
    try:
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        filename = doc.filename if doc else f"document_{doc_id}"
        if not doc:
            print(f"[WARN] Document ID {doc_id} not found in DB. Using placeholder filename.")
    finally:
        db.close()

    all_results = []

    print("\n" + "=" * 76)
    print(f"  FINTRUST AI — RAG EVALUATION  |  doc_id={doc_id}  |  {filename}")
    print("=" * 76)

    for i, case in enumerate(TEST_CASES):
        print(f"\n[{i+1}/{len(TEST_CASES)}] {case['input'][:70]}")
        print("  Running pipeline...", end="", flush=True)

        t_start = time.perf_counter()

        # ── Retrieval ─────────────────────────────────────────────────────────
        t_r = time.perf_counter()
        chunks = rag_service.retrieve_chunks(doc_id, case["input"])
        retrieval_ms = (time.perf_counter() - t_r) * 1000
        retrieval_context = [c["text"] for c in chunks] if chunks else ["No relevant context found."]

        # ── Generation ────────────────────────────────────────────────────────
        t_g = time.perf_counter()
        actual_output = llm_service.answer_query(
            query=case["input"],
            retrieved_chunks=chunks,
            filename=filename,
            chat_history=None,
        )
        generation_ms = (time.perf_counter() - t_g) * 1000
        total_ms = (time.perf_counter() - t_start) * 1000

        print(f" done  [{total_ms:.0f}ms]")

        # ── DeepEval scoring ──────────────────────────────────────────────────
        test_case = LLMTestCase(
            input=case["input"],
            actual_output=actual_output,
            expected_output=case["expected_output"],
            retrieval_context=retrieval_context,
        )

        scores = {}
        reasons = {}
        passed_all = True
        for metric, name in zip(metrics, metric_names):
            print(f"    Scoring {name}...", end="", flush=True)
            last_err = None
            for attempt in range(3):          # up to 3 retries per metric
                try:
                    metric.measure(test_case)
                    scores[name] = metric.score
                    reasons[name] = metric.reason or ""
                    if metric.score < THRESHOLD:
                        passed_all = False
                    print(f" {metric.score:.3f}")
                    last_err = None
                    break
                except Exception as e:
                    last_err = e
                    err_str = str(e)
                    if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                        wait = 20 * (attempt + 1)   # 20s, 40s, 60s
                        print(f" [rate limit, waiting {wait}s]", end="", flush=True)
                        time.sleep(wait)
                    else:
                        print(f" [error]")
                        break
            if last_err is not None:
                scores[name] = None
                reasons[name] = f"Error: {str(last_err)[:80]}"
                passed_all = False

        # Brief cooldown between questions to avoid cascading rate limits
        if i < len(TEST_CASES) - 1:
            print("  [Cooling down 15s before next question...]")
            time.sleep(15)

        status = "[PASS]" if passed_all else "[FAIL]"
        print(f"  Status: {status}")
        print(f"  Latency: retrieval={retrieval_ms:.0f}ms  generation={generation_ms:.0f}ms  total={total_ms:.0f}ms")
        print("  Scores:")
        for name in metric_names:
            sc = scores.get(name)
            sc_str = f"{sc:.3f}" if sc is not None else "ERROR"
            flag = "[OK]" if sc is not None and sc >= THRESHOLD else "[--]"
            print(f"    {flag} {name:<24} {sc_str}")
            if reasons.get(name):
                print(f"       |-- {reasons[name][:100]}")

        all_results.append({
            "question": case["input"],
            "scores": scores,
            "retrieval_ms": retrieval_ms,
            "generation_ms": generation_ms,
            "total_ms": total_ms,
            "passed": passed_all,
        })

    # ── Summary ───────────────────────────────────────────────────────────────
    print("\n" + "=" * 76)
    print("  SUMMARY")
    print("=" * 76)

    passed = sum(1 for r in all_results if r["passed"])
    print(f"  Tests passed: {passed}/{len(all_results)}")

    print("\n  Per-metric average scores:")
    for name in metric_names:
        vals = [r["scores"][name] for r in all_results if r["scores"].get(name) is not None]
        avg = sum(vals) / len(vals) if vals else 0
        bar = "█" * int(avg * 20) + "░" * (20 - int(avg * 20))
        print(f"    {name:<24} [{bar}] {avg:.3f}")

    print("\n  Latency:")
    avg_ret = sum(r["retrieval_ms"] for r in all_results) / len(all_results)
    avg_gen = sum(r["generation_ms"] for r in all_results) / len(all_results)
    avg_tot = sum(r["total_ms"] for r in all_results) / len(all_results)
    print(f"    Avg Retrieval   {avg_ret:>8.1f} ms")
    print(f"    Avg Generation  {avg_gen:>8.1f} ms")
    print(f"    Avg Total       {avg_tot:>8.1f} ms")

    print("\n  NOTE: DeepEval measures quality only — not speed.")
    print("  Speed above is captured via time.perf_counter() alongside DeepEval.")
    print("=" * 76)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FinTrust RAG Evaluation")
    parser.add_argument("--doc-id", type=int, default=TEST_DOC_ID, help="Document ID to evaluate")
    args = parser.parse_args()
    run_evaluation(args.doc_id)
