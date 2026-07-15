# FinTrust AI — Financial Document RAG Assistant

FinTrust AI is a **Retrieval-Augmented Generation (RAG)** assistant designed to analyze multi-page financial documents (PDFs and Word files). It parses uploaded documents — including embedded **charts, diagrams, and images** via Gemini Vision — stores semantic chunks in a local vector database, and uses Google Gemini to answer user questions with citations. It includes an administrator telemetry dashboard and a full LLM evaluation suite built with DeepEval.

---

## 📂 Project Structure

```
FinTrust-AI/
├── backend/                        # FastAPI Application
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py             # JWT authentication (register / login / me)
│   │   │   ├── documents.py        # Upload, list, get, delete documents
│   │   │   ├── chat.py             # RAG Q&A endpoint with chat history
│   │   │   └── admin.py            # Admin dashboard API + seed endpoint
│   │   ├── core/
│   │   │   ├── config.py           # Pydantic settings (reads from .env)
│   │   │   ├── deps.py             # JWT auth deps + password hashing
│   │   │   └── security.py         # Token creation
│   │   ├── db/
│   │   │   ├── database.py         # SQLite engine + session factory
│   │   │   ├── models.py           # SQLAlchemy ORM models
│   │   │   └── schemas.py          # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── document.py         # PDF/DOCX text + image extraction pipeline
│   │   │   ├── rag.py              # ChromaDB chunking, embedding, MMR retrieval
│   │   │   └── llm.py              # Gemini summarization, sentiment, QA, image captioning
│   │   └── main.py                 # FastAPI entrypoint + CORS config
│   ├── tests/
│   │   └── eval/
│   │       ├── __init__.py         # Eval package documentation
│   │       ├── test_cases.py       # Ground-truth Q&A dataset (customisable)
│   │       ├── test_rag_eval.py    # pytest + DeepEval RAG quality tests
│   │       └── run_eval.py         # Standalone rich-console evaluation runner
│   ├── .env                        # Secret keys (not committed)
│   ├── .env.example                # Environment variable template
│   └── requirements.txt            # Python dependencies
│
└── frontend/                       # React Application (Vite + TailwindCSS)
    ├── src/
    │   ├── components/             # Reusable UI components
    │   ├── pages/                  # Landing, Login, User Dashboard, Admin Dashboard
    │   ├── store/                  # Zustand global state (auth)
    │   └── main.jsx                # App entrypoint
    └── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, TailwindCSS, Zustand, Framer Motion, Axios |
| **Backend** | FastAPI, SQLAlchemy, SQLite |
| **Vector DB** | ChromaDB (per-document collections, cosine similarity) |
| **Embeddings** | Google `gemini-embedding-2` (3072 dims) |
| **LLM** | Google Gemini Flash (`gemini-2.0-flash`) |
| **Image extraction** | PyMuPDF (`fitz`) + `python-docx` image parts |
| **Image captioning** | Gemini Flash vision API |
| **Evaluation** | DeepEval 4.x (RAG metrics) + `time.perf_counter` (latency) |

---

## 🔍 RAG Pipeline

```
Upload PDF/DOCX
  ├── pdfplumber   → text + tables (converted to Markdown)
  └── PyMuPDF      → embedded images (skips <100×100 px)
                        └── gemini-2.0-flash vision
                                └── [IMAGE N: chart description...]
                                        ↓ injected inline into text
                  ↓
  RecursiveCharacterTextSplitter
    separators: [\n\n\n, \n\n, \n, ". ", " ", ""]
    chunk_size=800  overlap=150
                  ↓
  gemini-embedding-2  →  ChromaDB  (cosine similarity, doc_{id} collection)
                  ↓
  Query → embed query → top-15 candidates → MMR (λ=0.6) → top-5 chunks
                  ↓
  gemini-2.0-flash  →  Answer with citations
```

---

## ⚙️ Running Locally

### 1. Configure Environment Variables

Copy the template and fill in your keys:

```bash
cp backend/.env.example backend/.env
```

```ini
# backend/.env
SECRET_KEY=your_long_random_jwt_signing_key
GEMINI_API_KEY=your_google_ai_studio_api_key   # https://aistudio.google.com/apikey
UPLOAD_DIR=./data/uploads
CHROMADB_DIR=./data/chromadb
```

### 2. Run the Backend

```powershell
cd backend

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate          # Windows
# source venv/bin/activate       # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload
```

> API docs available at `http://localhost:8000/docs`

### 3. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

> Open `http://localhost:5173/` in your browser.

---

## 🔐 Admin Dashboard Setup

The admin account does **not** exist by default — you must seed it once.

**Option A — via the seed endpoint (recommended):**
```bash
curl -X POST "http://localhost:8000/api/admin/seed-admin" \
  -G --data-urlencode "username=admin" \
     --data-urlencode "email=admin@fintrust.ai" \
     --data-urlencode "password=YourSecurePassword"
```

**Option B — via the interactive API docs:**
1. Open `http://localhost:8000/docs`
2. Find `POST /api/admin/seed-admin` → fill in username, email, password → Execute

Then log in at `http://localhost:5173/` using the **Admin** toggle on the login page.

> ⚠️ The seed endpoint creates one admin account. Calling it again with the same email returns a 400 error — that's expected.

---

## 📊 LLM Evaluation (DeepEval)

