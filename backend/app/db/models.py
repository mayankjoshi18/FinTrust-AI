from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, index=True)           # display name, not unique
    email = Column(String, unique=True, index=True) # unique login identifier
    hashed_password = Column(String)
    is_admin = Column(Boolean, default=False)

    documents = relationship("Document", back_populates="owner")
    chats = relationship("Chat", back_populates="owner")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String)
    file_path = Column(String)
    processing_status = Column(String, default="processing")  # processing | processed | error
    upload_time = Column(DateTime, default=datetime.utcnow)
    summary = Column(String, nullable=True)
    sentiment = Column(String, nullable=True)  # Bullish | Bearish | Neutral + reason
    owner_id = Column(Integer, ForeignKey("users.id"))

    owner = relationship("User", back_populates="documents")
    chats = relationship("Chat", back_populates="document")


class Chat(Base):
    __tablename__ = "chats"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"))
    owner_id = Column(Integer, ForeignKey("users.id"))
    query = Column(String)
    response = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="chats")
    document = relationship("Document", back_populates="chats")
