"""
Custom DeepEval LLM judge that wraps FinTrust's _safe_generate().

This bypasses DeepEval's built-in GeminiModel (which hits rate-limit 429s
when making 5 rapid judge calls) and instead reuses our existing Gemini
client that has multi-model fallback logic baked in.

Usage (internal — imported by run_eval.py and test_rag_eval.py):
    from tests.eval.judge import FinTrustJudge
    judge = FinTrustJudge()
    metric = FaithfulnessMetric(threshold=0.5, model=judge)
"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from deepeval.models.base_model import DeepEvalBaseLLM


class FinTrustJudge(DeepEvalBaseLLM):
    """
    DeepEval-compatible LLM judge that delegates all calls to
    app.services.llm._safe_generate, which has automatic model
    fallback and rate-limit handling built in.
    """

    def load_model(self):
        # No separate model object needed — we use the shared genai client
        return self

    def generate(self, prompt: str, *args, **kwargs) -> str:
        from app.services.llm import _safe_generate
        return _safe_generate(prompt)

    async def a_generate(self, prompt: str, *args, **kwargs) -> str:
        # DeepEval can call async; delegate to sync version (genai SDK is sync)
        return self.generate(prompt)

    def get_model_name(self) -> str:
        return "FinTrust Gemini Judge (with fallback)"
