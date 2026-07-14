"""
LLM Service — Google Gemini 2.5 Flash (via google-genai SDK v2+).

Uses the new google.genai Client pattern (google-generativeai is deprecated).

Summarization: Map-Reduce pattern.
  - Handles arbitrarily long documents (200+ pages).
  - Splits full text into batches → partial summaries → synthesized summary.

Sentiment Analysis:
  - Single structured prompt → one of: Bullish | Bearish | Neutral

Financial QA:
  - Retrieved chunks injected as context with strict citation instructions.
  - Model is told to only answer from provided context to reduce hallucination.
"""
import textwrap
import time
from typing import List, Dict, Any

from google import genai
from google.genai import errors as genai_errors

from app.core.config import get_settings

settings = get_settings()

# Map-reduce batch: ~12,000 chars per batch (safe for Gemini context window)
SUMMARY_BATCH_CHARS = 12_000

# Fallback model chain — tries each in order until one works
MODEL_FALLBACKS = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-2.0-flash-lite-001",
]

_genai_client: genai.Client = None


def _get_client() -> genai.Client:
    """Lazily create the Gemini client singleton."""
    global _genai_client
    if _genai_client is None:
        _genai_client = genai.Client(api_key=settings.GEMINI_API_KEY)
    return _genai_client


def caption_image(image_bytes: bytes, mime_type: str = "image/png") -> str:
    """
    Generate a financial-analyst caption for an image (chart, table, diagram).
    Uses gemini-2.0-flash which supports multimodal (vision) input.
    Returns a plain-text description to be injected into the document text stream.
    Falls back to empty string on any error so the upload never fails.
    """
    try:
        from google.genai import types as genai_types
        client = _get_client()
        prompt = (
            "You are a senior financial analyst reviewing a document. "
            "Describe the following image in 2-4 sentences, focusing on: "
            "the type of visual (chart, table, diagram, logo, photo), "
            "key financial figures, trends, labels, axes, or data points visible. "
            "If it is a decorative image or logo with no financial content, say 'Decorative image with no financial data.' "
            "Be concise and factual."
        )
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=[
                genai_types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
        )
        return response.text.strip()
    except Exception:
        return ""


def _safe_generate(prompt: str) -> str:
    """
    Generate content with automatic model fallback.
    Tries the configured model first, then falls back through MODEL_FALLBACKS.
    Handles 429 rate-limit with a brief wait.
    """
    client = _get_client()
    models_to_try = [settings.GEMINI_MODEL] + [
        m for m in MODEL_FALLBACKS if m != settings.GEMINI_MODEL
    ]
    last_error = None
    for model in models_to_try:
        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
            )
            return response.text.strip()
        except genai_errors.ClientError as e:
            last_error = e
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                # Rate limit — wait briefly and try next model
                time.sleep(2)
                continue
            elif "404" in err_str or "NOT_FOUND" in err_str:
                # Model not available — try next
                continue
            else:
                raise RuntimeError(f"Gemini generation failed: {err_str}")
        except Exception as e:
            raise RuntimeError(f"Gemini generation failed: {str(e)}")
    raise RuntimeError(
        f"All Gemini models exhausted their quota. Last error: {str(last_error)[:200]}. "
        "Please check your Gemini API billing at https://ai.dev/rate-limit"
    )


