import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.db import models, schemas
from app.core.deps import get_current_user
from app.core.config import get_settings
from app.services import document as doc_service
from app.services import rag as rag_service
from app.services import llm as llm_service

router = APIRouter(prefix="/api/documents", tags=["documents"])
settings = get_settings()

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def _process_document_background(
    doc_id: int,
    filename: str,
    full_text: str,
    db_session_factory,
):
    """
    Background task:
    1. Chunk + embed + store in ChromaDB
    2. Map-reduce summarize with Gemini
    3. Sentiment analysis
    4. Update Document record in DB
    """
    from app.db.database import SessionLocal
    db = SessionLocal()
    try:
        # 1. Update status to indexing
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if doc:
            doc.processing_status = "indexing"
            db.commit()

        # RAG indexing
        chunk_count = rag_service.chunk_and_index(doc_id, filename, full_text)

        # 2. Update status to summarizing
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if doc:
            doc.processing_status = "summarizing"
            db.commit()

        # Summarization (map-reduce)
        summary = llm_service.summarize_document(full_text)

        # Sentiment
        sentiment_result = llm_service.analyze_sentiment(summary)
        sentiment_label = f"{sentiment_result['label']} — {sentiment_result['reason']}"

        # 3. Update DB record to processed
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if doc:
            doc.summary = summary
            doc.sentiment = sentiment_label
            doc.processing_status = "processed"
            db.commit()
    except Exception as e:
        db_doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if db_doc:
            db_doc.processing_status = f"error: {str(e)[:200]}"
            db.commit()
    finally:
        db.close()


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a PDF or DOCX file. Processing (chunking, embedding, summary) runs async."""
    # Validate extension
    from pathlib import Path
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type '{ext}' not supported. Use PDF or DOCX.")

    # Read and size-check
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds the 10 MB limit.")

    # Save to disk
    saved_path = doc_service.save_file(file_bytes, file.filename, settings.UPLOAD_DIR)

    # Extract text immediately for quick response
    try:
        full_text, page_count = doc_service.extract_text(file_bytes, file.filename)
    except ValueError as e:
        os.remove(saved_path)
        raise HTTPException(status_code=400, detail=str(e))

    if not full_text.strip():
        # For scanned PDFs, pdfplumber returns no text but PyMuPDF may have
        # extracted image captions. Check for [IMAGE tag presence.
        if "[IMAGE" not in full_text:
            raise HTTPException(
                status_code=422,
                detail=(
                    "Could not extract any content from this file. "
                    "If this is a scanned PDF, ensure the Gemini API key is set so "
                    "image captions can be generated."
                ),
            )


    # Create DB record with "processing" status
    db_doc = models.Document(
        filename=file.filename,
        file_path=saved_path,
        owner_id=current_user.id,
        processing_status="processing",
    )
    db.add(db_doc)
    db.commit()
    db.refresh(db_doc)

    # Kick off background processing
    background_tasks.add_task(
        _process_document_background,
        db_doc.id,
        file.filename,
        full_text,
        None,
    )

    return {
        "message": "File uploaded successfully. Processing started.",
        "document_id": db_doc.id,
        "filename": file.filename,
        "pages": page_count,
        "status": "processing",
    }


@router.get("/", response_model=List[schemas.DocumentResponse])
def list_my_documents(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all documents uploaded by the current user."""
    docs = (
        db.query(models.Document)
        .filter(models.Document.owner_id == current_user.id)
        .order_by(models.Document.upload_time.desc())
        .all()
    )
    return docs


@router.get("/{doc_id}", response_model=schemas.DocumentResponse)
def get_document(
    doc_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a single document (must belong to current user)."""
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.owner_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return doc


@router.delete("/{doc_id}", status_code=204)
def delete_document(
    doc_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a document and its ChromaDB vector collection."""
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.owner_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    # Remove vector store
    rag_service.delete_document_index(doc_id)

    # Remove file from disk
    try:
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)
    except Exception:
        pass

    db.delete(doc)
    db.commit()
