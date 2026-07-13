from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List

from app.db.database import get_db
from app.db import models, schemas
from app.core.deps import get_current_user
from app.services import rag as rag_service
from app.services import llm as llm_service

router = APIRouter(prefix="/api/chat", tags=["chat"])


class QueryRequest(BaseModel):
    query: str


@router.post("/{doc_id}", response_model=schemas.ChatResponse)
def chat_with_document(
    doc_id: int,
    payload: QueryRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    RAG-powered chat endpoint:
    1. Validate document ownership + processed status
    2. Embed query with Google Gemini
    3. Retrieve top-k chunks via ChromaDB MMR
    4. Send context + query to Gemini
    5. Persist chat to DB and return answer
    """
    # Validate document
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.owner_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if doc.processing_status != "processed":
        raise HTTPException(
            status_code=425,
            detail=f"Document is still being processed. Status: {doc.processing_status}",
        )

    query = payload.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    # Retrieve relevant chunks
    chunks = rag_service.retrieve_chunks(doc_id, query)

    if not chunks:
        raise HTTPException(
            status_code=404,
            detail="No relevant content found in the document for this query.",
        )

    # Retrieve past 5 chats for Conversational Memory
    past_chats = (
        db.query(models.Chat)
        .filter(
            models.Chat.document_id == doc_id,
            models.Chat.owner_id == current_user.id
        )
        .order_by(models.Chat.timestamp.desc())
        .limit(5)
        .all()
    )
    # Reverse to keep chronological order
    past_chats.reverse()
    chat_history = [{"query": c.query, "response": c.response} for c in past_chats]

    # Generate answer via Gemini (with history context)
    answer = llm_service.answer_query(query, chunks, doc.filename, chat_history)

    # Build source references for transparency
    sources = [
        {"chunk_index": c["metadata"]["chunk_index"], "score": round(c["score"], 3)}
        for c in chunks
    ]

    # Persist to DB
    chat_record = models.Chat(
        document_id=doc_id,
        owner_id=current_user.id,
        query=query,
        response=answer,
    )
    db.add(chat_record)
    db.commit()
    db.refresh(chat_record)

    return schemas.ChatResponse(
        id=chat_record.id,
        document_id=doc_id,
        query=query,
        response=answer,
        timestamp=chat_record.timestamp,
    )


@router.get("/{doc_id}/history", response_model=List[schemas.ChatResponse])
def get_chat_history(
    doc_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the full chat history for a document."""
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.owner_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    chats = (
        db.query(models.Chat)
        .filter(
            models.Chat.document_id == doc_id,
            models.Chat.owner_id == current_user.id,
        )
        .order_by(models.Chat.timestamp.asc())
        .all()
    )
    return chats
