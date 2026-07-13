from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    password: str
    # is_admin intentionally omitted — admins are pre-seeded only

class UserLogin(BaseModel):
    email: str
    password: str
    is_admin: Optional[bool] = False

class UserResponse(UserBase):
    id: int
    is_admin: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    is_admin: bool

class TokenData(BaseModel):
    username: Optional[str] = None
    is_admin: Optional[bool] = False

class DocumentBase(BaseModel):
    filename: str
    summary: Optional[str] = None
    sentiment: Optional[str] = None
    processing_status: Optional[str] = None

class DocumentCreate(DocumentBase):
    file_path: str
    owner_id: int

class DocumentResponse(DocumentBase):
    id: int
    upload_time: datetime
    owner_id: int

    class Config:
        from_attributes = True

class ChatBase(BaseModel):
    query: str
    response: str

class ChatCreate(ChatBase):
    document_id: int
    owner_id: int

class ChatResponse(ChatBase):
    id: int
    document_id: int
    timestamp: datetime

    class Config:
        from_attributes = True