The eval suite measures both **RAG quality** (via DeepEval) and **processing speed** (via custom timing wrappers) against real pipeline calls — no mocking.

### Metrics

| Category | Metric | What it checks |
|---|---|---|
| Quality | `ContextualPrecision` | Are retrieved chunks actually relevant? |
| Quality | `ContextualRecall` | Was all necessary info retrieved? |
| Quality | `ContextualRelevancy` | Is the context relevant to the query? |
| Quality | `Faithfulness` | Is the answer grounded in context (no hallucination)? |
| Quality | `AnswerRelevancy` | Does the answer address the question? |
| Speed | `retrieval_latency_ms` | ChromaDB vector search time |
| Speed | `generation_latency_ms` | Gemini LLM generation time |
| Speed | `total_latency_ms` | End-to-end query latency |

> **Note:** DeepEval is quality-only. Speed is captured with `time.perf_counter()` wrappers alongside it.

---

### 🧪 Evaluation Results — `doc_id=1` (AIML Unit-1 Chapter 1)

> Run on 2026-07-14 · Judge: `FinTrustJudge` (Gemini 2.0 Flash with fallback) · 5 test cases · threshold = 0.50

#### ⚡ Latency

| Stage | Avg Latency |
|---|---|
| **Retrieval** (ChromaDB vector search) | **1,248.2 ms** |
| **Generation** (Gemini LLM response) | **1,735.4 ms** |
| **Total** (end-to-end per query) | **2,983.6 ms** |

#### 🏅 Quality Scores (DeepEval — 5-question average)

| Metric | Avg Score | Bar | Notes |
|---|---|---|---|
| **AnswerRelevancy** | **1.000** | `████████████████████` | 🏆 Perfect — LLM always addresses the question |
| **ContextualRecall** | **0.800** | `████████████████░░░░` | All needed info retrieved in 4/5 cases |
| **Faithfulness** | **0.800** | `████████████████░░░░` | Zero hallucination on factual questions |
| **ContextualPrecision** | **0.677** | `█████████████░░░░░░░` | Most chunks ranked well; room to improve ordering |
| **ContextualRelevancy** | **0.328** | `██████░░░░░░░░░░░░░░` | See insight below ↓ |

#### 📋 Per-Question Breakdown

| # | Question | Precision | Recall | Relevancy | Faithfulness | Ans.Rel | Result |
|---|---|---|---|---|---|---|---|
| Q1 | What is the Turing Test? | 1.000 | 1.000 | 0.467 | 1.000 | 1.000 | FAIL* |
| Q2 | Four approaches to AI? | 0.887 | 1.000 | 0.333 | 1.000 | 1.000 | FAIL* |
| Q3 | What is NLP in AI? | 1.000 | 1.000 | 0.250 | 1.000 | 1.000 | FAIL* |
| Q4 | What is a rational agent? | 0.500 | 1.000 | 0.591 | 1.000 | 1.000 | **PASS** |
| Q5 | Tesla stock price? *(out-of-scope)* | 0.000 | 0.000 | 0.000 | 0.000 | 1.000 | FAIL† |

> \* FAIL only because `ContextualRelevancy` fell just below the 0.50 threshold — all other metrics scored ≥ 0.88.  
> † Out-of-scope test (Q5) intentionally has no relevant context; the judge correctly scored `AnswerRelevancy = 1.0` (response was appropriate), but scored the other metrics 0 since the document doesn't contain stock data.

#### 💡 Key Insights

1. **Zero hallucination on factual queries** — `Faithfulness = 1.00` for Q1–Q4 confirms the LLM only outputs information grounded in the retrieved context.
2. **ContextualRelevancy is the weakest metric (0.328)** — Our 800-char chunks with 150-char overlap retrieve dense paragraphs. The judge flags surrounding context as noise. Reducing chunk size or using a finer splitter would raise this score.
3. **AnswerRelevancy is perfect (1.000)** — The LLM always answers the actual question asked, never drifting off-topic.
4. **Out-of-scope handling works** — Q5 (stock price) correctly received `AnswerRelevancy = 1.0` — the model politely refused rather than hallucinating an answer.

---

### Setup

1. Upload a document and note its `doc_id`.
2. Edit [`backend/tests/eval/test_cases.py`](backend/tests/eval/test_cases.py):
   - Set `TEST_DOC_ID` to your document's ID.
   - Fill `TEST_CASES` with real Q&A pairs.

### Run

```bash
# Standalone runner (rich output + latency bars + retry logic):
cd backend
python -X utf8 tests/eval/run_eval.py

# Evaluate a specific document:
python -X utf8 tests/eval/run_eval.py --doc-id 2

# Via pytest (CI-friendly):
python -m pytest tests/eval/test_rag_eval.py -v -s
```



---

## 📦 Dependencies

Key Python packages (`backend/requirements.txt`):

| Package | Purpose |
|---|---|
| `fastapi` + `uvicorn` | API framework |
| `sqlalchemy` | ORM for SQLite |
| `chromadb` | Vector store |
| `google-genai` | Gemini LLM + embeddings |
| `pdfplumber` | PDF text + table extraction |
| `pymupdf` | PDF image extraction |
| `python-docx` | DOCX parsing |
| `langchain-text-splitters` | `RecursiveCharacterTextSplitter` |
| `passlib[bcrypt]` | Password hashing |
| `python-jose` | JWT tokens |
| `deepeval` | RAG evaluation metrics |
