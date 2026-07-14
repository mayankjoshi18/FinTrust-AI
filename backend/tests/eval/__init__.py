"""
FinTrust AI — RAG Evaluation Suite (DeepEval)
=============================================

Metrics evaluated:
  RAG Quality (DeepEval):
    - ContextualPrecision   : Are retrieved chunks actually relevant?
    - ContextualRecall      : Did we retrieve all necessary information?
    - ContextualRelevancy   : Is the context relevant to the query?
    - Faithfulness          : Is the answer grounded in context (no hallucination)?
    - AnswerRelevancy       : Does the answer actually address the question?

  Speed (custom timing alongside DeepEval):
    - retrieval_latency_ms  : Time taken by ChromaDB vector search
    - generation_latency_ms : Time taken by Gemini LLM to produce the answer
    - total_latency_ms      : End-to-end query latency

DeepEval does NOT natively measure speed — it is a quality-only framework.
Latency is captured using time.perf_counter() wrappers and reported
in the console summary printed after the DeepEval test run.

Usage:
    # From backend/ directory with venv activated:
    python -m pytest tests/eval/test_rag_eval.py -v -s

    # Or run the standalone script for a rich console report:
    python tests/eval/run_eval.py

Prerequisites:
    - GEMINI_API_KEY set in backend/.env
    - At least one document uploaded and processed (doc_id must exist)
    - deepeval installed  (pip install deepeval)

Configuration:
    Edit TEST_DOC_ID and TEST_CASES in this file to match your data.
"""
