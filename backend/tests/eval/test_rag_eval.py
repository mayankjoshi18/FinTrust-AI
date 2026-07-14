"""
FinTrust AI — RAG Evaluation with DeepEval
==========================================

Runs 5 DeepEval RAG metrics + custom latency measurement for each test case.

RAG Metrics (via DeepEval LLMTestCase + RAGASMetric):
  1. ContextualPrecision   — retrieved chunks actually useful?
  2. ContextualRecall      — all needed info retrieved?
  3. ContextualRelevancy   — context relevance to the query
  4. Faithfulness          — answer grounded in context (no hallucination)?
  5. AnswerRelevancy       — answer addresses the question?

Custom Speed Tracking (alongside DeepEval):
  - retrieval_latency_ms   : ChromaDB vector search time
  - generation_latency_ms  : Gemini LLM generation time
  - total_latency_ms       : full end-to-end time

Run with:
    python -m pytest tests/eval/test_rag_eval.py -v -s
"""
import sys
import os
import time

import pytest

# Make sure app package is importable from backend/
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from deepeval import assert_test
from deepeval.test_case import LLMTestCase
from deepeval.metrics import (
    ContextualPrecisionMetric,
    ContextualRecallMetric,
    ContextualRelevancyMetric,
    FaithfulnessMetric,
    AnswerRelevancyMetric,
)
from deepeval.models import GeminiModel

from tests.eval.test_cases import TEST_DOC_ID, TEST_CASES

# ─── DeepEval Judge Model ──────────────────────────────────────────────────────
# DeepEval uses a judge LLM to score the metrics.
# We use Gemini Flash (same API key already configured) as the judge.
def _get_judge_model():
    from app.core.config import get_settings
    settings = get_settings()
    return GeminiModel(
        model="gemini-2.0-flash",
        api_key=settings.GEMINI_API_KEY,
    )


# ─── Metrics ──────────────────────────────────────────────────────────────────
THRESHOLD = 0.5   # Minimum passing score (0-1). Raise when system matures.

def _build_metrics(judge):
    return [
        ContextualPrecisionMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        ContextualRecallMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        ContextualRelevancyMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        FaithfulnessMetric(threshold=THRESHOLD, model=judge, include_reason=True),
        AnswerRelevancyMetric(threshold=THRESHOLD, model=judge, include_reason=True),
    ]


# ─── Latency store (shared across parametrised tests) ─────────────────────────
_latency_results: list[dict] = []


# ─── Pipeline runner ──────────────────────────────────────────────────────────

def _run_pipeline(query: str, doc_id: int) -> dict:
    """
    Execute the real FinTrust RAG pipeline and capture latency at each stage.
    Returns dict with: actual_output, retrieval_context, retrieval_ms, generation_ms, total_ms
    """
    from app.services import rag as rag_service
    from app.services import llm as llm_service
    from app.db.database import SessionLocal
    from app.db import models

    # Resolve filename
    db = SessionLocal()
    try:
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        filename = doc.filename if doc else f"document_{doc_id}"
    finally:
        db.close()

    t_start = time.perf_counter()

    # ── Stage 1: Retrieval ────────────────────────────────────────────────────
    t_retrieval_start = time.perf_counter()
    chunks = rag_service.retrieve_chunks(doc_id, query)
    t_retrieval_end = time.perf_counter()
    retrieval_ms = (t_retrieval_end - t_retrieval_start) * 1000

    # Build retrieval_context list (DeepEval expects List[str])
    retrieval_context = [c["text"] for c in chunks] if chunks else ["No relevant context found."]

    # ── Stage 2: Generation ───────────────────────────────────────────────────
    t_gen_start = time.perf_counter()
    actual_output = llm_service.answer_query(
        query=query,
        retrieved_chunks=chunks,
        filename=filename,
        chat_history=None,
    )
    t_gen_end = time.perf_counter()
    generation_ms = (t_gen_end - t_gen_start) * 1000

    total_ms = (t_gen_end - t_start) * 1000

    return {
        "actual_output": actual_output,
        "retrieval_context": retrieval_context,
        "retrieval_ms": round(retrieval_ms, 1),
        "generation_ms": round(generation_ms, 1),
        "total_ms": round(total_ms, 1),
    }


# ─── Pytest parametrised tests ────────────────────────────────────────────────

@pytest.mark.parametrize(
    "case",
    TEST_CASES,
    ids=[f"Q{i+1}_{tc['input'][:40].replace(' ', '_')}" for i, tc in enumerate(TEST_CASES)],
)
def test_rag_quality(case):
    """
    For each test case:
    1. Run the real RAG pipeline (retrieval + generation) with latency tracking.
    2. Build a DeepEval LLMTestCase.
    3. Assert all 5 RAG quality metrics pass.
    """
    judge = _get_judge_model()
    metrics = _build_metrics(judge)

    # Run the actual pipeline
    result = _run_pipeline(case["input"], TEST_DOC_ID)

    # Store latency for the summary report
    _latency_results.append({
        "question": case["input"][:60],
        "retrieval_ms": result["retrieval_ms"],
        "generation_ms": result["generation_ms"],
        "total_ms": result["total_ms"],
    })

    # Build DeepEval test case
    test_case = LLMTestCase(
        input=case["input"],
        actual_output=result["actual_output"],
        expected_output=case["expected_output"],
        retrieval_context=result["retrieval_context"],
    )

    # Assert all metrics pass (raises AssertionError with reason on failure)
    assert_test(test_case, metrics)


# ─── Session-end latency summary ──────────────────────────────────────────────

def pytest_sessionfinish(session, exitstatus):
    """Print latency report after all tests complete."""
    if not _latency_results:
        return

    print("\n")
    print("=" * 72)
    print("  FINTRUST RAG — LATENCY REPORT")
    print("=" * 72)
    print(f"{'Question':<42} {'Retrieval':>12} {'Generation':>12} {'Total':>10}")
    print("-" * 72)
    for r in _latency_results:
        q = r["question"][:40] + ".." if len(r["question"]) > 40 else r["question"]
        print(f"{q:<42} {r['retrieval_ms']:>10.1f}ms {r['generation_ms']:>10.1f}ms {r['total_ms']:>8.1f}ms")

    avg_ret = sum(r["retrieval_ms"] for r in _latency_results) / len(_latency_results)
    avg_gen = sum(r["generation_ms"] for r in _latency_results) / len(_latency_results)
    avg_tot = sum(r["total_ms"] for r in _latency_results) / len(_latency_results)

    print("-" * 72)
    print(f"{'AVERAGE':<42} {avg_ret:>10.1f}ms {avg_gen:>10.1f}ms {avg_tot:>8.1f}ms")
    print("=" * 72)
    print("  NOTE: DeepEval does not measure speed natively.")
    print("  These latencies are captured by time.perf_counter() wrappers.")
    print("=" * 72)
