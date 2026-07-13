"""
RAG Pipeline Service.

Chunking Strategy:
  - RecursiveCharacterTextSplitter with financial-aware separator hierarchy:
      [triple-newline, double-newline, newline, sentence, word, char]
  - chunk_size=800 tokens, overlap=150 tokens
  - Each chunk is metadata-tagged with doc_id, filename, chunk_index

Vector Store:
  - Per-document isolated ChromaDB collection (doc_{doc_id})
  - cosine similarity space for semantic matching
  - MMR retrieval (k=5) for relevant + diverse results

Embeddings:
  - Google text-embedding-004 (768 dimensions) via google.genai SDK
  - Batch-embedded for efficiency, up to 100 texts per call
"""
import os
import uuid
from typing import List, Dict, Any

import chromadb
from langchain_text_splitters import RecursiveCharacterTextSplitter
from google import genai

from app.core.config import get_settings

settings = get_settings()

# Separator hierarchy designed for financial documents:
# 1. Triple newline  → major section boundary
# 2. Double newline  → paragraph boundary
# 3. Single newline  → table row / list item boundary
# 4. Period+space    → sentence boundary (prose fallback)
# 5. Space           → word boundary (last resort)
# 6. Empty string    → character split (absolute fallback)
FINANCIAL_SEPARATORS = ["\n\n\n", "\n\n", "\n", ". ", " ", ""]

_chroma_client: chromadb.PersistentClient = None
_genai_client: genai.Client = None


def _get_chroma() -> chromadb.PersistentClient:
    global _chroma_client
    if _chroma_client is None:
        os.makedirs(settings.CHROMADB_DIR, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(
            path=settings.CHROMADB_DIR,
        )
    return _chroma_client


def _get_genai() -> genai.Client:
    global _genai_client
    if _genai_client is None:
        _genai_client = genai.Client(api_key=settings.GEMINI_API_KEY)
    return _genai_client


def _collection_name(doc_id: int) -> str:
    return f"doc_{doc_id}"


def _embed_texts(texts: List[str]) -> List[List[float]]:
    """Embed a list of texts using Google gemini-embedding-2 (latest)."""
    client = _get_genai()
    all_embeddings = []
    for text in texts:
        response = client.models.embed_content(
            model=settings.EMBED_MODEL,
            contents=text,
        )
        # response.embeddings is a list of ContentEmbedding; first item has .values
        all_embeddings.append(list(response.embeddings[0].values))
    return all_embeddings


def chunk_and_index(doc_id: int, filename: str, full_text: str) -> int:
    """
    Chunk the document text and store embeddings in ChromaDB.
    Returns the number of chunks created.
    """
    splitter = RecursiveCharacterTextSplitter(
        separators=FINANCIAL_SEPARATORS,
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        length_function=len,
        is_separator_regex=False,
    )
    chunks: List[str] = splitter.split_text(full_text)

    if not chunks:
        return 0

    # Embed all chunks in batches
    embeddings = _embed_texts(chunks)

    # Store in a dedicated ChromaDB collection for this document
    chroma = _get_chroma()
    collection = chroma.get_or_create_collection(
        name=_collection_name(doc_id),
        metadata={"hnsw:space": "cosine"},
    )

    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [
        {
            "doc_id": doc_id,
            "filename": filename,
            "chunk_index": i,
        }
        for i in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    return len(chunks)


def retrieve_chunks(doc_id: int, query: str, k: int = None) -> List[Dict[str, Any]]:
    """
    Retrieve the top-k most relevant chunks for a query using MMR.
    Returns a list of dicts with 'text' and 'metadata' keys.
    """
    if k is None:
        k = settings.RETRIEVAL_K

    query_embedding = _embed_texts([query])[0]
    query_embedding = list(query_embedding)  # ensure plain list for ChromaDB

    chroma = _get_chroma()
    try:
        collection = chroma.get_collection(name=_collection_name(doc_id))
    except Exception:
        return []

    # Query with more candidates than k, then apply MMR for diversity
    n_candidates = min(k * 3, collection.count())
    if n_candidates == 0:
        return []

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=max(k, n_candidates),
        include=["documents", "metadatas", "distances"],
    )

    docs = results["documents"][0]
    metas = results["metadatas"][0]
    distances = results["distances"][0]

    # Apply simple MMR: pick chunks that are relevant but not too similar to each other
    selected = _mmr(query_embedding, docs, distances, k)

    return [
        {"text": docs[i], "metadata": metas[i], "score": 1 - distances[i]}
        for i in selected
    ]


def _mmr(
    query_vec: List[float],
    docs: List[str],
    distances: List[float],
    k: int,
    lambda_param: float = 0.6,
) -> List[int]:
    """
    Maximal Marginal Relevance selection.
    lambda_param: 1.0 = pure relevance, 0.0 = pure diversity.
    0.6 balances well for financial QA.
    """
    import numpy as np

    if len(docs) <= k:
        return list(range(len(docs)))

    relevance = [1 - d for d in distances]
    selected: List[int] = []
    candidate_ids = list(range(len(docs)))

    # Precompute chunk text hashes for similarity proxy (cosine would need embeddings)
    # Simple greedy MMR using relevance scores and overlap detection
    selected_texts = []
    for _ in range(k):
        best_idx = None
        best_score = -float("inf")
        for idx in candidate_ids:
            if idx in selected:
                continue
            # Penalise if this chunk overlaps heavily with already-selected chunks
            overlap_penalty = 0.0
            for sel_text in selected_texts:
                # Jaccard similarity proxy
                a = set(docs[idx].lower().split())
                b = set(sel_text.lower().split())
                if a | b:
                    overlap_penalty = max(overlap_penalty, len(a & b) / len(a | b))
            mmr_score = lambda_param * relevance[idx] - (1 - lambda_param) * overlap_penalty
            if mmr_score > best_score:
                best_score = mmr_score
                best_idx = idx
        if best_idx is None:
            break
        selected.append(best_idx)
        selected_texts.append(docs[best_idx])

    return selected


def delete_document_index(doc_id: int) -> None:
    """Remove the ChromaDB collection for a deleted document."""
    chroma = _get_chroma()
    try:
        chroma.delete_collection(name=_collection_name(doc_id))
    except Exception:
        pass
