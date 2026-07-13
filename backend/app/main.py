import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db.database import engine, Base
from app.api import auth, documents, chat, admin

# Create all DB tables on startup
Base.metadata.create_all(bind=engine)

# Ensure storage directories exist
os.makedirs("./data/uploads", exist_ok=True)
os.makedirs("./data/chromadb", exist_ok=True)

app = FastAPI(
    title="FinTrust AI API",
    description="RAG-powered financial document analysis platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers
app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(admin.router)


@app.get("/", tags=["health"])
def health_check():
    return {
        "status": "online",
        "app": "FinTrust AI API",
        "version": "2.0.0",
    }
