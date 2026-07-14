"""
Test cases dataset for FinTrust RAG evaluation.

Updated to match the actual documents currently in the database:
  - doc_id=1 : AIML Unit-1 Chapter 1 (AI/ML concepts document)
  - doc_id=2 : CIE 1 Scheme (exam scheme document)

To use with your own financial documents:
  1. Upload a financial PDF/DOCX via the app.
  2. Note its document ID.
  3. Set TEST_DOC_ID and update TEST_CASES below.
"""

# Document to evaluate against
TEST_DOC_ID: int = 1

# Ground-truth Q&A pairs matching the uploaded document (doc_id=1: AIML Unit 1)
TEST_CASES = [
    {
        "input": "What is the Turing Test and what does it evaluate?",
        "expected_output": (
            "The Turing Test, proposed by Alan Turing, evaluates a machine's "
            "ability to exhibit intelligent behavior indistinguishable from a human. "
            "A human interrogator asks questions to both a human and a machine; "
            "if the interrogator cannot tell which is which, the machine passes the test."
        ),
        "context_keywords": ["Turing", "test", "intelligent", "human"],
    },
    {
        "input": "What are the four approaches to defining Artificial Intelligence?",
        "expected_output": (
            "The four approaches to AI are: Acting Humanly (Turing Test approach), "
            "Thinking Humanly (cognitive modeling), Thinking Rationally (laws of thought), "
            "and Acting Rationally (rational agent approach)."
        ),
        "context_keywords": ["humanly", "rationally", "approaches", "AI"],
    },
    {
        "input": "What is Natural Language Processing in the context of AI?",
        "expected_output": (
            "Natural Language Processing (NLP) is the ability of a computer to "
            "communicate successfully in a human language such as English. "
            "It is one of the key capabilities required for passing the Turing Test."
        ),
        "context_keywords": ["natural language", "NLP", "communicate"],
    },
    {
        "input": "What is a rational agent in artificial intelligence?",
        "expected_output": (
            "A rational agent is one that acts to achieve the best expected outcome "
            "given its goals and the information available. It acts rationally by "
            "taking actions that maximize its performance measure."
        ),
        "context_keywords": ["rational", "agent", "performance", "actions"],
    },
    {
        "input": "What is the current stock price of Tesla?",
        "expected_output": (
            "This information is not available in the provided document."
        ),
        "context_keywords": [],  # Out-of-scope test — should refuse politely
    },
]