def summarize_document(full_text: str) -> str:
    """
    Map-Reduce summarization.
    1. Split full_text into batches of ~SUMMARY_BATCH_CHARS characters.
    2. Summarize each batch (Map step).
    3. Synthesize all partial summaries into one executive summary (Reduce step).
    """
    # --- MAP STEP ---
    batches = textwrap.wrap(
        full_text,
        width=SUMMARY_BATCH_CHARS,
        break_long_words=False,
        break_on_hyphens=False,
    )

    if not batches:
        return "No content could be extracted from this document."

    partial_summaries = []
    for i, batch in enumerate(batches):
        map_prompt = f"""You are a senior financial analyst.
Below is a section (part {i+1} of {len(batches)}) of a financial document.

Summarize this section concisely, focusing on:
- Key financial metrics (revenue, profit, margins, growth rates)
- Strategic developments or risks mentioned
- Notable forward-looking statements

Section text:
\"\"\"
{batch}
\"\"\"

Provide a concise section summary (3-5 sentences max):"""
        partial = _safe_generate(map_prompt)
        partial_summaries.append(partial)

    # Short document — only one batch, return directly
    if len(partial_summaries) == 1:
        return partial_summaries[0]

    # --- REDUCE STEP ---
    combined = "\n\n---\n\n".join(
        [f"Section {i+1} Summary:\n{s}" for i, s in enumerate(partial_summaries)]
    )
    reduce_prompt = f"""You are a senior financial analyst writing an executive summary for a board report.

Below are section-by-section summaries of a financial document:

{combined}

Synthesize these into one coherent, professional executive summary (150-250 words) covering:
1. Overall financial performance and key metrics
2. Growth drivers or headwinds
3. Risks or challenges highlighted
4. Outlook or forward guidance

Executive Summary:"""

    return _safe_generate(reduce_prompt)


def analyze_sentiment(summary: str) -> Dict[str, str]:
    """
    Classify the financial document sentiment.
    Returns dict with 'label' (Bullish/Bearish/Neutral) and 'reason'.
    """
    prompt = f"""You are a financial sentiment analyst.

Based on the following executive summary of a financial document, classify the overall sentiment.

Summary:
\"\"\"
{summary}
\"\"\"

Respond in EXACTLY this format (no extra text):
SENTIMENT: <Bullish|Bearish|Neutral>
REASON: <one sentence explaining your classification>"""

    response = _safe_generate(prompt)

    # Parse structured response
    lines = response.strip().split("\n")
    sentiment = "Neutral"
    reason = ""
    for line in lines:
        if line.startswith("SENTIMENT:"):
            raw = line.replace("SENTIMENT:", "").strip()
            if raw in ("Bullish", "Bearish", "Neutral"):
                sentiment = raw
        elif line.startswith("REASON:"):
            reason = line.replace("REASON:", "").strip()

    return {"label": sentiment, "reason": reason}


def answer_query(
    query: str,
    retrieved_chunks: List[Dict[str, Any]],
    filename: str,
    chat_history: List[Dict[str, str]] = None
) -> str:
    """
    Answer a user query using retrieved document chunks as context and conversational history.
    Enforces Chain-of-Thought prompting for calculations and citations.
    """
    if not retrieved_chunks:
        return (
            "I could not find relevant information in this document to answer your question. "
            "Please try rephrasing your query."
        )

    # Build numbered context block with relevance scores
    context_blocks = []
    for i, chunk in enumerate(retrieved_chunks, start=1):
        score_pct = round(chunk.get("score", 0) * 100, 1)
        context_blocks.append(f"[EXCERPT {i}] (relevance: {score_pct}%)\n{chunk['text']}")
    context = "\n\n".join(context_blocks)

    # Build conversation history block
    history_context = ""
    if chat_history:
        history_lines = []
        for turn in chat_history:
            history_lines.append(f"User: {turn['query']}")
            history_lines.append(f"Assistant: {turn['response']}")
        history_context = "\n".join(history_lines)

    prompt = f"""You are FinTrust AI, an expert financial document analyst.
You are answering a user's question about the document: "{filename}".

RULES:
1. Answer ONLY using information from the provided excerpts below.
2. If the answer is not in the excerpts, say: "This information is not available in the provided document."
3. Cite the excerpt number(s) you used, e.g. "[EXCERPT 1]".
4. Be concise, accurate, and professional. Use numbers/percentages exactly as stated.
5. Never fabricate financial figures.
6. Format your response clearly with bullet points or numbered lists when listing multiple items.
7. MATH/REASONING: If asked to calculate changes, margins, or ratios (e.g. QoQ/YoY growth), show your step-by-step arithmetic reasoning briefly before outputting the final result.

--- CONVERSATIONAL HISTORY ---
{history_context}

--- DOCUMENT EXCERPTS ---
{context}
--- END EXCERPTS ---

USER QUESTION: {query}

ANSWER:"""

    return _safe_generate(prompt)
