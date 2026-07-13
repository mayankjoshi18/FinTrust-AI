from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from datetime import datetime

from app.db.database import get_db
from app.db import models
from app.core.deps import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])


class AdminDocumentView(BaseModel):
    id: int
    filename: str
    upload_time: datetime
    processing_status: str
    sentiment: str | None
    uploader_username: str
    uploader_email: str
    owner_id: int

    class Config:
        from_attributes = True


class AdminStatsView(BaseModel):
    total_users: int
    total_documents: int
    documents_processed: int
    documents_processing: int


class AdminChatView(BaseModel):
    id: int
    query: str
    response: str
    timestamp: datetime
    uploader_username: str
    uploader_email: str
    document_filename: str

    class Config:
        from_attributes = True


@router.get("/documents", response_model=List[AdminDocumentView])
def admin_list_all_documents(
    admin: models.User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return all documents across all users with uploader info."""
    docs = (
        db.query(models.Document)
        .join(models.User, models.Document.owner_id == models.User.id)
        .order_by(models.Document.upload_time.desc())
        .all()
    )
    result = []
    for doc in docs:
        result.append(
            AdminDocumentView(
                id=doc.id,
                filename=doc.filename,
                upload_time=doc.upload_time,
                processing_status=doc.processing_status or "unknown",
                sentiment=doc.sentiment,
                uploader_username=doc.owner.username,
                uploader_email=doc.owner.email,
                owner_id=doc.owner_id,
            )
        )
    return result


@router.get("/users")
def admin_list_users(
    admin: models.User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return all non-admin users with their document counts."""
    users = db.query(models.User).filter(models.User.is_admin == False).all()
    result = []
    for u in users:
        doc_count = db.query(models.Document).filter(models.Document.owner_id == u.id).count()
        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "document_count": doc_count,
        })
    return result


@router.get("/stats", response_model=AdminStatsView)
def admin_stats(
    admin: models.User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return platform-wide statistics."""
    total_users = db.query(models.User).filter(models.User.is_admin == False).count()
    total_docs = db.query(models.Document).count()
    processed = db.query(models.Document).filter(models.Document.processing_status == "processed").count()
    processing = db.query(models.Document).filter(models.Document.processing_status == "processing").count()
    return AdminStatsView(
        total_users=total_users,
        total_documents=total_docs,
        documents_processed=processed,
        documents_processing=processing,
    )


@router.get("/chats", response_model=List[AdminChatView])
def admin_list_all_chats(
    admin: models.User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return all chat logs across all users with document context."""
    chats = (
        db.query(models.Chat)
        .join(models.User, models.Chat.owner_id == models.User.id)
        .join(models.Document, models.Chat.document_id == models.Document.id)
        .order_by(models.Chat.timestamp.desc())
        .all()
    )
    result = []
    for c in chats:
        result.append(
            AdminChatView(
                id=c.id,
                query=c.query,
                response=c.response,
                timestamp=c.timestamp,
                uploader_username=c.owner.username,
                uploader_email=c.owner.email,
                document_filename=c.document.filename,
            )
        )
    return result


@router.post("/seed-admin")
def seed_admin(
    username: str,
    email: str,
    password: str,
    db: Session = Depends(get_db),
):
    """
    One-time endpoint to create the admin account.
    Should be called once, then protected or removed.
    """
    from app.core.deps import hash_password
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists.")
    admin = models.User(
        username=username,
        email=email,
        hashed_password=hash_password(password),
        is_admin=True,
    )
    db.add(admin)
    db.commit()
    return {"message": f"Admin '{username}' created successfully."}
